"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { buildAnalytics } from "@/lib/analytics";
import {
  loadAnalyticsOrders,
  loadAnalyticsRequests,
} from "@/lib/analytics-api";

type DateRange = "7" | "30";

type LoadState = "loading" | "ready" | "error";

function getDateRange(days: number) {
  const end = new Date();
  const start = new Date(end);

  start.setDate(start.getDate() - (days - 1));

  const format = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  return {
    startDate: format(start),
    endDate: format(end),
  };
}

function formatMinutes(minutes: number | null) {
  if (minutes === null) return "—";

  if (minutes < 1) {
    return `${Math.round(minutes * 60)} sec`;
  }

  return `${minutes.toFixed(1)} min`;
}

function formatDateRange(start: string, end: string) {
  const options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
  };

  const startLabel = new Date(`${start}T12:00:00`).toLocaleDateString(
    undefined,
    options,
  );

  const endLabel = new Date(`${end}T12:00:00`).toLocaleDateString(
    undefined,
    options,
  );

  return `${startLabel} – ${endLabel}`;
}

export function AnalyticsDashboard() {
  const [range, setRange] = useState<DateRange>("7");
  const [status, setStatus] = useState<LoadState>("loading");
  const [error, setError] = useState("");
  const [summary, setSummary] = useState<ReturnType<
    typeof buildAnalytics
  > | null>(null);

  const supabase = useRef<SupabaseClient | null>(null);

  const [dates, setDates] = useState<{
    startDate: string;
    endDate: string;
  } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDates(getDateRange(7));
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const loadData = useCallback(async () => {
    if (!dates) return;
    try {
      if (!supabase.current) {
        supabase.current = createClient();
      }

      const [orders, requests] = await Promise.all([
        loadAnalyticsOrders(supabase.current, dates.startDate, dates.endDate),
        loadAnalyticsRequests(supabase.current, dates.startDate, dates.endDate),
      ]);

      setSummary(
        buildAnalytics(
          orders,
          dates.startDate,
          dates.endDate,
          Intl.DateTimeFormat().resolvedOptions().timeZone,
          requests,
        ),
      );

      setStatus("ready");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading analytics.",
      );
      setStatus("error");
    }
  }, [dates]);

  useEffect(() => {
    if (dates) {
      void loadData();
    }
  }, [dates, loadData]);

  const maxDailyOrders = Math.max(
    1,
    ...(summary?.dailyOrders.map((day) => day.count) ?? []),
  );

  const maxHourlyOrders = Math.max(
    1,
    ...(summary?.hourlyOrders.map((hour) => hour.count) ?? []),
  );

  const busiestHour = summary?.hourlyOrders.reduce(
    (best, current) => (current.count > best.count ? current : best),
    { hour: 0, label: "00:00", count: 0 },
  );

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-[26px] leading-8 font-bold">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-olive">
            Understand your restaurant&apos;s performance.
          </p>
        </div>

        <div className="flex gap-2">
          {(["7", "30"] as const).map((days) => (
            <Button
              key={days}
              variant={range === days ? "primary" : "secondary"}
              size="md"
              pill
              aria-pressed={range === days}
              onClick={() => {
                setStatus("loading");
                setError("");
                setRange(days);
                setDates(getDateRange(Number(days)));
              }}
            >
              {days} days
            </Button>
          ))}
        </div>
      </div>

      {dates && (
        <p className="text-sm text-olive">
          Showing {formatDateRange(dates.startDate, dates.endDate)}
        </p>
      )}

      {status === "loading" && (
        <Card className="p-8 text-center" aria-live="polite">
          <p className="text-olive">Loading restaurant analytics...</p>
        </Card>
      )}

      {status === "error" && (
        <Card className="flex flex-col items-start gap-4 p-6">
          <div>
            <h2 className="font-display font-bold">Unable to load analytics</h2>
            <p className="mt-1 text-sm text-olive">{error}</p>
          </div>

          <Button
            onClick={() => {
              setStatus("loading");
              setError("");
              void loadData();
            }}
          >
            Try again
          </Button>
        </Card>
      )}

      {status === "ready" && summary && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Card className="p-5">
              <p className="text-sm text-olive">Total orders</p>
              <p className="mt-3 font-display text-3xl font-bold">
                {summary.totalOrders}
              </p>
              <p className="mt-2 text-xs text-olive">Orders received</p>
            </Card>

            <Card className="p-5">
              <p className="text-sm text-olive">Median time to confirm</p>
              <p className="mt-3 font-display text-3xl font-bold">
                {formatMinutes(summary.medianResponseMinutes)}
              </p>
              <p className="mt-2 text-xs text-olive">
                Time from placement to confirmation
              </p>
            </Card>

            <Card className="p-5 sm:col-span-2 xl:col-span-1">
              <p className="text-sm text-olive">Confirmed orders</p>
              <p className="mt-3 font-display text-3xl font-bold">
                {summary.confirmedOrders}
              </p>
              <p className="mt-2 text-xs text-olive">
                Orders with a recorded confirmation time
              </p>
            </Card>

            <Card className="p-5">
              <p className="text-sm text-olive">Median waiter response</p>
              <p className="mt-3 font-display text-3xl font-bold">
                {formatMinutes(summary.medianRequestResponseMinutes)}
              </p>
              <p className="mt-2 text-xs text-olive">
                From a guest calling or asking for the bill to a waiter
                answering ({summary.answeredRequests} of {summary.totalRequests}{" "}
                requests answered)
              </p>
            </Card>

            <Card className="p-5">
              <p className="text-sm text-olive">Median kitchen prep time</p>
              <p className="mt-3 font-display text-3xl font-bold">
                {formatMinutes(summary.medianPrepMinutes)}
              </p>
              <p className="mt-2 text-xs text-olive">
                From the waiter confirming to the kitchen marking ready (
                {summary.preppedOrders} orders)
              </p>
            </Card>
          </div>

          {summary.totalOrders === 0 ? (
            <Card className="p-8 text-center">
              <h2 className="font-display text-lg font-bold">No orders yet</h2>
              <p className="mt-2 text-sm text-olive">
                Orders will appear here once guests start placing them.
              </p>
            </Card>
          ) : (
            <>
              <Card className="p-5 sm:p-6">
                <div className="mb-6">
                  <h2 className="font-display text-lg font-bold">
                    Orders per day
                  </h2>
                  <p className="mt-1 text-sm text-olive">
                    Daily order volume during the selected period.
                  </p>
                </div>

                <div
                  className="flex h-52 items-end gap-2 sm:gap-4"
                  role="img"
                  aria-label="Daily orders chart"
                >
                  {summary.dailyOrders.map((day) => (
                    <div
                      key={day.date}
                      className="flex min-w-0 flex-1 flex-col items-center gap-2"
                    >
                      <span className="text-xs font-semibold">{day.count}</span>

                      <div className="flex h-36 w-full items-end">
                        <div
                          className="w-full rounded-t-md bg-forest transition-all"
                          style={{
                            height: `${Math.max(
                              day.count > 0 ? 5 : 0,
                              (day.count / maxDailyOrders) * 100,
                            )}%`,
                          }}
                        />
                      </div>

                      <span className="text-[11px] text-olive">
                        {day.label}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-5 sm:p-6">
                <div className="mb-6">
                  <h2 className="font-display text-lg font-bold">
                    Orders by hour
                  </h2>
                  <p className="mt-1 text-sm text-olive">
                    Identify the busiest times of day.
                  </p>
                </div>

                <div
                  className="grid grid-cols-4 gap-3 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12"
                  role="img"
                  aria-label="Hourly orders chart"
                >
                  {summary.hourlyOrders.map((hour) => (
                    <div
                      key={hour.hour}
                      className="flex flex-col items-center gap-2 rounded-control bg-oat p-2"
                    >
                      <span className="text-sm font-semibold">
                        {hour.count}
                      </span>

                      <div className="h-2 w-full overflow-hidden rounded-full bg-line">
                        <div
                          className="h-full rounded-full bg-terracotta"
                          style={{
                            width: `${(hour.count / maxHourlyOrders) * 100}%`,
                          }}
                        />
                      </div>

                      <span className="text-xs text-olive">{hour.label}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-6 rounded-control bg-oat p-4">
                  <p className="text-sm text-olive">Busiest hour</p>
                  <p className="mt-1 font-display text-xl font-bold">
                    {busiestHour && busiestHour.count > 0
                      ? `${busiestHour.label} (${busiestHour.count} orders)`
                      : "Not enough data"}
                  </p>
                </div>
              </Card>
            </>
          )}
        </>
      )}
    </section>
  );
}
