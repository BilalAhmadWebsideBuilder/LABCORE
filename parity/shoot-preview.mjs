import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const root = path.resolve(new URL(".", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1"), "..");
const outDir = path.join(root, "parity", "out");
await fs.mkdir(outDir, { recursive: true });

const roles = (process.env.PARITY_ROLES?.split(",").filter(Boolean) ?? ["admin", "manager", "receptionist", "technician", "accountant", "pathologist", "developer"]);
const pages = (process.env.PARITY_PAGES?.split(",").filter(Boolean) ?? [
  "dashboard",
  "test-billing",
  "tests",
  "departments",
  "analytics",
  "samples",
  "patients",
  "reports",
  "invoice-history",
  "reagent-stock",
  "expenses",
  "settings",
  "users",
  "help",
  "labs",
]);
const viewports = [
  { name: "desktop", width: 1366, height: 768 },
  { name: "mobile", width: 390, height: 844 },
];

const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", "3000"], {
  cwd: root,
  env: { ...process.env, LABCORE_PREVIEW: "true" },
  stdio: ["ignore", "pipe", "pipe"],
});

let serverOutput = "";
server.stdout.on("data", (chunk) => { serverOutput += chunk.toString(); });
server.stderr.on("data", (chunk) => { serverOutput += chunk.toString(); });

async function waitForServer(timeoutMs = 120000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch("http://127.0.0.1:3000/preview/dashboard");
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Preview server did not start:\n${serverOutput}`);
}

let browser;
try {
  await waitForServer();
  browser = await chromium.launch({
    headless: true,
    executablePath: path.join(process.env.LOCALAPPDATA || "", "ms-playwright", "chromium-1259", "chrome-win64", "chrome.exe"),
  });

  for (const role of roles) {
    for (const page of pages) {
      for (const theme of ["light", "dark"]) {
        for (const viewport of viewports) {
          const context = await browser.newContext({
            viewport: { width: viewport.width, height: viewport.height },
          });
          const browserPage = await context.newPage();
          const name = `${role}-${page}-${theme}-${viewport.name}`;
          const url = `http://127.0.0.1:3000/preview/${page}?role=${role}&theme=${theme}&text=normal`;
          await browserPage.goto(url, { waitUntil: "networkidle", timeout: 60000 });
          await browserPage.waitForTimeout(500);
          await browserPage.screenshot({
            path: path.join(outDir, `${name}.png`),
            fullPage: true,
          });
          await context.close();
        }
      }
    }
  }

  console.log(`PASS preview screenshots: ${roles.length * pages.length * 2 * viewports.length} images in ${outDir}`);
} finally {
  if (browser) await browser.close();
  if (server && !server.killed) server.kill();
}
