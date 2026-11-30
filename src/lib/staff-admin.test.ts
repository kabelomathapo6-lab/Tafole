import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createStaffAccount,
  isSameOrigin,
  removeStaffAccount,
} from "./staff-admin";

type Profile = {
  restaurant_id?: string;
  role?: string;
  user_id?: string;
} | null;

/** A fake of the manager's own client: who they are, their profile, and who they are allowed to see. */
function callerClient(opts: {
  user?: { id: string } | null;
  profile?: Profile;
  target?: Profile;
  managers?: number;
}) {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: opts.user === undefined ? { id: "me" } : opts.user },
      }),
    },
    from: vi.fn(() => ({
      select: (columns: string) => ({
        eq: (column: string) => ({
          maybeSingle: async () => ({
            data:
              column === "user_id" && columns.includes("restaurant_id")
                ? opts.profile
                : opts.target,
          }),
          then: (resolve: (value: { data: unknown[] }) => void) =>
            resolve({
              data: Array.from({ length: opts.managers ?? 2 }, (_, i) => ({
                user_id: `m${i}`,
              })),
            }),
        }),
      }),
    })),
  } as unknown as SupabaseClient;
}

function adminClient(
  over: {
    createError?: { message: string; code?: string };
    insertError?: boolean;
    deleteError?: boolean;
  } = {},
) {
  const insert = vi.fn().mockResolvedValue({
    error: over.insertError ? { message: "boom" } : null,
  });
  const createUser = vi
    .fn()
    .mockResolvedValue(
      over.createError
        ? { data: { user: null }, error: over.createError }
        : { data: { user: { id: "new-user" } }, error: null },
    );
  const deleteUser = vi.fn().mockResolvedValue({
    error: over.deleteError ? { message: "boom" } : null,
  });
  const client = {
    auth: { admin: { createUser, deleteUser } },
    from: vi.fn(() => ({ insert })),
  } as unknown as SupabaseClient;
  return { client, insert, createUser, deleteUser };
}

const manager = { restaurant_id: "rest-a", role: "manager" };
const input = {
  email: "Thandi@Example.com",
  full_name: "Thandi",
  role: "waiter",
  password: "Abcdefg2",
};

describe("createStaffAccount", () => {
  it("creates a confirmed login and links it to the manager's own restaurant", async () => {
    const admin = adminClient();
    const result = await createStaffAccount(
      callerClient({ profile: manager }),
      admin.client,
      input,
    );

    expect(result).toEqual({ status: 201, body: { user_id: "new-user" } });
    expect(admin.createUser).toHaveBeenCalledWith({
      email: "thandi@example.com",
      password: "Abcdefg2",
      email_confirm: true,
    });
    expect(admin.insert).toHaveBeenCalledWith({
      user_id: "new-user",
      restaurant_id: "rest-a",
      role: "waiter",
      full_name: "Thandi",
      email: "thandi@example.com",
    });
  });

  it("ignores a restaurant id sent by the browser", async () => {
    const admin = adminClient();
    await createStaffAccount(callerClient({ profile: manager }), admin.client, {
      ...input,
      restaurant_id: "someone-elses",
    });
    expect(admin.insert.mock.calls[0][0].restaurant_id).toBe("rest-a");
  });

  it("refuses signed-out visitors", async () => {
    const admin = adminClient();
    const result = await createStaffAccount(
      callerClient({ user: null }),
      admin.client,
      input,
    );
    expect(result.status).toBe(401);
    expect(admin.createUser).not.toHaveBeenCalled();
  });

  it("refuses staff who are not managers", async () => {
    const admin = adminClient();
    for (const role of ["waiter", "kitchen"]) {
      const result = await createStaffAccount(
        callerClient({ profile: { restaurant_id: "rest-a", role } }),
        admin.client,
        input,
      );
      expect(result.status).toBe(403);
    }
    const guest = await createStaffAccount(
      callerClient({ profile: null }),
      admin.client,
      input,
    );
    expect(guest.status).toBe(403);
    expect(admin.createUser).not.toHaveBeenCalled();
  });

  it("rejects invalid details without creating anything", async () => {
    const admin = adminClient();
    const result = await createStaffAccount(
      callerClient({ profile: manager }),
      admin.client,
      { ...input, role: "admin" },
    );
    expect(result.status).toBe(400);
    expect(admin.createUser).not.toHaveBeenCalled();
  });

  it("explains when the email is already registered", async () => {
    const admin = adminClient({
      createError: { message: "User already registered", code: "email_exists" },
    });
    const result = await createStaffAccount(
      callerClient({ profile: manager }),
      admin.client,
      input,
    );
    expect(result).toEqual({
      status: 409,
      body: { error: "An account with that email already exists." },
    });
  });

  it("removes the new login again if it cannot be linked to the restaurant", async () => {
    const admin = adminClient({ insertError: true });
    const result = await createStaffAccount(
      callerClient({ profile: manager }),
      admin.client,
      input,
    );
    expect(result.status).toBe(500);
    expect(admin.deleteUser).toHaveBeenCalledWith("new-user");
  });

  it("never returns the password", async () => {
    const result = await createStaffAccount(
      callerClient({ profile: manager }),
      adminClient().client,
      input,
    );
    expect(JSON.stringify(result)).not.toContain("Abcdefg2");
  });
});

describe("removeStaffAccount", () => {
  it("removes someone from the manager's restaurant", async () => {
    const admin = adminClient();
    const result = await removeStaffAccount(
      callerClient({
        profile: manager,
        target: { user_id: "w1", role: "waiter" },
      }),
      admin.client,
      "w1",
    );
    expect(result.status).toBe(200);
    expect(admin.deleteUser).toHaveBeenCalledWith("w1");
  });

  it("does not let managers remove themselves", async () => {
    const admin = adminClient();
    const result = await removeStaffAccount(
      callerClient({ profile: manager }),
      admin.client,
      "me",
    );
    expect(result.status).toBe(400);
    expect(admin.deleteUser).not.toHaveBeenCalled();
  });

  it("treats people from other restaurants as not found", async () => {
    const admin = adminClient();
    const result = await removeStaffAccount(
      callerClient({ profile: manager, target: null }),
      admin.client,
      "other",
    );
    expect(result.status).toBe(404);
    expect(admin.deleteUser).not.toHaveBeenCalled();
  });

  it("protects the last manager", async () => {
    const admin = adminClient();
    const result = await removeStaffAccount(
      callerClient({
        profile: manager,
        target: { user_id: "m2", role: "manager" },
        managers: 1,
      }),
      admin.client,
      "m2",
    );
    expect(result.status).toBe(409);
    expect(admin.deleteUser).not.toHaveBeenCalled();
  });

  it("refuses non-managers", async () => {
    const admin = adminClient();
    const result = await removeStaffAccount(
      callerClient({ profile: { restaurant_id: "rest-a", role: "waiter" } }),
      admin.client,
      "w1",
    );
    expect(result.status).toBe(403);
    expect(admin.deleteUser).not.toHaveBeenCalled();
  });
});

describe("isSameOrigin", () => {
  const request = (headers: Record<string, string>) => ({
    headers: { get: (name: string) => headers[name.toLowerCase()] ?? null },
  });

  it("accepts requests from the site itself and non-browser callers", () => {
    expect(
      isSameOrigin(
        request({
          origin: "https://tafole.vercel.app",
          host: "tafole.vercel.app",
        }),
      ),
    ).toBe(true);
    expect(isSameOrigin(request({ host: "tafole.vercel.app" }))).toBe(true);
  });

  it("rejects requests that come from another website", () => {
    expect(
      isSameOrigin(
        request({ origin: "https://evil.example", host: "tafole.vercel.app" }),
      ),
    ).toBe(false);
    expect(
      isSameOrigin(request({ origin: "not a url", host: "tafole.vercel.app" })),
    ).toBe(false);
  });
});
