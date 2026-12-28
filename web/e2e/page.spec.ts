import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("What should you patch first?");
  expect(problems).toEqual([]);
});

test("nothing is wider than the screen", async ({ page }) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test("no known accessibility problem", async ({ page }) => {
  await page.locator("summary").first().click();
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
});

test("the slider works with the keyboard and moves the line in the chart", async ({ page }) => {
  const slider = page.getByRole("slider", { name: /You can fix/ }), line = page.locator("figure").first().locator("line.cross");
  const before = await line.getAttribute("x1");
  await slider.focus();
  await page.keyboard.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", "40,000 vulnerabilities");
  expect(Number(await line.getAttribute("x1"))).toBeGreaterThan(Number(before));
});

test("pointing at the chart reads the value there", async ({ page }) => {
  const chart = page.locator("figure").first().locator("svg"), box = (await chart.boundingBox())!;
  await chart.scrollIntoViewIfNeeded();
  await chart.hover({ position: { x: box.width * 0.6, y: 100 } });
  await expect(page.locator(".budget output")).not.toHaveText("5,000");
});

test("a rule can be chosen and shows its result", async ({ page }) => {
  await page.getByRole("button", { name: "Likely to be attacked" }).click();
  await expect(page.locator(".outcome")).toContainText("4,174");
  await expect(page.locator(".outcome")).toContainText("21 of 69");
});
