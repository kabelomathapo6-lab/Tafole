"use client";

import { useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import {
  generatePassword,
  STAFF_ROLES,
  validateInvite,
  type InviteErrors,
  type InviteInput,
} from "@/lib/staff-invite";

export interface InviteFormProps {
  saving: boolean;
  error: string | null;
  onSubmit: (input: InviteInput) => void;
}

const ROLE_LABEL = {
  waiter: "Waiter",
  kitchen: "Kitchen",
  manager: "Manager",
} as const;

const fieldClasses =
  "min-h-12 rounded-control border-[1.5px] border-line bg-porcelain px-4 py-3 text-base text-pine focus:border-forest focus:outline-none focus:ring-[3px] focus:ring-forest-soft";

export function InviteForm({ saving, error, onSubmit }: InviteFormProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string>("waiter");
  const [password, setPassword] = useState(() => generatePassword());
  const [errors, setErrors] = useState<InviteErrors>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateInvite({
      email,
      full_name: fullName,
      role,
      password,
    });
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    onSubmit(result.value);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Input
        label="Full name"
        value={fullName}
        onChange={(e) => setFullName(e.target.value)}
        error={errors.full_name}
        autoComplete="off"
      />
      <Input
        label="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={errors.email}
        autoComplete="off"
      />

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="invite-role"
          className="font-display text-[13px] font-semibold tracking-wide"
        >
          Role
        </label>
        <select
          id="invite-role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className={fieldClasses}
        >
          {STAFF_ROLES.map((value) => (
            <option key={value} value={value}>
              {ROLE_LABEL[value]}
            </option>
          ))}
        </select>
        {errors.role ? (
          <p className="text-sm text-status-error">{errors.role}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Input
          label="Temporary password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          autoComplete="off"
        />
        <div>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setPassword(generatePassword())}
          >
            Generate another
          </Button>
        </div>
        <p className="text-sm text-olive">
          You will see this once. Share it privately and ask them to keep it
          safe.
        </p>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-control bg-status-error-soft px-4 py-3 text-sm text-status-error"
        >
          {error}
        </p>
      ) : null}

      <Button type="submit" size="lg" disabled={saving}>
        {saving ? "Creating…" : "Create account"}
      </Button>
    </form>
  );
}
