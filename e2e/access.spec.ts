import { expect, test } from "@playwright/test";
import { newSession, signIn } from "./helpers";

test.describe("signed-out visitors", () => {
  for (const path of ["/manager", "/manager/menu", "/waiter", "/kitchen"]) {
    test(`${path} sends them to the login page`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login$/);
      await expect(
        page.getByRole("heading", { name: "Staff sign in" }),
      ).toBeVisible();
    });
  }

  test("the login page rejects a wrong password with a clear message", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("waiter@tafole.test");
    await page.getByLabel("Password").fill("definitely-not-the-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    // Next.js keeps its own empty role="alert" on every page, so pick the one with the message.
    await expect(
      page.getByRole("alert").filter({ hasText: "Wrong email or password." }),
    ).toBeVisible();
  });

  test("the landing page explains the product and leads to staff sign-in", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { level: 1, name: /remove the waiting/i }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Staff sign in" }).click();
    await expect(page).toHaveURL(/\/login$/);
  });
});

test.describe("QR codes that do not work", () => {
  for (const path of [
    "/t/not-a-code",
    "/t/00000000-0000-4000-8000-000000000000",
  ]) {
    test(`${path} shows a helpful message`, async ({ page }) => {
      await page.goto(path);
      await expect(
        page.getByRole("heading", { name: /isn.t working/ }),
      ).toBeVisible();
    });
  }
});

test.describe("each role stays in its own area", () => {
  test("a waiter cannot open the manager or kitchen screens", async ({
    browser,
  }) => {
    const page = await newSession(browser);
    await signIn(page, "waiter");
    await page.goto("/manager/menu");
    await expect(page).toHaveURL(/\/waiter$/);
    await page.goto("/kitchen");
    await expect(page).toHaveURL(/\/waiter$/);
    await page.context().close();
  });

  test("kitchen staff cannot open the waiter or manager screens", async ({
    browser,
  }) => {
    const page = await newSession(browser);
    await signIn(page, "kitchen");
    await page.goto("/waiter");
    await expect(page).toHaveURL(/\/kitchen$/);
    await page.goto("/manager");
    await expect(page).toHaveURL(/\/kitchen$/);
    await page.context().close();
  });

  test("a manager can open every area, and signing in again skips the login page", async ({
    browser,
  }) => {
    const page = await newSession(browser);
    await signIn(page, "manager");
    for (const path of ["/waiter", "/kitchen", "/manager/staff"]) {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`${path}$`));
    }
    await page.goto("/login");
    await expect(page).toHaveURL(/\/manager/);
    await page.context().close();
  });
});
