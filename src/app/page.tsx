import Link from "next/link";
import { Card } from "@/components/ui";

const steps = [
  {
    title: "Guest scans",
    text: "Scan the QR code on the table. No app and no account. Browse the menu and order from your phone.",
  },
  {
    title: "Waiter confirms",
    text: "New orders appear on the waiter's floor view. Confirm, adjust or cancel before the kitchen sees it.",
  },
  {
    title: "Kitchen cooks",
    text: "Confirmed orders reach the kitchen display. Tap to start preparing, tap again when it is ready.",
  },
  {
    title: "Guest follows along",
    text: "Status updates live on the guest's phone. Call the waiter or ask for the bill with one tap.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-10 px-4 py-14 md:px-8 md:py-20">
      <header className="flex flex-col gap-5">
        <p className="font-display text-sm font-semibold tracking-wide text-terracotta">
          Tafole
        </p>
        <h1 className="font-display text-[26px] leading-8 font-bold md:text-[32px] md:leading-[38px]">
          Remove the waiting, not the waiter.
        </h1>
        <p className="max-w-prose text-base text-olive">
          Guests order and call for service from a QR code at the table. The
          kitchen sees orders live and the waiter stays in charge.
        </p>
        <div>
          <Link
            href="/login"
            className="inline-flex min-h-[52px] items-center justify-center rounded-control bg-forest px-6 font-display font-semibold text-porcelain transition hover:bg-forest-ink active:scale-[0.98]"
          >
            Staff sign in
          </Link>
        </div>
      </header>

      <section aria-labelledby="how-it-works" className="flex flex-col gap-4">
        <h2 id="how-it-works" className="font-display text-xl font-bold">
          How it works
        </h2>
        <ol className="grid gap-3 sm:grid-cols-2">
          {steps.map((step, index) => (
            <li key={step.title}>
              <Card className="flex h-full flex-col gap-2 p-4">
                <span className="font-display text-sm font-semibold text-terracotta tabular-nums">
                  Step {index + 1}
                </span>
                <h3 className="font-display text-lg font-semibold">
                  {step.title}
                </h3>
                <p className="text-sm text-olive">{step.text}</p>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="for-managers" className="flex flex-col gap-2">
        <h2 id="for-managers" className="font-display text-xl font-bold">
          For restaurant owners
        </h2>
        <p className="max-w-prose text-olive">
          Manage your menu, tables and printable QR codes, add your team, and
          see orders per day, busy hours and how quickly your staff respond.
        </p>
      </section>
    </main>
  );
}
