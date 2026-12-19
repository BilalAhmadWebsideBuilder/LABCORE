import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const directory = path.dirname(fileURLToPath(import.meta.url));
const prototypePath = path.resolve(directory, "../docs/labcore versio v3.html");
const outputDirectory = path.join(directory, "output", "prototype");
const roles = [
  {
    role: "dev",
    email: "developer@labcore.demo",
    modals: [["create-lab", () => globalThis.lf()]],
  },
  {
    role: "admin",
    email: "admin@lab2.demo",
    modals: [
      ["add-test", () => globalThis.openForm("tests")],
      ["add-patient", () => globalThis.openForm("pts")],
      ["add-user", () => globalThis.uf()],
    ],
  },
];

await mkdir(outputDirectory, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const { role, email, modals } of roles) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(pathToFileURL(prototypePath).href, { waitUntil: "domcontentloaded" });
    await page.evaluate((userEmail) => login(userEmail, "demo123"), email);
    for (const [name, openModal] of modals) {
      await page.evaluate(openModal);
      await page.screenshot({
        path: path.join(outputDirectory, `${role}-${name}-modal.png`),
        fullPage: true,
        animations: "disabled",
      });
    }
    await page.close();
  }
} finally {
  await browser.close();
}
console.log("Prototype modal captures complete.");
