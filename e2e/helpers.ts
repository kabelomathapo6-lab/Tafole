import { expect, type Browser, type Page } from "@playwright/test";

export const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const PASSWORD = process.env.E2E_PASSWORD ?? "";

export const ACCOUNTS = {
  manager: { email: "manager@tafole.test", home: /\/manager(\/|$)/ },
  waiter: { email: "waiter@tafole.test", home: /\/waiter$/ },
  kitchen: { email: "kitchen@tafole.test", home: /\/kitchen$/ },
} as const;

/** The demo logins share one password. `npm run e2e:local` sets it up for you. */
export function requirePassword() {
  if (!PASSWORD) {
    throw new Error(
      "Set E2E_PASSWORD to the password of the demo logins, or run `npm run e2e:local`.",
    );
  }
}

export async function signIn(page: Page, role: keyof typeof ACCOUNTS) {
  requirePassword();
  await page.goto("/login");
  await page.getByLabel("Email").fill(ACCOUNTS[role].email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(ACCOUNTS[role].home);
}

/** A page in its own browser session, so a guest and a waiter never share cookies. */
export async function newSession(
  browser: Browser,
  viewport = { width: 1280, height: 800 },
) {
  const context = await browser.newContext({ baseURL: BASE_URL, viewport });
  return context.newPage();
}

/** A phone-sized session for the guest. */
export const phone = { width: 390, height: 844 };
