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
    const result = buildAnalytics(
      orders,
      "2026-11-25",
      "2026-11-27",
      "UTC",
    );

    expect(result.totalOrders).toBe(4);
  });

  it("calculates the median response time", () => {
    const result = buildAnalytics(
      orders,
      "2026-11-25",
      "2026-11-27",
      "UTC",
    );

    expect(result.medianResponseMinutes).toBe(20);
    expect(result.confirmedOrders).toBe(3);
  });

  it("groups orders by day", () => {
    const result = buildAnalytics(
      orders,
      "2026-11-25",
      "2026-11-27",
      "UTC",
    );

    expect(result.dailyOrders.map((day) => day.count)).toEqual([2, 1, 1]);
  });

  it("groups orders by hour", () => {
    const result = buildAnalytics(
      orders,
      "2026-11-25",
      "2026-11-27",
      "UTC",
    );

    expect(result.hourlyOrders[8].count).toBe(1);
    expect(result.hourlyOrders[9].count).toBe(1);
    expect(result.hourlyOrders[10].count).toBe(1);
    expect(result.hourlyOrders[12].count).toBe(1);
  });

  it("returns zero orders when no orders exist", () => {
    const result = buildAnalytics(
      [],
      "2026-11-25",
      "2026-11-27",
      "UTC",
    );

    expect(result.totalOrders).toBe(0);
    expect(result.medianResponseMinutes).toBeNull();
  });
});