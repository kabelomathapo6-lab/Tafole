export type AnalyticsOrder = {
  id: string;
  status: string;
  created_at: string;
  confirmed_at: string | null;
};

export type DailyOrders = {
  date: string;
  label: string;
  count: number;
};

export type HourlyOrders = {
  hour: number;
  label: string;
  count: number;
};

export type AnalyticsSummary = {
  totalOrders: number;
  medianResponseMinutes: number | null;
  confirmedOrders: number;
  dailyOrders: DailyOrders[];
  hourlyOrders: HourlyOrders[];
};

function median(values: number[]): number | null {
  if (values.length === 0) return null;

  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  const result =
    sorted.length % 2 === 0
      ? (sorted[middle - 1] + sorted[middle]) / 2
      : sorted[middle];

  return Math.round(result * 10) / 10;
}

function dateKey(iso: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(iso));

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function hourOfDay(iso: string, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));

  return Number(parts.find((part) => part.type === "hour")?.value ?? 0);
}

export function buildAnalytics(
  orders: AnalyticsOrder[],
  startDate: string,
  endDate: string,
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
): AnalyticsSummary {
  const dailyCounts = new Map<string, number>();
  const hourlyCounts = Array.from({ length: 24 }, () => 0);

  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);

  for (
    const current = new Date(start);
    current <= end;
    current.setUTCDate(current.getUTCDate() + 1)
  ) {
    dailyCounts.set(current.toISOString().slice(0, 10), 0);
  }

  const filteredOrders = orders.filter((order) => {
    const key = dateKey(order.created_at, timeZone);
    return key >= startDate && key <= endDate;
  });

  const responseTimes = filteredOrders.flatMap((order) => {
    if (!order.confirmed_at) return [];

    const duration =
      (new Date(order.confirmed_at).getTime() -
        new Date(order.created_at).getTime()) /
      60_000;

    return Number.isFinite(duration) && duration >= 0 ? [duration] : [];
  });

  for (const order of filteredOrders) {
    const key = dateKey(order.created_at, timeZone);

    dailyCounts.set(key, (dailyCounts.get(key) ?? 0) + 1);

    const hour = hourOfDay(order.created_at, timeZone);
    hourlyCounts[hour] += 1;
  }

  const dailyOrders = Array.from(dailyCounts.entries()).map(
    ([date, count]) => ({
      date,
      label: new Date(`${date}T12:00:00Z`).toLocaleDateString("en-ZA", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }),
      count,
    }),
  );

  const hourlyOrders = hourlyCounts.map((count, hour) => ({
    hour,
    label: `${String(hour).padStart(2, "0")}:00`,
    count,
  }));

  return {
    totalOrders: filteredOrders.length,
    medianResponseMinutes: median(responseTimes),
    confirmedOrders: responseTimes.length,
    dailyOrders,
    hourlyOrders,
  };
}