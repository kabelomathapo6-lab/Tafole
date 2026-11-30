export const STAFF_ROLES = ["waiter", "kitchen", "manager"] as const;
export type StaffRoleName = (typeof STAFF_ROLES)[number];

export type InviteInput = {
  email: string;
  full_name: string;
  role: StaffRoleName;
  password: string;
};

export type InviteErrors = Partial<Record<keyof InviteInput, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Checks a new staff account request. Used by the form and again on the server. */
export function validateInvite(
  raw: unknown,
): { ok: true; value: InviteInput } | { ok: false; errors: InviteErrors } {
  const input = (typeof raw === "object" && raw !== null ? raw : {}) as Record<
    string,
    unknown
  >;
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const fullName =
    typeof input.full_name === "string" ? input.full_name.trim() : "";
  const role = input.role;
  const password = typeof input.password === "string" ? input.password : "";

  const errors: InviteErrors = {};
  if (!EMAIL.test(email) || email.length > 254)
    errors.email = "Enter a valid email address.";
  if (!fullName) errors.full_name = "Enter their name.";
  else if (fullName.length > 120)
    errors.full_name = "Keep the name under 120 characters.";
  if (!STAFF_ROLES.includes(role as StaffRoleName))
    errors.role = "Choose a role.";
  if (password.length < 8) errors.password = "Use at least 8 characters.";
  else if (password.length > 72)
    errors.password = "Use 72 characters or fewer.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      email,
      full_name: fullName,
      role: role as StaffRoleName,
      password,
    },
  };
}

// No look-alike characters (0/O, 1/l/I) so a password read aloud or typed from a note is not misread.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

/** A random temporary password with upper case, lower case and a digit. */
export function generatePassword(length = 12): string {
  const limit = 256 - (256 % ALPHABET.length); // reject bytes that would bias the pick
  for (;;) {
    let result = "";
    while (result.length < length) {
      for (const byte of crypto.getRandomValues(new Uint8Array(length * 2))) {
        if (byte < limit && result.length < length)
          result += ALPHABET[byte % ALPHABET.length];
      }
    }
    if (/[A-Z]/.test(result) && /[a-z]/.test(result) && /\d/.test(result))
      return result;
  }
}
