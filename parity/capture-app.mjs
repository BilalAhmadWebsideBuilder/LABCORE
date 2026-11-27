import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const directory = path.dirname(fileURLToPath(import.meta.url));
const outputDirectory = path.join(directory, "output", "app");
const accountFile = path.join(directory, "accounts.local.json");
const { baseUrl, accounts } = JSON.parse(await readFile(accountFile, "utf8"));
const accountByRole = new Map(accounts.map((account) => [account.role, account]));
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
const routes = {
  Labs: "/platform",
  Demo: null,
  Help: "/lab/help",
  Dashboard: "/lab",
  "Test Billing": "/lab/test-billing",
  Tests: "/lab/tests",
  Departments: "/lab/departments",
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
  "bell-badge": null,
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
  "stock-row": null,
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
const records = [];

await mkdir(outputDirectory, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const [role, labels] of Object.entries(roles)) {
    const account = accountByRole.get(role);
    if (!account) throw new Error(`Missing local test account for role ${role}.`);
    const context = await browser.newContext({ viewport: viewports[0] });
    const page = await context.newPage();
    page.setDefaultNavigationTimeout(90_000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`${baseUrl}/login`);
    if (role === "patient") {
      await page.getByRole("tab", { name: "Patients" }).click();
    }
    const loginScreenshot = `${safeName(role)}-login.png`;
    await page.screenshot({
      path: path.join(outputDirectory, loginScreenshot),
      fullPage: true,
      animations: "disabled",
    });
    records.push({ kind: "login-surface", role, screenshot: loginScreenshot, errors });
    await page.getByLabel("Email address").fill(account.email);
    await page.locator('input[name="password"]').fill(account.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    let loginTimedOut = false;
    try {
      await page.waitForURL((url) => url.pathname !== "/login", { timeout: 20_000 });
    } catch (error) {
      if (error?.name !== "TimeoutError") throw error;
      loginTimedOut = true;
    }
    records.push({ kind: "login", role, url: page.url(), loginTimedOut, errors });

    for (const label of labels) {
      const route = routes[label];
      if (!route) {
        records.push({ kind: "route", role, page: label, status: "MISSING", reason: "No application route." });
        continue;
      }
      for (const viewport of viewports) {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        for (const theme of ["light", "dark"]) {
          for (const collapsed of [false, true]) {
            const roleRoute = role === "reporting_doctor" && label === "Dashboard"
              ? "/doctor"
              : route;
            await page.goto(`${baseUrl}${roleRoute}`);
            await page.waitForTimeout(250);
            await page.evaluate(({ theme, collapsed }) => {
              document.documentElement.dataset.theme = theme;
              const button = document.querySelector(".workspace-collapse");
              const isCollapsed = document.querySelector(".workspace-sidebar")?.classList.contains("is-collapsed");
              if (button && isCollapsed !== collapsed) button.click();
            }, { theme, collapsed });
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
            });
            const maskStyle = await page.addStyleTag({
              content: "tbody td{color:transparent!important;text-shadow:none!important}",
            });
            await page.screenshot({
              path: path.join(outputDirectory, `${key}-masked.png`),
              fullPage: true,
              animations: "disabled",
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
    if (role === "lab_admin" && label === "Patients") {
      await page.setViewportSize(viewports[0]);
      await page.evaluate(() => {
        document.documentElement.dataset.theme = "light";
        const sidebar = document.querySelector(".workspace-sidebar");
        if (sidebar?.classList.contains("is-collapsed")) {
          document.querySelector(".workspace-collapse")?.click();
        }
      });
      await page.getByRole("button", { name: "Register patient" }).click();
      await page.getByRole("dialog", { name: "Register patient" }).waitFor({ state: "visible" });
      const screenshot = "lab-admin-register-patient-modal.png";
      await page.screenshot({
        path: path.join(outputDirectory, screenshot),
        fullPage: true,
        animations: "disabled",
      });
      records.push({ kind: "interaction", role, page: label, state: "register-patient-modal", screenshot });
    }
    await context.close();
  }
  await writeFile(path.join(outputDirectory, "computed-styles.json"), `${JSON.stringify(records, null, 2)}\n`);
} finally {
  await browser.close();
}
console.log(`Application capture complete: ${records.filter((item) => item.kind === "page").length} page states.`);
