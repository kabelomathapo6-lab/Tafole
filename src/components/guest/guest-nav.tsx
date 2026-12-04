import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { GuestRequest } from "@/lib/guest-api";
import { openRequests } from "./help-bar";

export interface GuestNavProps {
  view: "menu" | "orders";
  onView: (view: "menu" | "orders") => void;
  orderCount: number;
  requests: GuestRequest[];
  busy: boolean;
  onRequest: (type: "waiter" | "bill") => void;
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

function NavButton({
  label,
  icon,
  active = false,
  urgent = false,
  current,
  disabled,
  onClick,
}: {
  label: string;
  icon: ReactNode;
  active?: boolean;
  urgent?: boolean;
  current?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-current={current ? "page" : undefined}
      className={cn(
        "flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-xs font-semibold transition disabled:opacity-60",
        active ? "text-forest" : urgent ? "text-terracotta" : "text-olive",
      )}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

/** Four always-reachable actions at the bottom of the screen, where a thumb can get to them. */
export function GuestNav({
  view,
  onView,
  orderCount,
  requests,
  busy,
  onRequest,
}: GuestNavProps) {
  const { waiter, bill } = openRequests(requests);

  return (
    <nav
      aria-label="Guest navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-porcelain/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-4">
        <NavButton
          label="Menu"
          active={view === "menu"}
          current={view === "menu"}
          onClick={() => onView("menu")}
          icon={
            <Icon>
              <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
              <path d="M7 2v20" />
              <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
            </Icon>
          }
        />
        <NavButton
          label={`My orders${orderCount > 0 ? ` (${orderCount})` : ""}`}
          active={view === "orders"}
          current={view === "orders"}
          onClick={() => onView("orders")}
          icon={
            <Icon>
              <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
              <path d="M8 9h8M8 13h8" />
            </Icon>
          }
        />
        <NavButton
          label={waiter ? "Waiter called" : "Call waiter"}
          urgent
          disabled={busy || !!waiter}
          onClick={() => onRequest("waiter")}
          icon={
            <Icon>
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
              <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
            </Icon>
          }
        />
        <NavButton
          label={bill ? "Bill requested" : "Request bill"}
          urgent
          disabled={busy || !!bill}
          onClick={() => onRequest("bill")}
          icon={
            <Icon>
              <rect width="20" height="12" x="2" y="6" rx="2" />
              <circle cx="12" cy="12" r="2" />
              <path d="M6 12h.01M18 12h.01" />
            </Icon>
          }
        />
      </div>
    </nav>
  );
}
