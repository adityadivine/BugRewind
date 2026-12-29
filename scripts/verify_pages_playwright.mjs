import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const URL = process.env.PAGES_URL || "https://adityadivine.github.io/BugRewind/";
const OUT_DIR = "docs/screenshots";
mkdirSync(OUT_DIR, { recursive: true });

const viewports = [
  { name: "desktop-1440x900", width: 1440, height: 900 },
  { name: "laptop-1280x720", width: 1280, height: 720 },
  { name: "tablet-768x1024", width: 768, height: 1024 },
  { name: "mobile-390x844", width: 390, height: 844 },
];

const browser = await chromium.launch();
const page = await browser.newPage();

for (const vp of viewports) {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.goto(URL, { waitUntil: "networkidle" });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth
  );
  await page.screenshot({ path: `${OUT_DIR}/${vp.name}.png`, fullPage: true });
  console.log(`${vp.name}: overflow=${overflow}`);
}

await browser.close();
