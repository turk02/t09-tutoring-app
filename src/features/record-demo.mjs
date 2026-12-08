// Prototype-aware version of the kit's standard four-screen recording flow.
// The original scripts/ recorder stays locked and unchanged.
// --verify checks the interactions without recording video or screenshots.
import { mkdirSync, readFileSync, renameSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const base = process.env.DEMO_URL ?? "http://localhost:3000";
const verify = process.argv.includes("--verify");
const outDir = path.join(root, "submission");
const shotsDir = path.join(root, "screenshots");
const fixture = JSON.parse(readFileSync(path.join(root, "fixtures/generate-practice.json"), "utf8")).questions;
if (!verify) { mkdirSync(outDir, { recursive: true }); mkdirSync(shotsDir, { recursive: true }); }
let browser;
try { browser = await chromium.launch({ channel: "chrome" }); }
catch { browser = await chromium.launch(); }
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  ...(verify ? {} : { recordVideo: { dir: outDir, size: { width: 1280, height: 800 } } }),
});
const page = await context.newPage();
const pause = async (ms = 2500) => { if (!verify) await page.waitForTimeout(ms); };
const shot = async name => { if (!verify) await page.screenshot({ path: path.join(shotsDir, name), fullPage: true }); };
let succeeded = false;
const video = page.video();
try {
  await page.goto(`${base}/onboard`, { waitUntil: "networkidle" });
  await pause(3500);
  await shot("step-1-get-to-know-me.png");
  await page.locator('[data-step="save-profile"]').click();
  await page.waitForURL("**/sessions/new");
  await pause();
  await page.locator('[data-step="use-sample"]').click();
  await page.waitForURL("**/material");
  await page.locator('[data-step="start-practice"]').waitFor({ timeout: 60000 });
  await pause(3500);
  await shot("step-2-what-im-studying.png");
  await page.locator('[data-step="start-practice"]').click();
  await page.waitForURL("**/practice");
  await page.getByRole("button", { name: "Read & Type", exact: true }).click();
  await pause();
  await page.getByRole("button", { name: "Use the current five scenarios", exact: true }).click();
  for (let i = 0; i < fixture.length; i++) {
    const q = fixture[i];
    await page.getByText(q.prompt, { exact: true }).waitFor();
    if (i === 0) {
      await page.getByText("Learn the strategy first", { exact: true }).click();
      await pause(3500);
      await page.getByText("Learn the strategy first", { exact: true }).click();
    }
    await pause();
    const wrong = Object.keys(q.choices).find(k => k !== q.answer);
    await page.locator("#typed-answer").fill(i === 0 ? wrong : q.answer);
    await page.getByRole("button", { name: "Submit Answer →", exact: true }).click();
    await pause();
    if (i === 0) {
      await shot("step-3-practice.png");
      await page.getByRole("button", { name: "Try Again", exact: true }).click();
      await page.locator("#typed-answer").fill(q.answer);
      await page.getByRole("button", { name: "Submit Answer →", exact: true }).click();
      await pause();
    }
    if (i < fixture.length - 1) await page.getByRole("button", { name: "Next scenario →", exact: true }).click();
  }
  await page.locator('[data-step="submit-answers"]').click();
  await page.waitForURL("**/results");
  await page.locator('[data-step="results-summary"]').waitFor({ timeout: 60000 });
  await pause(3500);
  await shot("step-4-how-did-i-do.png");
  await page.locator("#reflection").fill("Next time I’ll pause, name the feeling, and listen before offering advice.");
  await pause();
  await page.getByRole("button", { name: "Save reflection", exact: true }).click();
  await page.getByText("Reflection saved. You can return and edit it.", { exact: true }).waitFor();
  await pause(3500);
  succeeded = true;
} finally {
  await context.close();
  await browser.close();
  if (!verify && succeeded && video) renameSync(await video.path(), path.join(outDir, "demo.webm"));
}
console.log(verify ? "Four-screen demo interactions verified; no media recorded." : `Demo video: ${path.join(outDir, "demo.webm")}`);
