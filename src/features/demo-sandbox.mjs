import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";

/** Verification never visits or writes to a learner's running app. */
export async function startDemoSandbox(root) {
  if (!existsSync(path.join(root, ".next", "BUILD_ID"))) throw new Error("Run npm run build before demo verification.");
  const port = await new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const chosen = probe.address().port;
      probe.close(error => error ? reject(error) : resolve(chosen));
    });
  });
  const dataDir = mkdtempSync(path.join(tmpdir(), "speaking-teen-demo-"));
  const next = createRequire(path.join(root, "package.json")).resolve("next/dist/bin/next");
  const server = spawn(process.execPath, [next, "start", "-H", "127.0.0.1", "-p", String(port)], {
    cwd: root,
    env: { ...process.env, DATA_DIR: dataDir, AI_PROVIDER: "mock", NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const exited = new Promise(resolve => { server.once("exit", resolve); server.once("error", resolve); });
  async function stop() {
    if (server.exitCode === null) {
      server.kill("SIGTERM");
      const timer = setTimeout(() => server.kill("SIGKILL"), 5000);
      timer.unref();
      await exited;
      clearTimeout(timer);
    }
    rmSync(dataDir, { recursive: true, force: true });
  }
  try {
    await new Promise((resolve, reject) => {
      let errors = "";
      const timer = setTimeout(() => reject(new Error("Demo sandbox startup timed out.")), 45000);
      timer.unref();
      const finish = error => { clearTimeout(timer); error ? reject(error) : resolve(); };
      server.stderr.on("data", chunk => { errors = (errors + chunk).slice(-2000); });
      server.stdout.on("data", chunk => { if (chunk.toString().includes("Ready in")) finish(); });
      server.once("error", finish);
      server.once("exit", code => finish(new Error(`Demo sandbox exited (${code}): ${errors}`)));
    });
    return { url: `http://127.0.0.1:${port}`, stop };
  } catch (error) { await stop(); throw error; }
}
