import { execSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { chromium } from "playwright";

const directory = path.dirname(fileURLToPath(import.meta.url));
const outputDirectory = path.join(directory, "output", "app");
const accountFile = path.join(directory, "accounts.local.json");
const { baseUrl, accounts } = JSON.parse(await readFile(accountFile, "utf8"));
const forceCapture = process.env.PARITY_CAPTURE_FORCE === "1";
const interactionsOnly = process.env.PARITY_CAPTURE_INTERACTIONS_ONLY === "1";
const requestedRoles = process.env.PARITY_CAPTURE_ROLES
  ?.split(",")
  .map((role) => role.trim())
  .filter(Boolean);
const appUrl = new URL(baseUrl);
if (!["localhost", "127.0.0.1", "::1"].includes(appUrl.hostname)) {
  throw new Error("Refusing to capture against a non-local application URL.");
}
const accountByRole = new Map(accounts.map((account) => [account.role, account]));
const localSupabaseEnvironment = execSync("npx supabase status -o env", {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "ignore"],
  timeout: 180_000,
});
const localSupabaseValues = Object.fromEntries(
  [...localSupabaseEnvironment.matchAll(/^\s*([A-Z_]+)="([^"]+)"\s*$/gm)]
    .map(([, name, value]) => [name, value]),
);
const supabaseUrl = localSupabaseValues.API_URL;
const supabaseAnonKey = localSupabaseValues.ANON_KEY;
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Could not read the local Supabase API URL and anon key from `supabase status`.");
}
if (!["localhost", "127.0.0.1", "::1"].includes(new URL(supabaseUrl).hostname)) {
  throw new Error("Refusing to authenticate capture accounts against a non-local Supabase URL.");
}

async function localSessionCookies(account) {
  const authClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  let data;
  let error;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    ({ data, error } = await authClient.auth.signInWithPassword({
      email: account.email,
      password: account.password,
    }));
    if (!error || !error.message.includes("Processing this request timed out")) break;
    if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, (attempt + 1) * 2_000));
  }
  if (error || !data.session) {
    throw new Error(`Local ${account.role} authentication failed${error ? `: ${error.message}` : "."}`);
  }

  const cookieJar = new Map();
  const serverClient = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll: () => [...cookieJar].map(([name, value]) => ({ name, value })),
      setAll: (cookies) => cookies.forEach(({ name, value }) => cookieJar.set(name, value)),
    },
  });
  const { error: sessionError } = await serverClient.auth.setSession({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
  if (sessionError) {
    throw new Error(`Could not prepare the local ${account.role} session: ${sessionError.message}`);
  }

  return [...cookieJar].map(([name, value]) => ({
    name,
    value,
    domain: appUrl.hostname,
    path: "/",
    httpOnly: false,
    secure: appUrl.protocol === "https:",
    sameSite: "Lax",
  }));
}

const roles = {
  developer: ["Labs", "Demo", "Help"],
  lab_admin: ["Dashboard", "Test Billing", "Tests", "Departments", "Samples", "Patients", "Reports", "Invoice History", "Referring Doctors", "Reagent Stock", "Expenses", "Analytics", "Manage Users", "Print Requests", "Settings", "Trash Bin", "Help"],
  lab_manager: ["Dashboard", "Tests", "Departments", "Samples", "Reports", "Referring Doctors", "Reagent Stock", "Help"],
  receptionist: ["Dashboard", "Test Billing", "Patients", "Samples", "Invoice History", "My Print Requests", "Help"],
  technician: ["Dashboard", "Samples", "Reports", "Help"],
  billing_staff: ["Dashboard", "Invoice History", "Patients", "Expenses", "Analytics", "Help"],
  reporting_doctor: ["Dashboard", "Reports", "Patients", "Help"],
  patient: ["My Reports", "Help"],
};
const invalidRoles = (requestedRoles ?? []).filter((role) => !Object.hasOwn(roles, role));
if (invalidRoles.length > 0) {
  throw new Error(`Unknown capture role(s): ${invalidRoles.join(", ")}.`);
}
if (interactionsOnly && (requestedRoles?.length !== 1 || requestedRoles[0] !== "lab_admin")) {
  throw new Error("Interaction-only capture requires PARITY_CAPTURE_ROLES=lab_admin.");
}
const captureRoles = requestedRoles?.length
  ? Object.entries(roles).filter(([role]) => requestedRoles.includes(role))
  : Object.entries(roles);
const routes = {
  Labs: "/platform",
  Demo: null,
  Help: "/lab/help",
  Dashboard: "/lab",
  "Test Billing": "/lab/test-billing",
  Tests: "/lab/tests",
  Departments: "/lab/tests#departments",
  Samples: "/lab/samples",
  Patients: "/lab/patients",
  Reports: "/lab/reports",
  "My Reports": "/portal",
  "Invoice History": "/lab/invoice-history",
  "My Print Requests": "/lab/my-print-requests",
  "Referring Doctors": "/lab/referring-doctors",
  "Reagent Stock": "/lab/reagent-stock",
  Expenses: "/lab/expenses",
  Analytics: "/lab/analytics",
  "Manage Users": "/lab/manage-users",
  "Print Requests": "/lab/print-requests",
  Settings: "/lab/settings",
  "Trash Bin": "/lab/trash-bin",
};
const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];
const components = {
  shell: ".workspace",
  sidebar: ".workspace-sidebar",
  "sidebar-item": ".workspace-nav-link",
  "sidebar-item-active": ".workspace-nav-link.is-active",
  "sidebar-collapsed": ".workspace-sidebar.is-collapsed",
  header: ".workspace-header",
  "header-logo": ".workspace-header-logo",
  "header-arrow": ".workspace-collapse",
  "header-title": ".workspace-header-title",
  "date-chip": ".workspace-date",
  bell: 'button[aria-label="Notifications"]',
  "bell-badge": ".workspace-notification-badge",
  "bell-menu": ".workspace-notifications",
  "account-avatar": 'button[aria-label="Account menu"]',
  "account-menu": ".workspace-account-menu",
  "switch-theme": ".workspace-theme-switch",
  "switch-text": ".workspace-text-switch",
  page: ".workspace-content",
  "stat-card": ".workspace-stat-card",
  "quick-tile": null,
  card: ".workspace-card",
  "chart-bars": null,
  "chart-label": null,
  donut: null,
  legend: null,
  "stock-card": null,
  "stock-row": ".workspace-notification-link",
  "pipeline-bar": null,
  toolbar: ".patient-list-toolbar, .workspace-card-heading",
  "search-input": ".patient-search input",
  "add-button": ".patient-floating-add",
  table: "table",
  th: "th",
  td: "td",
  "row-actions": ".workspace-inline-buttons button",
  badge: ".workspace-status",
  modal: ".workspace-modal",
  "modal-header": ".workspace-modal-heading",
  "form-grid": ".patient-form",
  "field-label": ".patient-form label",
  input: "input",
  select: "select",
  textarea: "textarea",
  chip: ".workspace-status",
  "test-card": ".workspace-choice-row",
  "test-card-selected": ".workspace-choice-row:has(input:checked)",
  cart: null,
  "cart-line": null,
  totals: ".workspace-stat-card",
  "patient-card": ".patient-list-item",
  "patient-detail": ".patient-detail-panel",
  "kanban-column": null,
  "kanban-card": ".workspace-record-card",
  "permission-box": ".workspace-choice-list",
  "permission-grid": ".workspace-choice-list",
  toast: '[role="status"]',
  "login-hero": ".deep-ocean",
  "login-illustration": ".logo-beat",
  "login-form": 'form[action]',
  "demo-role-button": null,
};
const safeName = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
let records = [];

try {
  records = JSON.parse(await readFile(path.join(outputDirectory, "computed-styles.json"), "utf8"));
} catch (error) {
  if (error?.code !== "ENOENT") throw error;
}

async function writeRecords() {
  await writeFile(
    path.join(outputDirectory, "computed-styles.json"),
    `${JSON.stringify(records, null, 2)}\n`,
  );
}

async function setCaptureState(page, theme, collapsed) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await page.waitForFunction(() => document.documentElement !== null, null, {
        timeout: 30_000,
      });
      await page.evaluate(({ theme, collapsed }) => {
        document.documentElement.dataset.theme = theme;
        const button = document.querySelector(".workspace-collapse");
        const isCollapsed = document.querySelector(".workspace-sidebar")?.classList.contains("is-collapsed");
        if (button && isCollapsed !== collapsed) button.click();
      }, { theme, collapsed });
      await page.waitForFunction((isCollapsed) => {
        const sidebar = document.querySelector(".workspace-sidebar");
        return !sidebar || sidebar.classList.contains("is-collapsed") === isCollapsed;
      }, collapsed);
      return;
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      const wasNavigating =
        message.includes("Execution context was destroyed") ||
        message.includes("Cannot read properties of null");
      if (!wasNavigating || attempt === 2) throw error;
      await page.waitForTimeout(500);
    }
  }
}

await mkdir(outputDirectory, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const [role, labels] of captureRoles) {
    const roleRecords = records.filter((record) => record.role === role);
    const expectedPages = labels.filter((label) => routes[label]).length * viewports.length * 4;
    const isComplete = interactionsOnly
      ? roleRecords.some((record) => record.kind === "interaction"
        && record.state === "stock-alert-menu"
        && record.stockLinkNavigation === "/lab/reagent-stock")
      : roleRecords.filter((record) => record.kind === "page").length === expectedPages
        && roleRecords.some((record) => record.kind === "login-surface")
        && roleRecords.some((record) => record.kind === "login")
        && roleRecords.filter((record) => record.kind === "route").length
          === labels.filter((label) => !routes[label]).length
        && (role !== "lab_admin" || roleRecords.some((record) => record.kind === "interaction"));
    if (isComplete && !forceCapture) continue;
    if (!interactionsOnly) records = records.filter((record) => record.role !== role);
    const account = accountByRole.get(role);
    if (!account) throw new Error(`Missing local test account for role ${role}.`);
    const context = await browser.newContext({ viewport: viewports[0] });
    const page = await context.newPage();
    page.setDefaultNavigationTimeout(180_000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    if (!interactionsOnly) {
      await page.goto(`${baseUrl}/login`);
      if (role === "patient") {
        await page.getByRole("tab", { name: "Patients" }).click();
      }
      const loginScreenshot = `${safeName(role)}-login.png`;
      await page.screenshot({
        path: path.join(outputDirectory, loginScreenshot),
        fullPage: true,
        animations: "disabled",
        timeout: 90_000,
      });
      records.push({ kind: "login-surface", role, screenshot: loginScreenshot, errors });
    }
    await context.addCookies(await localSessionCookies(account));
    const homeRoute = role === "developer"
      ? "/platform"
      : role === "reporting_doctor"
        ? "/doctor"
        : role === "patient"
          ? "/portal"
          : "/lab";
    if (!interactionsOnly) {
      await page.goto(`${baseUrl}${homeRoute}`, { waitUntil: "domcontentloaded" });
      records.push({ kind: "login", role, url: page.url(), authMethod: "local Supabase session", errors });

      for (const label of labels) {
        const route = routes[label];
        if (!route) {
          records.push({ kind: "route", role, page: label, status: "MISSING", reason: "No application route." });
          continue;
        }
        const roleRoute = role === "reporting_doctor" && label === "Dashboard"
          ? "/doctor"
          : role === "developer" && label === "Help"
            ? "/platform/help"
            : role === "patient" && label === "Help"
              ? "/portal/help"
              : route;
        await page.goto(`${baseUrl}${roleRoute}`, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(1000);
        for (const viewport of viewports) {
          await page.setViewportSize({ width: viewport.width, height: viewport.height });
          for (const theme of ["light", "dark"]) {
            for (const collapsed of [false, true]) {
              await setCaptureState(page, theme, collapsed);
              const styles = await page.evaluate((selectors) => Object.fromEntries(
                Object.entries(selectors).map(([name, selector]) => {
                  const element = selector ? document.querySelector(selector) : null;
                  if (!element) return [name, null];
                  const style = getComputedStyle(element);
                  const rect = element.getBoundingClientRect();
                  return [name, {
                    width: rect.width,
                    height: rect.height,
                    padding: style.padding,
                    margin: style.margin,
                    gap: style.gap,
                    fontSize: style.fontSize,
                    fontWeight: style.fontWeight,
                    lineHeight: style.lineHeight,
                    color: style.color,
                    background: style.background,
                    border: style.border,
                    borderRadius: style.borderRadius,
                    boxShadow: style.boxShadow,
                    transition: style.transition,
                    animationName: style.animationName,
                    animationDuration: style.animationDuration,
                  }];
                }),
              ), components);
              const key = `${safeName(role)}-${safeName(label)}-${theme}-${viewport.name}-${collapsed ? "collapsed" : "expanded"}`;
              await page.screenshot({
                path: path.join(outputDirectory, `${key}.png`),
                fullPage: true,
                animations: "disabled",
                timeout: 90_000,
              });
              const maskStyle = await page.addStyleTag({
                content: "tbody td{color:transparent!important;text-shadow:none!important}",
              });
              await page.screenshot({
                path: path.join(outputDirectory, `${key}-masked.png`),
                fullPage: true,
                animations: "disabled",
                timeout: 90_000,
              });
              await maskStyle.evaluate((element) => element.remove());
              records.push({
                kind: "page",
                role,
                page: label,
                route: roleRoute,
                actualUrl: page.url(),
                theme,
                viewport: viewport.name,
                collapsed,
                screenshot: `${key}.png`,
                maskedScreenshot: `${key}-masked.png`,
                status: page.url().endsWith(roleRoute) || (label === "Departments" && page.url().includes("/lab/tests"))
                  ? "CAPTURED"
                  : "REDIRECTED",
                styles,
                missingComponents: Object.keys(components).filter((name) => styles[name] === null),
                errors: [...errors],
              });
            }
          }
        }
      }
    }
    if (role === "lab_admin") {
      if (!interactionsOnly) {
        await page.goto(`${baseUrl}/lab/patients`);
        await page.setViewportSize(viewports[0]);
        await page.waitForTimeout(1000);
        await setCaptureState(page, "light", false);
        await page.getByRole("button", { name: "Register patient" }).click();
        await page.getByRole("dialog", { name: "Register patient" }).waitFor({ state: "visible" });
        const screenshot = "lab-admin-register-patient-modal.png";
        await page.screenshot({
          path: path.join(outputDirectory, screenshot),
          fullPage: true,
          animations: "disabled",
          timeout: 90_000,
        });
        records.push({ kind: "interaction", role, page: "Patients", state: "register-patient-modal", screenshot });
      }

      await page.goto(`${baseUrl}/lab`, { waitUntil: "domcontentloaded" });
      await page.getByRole("button", { name: "Notifications" }).click();
      await page.locator(".workspace-notifications").waitFor({ state: "visible" });
      const badgeCount = Number(await page.locator(".workspace-notification-badge").textContent());
      const stockLinks = page.locator(".workspace-notification-link");
      const stockLinkCount = await stockLinks.count();
      const stockLinkTarget = await stockLinks.first().getAttribute("href");
      if (badgeCount < 1 || stockLinkCount !== badgeCount || stockLinkTarget !== "/lab/reagent-stock") {
        throw new Error("The stock-alert badge and inventory link did not match the local low-stock fixture.");
      }
      const stockAlertScreenshot = "lab-admin-stock-alert-menu.png";
      await page.screenshot({
        path: path.join(outputDirectory, stockAlertScreenshot),
        fullPage: true,
        animations: "disabled",
        timeout: 90_000,
      });
      await Promise.all([
        page.waitForURL((url) => url.pathname === "/lab/reagent-stock"),
        stockLinks.first().click(),
      ]);
      records.push({
        kind: "interaction",
        role,
        page: "Dashboard",
        state: "stock-alert-menu",
        badgeCount,
        stockLinkCount,
        stockLinkTarget,
        stockLinkNavigation: new URL(page.url()).pathname,
        screenshot: stockAlertScreenshot,
      });
    }
    await context.close();
    await writeRecords();
  }
  await writeRecords();
} finally {
  await browser.close();
}
console.log(`Application capture complete: ${records.filter((item) => item.kind === "page").length} page states.`);
