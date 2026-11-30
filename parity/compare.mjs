import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";

const directory = path.dirname(fileURLToPath(import.meta.url));
const prototypeDirectory = path.join(directory, "output", "prototype");
const appDirectory = path.join(directory, "output", "app");
const diffDirectory = path.join(directory, "output", "diffs");
const prototypeRecords = JSON.parse(
  await readFile(path.join(prototypeDirectory, "computed-styles.json"), "utf8"),
);
const appStylesPath = path.join(appDirectory, "computed-styles.json");
let appRecords = [];
let appCaptureMissing = false;
try {
  appRecords = JSON.parse(await readFile(appStylesPath, "utf8"));
} catch (error) {
  if (error?.code !== "ENOENT") throw error;
  appCaptureMissing = true;
}
const auditInputs = JSON.parse(await readFile(path.join(directory, "feature-inventory.json"), "utf8"));
const roleMap = {
  dev: "developer",
  admin: "lab_admin",
  manager: "lab_manager",
  reception: "receptionist",
  tech: "technician",
  acct: "billing_staff",
  path: "reporting_doctor",
  patient: "patient",
};
const styleProperties = [
  "width", "height", "padding", "margin", "gap", "fontSize", "fontWeight",
  "lineHeight", "color", "background", "border", "borderRadius", "boxShadow",
  "transition", "animationName", "animationDuration",
];
const appPages = new Map(
  appRecords.filter((record) => record.kind === "page")
    .map((record) => [`${record.role}|${record.page}|${record.theme}|${record.viewport}|${record.collapsed}`, record]),
);
const diffs = [];

await mkdir(diffDirectory, { recursive: true });

for (const prototype of prototypeRecords.filter((record) => record.kind === "page")) {
  const key = `${roleMap[prototype.role]}|${prototype.page}|${prototype.theme}|${prototype.viewport}|${prototype.collapsed}`;
  const app = appPages.get(key);
  if (!app) {
    diffs.push({ key, status: "UNVERIFIED", reason: "No corresponding application capture." });
    continue;
  }
  if (app.status !== "CAPTURED") {
    diffs.push({
      key,
      status: "MISSING",
      reason: `Application redirected instead of rendering the requested route: ${app.actualUrl}`,
    });
    continue;
  }
  const prototypeImage = PNG.sync.read(
    await readFile(path.join(prototypeDirectory, prototype.maskedScreenshot)),
  );
  const appImage = PNG.sync.read(await readFile(path.join(appDirectory, app.maskedScreenshot)));
  const componentStyleDifferences = [];
  let comparedComponentStyles = 0;
  for (const [component, prototypeStyle] of Object.entries(prototype.styles)) {
    const appStyle = app.styles[component];
    if (!prototypeStyle || !appStyle) continue;
    comparedComponentStyles += 1;
    for (const property of styleProperties) {
      if (prototypeStyle[property] !== appStyle[property]) {
        componentStyleDifferences.push({
          component,
          property,
          prototype: prototypeStyle[property],
          app: appStyle[property],
        });
      }
    }
  }
  if (prototypeImage.width !== appImage.width || prototypeImage.height !== appImage.height) {
    diffs.push({
      key,
      status: "DIFFERENT",
      reason: "Screenshot dimensions differ.",
      prototype: [prototypeImage.width, prototypeImage.height],
      app: [appImage.width, appImage.height],
      comparedComponentStyles,
      componentStyleDifferenceCount: componentStyleDifferences.length,
      componentStyleDifferenceSample: componentStyleDifferences.slice(0, 5),
    });
    continue;
  }
  const diffImage = new PNG({ width: prototypeImage.width, height: prototypeImage.height });
  const differentPixels = pixelmatch(
    prototypeImage.data,
    appImage.data,
    diffImage.data,
    prototypeImage.width,
    prototypeImage.height,
    { threshold: 0.1, includeAA: false },
  );
  const screenshotKey = key.replace(/[^a-z0-9_-]+/gi, "-");
  await writeFile(path.join(diffDirectory, `${screenshotKey}.png`), PNG.sync.write(diffImage));
  diffs.push({
    key,
    status: differentPixels === 0 ? "MATCH" : "DIFFERENT",
    differentPixels,
    pixelDiffPercent: Number((differentPixels / (prototypeImage.width * prototypeImage.height) * 100).toFixed(2)),
    missingComponents: app.missingComponents,
    comparedComponentStyles,
    componentStyleDifferenceCount: componentStyleDifferences.length,
    componentStyleDifferenceSample: componentStyleDifferences.slice(0, 5),
    actualUrl: app.actualUrl,
    errors: app.errors,
  });
}

for (const missingRoute of appRecords.filter((record) => record.kind === "route" && record.status === "MISSING")) {
  diffs.push({
    key: `${missingRoute.role}|${missingRoute.page}`,
    status: "MISSING",
    reason: missingRoute.reason,
  });
}

const prototypeLogin = PNG.sync.read(await readFile(path.join(prototypeDirectory, "login-desktop.png")));
for (const appLogin of appRecords.filter((record) => record.kind === "login-surface")) {
  const appImage = PNG.sync.read(await readFile(path.join(appDirectory, appLogin.screenshot)));
  if (prototypeLogin.width !== appImage.width || prototypeLogin.height !== appImage.height) {
    diffs.push({
      key: `${appLogin.role}|login|light|desktop`,
      status: "DIFFERENT",
      reason: "Login screenshot dimensions differ.",
      prototype: [prototypeLogin.width, prototypeLogin.height],
      app: [appImage.width, appImage.height],
    });
    continue;
  }
  const diffImage = new PNG({ width: prototypeLogin.width, height: prototypeLogin.height });
  const differentPixels = pixelmatch(
    prototypeLogin.data,
    appImage.data,
    diffImage.data,
    prototypeLogin.width,
    prototypeLogin.height,
    { threshold: 0.1, includeAA: false },
  );
  const screenshotKey = `${appLogin.role}-login-light-desktop`;
  await writeFile(path.join(diffDirectory, `${screenshotKey}.png`), PNG.sync.write(diffImage));
  diffs.push({
    key: `${appLogin.role}|login|light|desktop`,
    status: differentPixels === 0 ? "MATCH" : "DIFFERENT",
    differentPixels,
    pixelDiffPercent: Number((differentPixels / (prototypeLogin.width * prototypeLogin.height) * 100).toFixed(2)),
    errors: appLogin.errors,
  });
}

await mkdir(directory, { recursive: true });
const summary = {
  generatedAt: new Date().toISOString(),
  counts: Object.fromEntries(["MATCH", "DIFFERENT", "MISSING", "UNVERIFIED"].map((status) => [
    status,
    diffs.filter((item) => item.status === status).length,
  ])),
  featureInventoryCounts: Object.fromEntries(["MATCH", "DIFFERENT", "MISSING", "UNVERIFIED"].map((status) => [
    status,
    auditInputs.features.filter((item) => item.status === status).length,
  ])),
  featureInventory: auditInputs.features,
  topDifferences: auditInputs.topDifferences,
  iconLibraryFiles: auditInputs.iconLibraryFiles,
  applicationCaptureStatus: appCaptureMissing
    ? "BLOCKED: no application captures; local Supabase did not finish starting, so local test accounts could not be seeded."
    : `Captured ${appRecords.filter((record) => record.kind === "page").length} application page states.`,
  componentMeasureStatus: appCaptureMissing
    ? "UNVERIFIED: application component styles could not be measured without application captures."
    : "Component styles are measured by pairing existing prototype and application DOM selectors; no data-parity attributes were added.",
  screenshots: diffs,
};
await writeFile(path.join(directory, "report.json"), `${JSON.stringify(summary, null, 2)}\n`);
const markdown = [
  "# LabCore Prototype Parity Audit",
  "",
  `Generated: ${summary.generatedAt}`,
  "",
  `Screenshot-state counts: MATCH ${summary.counts.MATCH}, DIFFERENT ${summary.counts.DIFFERENT}, MISSING ${summary.counts.MISSING}, UNVERIFIED ${summary.counts.UNVERIFIED}.`,
  `Feature-inventory counts: MATCH ${summary.featureInventoryCounts.MATCH}, DIFFERENT ${summary.featureInventoryCounts.DIFFERENT}, MISSING ${summary.featureInventoryCounts.MISSING}, UNVERIFIED ${summary.featureInventoryCounts.UNVERIFIED}.`,
  "",
  summary.applicationCaptureStatus,
  summary.componentMeasureStatus,
  "",
  "## Feature inventory",
  "",
  "| Feature | Status | Prototype | Application | Evidence |",
  "|---|---|---|---|---|",
  ...summary.featureInventory.map((item) =>
    `| ${item.feature} | ${item.status} | ${item.prototype} | ${item.application} | ${item.evidence} |`),
  "",
  "## Top 30 visible differences",
  "",
  "| # | Feature | Prototype | Application | Evidence |",
  "|---:|---|---|---|---|",
  ...summary.topDifferences.map((item) =>
    `| ${item.rank} | ${item.feature} | ${item.prototype} | ${item.application} | ${item.evidence} |`),
  "",
  "## Icon-library import locations",
  "",
  ...summary.iconLibraryFiles.map((file) => `- \`${file}\``),
  "",
  "## Capture and comparison method",
  "",
  `Captured ${prototypeRecords.filter((record) => record.kind === "page").length} prototype page states and ${appRecords.filter((record) => record.kind === "page").length} application page states. Captures cover the seeded roles, light/dark theme, desktop/mobile viewport, and expanded/collapsed sidebar where accessible.`,
  "Pixel comparison uses screenshots with table-cell text hidden to reduce data-driven differences. Difference images are in `parity/output/diffs/`; raw and masked captures are retained under `parity/output/`.",
  "Computed styles are captured for named components on both sides using existing DOM selectors. Per-state `comparedComponentStyles` and style-property differences are recorded in the JSON report; absent component counterparts are listed without adding instrumentation attributes.",
  "",
  "Reproduction: `npm --prefix parity run capture:prototype`; `npm --prefix parity run capture:prototype:modals`; start/reset only the local Supabase stack; `npm --prefix parity run seed:accounts`; run the local app on port 3001 with local Supabase environment variables; `npm --prefix parity run capture:app`; `npm --prefix parity run compare`.",
  "",
  "| Role / page / mode | Status | Pixel diff | Evidence |",
  "|---|---|---:|---|",
  ...diffs.map((item) => `| ${item.key} | ${item.status} | ${item.pixelDiffPercent ?? "—"}% | ${item.reason ?? item.actualUrl ?? ""} |`),
  "",
].join("\n");
await writeFile(path.join(directory, "report.md"), markdown);
console.log(`Compared ${diffs.length} prototype states; see parity/report.md.`);
