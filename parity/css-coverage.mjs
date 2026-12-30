import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const directory = path.dirname(fileURLToPath(import.meta.url));
const prototypePath = path.join(directory, "labcore-workspace-v3.html");
const appCssPath = path.join(directory, "..", "src", "app", "globals.css");
const prototypeHtml = await readFile(prototypePath, "utf8");
const appCss = await readFile(appCssPath, "utf8");
const style = prototypeHtml.match(/<style[^>]*>([\s\S]*?)<\/style>/i)?.[1];

if (!style) {
  throw new Error(`Could not find an embedded stylesheet in ${prototypePath}.`);
}

function declaredClasses(css) {
  const classes = new Set();
  for (const [, selectorGroup] of css.matchAll(/([^{}]+)\{/g)) {
    if (selectorGroup.trimStart().startsWith("@")) continue;
    for (const [, className] of selectorGroup.matchAll(/\.([A-Za-z_][\w-]*)/g)) {
      classes.add(className);
    }
  }
  return classes;
}

function declaredVariables(css) {
  return new Set([...css.matchAll(/--([\w-]+)\s*:/g)].map(([, name]) => name));
}

const prototypeClasses = declaredClasses(style);
const appClasses = declaredClasses(appCss);
const prototypeVariables = declaredVariables(style);
const appVariables = declaredVariables(appCss);
const missingClasses = [...prototypeClasses].filter((name) => !appClasses.has(name)).sort();
const missingVariables = [...prototypeVariables].filter((name) => !appVariables.has(name)).sort();

console.log(`Prototype CSS: ${prototypePath}`);
console.log(`Application CSS: ${appCssPath}`);
console.log(`MISSING CSS classes (${missingClasses.length}): ${missingClasses.length ? missingClasses.join(", ") : "none"}`);
console.log(`MISSING CSS variables (${missingVariables.length}): ${missingVariables.length ? missingVariables.map((name) => `--${name}`).join(", ") : "none"}`);
