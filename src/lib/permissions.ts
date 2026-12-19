// LabCore per-module permission model. Page access (menu) and ACTION permissions are separate:
// a user may open the Patients page (page grant) yet only add patients if "patients.add" is granted.
// The SAME keys must be enforced on the server (RLS policies + RPCs). This file is only for UI + tests.
export const MODULES = [
  "patients", "tests", "prices", "departments", "doctors", "billing", "invoices", "samples",
  "reports", "reagents", "expenses", "analytics", "users", "settings", "receipts", "demo",
] as const;
export const ACTIONS = ["view", "add", "edit", "delete", "manage"] as const;
export type Module = (typeof MODULES)[number];
export type Action = (typeof ACTIONS)[number];
export type Role = "admin" | "manager" | "reception" | "tech" | "acct" | "path";
export type PermissionKey = `${Module}.${Action}` | "billing.discount" | "reports.verify" | "reports.publish";

export const MODULE_LABEL: Record<Module, string> = {
  patients: "Patients", tests: "Laboratory Tests", prices: "Test Prices (Price Management)", departments: "Departments",
  doctors: "Referring Doctors", billing: "Test Billing", invoices: "Invoices", samples: "Samples", reports: "Reports",
  reagents: "Reagent Stock", expenses: "Expenses", analytics: "Analytics", users: "Manage Users",
  settings: "Settings", receipts: "Receipt Settings", demo: "Demo Data",
};
export const ACTION_LABEL: Record<Action, string> = { view: "View", add: "Add", edit: "Edit", delete: "Delete", manage: "Manage" };
export const EXTRA_KEYS: PermissionKey[] = ["billing.discount", "reports.verify", "reports.publish"];
export const ALL_KEYS: PermissionKey[] = [
  ...MODULES.flatMap((m) => ACTIONS.map((a) => `${m}.${a}` as PermissionKey)),
  ...EXTRA_KEYS,
];

const k = (m: Module, ...a: Action[]) => a.map((x) => `${m}.${x}` as PermissionKey);

// Defaults only. The Lab Admin can change them per individual user (user overrides win).
export const ROLE_DEFAULTS: Record<Role, PermissionKey[]> = {
  admin: ALL_KEYS,
  manager: [
    ...k("patients", "view"), ...k("tests", "view", "add", "edit"), ...k("prices", "view"),
    ...k("departments", "view", "add", "edit"), ...k("doctors", "view", "add", "edit"),
    ...k("samples", "view", "add", "edit"), ...k("reports", "view", "add", "edit"),
    ...k("reagents", "view", "add", "edit"), ...k("invoices", "view"),
  ],
  reception: [
    ...k("patients", "view", "add", "edit"), ...k("billing", "view", "add"), ...k("invoices", "view"),
    ...k("samples", "view", "add"), ...k("tests", "view"), ...k("prices", "view"), ...k("doctors", "view"),
  ],
  tech: [...k("samples", "view", "edit"), ...k("reports", "view", "add", "edit"), ...k("tests", "view")],
  acct: [
    ...k("invoices", "view"), ...k("patients", "view"), ...k("expenses", "view", "add", "edit", "delete", "manage"),
    ...k("analytics", "view"), ...k("prices", "view"),
  ],
  path: [...k("reports", "view", "edit"), "reports.verify", "reports.publish", ...k("patients", "view"), ...k("tests", "view")],
};

export type Overrides = Partial<Record<PermissionKey, boolean>>;
/** user override wins; otherwise the role default. */
export function effective(role: Role, overrides: Overrides, key: PermissionKey): boolean {
  const o = overrides[key];
  return o !== undefined ? o : ROLE_DEFAULTS[role].includes(key);
}
/** "manage" implies add/edit/delete/view on that module. */
export function can(role: Role, overrides: Overrides, module: Module, action: Action): boolean {
  if (effective(role, overrides, `${module}.${action}` as PermissionKey)) return true;
  return action !== "manage" && effective(role, overrides, `${module}.manage` as PermissionKey);
}
/** A granter may only hand out permissions they hold themselves (enforce the same rule in SQL). */
export function canGrant(granterHas: ReadonlySet<PermissionKey>, keys: readonly PermissionKey[]): boolean {
  return keys.every((x) => granterHas.has(x));
}
