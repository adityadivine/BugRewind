import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 810 },
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(15000);
  await page.goto("https://adityadivine.github.io/BugRewind/#/");
  async function shoot(name, target) {
    await target.waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    const box = await target.boundingBox();
    assert(box && box.y > 0 && box.y + box.height <= 810);
    await page.screenshot({ path: "public/" + name + ".png" });
    return box;
  }
  const enter = page.getByRole("button", { name: "Try interactive demo" });
  const landing = await shoot("landing", enter);
  await enter.click();
  const cell = page.locator('[aria-label*=" at v1.1:"]').first();
  const overview = await shoot("overview", cell);
  await cell.click();
  const inspector = page.locator('[aria-label="Evidence inspector"]');
  await inspector.getByText("ev-a2", { exact: true }).waitFor();
  const evidence = await shoot(
    "evidence",
    inspector.getByText("AssertionError: expired token accepted.", {
      exact: true,
    }),
  );
  const coords = { landing, overview, evidence };
  console.log(coords);
  await writeFile("src/targets.json", JSON.stringify(coords, null, 2) + "\n");
  for (const [name, label] of [
    ["lifecycle", "Lifecycle timeline"],
    ["debt", "Detection debt"],
    ["transplant", "Transplantation lab"],
    ["reports", "Reports and library"],
    ["matrix", "Detectability matrix"],
  ]) {
    const link = page.getByText(label, { exact: true }).first();
    await link.click();
    await shoot(name, link);
  }
} finally {
  await browser.close();
}
