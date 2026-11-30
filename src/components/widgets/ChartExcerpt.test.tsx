// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { ChartExcerpt } from "./ChartExcerpt";
import { EXCERPT_PARTS } from "../../visuals/chartExcerpt";

afterEach(cleanup);

const chip = (name: string, pressed?: boolean) =>
  within(screen.getByRole("list", { name: "Parts of the chart" })).getByRole(
    "button",
    { name, pressed },
  );

describe("ChartExcerpt (#423)", () => {
  it("explains a part when its chip is pressed, and counts what has been seen", async () => {
    const u = userEvent.setup();
    render(<ChartExcerpt />);
    expect(screen.getByText("Seen 0 of 8")).toBeTruthy();
    await u.click(chip("Compass rose", false));
    expect(screen.getByText(/The outer ring is in degrees true/)).toBeTruthy();
    expect(chip("Compass rose", true)).toBeTruthy();
    expect(screen.getByText("Seen 1 of 8")).toBeTruthy();
  });

  it("opens the same explanation from the dot on the chart, by keyboard", () => {
    render(<ChartExcerpt />);
    const spots = screen.getAllByRole("button", { name: "Chart datum" });
    const dot = spots.find((el) => el.tagName.toLowerCase() === "g")!;
    fireEvent.keyDown(dot, { key: "Enter" });
    expect(
      screen.getByText(/a low water level that the water seldom falls below/),
    ).toBeTruthy();
  });

  it("steps with Next and Previous, wrapping round", async () => {
    const u = userEvent.setup();
    render(<ChartExcerpt />);
    await u.click(screen.getByRole("button", { name: "Next" }));
    expect(
      screen.getByText(/Chart name and number, scale, projection/),
    ).toBeTruthy();
    await u.click(screen.getByRole("button", { name: "Previous" }));
    expect(screen.getByText(/most recent charts for the area/)).toBeTruthy();
    expect(screen.getByText("Seen 2 of 8")).toBeTruthy();
  });

  it("has a dot and a chip for every part", () => {
    render(<ChartExcerpt />);
    for (const p of EXCERPT_PARTS)
      expect(screen.getAllByRole("button", { name: p.name })).toHaveLength(2);
  });

  it("has no axe violations", async () => {
    const u = userEvent.setup();
    const { container } = render(<ChartExcerpt />);
    const run = async () => {
      const r = await axe.run(container, {
        rules: { "color-contrast": { enabled: false } },
      });
      return r.violations.map(
        (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
      );
    };
    expect(await run()).toEqual([]);
    await u.click(chip("Soundings and units"));
    expect(await run()).toEqual([]);
  });
});
