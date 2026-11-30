import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Drawer } from "./drawer";

function DrawerHarness() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open cart
      </button>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Your cart"
      >
        <p>Cart contents</p>
        <button type="button">Place order</button>
      </Drawer>
    </>
  );
}

describe("Drawer", () => {
  it("opens as a modal dialog with an accessible heading", async () => {
    const user = userEvent.setup();

    render(<DrawerHarness />);

    await user.click(screen.getByRole("button", { name: "Open cart" }));

    const dialog = screen.getByRole("dialog", { name: "Your cart" });
    const heading = screen.getByRole("heading", { name: "Your cart" });

    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute("aria-labelledby", heading.id);
    expect(dialog).toHaveAttribute("open");
  });

  it("closes when the backdrop is clicked", async () => {
    const user = userEvent.setup();

    render(<DrawerHarness />);

    await user.click(screen.getByRole("button", { name: "Open cart" }));

    const dialog = screen.getByRole("dialog");

    vi.spyOn(dialog, "getBoundingClientRect").mockReturnValue({
      left: 500,
      right: 920,
      top: 0,
      bottom: 800,
      width: 420,
      height: 800,
      x: 500,
      y: 0,
      toJSON: () => ({}),
    });

    fireEvent.click(dialog, { clientX: 200, clientY: 400 });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("stays open when empty space inside the drawer is clicked", async () => {
    const user = userEvent.setup();

    render(<DrawerHarness />);

    await user.click(screen.getByRole("button", { name: "Open cart" }));

    const dialog = screen.getByRole("dialog");

    vi.spyOn(dialog, "getBoundingClientRect").mockReturnValue({
      left: 500,
      right: 920,
      top: 0,
      bottom: 800,
      width: 420,
      height: 800,
      x: 500,
      y: 0,
      toJSON: () => ({}),
    });

    fireEvent.click(dialog, { clientX: 700, clientY: 400 });

    expect(
      screen.getByRole("dialog", { name: "Your cart" }),
    ).toBeInTheDocument();
  });

  it("stays open when content inside the drawer is clicked", async () => {
    const user = userEvent.setup();

    render(<DrawerHarness />);

    await user.click(screen.getByRole("button", { name: "Open cart" }));
    await user.click(screen.getByText("Cart contents"));

    expect(
      screen.getByRole("dialog", { name: "Your cart" }),
    ).toBeInTheDocument();
  });

  it("closes when the close button is clicked", async () => {
    const user = userEvent.setup();

    render(<DrawerHarness />);

    await user.click(screen.getByRole("button", { name: "Open cart" }));

    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes when the dialog receives an Escape cancellation", async () => {
    const user = userEvent.setup();

    render(<DrawerHarness />);

    await user.click(screen.getByRole("button", { name: "Open cart" }));

    const dialog = screen.getByRole("dialog");

    fireEvent(dialog, new Event("cancel", { cancelable: true }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does not call onClose again when the parent closes the dialog", () => {
    const onClose = vi.fn();

    const { rerender } = render(
      <Drawer open onClose={onClose} title="Test drawer">
        <p>Contents</p>
      </Drawer>,
    );

    rerender(
      <Drawer open={false} onClose={onClose} title="Test drawer">
        <p>Contents</p>
      </Drawer>,
    );

    expect(onClose).not.toHaveBeenCalled();
  });
});