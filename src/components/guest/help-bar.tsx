import type { GuestRequest } from "@/lib/guest-api";

export function openRequests(requests: GuestRequest[]) {
  return {
    waiter: requests.find((r) => r.type === "waiter"),
    bill: requests.find((r) => r.type === "bill"),
  };
}

function statusLine(requests: GuestRequest[]): string | null {
  const { waiter, bill } = openRequests(requests);
  if (waiter?.status === "acknowledged") return "Your waiter is on the way.";
  if (bill?.status === "acknowledged")
    return "Your waiter is bringing the bill.";
  if (waiter) return "Your waiter has been notified.";
  if (bill) return "Bill requested. Your waiter will bring it.";
  return null;
}

/** What is happening with the guest's call or bill request, shown above the page content. */
export function HelpStatus({
  requests,
  error,
}: {
  requests: GuestRequest[];
  error: string | null;
}) {
  const line = statusLine(requests);
  if (!line && !error) return null;

  return (
    <div className="flex flex-col gap-2">
      {line ? (
        <p
          role="status"
          className="rounded-control bg-terracotta-soft px-4 py-3 text-sm font-semibold text-terracotta-ink"
        >
          {line}
        </p>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="rounded-control bg-status-error-soft px-4 py-3 text-sm text-status-error"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
