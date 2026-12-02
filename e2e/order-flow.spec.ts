import { expect, test, type Page } from "@playwright/test";
import { newSession, phone, signIn } from "./helpers";

// One table is created for the whole run and deleted at the end, so the test never depends on
// (or leaves behind) demo data. Tests run in order and share it.
test.describe.configure({ mode: "serial" });

test.describe("a table orders, the waiter and kitchen handle it, the guest follows along", () => {
  const label = `E2E ${Date.now()}`;
  let guestUrl = "";
  let manager: Page;
  let waiter: Page;
  let kitchen: Page;
  let guest: Page;
  const browserErrors: string[] = [];

  test.beforeAll(async ({ browser }) => {
    manager = await newSession(browser);
    waiter = await newSession(browser);
    kitchen = await newSession(browser);
    guest = await newSession(browser, phone);
    guest.on("pageerror", (error) =>
      browserErrors.push(`page error: ${error.message}`),
    );
    guest.on("console", (message) => {
      if (message.type() === "error")
        browserErrors.push(`console: ${message.text()}`);
    });
    guest.on("response", (response) => {
      if (response.status() >= 400)
        browserErrors.push(`${response.status()} ${response.url()}`);
    });
    await Promise.all([
      signIn(manager, "manager"),
      signIn(waiter, "waiter"),
      signIn(kitchen, "kitchen"),
    ]);

    // The manager adds a table and reads the address its QR code points to.
    await manager.goto("/manager/tables");
    await manager.getByRole("button", { name: "Add table" }).click();
    const form = manager.getByRole("dialog", { name: "Add table" });
    await form.getByLabel("Name").fill(label);
    await form.getByLabel("Area").fill("E2E");
    await form.getByRole("button", { name: "Add table" }).click();

    await manager.getByRole("button", { name: `Open ${label}` }).click();
    const drawer = manager.getByRole("dialog", { name: label });
    const address = await drawer.getByText(/\/t\/[0-9a-f-]{36}$/).textContent();
    guestUrl = (address ?? "").trim();
    expect(guestUrl).toMatch(/\/t\/[0-9a-f-]{36}$/);
    await manager.keyboard.press("Escape");
  });

  test.afterAll(async () => {
    // Deleting the table also removes the orders and requests made during the run.
    await manager.goto("/manager/tables");
    await manager.getByRole("button", { name: `Open ${label}` }).click();
    const drawer = manager.getByRole("dialog", { name: label });
    await drawer.getByRole("button", { name: "Delete table" }).click();
    await drawer.getByRole("button", { name: "Yes, delete" }).click();
    await expect(
      manager.getByRole("button", { name: `Open ${label}` }),
    ).toHaveCount(0);
    await Promise.all(
      [manager, waiter, kitchen, guest].map((page) => page.context().close()),
    );
  });

  test("a guest scans the QR code and places an order", async () => {
    await guest.goto(guestUrl);
    await expect(guest.getByText(label, { exact: true })).toBeVisible();

    await guest.getByRole("button", { name: "Add Beef burger" }).click();
    await guest.getByRole("button", { name: /View order/ }).click();
    const sheet = guest.getByRole("dialog", { name: "Your order" });
    await sheet.getByLabel("Note for Beef burger").fill("no onions");
    await sheet.getByLabel("Allergies or other notes").fill("E2E test order");
    await sheet.getByRole("button", { name: "Place order" }).click();

    // Say WHY if the confirmation does not show up (a rejected order, a page error).
    const confirmation = guest
      .getByRole("status")
      .filter({ hasText: "Order sent!" });
    const rejection = sheet.getByRole("alert");
    try {
      await expect(confirmation.or(rejection)).toBeVisible();
    } catch (error) {
      throw new Error(
        `No order confirmation appeared.\nBrowser errors: ${browserErrors.join(" | ") || "none"}\n${String(error)}`,
      );
    }
    if (await rejection.isVisible()) {
      throw new Error(`The order was rejected: ${await rejection.innerText()}`);
    }
    await expect(confirmation).toBeVisible();
    await expect(
      guest.getByText("Order sent. Your waiter will confirm it shortly."),
    ).toBeVisible();
  });

  test("the waiter sees the new order and confirms it", async () => {
    await waiter.goto("/waiter");
    const tile = waiter.getByRole("button", { name: `${label}, New order` });
    await expect(tile).toBeVisible();
    await tile.click();

    const drawer = waiter.getByRole("dialog", { name: label });
    await expect(drawer.getByText("E2E test order")).toBeVisible();
    await expect(drawer.getByText("no onions")).toBeVisible();
    await drawer
      .getByRole("button", { name: "Confirm and send to kitchen" })
      .click();

    await expect(
      waiter.getByRole("button", { name: `${label}, In kitchen` }),
    ).toBeVisible();
    await waiter.keyboard.press("Escape");
    await expect(
      guest.getByText("Confirmed and sent to the kitchen."),
    ).toBeVisible();
  });

  test("the kitchen prepares it and marks it ready", async () => {
    await kitchen.goto("/kitchen");
    const ticket = kitchen.getByRole("group", { name: `Order for ${label}` });
    await expect(ticket).toBeVisible();
    await expect(ticket).toContainText("E2E test order");

    await ticket.getByRole("button", { name: "Start preparing" }).click();
    await expect(
      ticket.getByRole("button", { name: "Mark ready" }),
    ).toBeVisible();
    await expect(
      guest.getByText("The kitchen is preparing your order."),
    ).toBeVisible();

    await ticket.getByRole("button", { name: "Mark ready" }).click();
    await expect(ticket.getByText(/Waiting for the waiter/)).toBeVisible();
    await expect(
      guest.getByText("Ready! Your waiter is bringing it over."),
    ).toBeVisible();
  });

  test("the waiter serves it and the order is complete", async () => {
    const tile = waiter.getByRole("button", {
      name: `${label}, Ready to serve`,
    });
    await expect(tile).toBeVisible();
    await tile.click();
    await waiter
      .getByRole("dialog", { name: label })
      .getByRole("button", { name: "Mark served" })
      .click();

    await expect(guest.getByText("Served. Enjoy your meal!")).toBeVisible();
    await waiter.keyboard.press("Escape");
    await expect(
      waiter.getByRole("button", { name: `${label}, Empty` }),
    ).toBeVisible();
  });

  test("the guest calls the waiter, who answers", async () => {
    await guest.getByRole("button", { name: "Call waiter" }).click();
    await expect(
      guest.getByText("Your waiter has been notified."),
    ).toBeVisible();

    await expect(
      waiter.getByRole("button", { name: `${label}, Needs waiter` }),
    ).toBeVisible();
    await expect(
      waiter.getByRole("region", { name: "Requests" }),
    ).toContainText(`${label}: Call waiter`);

    await waiter.getByRole("button", { name: `On my way to ${label}` }).click();
    await expect(guest.getByText("Your waiter is on the way.")).toBeVisible();

    await waiter
      .getByRole("button", { name: `Done with ${label} waiter` })
      .click();
    await expect(
      guest.getByRole("button", { name: "Call waiter" }),
    ).toBeEnabled();
  });

  test("the guest asks for the bill, and the waiter clears it", async () => {
    await guest.getByRole("button", { name: "Request bill" }).click();
    await expect(
      guest.getByText("Bill requested. Your waiter will bring it."),
    ).toBeVisible();
    await expect(
      waiter.getByRole("button", { name: `${label}, Bill requested` }),
    ).toBeVisible();

    await waiter
      .getByRole("button", { name: `Done with ${label} bill` })
      .click();
    await expect(
      guest.getByRole("button", { name: "Request bill" }),
    ).toBeEnabled();
  });
});
