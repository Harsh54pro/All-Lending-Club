import { expect, test, type Page } from "@playwright/test";
import { CHARTS } from "../src/data/charts";

const ROUTES = ["", "underwriting", "default-risk", "models", "risk-lab", "profit-lab", "evidence", "methodology"];

function watch(page: Page) {
  const errors: string[] = [];
  const foreign: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.hostname !== "localhost" && !u.protocol.startsWith("data")) foreign.push(r.url());
  });
  return { errors, foreign };
}

for (const r of ROUTES) {
  test(`route /${r} renders without errors or third-party requests`, async ({ page }) => {
    const w = watch(page);
    await page.goto(`#/${r}`);
    await expect(page.locator("h1").first()).toBeVisible();
    await page.waitForLoadState("networkidle");
    const text = await page.locator("main").innerText();
    expect(text).not.toMatch(/\bNaN\b|\bundefined\b|\[object Object\]/);
    expect(w.errors, w.errors.join("\n")).toEqual([]);
    expect(w.foreign, w.foreign.join("\n")).toEqual([]);
  });
}

test("every registered chart renders on its page", async ({ page }) => {
  const byRoute = new Map<string, string[]>();
  for (const c of CHARTS) byRoute.set(c.route, [...(byRoute.get(c.route) ?? []), c.id]);
  for (const [route, ids] of byRoute) {
    await page.goto(`#/${route}`);
    for (const id of ids) {
      const fig = page.locator(`[id="${id}"]`);
      await expect(fig, `${id} on ${route}`).toBeAttached();
    }
  }
});

test("risk lab deep link restores a computed scenario", async ({ page }) => {
  await page.goto("#/risk-lab?ret=0.5&model=hybrid_subgrade_lgb_cal");
  await expect(page.locator('[id="rq3-volume-frontier"] h2, [id="rq3-volume-frontier"] h3').first()).toContainText("50% retention");
  await expect(page.locator('[id="rq3-volume-frontier"]')).toContainText("Hybrid");
});

test("risk lab ignores unsupported URL values instead of interpolating", async ({ page }) => {
  await page.goto("#/risk-lab?ret=0.85");
  await expect(page.locator('[id="rq3-volume-frontier"]').first()).toContainText("80%");
});

test("paired mode shows the 80% swap arithmetic", async ({ page }) => {
  await page.goto("#/risk-lab?mode=paired");
  await expect(page.locator('[id="rq3-swaps"]')).toContainText("40,748");
  await expect(page.locator('[id="rq3-swaps"]')).toContainText("+567");
});

test("joint optimiser marks the best cell as a breach", async ({ page }) => {
  await page.goto("#/profit-lab?s=rq4-joint-optimizer");
  const fig = page.locator('[id="rq4-joint-optimizer"]');
  await expect(fig).toContainText("$14.97M");
  await expect(fig).toContainText("breach");
  await expect(fig).toContainText("$14.48M");
});

test("calculator handles a 0% rate and keeps inputs local", async ({ page }) => {
  const w = watch(page);
  await page.goto("#/profit-lab?s=rq4-single-loan-calculator");
  const fig = page.locator('[id="rq4-single-loan-calculator"]');
  await fig.getByLabel("Contract rate").fill("0");
  await expect(fig).toContainText("Monthly payment");
  await expect(fig).not.toContainText("NaN");
  expect(w.foreign).toEqual([]);
});

test("evidence drawer opens and closes with Escape", async ({ page }) => {
  await page.goto("#/risk-lab");
  await page.locator('[id="rq3-volume-frontier"]').getByRole("button", { name: /evidence/i }).first().click();
  const dlg = page.getByRole("dialog");
  await expect(dlg).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dlg).toBeHidden();
});

test("CSV download contains raw units", async ({ page }) => {
  await page.goto("#/risk-lab");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.locator('[id="rq3-volume-frontier"]').getByRole("button", { name: /csv/i }).first().click()]);
  const path = await dl.path();
  const fs = await import("node:fs");
  const csv = fs.readFileSync(path!, "utf8");
  const lines = csv.trim().split("\n");
  expect(lines[0]).toMatch(/\[(fraction|USD|count|pp)\]/);
  expect(lines.length).toBeGreaterThan(5);
});

test("stress changes the realised-breach indicator at a 10% appetite", async ({ page }) => {
  await page.goto("#/risk-lab?mode=appetite&app=0.1&stress=1&model=contract_lgb_cal");
  const fig = page.locator('[id="rq3-appetite"]');
  await expect(fig).toContainText("11.68%");
  await expect(fig).toContainText("✕ breach");
  await page.goto("#/risk-lab?mode=appetite&app=0.1&stress=1.2&model=contract_lgb_cal");
  await expect(fig).toContainText("9.76%");
  await expect(fig).toContainText("✓ within");
});

test("switching retention from 80% to 50% updates the ledger", async ({ page }) => {
  await page.goto("#/risk-lab");
  const fig = page.locator('[id="rq3-volume-frontier"]');
  await expect(fig.locator("h3")).toContainText("80% retention");
  await page.goto("#/risk-lab?ret=0.5");
  await expect(fig.locator("h3")).toContainText("50% retention");
});

test("funding at 7% leaves every policy below zero", async ({ page }) => {
  await page.goto("#/profit-lab?s=rq4-sensitivity");
  const fig = page.locator('[id="rq4-sensitivity"]');
  await fig.getByRole("button", { name: "Funding 7%" }).click();
  await expect(fig.getByRole("button", { name: "Funding 7%" })).toHaveAttribute("aria-pressed", "true");
  await expect(fig).toContainText("−$");
});

test("corrupt or missing data shows an error with retry, never zeros", async ({ page }) => {
  await page.route("**/data/rq1/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"broken' }));
  await page.goto("#/underwriting");
  await expect(page.getByRole("alert")).toContainText("not valid JSON");
  await page.route("**/data/rq4/**", (r) => r.fulfill({ status: 500, body: "nope" }));
  await page.goto("#/profit-lab");
  await expect(page.getByRole("alert")).toContainText("HTTP 500");
  await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
});

test("no horizontal page overflow at 360px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  for (const r of ROUTES) {
    await page.goto(`#/${r}`);
    await expect(page.locator("h1").first()).toBeVisible();
    await page.waitForLoadState("networkidle");
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over, `/${r}`).toBeLessThanOrEqual(1);
  }
});

test("keyboard users can reach the main content and see focus", async ({ page }) => {
  await page.goto("#/");
  await page.keyboard.press("Tab");
  const first = page.locator(":focus");
  await expect(first).toBeVisible();
  const outline = await first.evaluate((e) => getComputedStyle(e).outlineStyle + getComputedStyle(e).boxShadow);
  expect(outline).not.toBe("nonenone");
});
