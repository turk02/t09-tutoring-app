// Prototype-aware version of the kit's standard four-screen recording flow.
// The original scripts/ recorder stays locked and unchanged.
// --verify checks the interactions without recording video or screenshots.
import { mkdirSync, renameSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { startDemoSandbox } from "./demo-sandbox.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const verify = process.argv.includes("--verify");
const outDir = path.join(root, "submission");
const shotsDir = path.join(root, "screenshots");
if (!verify) { mkdirSync(outDir, { recursive: true }); mkdirSync(shotsDir, { recursive: true }); }
let browser, context, video, sandbox;
let succeeded = false;
try {
  sandbox = verify ? await startDemoSandbox(root) : undefined;
  const base = sandbox?.url ?? process.env.DEMO_URL ?? "http://localhost:3000";
  try { browser = await chromium.launch({ channel: "chrome" }); }
  catch { browser = await chromium.launch(); }
  context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    ...(verify ? {} : { recordVideo: { dir: outDir, size: { width: 1280, height: 800 } } }),
  });
  const page = await context.newPage();
  video = page.video();
  const pause = async (ms = 2500) => { if (!verify) await page.waitForTimeout(ms); };
  const shot = async name => { if (!verify) await page.screenshot({ path: path.join(shotsDir, name), fullPage: true }); };
  await page.goto(`${base}/onboard`, { waitUntil: "networkidle" });
  await pause(3500);
  await shot("step-1-get-to-know-me.png");
  const nameField = page.getByLabel("Your name");
  if (!(await nameField.inputValue()).trim()) await nameField.fill("Demo Parent");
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
  await page.getByRole("button", { name: "Read and Type", exact: true }).click();
  await pause();
  await page.getByRole("button", { name: "Use the current five scenarios", exact: true }).click();
  await page.locator('[data-question-type]').waitFor();
  const count = await page.locator('input[name^="q_"]').count();
  for (let i = 0; i < count; i++) {
    await page.getByText(`Scenario ${i + 1} of ${count}`, { exact: true }).waitFor();
    await page.getByLabel("Your response").fill("I hear that this matters to you. Tell me more about how you see it, and let’s find a next step together.");
    await page.getByRole("button", { name: "Reflect on my response →", exact: true }).click();
    await page.getByText("Notice your words", { exact: true }).waitFor();
    await pause();
    if (i === 0) await shot("step-3-practice.png");
    if (i < count - 1) await page.getByRole("button", { name: "Next scenario →", exact: true }).click();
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
  await context?.close();
  await browser?.close();
  await sandbox?.stop();
  if (!verify && succeeded && video) renameSync(await video.path(), path.join(outDir, "demo.webm"));
}
console.log(verify ? "Four-screen demo interactions verified in isolated mock storage; no learner history changed or media recorded." : `Demo video: ${path.join(outDir, "demo.webm")}`);
