import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import Home from "./page";

describe("Home", () => {
  it("states what Tafole does and gives staff a way in", () => {
    render(<Home />);
    expect(
      screen.getByRole("heading", { level: 1, name: /remove the waiting/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Staff sign in" })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("explains the four steps of an order in sequence", () => {
    render(<Home />);
    const steps = within(
      screen.getByRole("region", { name: "How it works" }),
    ).getAllByRole("listitem");
    expect(steps).toHaveLength(4);
    expect(steps[0]).toHaveTextContent("Guest scans");
    expect(steps[3]).toHaveTextContent("Guest follows along");
  });
});
