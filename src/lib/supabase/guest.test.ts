import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ensureGuestSession } from "./guest";

function fakeClient(opts: {
  session?: { user: { id: string } } | null;
  anon?: unknown;
}) {
  const signInAnonymously = vi
    .fn()
    .mockResolvedValue(
      opts.anon ?? { data: { user: { id: "new" } }, error: null },
    );
  const client = {
    auth: {
      getSession: vi
        .fn()
        .mockResolvedValue({ data: { session: opts.session ?? null } }),
      signInAnonymously,
    },
  } as unknown as SupabaseClient;
  return { client, signInAnonymously };
}

describe("ensureGuestSession", () => {
  it("re-uses an existing session", async () => {
    const { client, signInAnonymously } = fakeClient({
      session: { user: { id: "existing" } },
    });
    await expect(ensureGuestSession(client)).resolves.toEqual({
      id: "existing",
    });
    expect(signInAnonymously).not.toHaveBeenCalled();
  });

  it("signs in anonymously when there is no session", async () => {
    const { client, signInAnonymously } = fakeClient({});
    await expect(ensureGuestSession(client)).resolves.toEqual({ id: "new" });
    expect(signInAnonymously).toHaveBeenCalledTimes(1);
  });

  it("throws a readable error when anonymous sign-in fails", async () => {
    const { client } = fakeClient({
      anon: {
        data: { user: null },
        error: { message: "Anonymous sign-ins are disabled" },
      },
    });
    await expect(ensureGuestSession(client)).rejects.toThrow(
      "Anonymous sign-ins are disabled",
    );
  });

  it("signs in only once when several callers ask at the same moment", async () => {
    // Two callers, and a sign-in that takes a moment: the old code created two different guests.
    let finish: (value: unknown) => void = () => {};
    const slowSignIn = new Promise((resolve) => (finish = resolve));
    const { client, signInAnonymously } = fakeClient({});
    signInAnonymously.mockReturnValue(slowSignIn);

    const first = ensureGuestSession(client);
    const second = ensureGuestSession(client);
    finish({ data: { user: { id: "only-guest" } }, error: null });

    await expect(first).resolves.toEqual({ id: "only-guest" });
    await expect(second).resolves.toEqual({ id: "only-guest" });
    expect(signInAnonymously).toHaveBeenCalledTimes(1);
  });

  it("allows a retry after a failed sign-in", async () => {
    const { client, signInAnonymously } = fakeClient({});
    signInAnonymously
      .mockResolvedValueOnce({
        data: { user: null },
        error: { message: "offline" },
      })
      .mockResolvedValueOnce({
        data: { user: { id: "second-try" } },
        error: null,
      });

    await expect(ensureGuestSession(client)).rejects.toThrow("offline");
    await expect(ensureGuestSession(client)).resolves.toEqual({
      id: "second-try",
    });
  });

  it("keeps separate clients separate", async () => {
    const a = fakeClient({});
    const b = fakeClient({});
    await ensureGuestSession(a.client);
    await ensureGuestSession(b.client);
    expect(a.signInAnonymously).toHaveBeenCalledTimes(1);
    expect(b.signInAnonymously).toHaveBeenCalledTimes(1);
  });
});
