import { connection } from "next/server";
import { requireMembership } from "@/lib/auth/authorization";
import { LAB_DASHBOARD_ROLES } from "@/lib/auth/roles";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getDatabaseSetupMessage } from "@/lib/db/migration-status";
import { DatabaseSetupNotice } from "@/components/workspace/DatabaseSetupNotice";
import { PageLoadErrorNotice } from "@/components/workspace/PageLoadErrorNotice";
import {
  DashboardView,
  type DashboardInvoice,
  type DashboardReagent,
} from "@/components/dashboard/DashboardView";

export const instant = false;

type LabFinancialSummary = {
  revenue: number | string;
  revenue_today: number | string;
  outstanding: number | string;
  invoices_today: number | string;
  invoices_total: number | string;
  revenue_by_department: Array<{ department: string; revenue: number | string }>;
  collections_by_day: Array<{ date: string; amount: number | string }>;
};

function dateKeyInTimezone(date: Date, timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);
    const part = (type: string) => parts.find((v) => v.type === type)?.value ?? "";
    return `${part("year")}-${part("month")}-${part("day")}`;
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export default async function LabDashboard() {
  await connection();
  const membership = await requireMembership(LAB_DASHBOARD_ROLES);
  const supabase = await createSupabaseServerClient();

  const { data: hasPageAccess, error: pageAccessError } = await supabase.rpc(
    "has_lab_page_access",
    {
      target_lab: membership.labId,
      target_page: "dashboard",
    },
  );

  if (pageAccessError) {
    const setupMessage = getDatabaseSetupMessage(pageAccessError);
    if (setupMessage) return <DatabaseSetupNotice message={setupMessage} />;
    return (
      <PageLoadErrorNotice
        title="Dashboard unavailable"
        message="We could not verify access to this workspace. Please try again later or contact your administrator."
      />
    );
  }
  if (!hasPageAccess) {
    return (
      <PageLoadErrorNotice
        title="Dashboard access is restricted"
        message="Your account does not have access to this page. Contact your laboratory administrator."
      />
    );
  }

  const [
    { data: profile },
    { data: labSettings },
    { data: invoiceRows },
    { data: sampleRows },
    { data: reportRows },
    { data: reagentRows },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", membership.userId)
      .maybeSingle(),
    supabase
      .from("lab_settings")
      .select("timezone, currency")
      .eq("lab_id", membership.labId)
      .maybeSingle(),
    supabase
      .from("invoices")
      .select("id, invoice_number, total, created_at, status, patients(full_name), payments(amount, voided_at)")
      .eq("lab_id", membership.labId)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("samples")
      .select("id, status")
      .eq("lab_id", membership.labId)
      .limit(500),
    supabase
      .from("reports")
      .select("id, status")
      .eq("lab_id", membership.labId)
      .limit(500),
    supabase
      .from("reagent_stock")
      .select("name, quantity, reorder_level, expiry_date")
      .eq("lab_id", membership.labId)
      .is("deleted_at", null)
      .limit(200),
  ]);

  const timeZone = labSettings?.timezone || "Asia/Karachi";
  const currency = labSettings?.currency || "PKR";
  const now = new Date();
  const todayKey = dateKeyInTimezone(now, timeZone);
  const startOfRange = new Date(`${todayKey}T12:00:00Z`);
  startOfRange.setUTCDate(startOfRange.getUTCDate() - 6);
  const rangeFrom = startOfRange.toISOString().slice(0, 10);
  const { data: billingAccess, error: billingAccessError } = await supabase.rpc("has_lab_permission", {
    target_lab: membership.labId,
    target_permission: "billing.read",
  });
  if (billingAccessError) {
    const setupMessage = getDatabaseSetupMessage(billingAccessError);
    if (setupMessage) return <DatabaseSetupNotice message={setupMessage} />;
    return (
      <PageLoadErrorNotice
        title="Financial summary unavailable"
        message="We could not verify access to financial information. Please try again later."
      />
    );
  }
  const canViewReceivables = billingAccess === true;
  let finance: LabFinancialSummary | null = null;
  if (canViewReceivables) {
    const { data: financeData, error: financeError } = await supabase.rpc("lab_financial_summary", {
      p_lab_id: membership.labId,
      p_from: rangeFrom,
      p_to: todayKey,
    });
    if (financeError) {
      const setupMessage = getDatabaseSetupMessage(financeError);
      if (setupMessage) return <DatabaseSetupNotice message={setupMessage} />;
      return (
        <PageLoadErrorNotice
          title="Financial summary unavailable"
          message="We could not load reconciled billing totals. Please try again later."
        />
      );
    }
    finance = financeData as LabFinancialSummary;
  }

  let estimatedProfit: number | null = null;
  let profitSetupRequired = false;

  const canViewProfit = ["lab_admin", "billing_staff"].includes(membership.role);
  const canViewStock = ["lab_admin", "lab_manager"].includes(membership.role);

  if (canViewProfit) {
    const { data: profitData, error: profitError } = await supabase.rpc(
      "get_lab_estimated_profit",
      { target_lab: membership.labId },
    );
    if (profitError) {
      profitSetupRequired = true;
    } else if (typeof profitData === "number") {
      estimatedProfit = profitData;
    } else if (typeof profitData === "string") {
      estimatedProfit = parseFloat(profitData);
    }
  }

  const invoices = invoiceRows ?? [];
  const samples = sampleRows ?? [];
  const reports = reportRows ?? [];
  const reagents = reagentRows ?? [];

  const todayTotal = Number(finance?.revenue_today ?? 0);
  const todaysInvoicesCount = Number(finance?.invoices_today ?? 0);

  const pipeline = {
    collected: samples.filter((s) => s.status === "collected" || s.status === "pending").length,
    processing: samples.filter((s) => s.status === "processing").length,
    done: samples.filter((s) => s.status === "done").length,
  };

  const reportsToVerifyCount = reports.filter(
    (r) => r.status === "entered" || r.status === "pending_review",
  ).length;

  const totalReceivables = Number(finance?.outstanding ?? 0);

  const lowReagents = reagents.filter(
    (r) => Number(r.quantity) <= Number(r.reorder_level),
  );

  const recentInvoices: DashboardInvoice[] = invoices.slice(0, 5).map((inv) => {
    const patientRecord = Array.isArray(inv.patients) ? inv.patients[0] : inv.patients;
    return {
      no: inv.invoice_number || `INV-${inv.id.slice(0, 6)}`,
      patientName: patientRecord?.full_name || "Patient",
      total: Number(inv.total) || 0,
      paid: (Array.isArray(inv.payments) ? inv.payments : []).reduce(
        (sum, payment) => sum + (payment.voided_at ? 0 : Number(payment.amount) || 0),
        0,
      ),
      date: inv.created_at ? dateKeyInTimezone(new Date(inv.created_at), timeZone) : "",
    };
  });

  const reagentAlerts: DashboardReagent[] = lowReagents.map((r) => ({
    name: r.name,
    quantity: Number(r.quantity),
    min: Number(r.reorder_level),
    expiryDate: r.expiry_date,
  }));

  return (
    <DashboardView
      userName={profile?.full_name || "Staff"}
      userRole={membership.role}
      currency={currency}
      todayCollection={todayTotal}
      invoiceCount={todaysInvoicesCount}
      samplesInProgress={pipeline.collected + pipeline.processing}
      reportsToVerify={reportsToVerifyCount}
      totalReceivables={totalReceivables}
      lowReagentCount={lowReagents.length}
      estimatedProfit={estimatedProfit ?? 0}
      profitSetupRequired={profitSetupRequired}
      canViewReceivables={canViewReceivables}
      canViewStock={canViewStock}
      canViewProfit={canViewProfit}
      recentInvoices={recentInvoices}
      reagentAlerts={reagentAlerts}
    />
  );
}
