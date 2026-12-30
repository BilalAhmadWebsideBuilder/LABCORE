import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const directory = path.dirname(fileURLToPath(import.meta.url));
const prototypePath = path.resolve(directory, "../docs/labcore versio v3.html");
const outputDirectory = path.join(directory, "output", "prototype");
const componentSelectors = {
  shell: ".shell",
  sidebar: ".shell aside",
  "sidebar-item": "aside button",
  "sidebar-item-active": "aside button.on",
  "sidebar-collapsed": "aside.c",
  header: "header",
  "header-logo": "header .hl img",
  "header-arrow": ".arrow",
  "header-title": "header h2",
  "date-chip": ".chip2",
  bell: "summary.hb",
  "bell-badge": ".hb b",
  "bell-menu": ".dd.nl",
  "account-avatar": "header details:nth-of-type(2) summary",
  "account-menu": "header details:nth-of-type(2) .dd",
  "switch-theme": ".sw:not(.tx)",
  "switch-text": ".sw.tx",
  page: "main",
  "stat-card": ".st",
  "quick-tile": ".qa button",
  card: ".card",
  "chart-bars": ".ch div",
  "chart-label": ".cl span",
  donut: ".dn",
  legend: ".lgd p",
  "stock-card": ".card:has(.si)",
  "stock-row": ".si",
  "pipeline-bar": ".pr",
  toolbar: ".tb",
  "search-input": ".tb input",
  "add-button": ".tb .btn",
  table: "table",
  th: "th",
  td: "td",
  "row-actions": ".ib",
  badge: ".bd",
  modal: ".ov",
  "modal-header": ".mh",
  "form-grid": ".fg",
  "field-label": ".fg label",
  input: ".fg input",
  select: ".fg select",
  textarea: ".fg textarea",
  chip: ".chip",
  "test-card": ".tc",
  "test-card-selected": ".tc.in",
  cart: ".cart",
  "cart-line": ".cart .sm p",
  totals: ".cart .sm",
  "patient-card": ".pc",
  "patient-detail": "#pd",
  "kanban-column": ".kc",
  "kanban-card": ".k",
  "permission-box": ".pk",
  "permission-grid": ".pks",
  toast: "#toast",
  "login-hero": ".brand",
  "login-illustration": ".ill",
  "login-form": ".fs",
  "demo-role-button": ".dm button",
};
const roles = [
  ["developer@labcore.demo", "dev"],
  ["admin@lab2.demo", "admin"],
  ["manager@lab2.demo", "manager"],
  ["reception@lab2.demo", "reception"],
  ["tech@lab2.demo", "tech"],
  ["accounts@lab2.demo", "acct"],
  ["doctor@lab2.demo", "path"],
  ["patient@lab2.demo", "patient"],
];
const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];
const safeName = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const snapshots = [];

await mkdir(outputDirectory, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const context = await browser.newContext({ viewport: viewports[0] });
  const page = await context.newPage();
  page.on("pageerror", (error) => snapshots.push({ kind: "pageerror", message: error.message }));
  await page.goto(pathToFileURL(prototypePath).href, { waitUntil: "domcontentloaded" });
  await page.screenshot({ path: path.join(outputDirectory, "login-desktop.png"), fullPage: true });

  for (const [email, role] of roles) {
    await page.goto(pathToFileURL(prototypePath).href, { waitUntil: "domcontentloaded" });
    await page.evaluate(({ email }) => login(email, "demo123"), { email });
    const pages = await page.evaluate(() => nav());
    for (let pageIndex = 0; pageIndex < pages.length; pageIndex += 1) {
      const label = pages[pageIndex];
      for (const viewport of viewports) {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        for (const theme of ["light", "dark"]) {
          for (const collapsed of [false, true]) {
            await page.evaluate(({ pageIndex, theme, collapsed }) => {
              go(pageIndex);
              col = collapsed;
              document.documentElement.setAttribute("data-theme", theme);
              render();
            }, { pageIndex, theme, collapsed });
            await page.waitForTimeout(1500);
            const state = `${safeName(role)}-${safeName(label)}-${theme}-${viewport.name}-${collapsed ? "collapsed" : "expanded"}`;
            const styles = await page.evaluate((selectors) => Object.fromEntries(
              Object.entries(selectors).map(([name, selector]) => {
                const element = document.querySelector(selector);
                if (!element) return [name, null];
                const style = getComputedStyle(element);
                const rect = element.getBoundingClientRect();
                return [name, {
                  selector,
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
            ), componentSelectors);
            await page.screenshot({
              path: path.join(outputDirectory, `${state}.png`),
              fullPage: true,
              animations: "disabled",
            });
            const maskStyle = await page.addStyleTag({
              content: "tbody td{color:transparent!important;text-shadow:none!important}",
            });
            await page.screenshot({
              path: path.join(outputDirectory, `${state}-masked.png`),
              fullPage: true,
              animations: "disabled",
            });
            await maskStyle.evaluate((element) => element.remove());
            snapshots.push({
              kind: "page",
              role,
              page: label,
              theme,
              viewport: viewport.name,
              collapsed,
              screenshot: `${state}.png`,
              maskedScreenshot: `${state}-masked.png`,
              styles,
            });
          }
        }
      }
    }

    await page.evaluate(() => {
      col = false;
      render();
      document.querySelectorAll("header details")[0].open = true;
    });
    await page.screenshot({ path: path.join(outputDirectory, `${role}-bell-menu.png`), fullPage: true });
    await page.evaluate(() => {
      document.querySelectorAll("header details")[0].open = false;
      document.querySelectorAll("header details")[1].open = true;
    });
    await page.screenshot({ path: path.join(outputDirectory, `${role}-account-menu.png`), fullPage: true });
    await page.evaluate(() => {
      document.querySelectorAll("header details")[1].open = false;
      toast("Parity audit toast");
    });
    await page.screenshot({ path: path.join(outputDirectory, `${role}-toast.png`), fullPage: true });

    const modals = role === "dev"
      ? [["create-lab", "lf()"]]
      : role === "admin"
        ? [
            ["add-test", "openForm('tests')"],
            ["add-patient", "openForm('pts')"],
            ["add-user", "uf()"],
          ]
        : [];
    for (const [name, expression] of modals) {
      await page.evaluate((value) => Function(value)(), expression);
      await page.screenshot({ path: path.join(outputDirectory, `${role}-${name}-modal.png`), fullPage: true });
    }
  }

  await writeFile(path.join(outputDirectory, "computed-styles.json"), `${JSON.stringify(snapshots, null, 2)}\n`);
} finally {
  await browser.close();
}
console.log(`Prototype capture complete: ${snapshots.filter((item) => item.kind === "page").length} page states.`);
