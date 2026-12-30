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
  await page.goto(
    process.env.PROMO_URL || "https://adityadivine.github.io/BugRewind/#/",
  );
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
  for (const [name, label] of [
    ["lifecycle", "Lifecycle timeline"],
    ["debt", "Detection debt"],
    ["transplant", "Transplantation lab"],
    ["reports", "Reports and library"],
    ["matrix", "Detectability matrix"],
  ]) {
    const link = page.getByText(label, { exact: true }).first();
    await link.click();
    if (name === "lifecycle") {
      const observed = page
        .getByText("OBSERVED_DETECTABILITY", { exact: true })
        .first();
      await observed.click();
      coords.lifecycle = await shoot(
        name,
        page.getByText("2026-01-15", { exact: true }).first(),
      );
      coords.reported = await page
        .getByText("2026-06-20", { exact: true })
        .first()
        .boundingBox();
      continue;
    }
    if (name === "reports") {
      coords.reports = await shoot(
        name,
        page.getByRole("button", { name: "Export Markdown" }),
      );
      continue;
    }
    await shoot(name, link);
  }
  await page.getByText("AI assistant", { exact: true }).first().click();
  const query = page.getByRole("button", { name: "token", exact: true });
  const date = page.locator("input[type=date]");
  const results = page.getByTestId("ai-results");
  await date.fill("2026-06-19");
  coords.assistant = await shoot("assistant", query);
  await query.click();
  coords.early = await shoot("early", results.getByText(/Abstained:/));
  await date.fill("2026-06-20");
  await page
    .getByRole("button", { name: "Retrieve grounded evidence" })
    .click();
  await results.getByText("Grounded citations (1)").waitFor();
  coords.citation = await shoot(
    "citation",
    results.getByText(/#42 Expired token/),
  );
  console.log(coords);
  await writeFile("src/targets.json", JSON.stringify(coords, null, 2) + "\n");
  if (process.argv.includes("--model")) {
    await page.getByRole("button", { name: /Load SmolLM2/ }).click();
    const summarize = page.getByRole("button", {
      name: "Summarize retrieved evidence",
    });
    await summarize.waitFor({ timeout: 120000 });
    await summarize.scrollIntoViewIfNeeded();
    await shoot("model", summarize);
  }
} finally {
  await browser.close();
}
