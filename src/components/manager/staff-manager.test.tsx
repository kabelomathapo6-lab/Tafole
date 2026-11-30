import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StaffManager } from "./staff-manager";
import type { StaffMember } from "@/lib/staff-admin-api";

vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({}) }));

const api = vi.hoisted(() => ({
  loadStaff: vi.fn(),
  changeRole: vi.fn(),
  inviteStaff: vi.fn(),
  removeStaff: vi.fn(),
}));
vi.mock("@/lib/staff-admin-api", () => api);

const me: StaffMember = {
  user_id: "me",
  full_name: "Demo Manager",
  role: "manager",
  email: "manager@tafole.test",
};
const waiter: StaffMember = {
  user_id: "w1",
  full_name: "Demo Waiter",
  role: "waiter",
  email: "waiter@tafole.test",
};
const kitchen: StaffMember = {
  user_id: "k1",
  full_name: "Demo Kitchen",
  role: "kitchen",
  email: null,
};

function loaded(staff: StaffMember[] = [kitchen, waiter, me]) {
  api.loadStaff.mockResolvedValue({ currentUserId: "me", staff });
}

async function openInvite(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: "Add staff" }));
  return screen.getByRole("dialog", { name: "Add staff" });
}

beforeEach(() => {
  vi.clearAllMocks();
  api.changeRole.mockResolvedValue(undefined);
  api.inviteStaff.mockResolvedValue(undefined);
  api.removeStaff.mockResolvedValue(undefined);
});

describe("StaffManager", () => {
  it("lists the team with managers first, and marks the signed-in manager", async () => {
    loaded();
    render(<StaffManager />);
    expect(screen.getByText("Loading your team…")).toBeInTheDocument();

    const items = await screen.findAllByRole("listitem");
    expect(items[0]).toHaveTextContent("Demo Manager");
    expect(items[0]).toHaveTextContent("You");
    expect(items[1]).toHaveTextContent("Demo Waiter");
    expect(items[2]).toHaveTextContent("No email on file");
    expect(screen.getByText("3 people on your team")).toBeInTheDocument();
  });

  it("does not let a manager change or remove their own account", async () => {
    loaded();
    render(<StaffManager />);
    expect(
      await screen.findByLabelText("Role for Demo Manager"),
    ).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Remove Demo Manager" }),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText("Role for Demo Waiter")).toBeEnabled();
  });

  it("shows a retryable error when the team cannot be loaded", async () => {
    api.loadStaff.mockRejectedValueOnce(
      new Error("Could not load staff: offline"),
    );
    loaded();
    const user = userEvent.setup();
    render(<StaffManager />);
    expect(await screen.findByRole("alert")).toHaveTextContent("offline");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Demo Waiter")).toBeInTheDocument();
  });

  it("changes someone's role", async () => {
    loaded();
    const user = userEvent.setup();
    render(<StaffManager />);
    await user.selectOptions(
      await screen.findByLabelText("Role for Demo Waiter"),
      "kitchen",
    );
    await waitFor(() =>
      expect(api.changeRole).toHaveBeenCalledWith({}, "w1", "kitchen"),
    );
    expect(screen.getByLabelText("Role for Demo Waiter")).toHaveValue(
      "kitchen",
    );
  });

  it("shows the database's message and keeps the old role when a change is refused", async () => {
    loaded();
    api.changeRole.mockRejectedValue(
      new Error("A restaurant needs at least one manager."),
    );
    const user = userEvent.setup();
    render(<StaffManager />);
    await user.selectOptions(
      await screen.findByLabelText("Role for Demo Waiter"),
      "manager",
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "at least one manager",
    );
    expect(screen.getByLabelText("Role for Demo Waiter")).toHaveValue("waiter");
  });

  it("checks the invite form before sending anything", async () => {
    loaded();
    const user = userEvent.setup();
    render(<StaffManager />);
    const dialog = await openInvite(user);

    await user.click(
      within(dialog).getByRole("button", { name: "Create account" }),
    );
    expect(within(dialog).getByText("Enter their name.")).toBeInTheDocument();
    expect(
      within(dialog).getByText("Enter a valid email address."),
    ).toBeInTheDocument();
    expect(api.inviteStaff).not.toHaveBeenCalled();
  });

  it("creates an account, shows the password once, and refreshes the list", async () => {
    loaded();
    const user = userEvent.setup();
    render(<StaffManager />);
    const dialog = await openInvite(user);

    await user.type(within(dialog).getByLabelText("Full name"), "Thandi Nkosi");
    await user.type(
      within(dialog).getByLabelText("Email"),
      "Thandi@Example.com",
    );
    await user.selectOptions(within(dialog).getByLabelText("Role"), "kitchen");
    const password = (
      within(dialog).getByLabelText("Temporary password") as HTMLInputElement
    ).value;
    expect(password).toHaveLength(12);
    await user.click(
      within(dialog).getByRole("button", { name: "Create account" }),
    );

    await waitFor(() => expect(api.inviteStaff).toHaveBeenCalledTimes(1));
    expect(api.inviteStaff).toHaveBeenCalledWith({
      email: "thandi@example.com",
      full_name: "Thandi Nkosi",
      role: "kitchen",
      password,
    });

    const done = await screen.findByRole("dialog", { name: "Account created" });
    expect(within(done).getByText(password)).toBeInTheDocument();
    expect(within(done).getByText("thandi@example.com")).toBeInTheDocument();
    expect(api.loadStaff).toHaveBeenCalledTimes(2);

    await user.click(within(done).getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText(password)).not.toBeInTheDocument();
  });

  it("can copy the new account's details", async () => {
    loaded();
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    render(<StaffManager />);
    const dialog = await openInvite(user);
    await user.type(within(dialog).getByLabelText("Full name"), "Thandi");
    await user.type(
      within(dialog).getByLabelText("Email"),
      "thandi@example.com",
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Create account" }),
    );

    const done = await screen.findByRole("dialog", { name: "Account created" });
    await user.click(
      within(done).getByRole("button", { name: "Copy details" }),
    );
    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining("Email: thandi@example.com"),
    );
    expect(
      await within(done).findByRole("button", { name: "Copied" }),
    ).toBeInTheDocument();
  });

  it("generates a different password on request", async () => {
    loaded();
    const user = userEvent.setup();
    render(<StaffManager />);
    const dialog = await openInvite(user);
    const field = within(dialog).getByLabelText(
      "Temporary password",
    ) as HTMLInputElement;
    const first = field.value;
    await user.click(
      within(dialog).getByRole("button", { name: "Generate another" }),
    );
    expect(field.value).not.toBe(first);
  });

  it("shows the server's message when the email is already registered", async () => {
    loaded();
    api.inviteStaff.mockRejectedValue(
      new Error("An account with that email already exists."),
    );
    const user = userEvent.setup();
    render(<StaffManager />);
    const dialog = await openInvite(user);
    await user.type(within(dialog).getByLabelText("Full name"), "Thandi");
    await user.type(
      within(dialog).getByLabelText("Email"),
      "waiter@tafole.test",
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Create account" }),
    );
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "already exists",
    );
    expect(
      screen.queryByRole("dialog", { name: "Account created" }),
    ).not.toBeInTheDocument();
  });

  it("removes someone only after confirmation", async () => {
    loaded();
    const user = userEvent.setup();
    render(<StaffManager />);

    await user.click(
      await screen.findByRole("button", { name: "Remove Demo Waiter" }),
    );
    expect(api.removeStaff).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Yes, remove" }));

    await waitFor(() => expect(api.removeStaff).toHaveBeenCalledWith("w1"));
    await waitFor(() =>
      expect(screen.queryByText("Demo Waiter")).not.toBeInTheDocument(),
    );
  });

  it("keeps someone on the team if removing them fails", async () => {
    loaded();
    api.removeStaff.mockRejectedValue(
      new Error("A restaurant needs at least one manager."),
    );
    const user = userEvent.setup();
    render(<StaffManager />);
    await user.click(
      await screen.findByRole("button", { name: "Remove Demo Waiter" }),
    );
    await user.click(screen.getByRole("button", { name: "Yes, remove" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "at least one manager",
    );
    expect(screen.getByText("Demo Waiter")).toBeInTheDocument();
  });
});
