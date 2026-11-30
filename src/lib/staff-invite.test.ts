import { describe, expect, it } from "vitest";
import { generatePassword, validateInvite } from "./staff-invite";

const good = {
  email: "  Sipho@Example.com ",
  full_name: " Sipho Dlamini ",
  role: "waiter",
  password: "Abcdefg2",
};

describe("validateInvite", () => {
  it("cleans up and accepts a valid request", () => {
    const result = validateInvite(good);
    expect(result).toEqual({
      ok: true,
      value: {
        email: "sipho@example.com",
        full_name: "Sipho Dlamini",
        role: "waiter",
        password: "Abcdefg2",
      },
    });
  });

  it("reports every problem at once", () => {
    const result = validateInvite({
      email: "nope",
      full_name: "",
      role: "owner",
      password: "short",
    });
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(Object.keys(result.errors).sort()).toEqual([
        "email",
        "full_name",
        "password",
        "role",
      ]);
  });

  it("does not allow made-up roles such as admin", () => {
    expect(validateInvite({ ...good, role: "admin" }).ok).toBe(false);
  });

  it("limits password length to what the login system accepts", () => {
    expect(validateInvite({ ...good, password: "a1".repeat(40) }).ok).toBe(
      false,
    );
  });

  it("rejects non-object input", () => {
    expect(validateInvite(null).ok).toBe(false);
    expect(validateInvite("hello").ok).toBe(false);
  });
});

describe("generatePassword", () => {
  it("makes passwords of the right length with mixed characters", () => {
    for (let i = 0; i < 50; i++) {
      const password = generatePassword();
      expect(password).toHaveLength(12);
      expect(password).toMatch(/[A-Z]/);
      expect(password).toMatch(/[a-z]/);
      expect(password).toMatch(/\d/);
      expect(password).not.toMatch(/[0OIl1]/);
    }
  });

  it("makes a different password each time", () => {
    expect(
      new Set(Array.from({ length: 20 }, () => generatePassword())).size,
    ).toBe(20);
  });

  it("passes its own validation", () => {
    expect(validateInvite({ ...good, password: generatePassword() }).ok).toBe(
      true,
    );
  });
});
