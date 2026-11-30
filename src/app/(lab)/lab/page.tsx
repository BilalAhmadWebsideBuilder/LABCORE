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

function shortDayLabel(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en", {
      timeZone,
      weekday: "short",
      day: "numeric",
    }).format(date);
  } catch {
    return date.toISOString().slice(5, 10);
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
      .select("timezone")
      .eq("lab_id", membership.labId)
      .maybeSingle(),
    supabase
      .from("invoices")
      .select("id, invoice_number, total, created_at, status, patients(full_name)")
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

  let estimatedProfit: number | null = null;
  let profitSetupRequired = false;

  const canViewProfit = ["lab_admin", "billing_staff"].includes(membership.role);
  const canViewReceivables = ["lab_admin", "billing_staff", "receptionist"].includes(membership.role);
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

  const now = new Date();
  const todayKey = dateKeyInTimezone(now, timeZone);

  const todaysInvoices = invoices.filter(
    (inv) => inv.created_at && dateKeyInTimezone(new Date(inv.created_at), timeZone) === todayKey,
  );
  const todayTotal = todaysInvoices.reduce((acc, inv) => acc + (Number(inv.total) || 0), 0);

  const pipeline = {
    collected: samples.filter((s) => s.status === "collected" || s.status === "pending").length,
    processing: samples.filter((s) => s.status === "processing").length,
    done: samples.filter((s) => s.status === "done").length,
  };

  const reportsToVerifyCount = reports.filter(
    (r) => r.status === "entered" || r.status === "pending_review",
  ).length;

  const totalReceivables = invoices
    .filter((inv) => inv.status === "open" || inv.status === "partially_paid")
    .reduce((acc, inv) => acc + (Number(inv.total) || 0), 0);

  const lowReagents = reagents.filter(
    (r) => Number(r.quantity) <= Number(r.reorder_level),
  );

  const recentInvoices: DashboardInvoice[] = invoices.slice(0, 5).map((inv) => {
    const patientRecord = Array.isArray(inv.patients) ? inv.patients[0] : inv.patients;
    return {
      no: inv.invoice_number || `INV-${inv.id.slice(0, 6)}`,
      patientName: patientRecord?.full_name || "Patient",
      total: Number(inv.total) || 0,
      paid: Number(inv.total) || 0,
      date: inv.created_at ? dateKeyInTimezone(new Date(inv.created_at), timeZone) : "",
    };
  });

  const reagentAlerts: DashboardReagent[] = lowReagents.map((r) => ({
    name: r.name,
    quantity: Number(r.quantity),
    min: Number(r.reorder_level),
    expiryDate: r.expiry_date,
  }));

  // Real 7-day collections in lab timezone (zero when no sales)
  const dayBuckets = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(now.getTime() - (6 - idx) * 86400_000);
    return {
      key: dateKeyInTimezone(d, timeZone),
      day: shortDayLabel(d, timeZone),
      isToday: idx === 6,
      value: 0,
    };
  });
  const bucketMap = new Map(dayBuckets.map((b) => [b.key, b]));
  for (const inv of invoices) {
    if (!inv.created_at) continue;
    const key = dateKeyInTimezone(new Date(inv.created_at), timeZone);
    const bucket = bucketMap.get(key);
    if (bucket) bucket.value += Number(inv.total) || 0;
  }

  const collections7Days = dayBuckets.map(({ day, value, isToday }) => ({
    day,
    value,
    isToday,
  }));
  const total7DaySum = collections7Days.reduce((a, b) => a + b.value, 0);
  const dailyAverage = Math.round(total7DaySum / 7);
  const bestDay =
    total7DaySum > 0
      ? collections7Days.reduce((best, cur) => (cur.value > best.value ? cur : best)).day
      : "—";

  return (
    <DashboardView
      userName={profile?.full_name || "Staff"}
      userRole={membership.role}
      todayCollection={todayTotal}
      invoiceCount={todaysInvoices.length}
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
      samplePipeline={pipeline}
      departmentRevenue={[]}
      collections7Days={collections7Days}
      total7DaySum={total7DaySum}
      dailyAverage={dailyAverage}
      bestDay={bestDay}
    />
  );
}
