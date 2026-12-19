import { requireMembership } from "@/lib/auth/authorization";
import { LAB_DASHBOARD_ROLES, STAFF_ROLE_LABELS } from "@/lib/auth/roles";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { getDatabaseSetupMessage } from "@/lib/db/migration-status";
import { DatabaseSetupNotice } from "@/components/workspace/DatabaseSetupNotice";
import { connection } from "next/server";

export const instant = false;

const fallbackPageGrants: Record<string, string[]> = {
  lab_admin: [
    "dashboard", "test_billing", "tests", "departments", "appointments", "scheduling", "samples", "patients", "reports",
    "invoice_history", "referring_doctors", "reagent_stock", "expenses", "analytics",
    "manage_users", "print_requests", "my_print_requests", "settings", "trash_bin", "help",
  ],
  lab_manager: [
    "dashboard", "tests", "departments", "appointments", "scheduling", "samples", "reports", "referring_doctors",
    "reagent_stock", "analytics", "help",
  ],
  receptionist: [
    "dashboard", "test_billing", "patients", "appointments", "samples", "invoice_history",
    "my_print_requests", "help",
  ],
  technician: ["dashboard", "samples", "reports", "help"],
  billing_staff: ["dashboard", "invoice_history", "patients", "expenses", "analytics", "help"],
  reporting_doctor: ["dashboard", "reports", "patients", "help"],
};

export default async function LabWorkspaceLayout({
  children,
}: LayoutProps<"/lab">) {
  await connection();
  const membership = await requireMembership(LAB_DASHBOARD_ROLES);
  const supabase = await createSupabaseServerClient();
  const [
    { data: lab, error: labError },
    { data: profile, error: profileError },
    { data: pageGrantRows, error: pageGrantError },
  ] =
    await Promise.all([
      supabase.from("labs").select("name, logo_path").eq("id", membership.labId).maybeSingle(),
      supabase.from("profiles").select("full_name").eq("id", membership.userId).maybeSingle(),
      supabase.from("page_grants").select("page_key").eq("lab_id", membership.labId).eq("user_id", membership.userId),
    ]);

  let setupMessage =
    (labError && getDatabaseSetupMessage(labError)) ||
    (profileError && getDatabaseSetupMessage(profileError)) ||
    (pageGrantError && getDatabaseSetupMessage(pageGrantError));

  if (labError && !getDatabaseSetupMessage(labError)) {
    throw new Error(`Could not load laboratory workspace: ${labError.message}`);
  }
  if (profileError && !getDatabaseSetupMessage(profileError)) {
    throw new Error(`Could not load staff profile: ${profileError.message}`);
  }
  if (pageGrantError && !getDatabaseSetupMessage(pageGrantError)) {
    throw new Error(`Could not load workspace permissions: ${pageGrantError.message}`);
  }
  const grantedPages = pageGrantRows?.map((row) => row.page_key) ??
    fallbackPageGrants[membership.role] ?? ["dashboard", "help"];

  const notificationPermissions = [
    ["stock", "inventory.read"],
    ["samples", "orders.read"],
    ["reports", "reports.read"],
    ["prints", "print_requests.read"],
  ] as const;
  const permissionResults = await Promise.all(notificationPermissions.map(([, permission]) =>
    supabase.rpc("has_lab_permission", {
      target_lab: membership.labId,
      target_permission: permission,
    }),
  ));
  const permissionError = permissionResults.find((result) => result.error)?.error;
  if (permissionError) {
    const message = getDatabaseSetupMessage(permissionError);
    if (!message) throw new Error(`Could not load notification permissions: ${permissionError.message}`);
    setupMessage = setupMessage ?? message;
  }
  const allowed = Object.fromEntries(
    notificationPermissions.map(([key], index) => [key, permissionResults[index].data === true]),
  );
  const [stockResult, sampleResult, reportResult, printResult] = await Promise.all([
    allowed.stock
      ? supabase.from("reagent_stock").select("name, quantity, reorder_level, expiry_date")
          .eq("lab_id", membership.labId).is("deleted_at", null).limit(100)
      : Promise.resolve({ data: [], error: null }),
    allowed.samples
      ? supabase.from("samples").select("id", { count: "exact", head: true })
          .eq("lab_id", membership.labId).in("status", ["pending", "collected"])
      : Promise.resolve({ data: [], count: 0, error: null }),
    allowed.reports
      ? supabase.from("report_results").select("id", { count: "exact", head: true })
          .eq("lab_id", membership.labId).in("status", ["awaiting_result", "entered", "changes_required"])
      : Promise.resolve({ data: [], count: 0, error: null }),
    allowed.prints
      ? supabase.from("print_requests").select("id", { count: "exact", head: true })
          .eq("lab_id", membership.labId).eq("status", "pending")
      : Promise.resolve({ data: [], count: 0, error: null }),
  ]);
  const notificationQueryError = stockResult.error ?? sampleResult.error ?? reportResult.error ?? printResult.error;
  if (notificationQueryError) {
    const message = getDatabaseSetupMessage(notificationQueryError);
    if (!message) throw new Error(`Could not load workspace notifications: ${notificationQueryError.message}`);
    setupMessage = setupMessage ?? message;
  }

  const stockAlerts = (stockResult.data ?? [])
    .map((row) => {
      const qty = Number(row.quantity);
      const min = Number(row.reorder_level);
      const expDate = (row as { expiry_date?: string | null }).expiry_date;
      // eslint-disable-next-line react-hooks/purity
      const nowMs = Date.now();
      const expDays = expDate
        ? Math.round((new Date(expDate).getTime() - nowMs) / 86400000)
        : 999;

      if (qty === 0) {
        return {
          name: row.name,
          quantity: qty,
          reorderLevel: min,
          expiryDays: expDays,
          message: `Out of stock: ${row.name}`,
          severity: "b" as const,
          emoji: "🚫",
          href: "/lab/reagent-stock",
        };
      }
      if (qty <= min) {
        return {
          name: row.name,
          quantity: qty,
          reorderLevel: min,
          expiryDays: expDays,
          message: `Low stock: ${row.name} (${qty} left, reorder at ${min})`,
          severity: "w" as const,
          emoji: "📉",
          href: "/lab/reagent-stock",
        };
      }
      if (expDays <= 45) {
        return {
          name: row.name,
          quantity: qty,
          reorderLevel: min,
          expiryDays: expDays,
          message: `${row.name} ${expDays < 0 ? "has expired" : `expires in ${expDays} days`}`,
          severity: (expDays <= 14 ? "b" : "w") as "b" | "w",
          emoji: "⏳",
          href: "/lab/reagent-stock",
        };
      }
      return null;
    })
    .filter((alert): alert is NonNullable<typeof alert> => alert !== null);
  const pendingAlerts = [
    { key: "samples", count: sampleResult.count ?? 0, label: "samples waiting for processing", emoji: "🧫", href: "/lab/samples" },
    { key: "reports", count: reportResult.count ?? 0, label: "reports need attention", emoji: "📄", href: "/lab/reports" },
    { key: "prints", count: printResult.count ?? 0, label: "print requests need review", emoji: "🖨️", href: "/lab/print-requests" },
  ].flatMap(({ key, count, label, emoji, href }) => {
    if (count < 1) return [];
    return [{
      name: key,
      message: `${count} ${label}`,
      severity: "w" as const,
      emoji,
      href,
    }];
  });
  const notifications = [...stockAlerts, ...pendingAlerts];

  return (
    <WorkspaceShell
      labName={lab?.name ?? "Laboratory"}
      userName={profile?.full_name?.trim() || "Lab staff"}
      roleLabel={STAFF_ROLE_LABELS[membership.role] ?? "Laboratory staff"}
      grantedPages={grantedPages}
      stockAlerts={notifications}
      labLogo={(lab as { logo_path?: string | null })?.logo_path ?? null}
    >
      {setupMessage && <DatabaseSetupNotice message={setupMessage} />}
      {children}
    </WorkspaceShell>
  );
}
