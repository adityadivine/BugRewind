import { createServer } from "vite";
import { chromium } from "playwright";
const server = await createServer({
  root: "../apps/web",
  server: { host: "127.0.0.1", port: 5189 },
});
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 810 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(10000);
  await page.goto(server.resolvedUrls.local[0]);
  await page.getByText("Open workspace", { exact: true }).first().click();
  await page.getByText("Detectability matrix", { exact: true }).first().click();
  const cell = page.locator('[aria-label*=" at v1.3:"]').first();
  await cell.scrollIntoViewIfNeeded();
  for (const [name, selector] of [
    ["matrix", null],
    ["evidence", cell],
    ["lifecycle", "Lifecycle timeline"],
    ["debt", "Detection debt"],
    ["transplant", "Transplantation lab"],
    ["reports", "Reports and library"],
  ]) {
    if (selector)
      await (
        typeof selector === "string"
          ? page.getByText(selector, { exact: true }).first()
          : selector
      ).click();
    await page.waitForTimeout(220);
    await page.screenshot({ path: "public/" + name + ".png" });
  }
} finally {
  await browser.close();
  await server.close();
}
