import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import { AnalyticsDashboard } from "./analytics-dashboard";

vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({}) }));

const api = vi.hoisted(() => ({
  loadAnalyticsOrders: vi.fn(),
  loadAnalyticsRequests: vi.fn(),
}));
vi.mock("@/lib/analytics-api", () => api);

const minutesAgo = (minutes: number) =>
  new Date(Date.now() - minutes * 60_000).toISOString();

beforeEach(() => vi.clearAllMocks());

describe("AnalyticsDashboard impact metrics", () => {
  it("shows order confirmation, waiter response and kitchen prep times", async () => {
    api.loadAnalyticsOrders.mockResolvedValue([
      {
        id: "1",
        status: "served",
        created_at: minutesAgo(60),
        confirmed_at: minutesAgo(58),
        ready_at: minutesAgo(48),
      },
    ]);
    api.loadAnalyticsRequests.mockResolvedValue([
      {
        id: "r1",
        type: "waiter",
        created_at: minutesAgo(30),
        acknowledged_at: minutesAgo(29),
      },
      {
        id: "r2",
        type: "bill",
        created_at: minutesAgo(5),
        acknowledged_at: null,
      },
    ]);
    render(<AnalyticsDashboard />);

    const confirm = (await screen.findByText("Median time to confirm")).closest(
      "div",
    )!;
    expect(within(confirm).getByText("2.0 min")).toBeInTheDocument();

    const waiter = screen.getByText("Median waiter response").closest("div")!;
    expect(within(waiter).getByText("1.0 min")).toBeInTheDocument();
    expect(
      within(waiter).getByText(/1 of 2\s+requests answered/),
    ).toBeInTheDocument();

    const kitchen = screen
      .getByText("Median kitchen prep time")
      .closest("div")!;
    expect(within(kitchen).getByText("10.0 min")).toBeInTheDocument();
    expect(within(kitchen).getByText(/1 orders/)).toBeInTheDocument();
  });

  it("shows a dash instead of zero when nothing has been measured yet", async () => {
    api.loadAnalyticsOrders.mockResolvedValue([]);
    api.loadAnalyticsRequests.mockResolvedValue([]);
    render(<AnalyticsDashboard />);

    const waiter = (await screen.findByText("Median waiter response")).closest(
      "div",
    )!;
    expect(within(waiter).getByText("—")).toBeInTheDocument();
    await waitFor(() => expect(api.loadAnalyticsRequests).toHaveBeenCalled());
  });
});
