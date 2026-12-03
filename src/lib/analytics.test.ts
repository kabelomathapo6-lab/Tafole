import { describe, expect, it } from "vitest";
import { buildAnalytics } from "./analytics";

const orders = [
  {
    id: "1",
    status: "served",
    created_at: "2026-11-25T08:00:00Z",
    confirmed_at: "2026-11-25T08:10:00Z",
  },
  {
    id: "2",
    status: "served",
    created_at: "2026-11-25T09:00:00Z",
    confirmed_at: "2026-11-25T09:20:00Z",
  },
  {
    id: "3",
    status: "placed",
    created_at: "2026-11-26T10:00:00Z",
    confirmed_at: null,
  },
  {
    id: "4",
    status: "served",
    created_at: "2026-11-27T12:00:00Z",
    confirmed_at: "2026-11-27T12:30:00Z",
  },
];

describe("buildAnalytics", () => {
  it("calculates the total number of orders in the selected date range", () => {
    const result = buildAnalytics(orders, "2026-11-25", "2026-11-27", "UTC");

    expect(result.totalOrders).toBe(4);
  });

  it("calculates the median response time", () => {
    const result = buildAnalytics(orders, "2026-11-25", "2026-11-27", "UTC");

    expect(result.medianResponseMinutes).toBe(20);
    expect(result.confirmedOrders).toBe(3);
  });

  it("groups orders by day", () => {
    const result = buildAnalytics(orders, "2026-11-25", "2026-11-27", "UTC");

    expect(result.dailyOrders.map((day) => day.count)).toEqual([2, 1, 1]);
  });

  it("groups orders by hour", () => {
    const result = buildAnalytics(orders, "2026-11-25", "2026-11-27", "UTC");

    expect(result.hourlyOrders[8].count).toBe(1);
    expect(result.hourlyOrders[9].count).toBe(1);
    expect(result.hourlyOrders[10].count).toBe(1);
    expect(result.hourlyOrders[12].count).toBe(1);
  });

  it("returns zero orders when no orders exist", () => {
    const result = buildAnalytics([], "2026-11-25", "2026-11-27", "UTC");

    expect(result.totalOrders).toBe(0);
    expect(result.medianResponseMinutes).toBeNull();
  });
});
describe("buildAnalytics: kitchen prep time and waiter response", () => {
  const cooked = [
    {
      id: "a",
      status: "served",
      created_at: "2026-11-25T08:00:00Z",
      confirmed_at: "2026-11-25T08:01:00Z",
      ready_at: "2026-11-25T08:11:00Z",
    },
    {
      id: "b",
      status: "served",
      created_at: "2026-11-25T09:00:00Z",
      confirmed_at: "2026-11-25T09:01:00Z",
      ready_at: "2026-11-25T09:21:00Z",
    },
    {
      id: "c",
      status: "preparing",
      created_at: "2026-11-25T10:00:00Z",
      confirmed_at: "2026-11-25T10:01:00Z",
      ready_at: null,
    },
    {
      id: "d",
      status: "cancelled",
      created_at: "2026-11-25T11:00:00Z",
      confirmed_at: null,
      ready_at: null,
    },
  ];

  const requests = [
    {
      id: "r1",
      type: "waiter" as const,
      created_at: "2026-11-25T12:00:00Z",
      acknowledged_at: "2026-11-25T12:00:30Z",
    },
    {
      id: "r2",
      type: "bill" as const,
      created_at: "2026-11-25T13:00:00Z",
      acknowledged_at: "2026-11-25T13:02:00Z",
    },
    {
      id: "r3",
      type: "waiter" as const,
      created_at: "2026-11-25T14:00:00Z",
      acknowledged_at: null,
    },
    {
      id: "old",
      type: "waiter" as const,
      created_at: "2026-10-01T14:00:00Z",
      acknowledged_at: "2026-10-01T14:05:00Z",
    },
  ];

  it("works out the median kitchen prep time from confirmation to ready", () => {
    const result = buildAnalytics(
      cooked,
      "2026-11-25",
      "2026-11-25",
      "UTC",
      requests,
    );
    expect(result.preppedOrders).toBe(2);
    expect(result.medianPrepMinutes).toBe(15); // median of 10 and 20 minutes
  });

  it("works out the median waiter response and counts unanswered requests", () => {
    const result = buildAnalytics(
      cooked,
      "2026-11-25",
      "2026-11-25",
      "UTC",
      requests,
    );
    expect(result.totalRequests).toBe(3); // the October request is outside the range
    expect(result.answeredRequests).toBe(2);
    expect(result.medianRequestResponseMinutes).toBe(1.25); // median of 0.5 and 2 minutes
  });

  it("keeps sub-minute responses precise instead of rounding them away", () => {
    const quick = [
      {
        id: "q",
        type: "waiter" as const,
        created_at: "2026-11-25T12:00:00Z",
        acknowledged_at: "2026-11-25T12:00:12Z",
      },
    ];
    expect(
      buildAnalytics([], "2026-11-25", "2026-11-25", "UTC", quick)
        .medianRequestResponseMinutes,
    ).toBe(0.2);
  });

  it("returns no median, not zero, when there is nothing to measure", () => {
    const result = buildAnalytics([], "2026-11-25", "2026-11-25", "UTC");
    expect(result.medianPrepMinutes).toBeNull();
    expect(result.medianRequestResponseMinutes).toBeNull();
    expect(result.totalRequests).toBe(0);
  });

  it("ignores impossible timestamps where ready comes before confirmation", () => {
    const odd = [
      {
        id: "x",
        status: "ready",
        created_at: "2026-11-25T08:00:00Z",
        confirmed_at: "2026-11-25T08:10:00Z",
        ready_at: "2026-11-25T08:05:00Z",
      },
    ];
    expect(
      buildAnalytics(odd, "2026-11-25", "2026-11-25", "UTC").medianPrepMinutes,
    ).toBeNull();
  });
});
