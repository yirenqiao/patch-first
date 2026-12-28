import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "./App";
import { chance, nearest } from "./format";
import { findRule, published, results } from "./results";

const region = (name: string) => within(screen.getByRole("region", { name }));

test("the headline says what the data says", () => {
  render(<App />);
  const i = results.points.indexOf(5000);
  expect(screen.getByText(`${Math.round(results.orders.epss[i]!)} instead of ${Math.round(results.orders.cvss[i]!)}`)).toBeInTheDocument();
});

test("the slider changes the number of fixes and all three results", () => {
  render(<App />);
  const slider = screen.getByRole("slider", { name: /You can fix/ }), last = results.points.length - 1;
  fireEvent.change(slider, { target: { value: "40000" } });
  expect(slider).toHaveAttribute("aria-valuetext", "40,000 vulnerabilities");
  expect(screen.getByText(String(Math.round(results.orders.epss[last]!)), { selector: "dd b" })).toBeInTheDocument();
});

test("a rule shows its work and its hits", async () => {
  render(<App />);
  const box = region("Try your own rule");
  await userEvent.click(box.getByRole("button", { name: "Likely to be attacked" }));
  const rule = findRule(0, 0.1);
  expect(box.getByText(rule.fix.toLocaleString("en-GB"))).toBeInTheDocument();
  expect(box.getByText(`${rule.caught} of ${results.attacked}`)).toBeInTheDocument();
  expect(box.getByRole("button", { name: "Likely to be attacked" })).toHaveAttribute("aria-pressed", "true");
  fireEvent.change(box.getByRole("slider", { name: /Severity/ }), { target: { value: "8" } });
  expect(box.getByRole("button", { name: "Likely to be attacked" })).toHaveAttribute("aria-pressed", "false");
});

test("the parts of a bar can be read with the keyboard", async () => {
  render(<App />);
  screen.getByRole("button", { name: /^2024, within a week/ }).focus();
  expect(await screen.findByText(/attacked vulnerabilities from 2024: within a week/)).toBeInTheDocument();
});

test("every chart has its numbers as a table", () => {
  render(<App />);
  expect(screen.getAllByRole("figure")).toHaveLength(3);
  expect(screen.getAllByText("Show the numbers")).toHaveLength(3);
});

test("the results fit together", () => {
  const { orders, points, open, attacked, speed, growth } = results;
  for (const values of Object.values(orders)) {
    expect(values).toHaveLength(points.length);
    values.forEach((v, i) => expect(v).toBeGreaterThanOrEqual(values[i - 1] ?? 0));
  }
  expect(findRule(0, 0)).toEqual({ cvss: 0, epss: 0, fix: open, caught: attacked });
  for (const s of speed) expect(s.bins.reduce((a, b) => a + b, 0)).toBe(growth.filter((g) => g.month.startsWith(s.year)).reduce((a, g) => a + g.attacked, 0));
  expect(published("2026")).toBeGreaterThan(published("2025"));
});

test("small helpers", () => {
  expect(nearest([0, 10, 20], 14)).toBe(1);
  expect(nearest([0, 10, 20], -5)).toBe(0);
  expect([chance(0.1), chance(0.001), chance(0.002)]).toEqual(["10%", "0.1%", "0.2%"]);
});
