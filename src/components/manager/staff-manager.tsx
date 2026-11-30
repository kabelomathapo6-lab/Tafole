"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Button, Card, Drawer } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import {
  changeRole,
  inviteStaff,
  loadStaff,
  removeStaff,
  type StaffMember,
} from "@/lib/staff-admin-api";
import {
  STAFF_ROLES,
  type InviteInput,
  type StaffRoleName,
} from "@/lib/staff-invite";
import { InviteForm } from "./invite-form";

const ROLE_LABEL: Record<StaffRoleName, string> = {
  waiter: "Waiter",
  kitchen: "Kitchen",
  manager: "Manager",
};
const ROLE_ORDER: Record<StaffRoleName, number> = {
  manager: 0,
  waiter: 1,
  kitchen: 2,
};

function messageOf(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Try again.";
}

export function StaffManager() {
  const clientRef = useRef<SupabaseClient | null>(null);
  const getClient = useCallback(
    () => (clientRef.current ??= createClient()),
    [],
  );

  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [created, setCreated] = useState<{
    name: string;
    email: string;
    password: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadStaff(getClient())
      .then((data) => {
        if (cancelled) return;
        setStaff(data.staff);
        setCurrentUserId(data.currentUserId);
        setStatus("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setLoadError(messageOf(error));
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [getClient, reloadKey]);

  function closeInvite() {
    setInviting(false);
    setInviteError(null);
    setCreated(null);
    setCopied(false);
  }

  async function submitInvite(input: InviteInput) {
    setSaving(true);
    setInviteError(null);
    try {
      await inviteStaff(input);
      setCreated({
        name: input.full_name,
        email: input.email,
        password: input.password,
      });
      setReloadKey((key) => key + 1);
    } catch (error) {
      setInviteError(messageOf(error));
    } finally {
      setSaving(false);
    }
  }

  async function copyDetails() {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(
        `Email: ${created.email}\nPassword: ${created.password}`,
      );
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function updateRole(member: StaffMember, role: StaffRoleName) {
    setNotice(null);
    setBusyId(member.user_id);
    try {
      await changeRole(getClient(), member.user_id, role);
      setStaff((current) =>
        current.map((m) => (m.user_id === member.user_id ? { ...m, role } : m)),
      );
    } catch (error) {
      setNotice(messageOf(error));
    } finally {
      setBusyId(null);
    }
  }

  async function remove(member: StaffMember) {
    setNotice(null);
    setBusyId(member.user_id);
    try {
      await removeStaff(member.user_id);
      setStaff((current) =>
        current.filter((m) => m.user_id !== member.user_id),
      );
      setConfirmRemove(null);
    } catch (error) {
      setNotice(messageOf(error));
    } finally {
      setBusyId(null);
    }
  }

  if (status === "loading")
    return <p className="text-olive">Loading your team…</p>;

  if (status === "error") {
    return (
      <Card className="flex flex-col items-start gap-3 p-5">
        <p role="alert" className="text-status-error">
          {loadError}
        </p>
        <Button
          variant="secondary"
          onClick={() => {
            setStatus("loading");
            setReloadKey((key) => key + 1);
          }}
        >
          Try again
        </Button>
      </Card>
    );
  }

  const sorted = [...staff].sort(
    (a, b) =>
      ROLE_ORDER[a.role] - ROLE_ORDER[b.role] ||
      a.full_name.localeCompare(b.full_name),
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-olive">
          {staff.length} {staff.length === 1 ? "person" : "people"} on your team
        </p>
        <Button onClick={() => setInviting(true)}>Add staff</Button>
      </div>

      {notice ? (
        <p
          role="alert"
          className="rounded-control bg-status-error-soft px-4 py-3 text-sm text-status-error"
        >
          {notice}
        </p>
      ) : null}

      <ul className="flex flex-col gap-3">
        {sorted.map((member) => {
          const isSelf = member.user_id === currentUserId;
          const busy = busyId === member.user_id;
          return (
            <li key={member.user_id}>
              <Card className="flex flex-col gap-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display font-semibold">
                      {member.full_name}
                      {isSelf ? (
                        <span className="ml-2 rounded-full bg-forest-soft px-2 py-0.5 text-xs text-forest-ink">
                          You
                        </span>
                      ) : null}
                    </p>
                    <p className="text-sm break-all text-olive">
                      {member.email ?? "No email on file"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Role for ${member.full_name}`}
                      value={member.role}
                      disabled={isSelf || busy}
                      onChange={(e) =>
                        void updateRole(member, e.target.value as StaffRoleName)
                      }
                      className="min-h-11 rounded-control border-[1.5px] border-line bg-porcelain px-3 text-base text-pine disabled:opacity-60"
                    >
                      {STAFF_ROLES.map((role) => (
                        <option key={role} value={role}>
                          {ROLE_LABEL[role]}
                        </option>
                      ))}
                    </select>
                    {!isSelf ? (
                      <Button
                        variant="secondary"
                        disabled={busy}
                        onClick={() => setConfirmRemove(member.user_id)}
                        aria-label={`Remove ${member.full_name}`}
                      >
                        Remove
                      </Button>
                    ) : null}
                  </div>
                </div>
                {confirmRemove === member.user_id ? (
                  <div className="flex flex-col gap-2 rounded-control bg-status-error-soft p-3">
                    <p className="text-sm text-status-error">
                      Remove {member.full_name}? They lose access immediately
                      and their login is deleted.
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="urgent"
                        disabled={busy}
                        onClick={() => void remove(member)}
                      >
                        Yes, remove
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => setConfirmRemove(null)}
                      >
                        Keep them
                      </Button>
                    </div>
                  </div>
                ) : null}
              </Card>
            </li>
          );
        })}
      </ul>

      <Drawer
        open={inviting}
        onClose={closeInvite}
        title={created ? "Account created" : "Add staff"}
      >
        {inviting && !created ? (
          <InviteForm
            saving={saving}
            error={inviteError}
            onSubmit={(input) => void submitInvite(input)}
          />
        ) : null}
        {created ? (
          <div className="flex flex-col gap-4">
            <p className="text-olive">
              {created.name} can sign in at the staff sign-in page with these
              details. Share them privately: the password is not shown again.
            </p>
            <dl className="flex flex-col gap-3 rounded-card border border-line bg-oat p-4">
              <div>
                <dt className="text-xs font-semibold text-muted">Email</dt>
                <dd className="font-display font-semibold break-all">
                  {created.email}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted">
                  Temporary password
                </dt>
                <dd className="font-mono text-lg font-semibold">
                  {created.password}
                </dd>
              </div>
            </dl>
            <Button variant="secondary" onClick={() => void copyDetails()}>
              {copied ? "Copied" : "Copy details"}
            </Button>
            <Button size="lg" onClick={closeInvite}>
              Done
            </Button>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
