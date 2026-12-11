import { redirect } from "next/navigation";
import { PatientDirectory } from "@/components/patients/PatientDirectory";
import { DatabaseSetupNotice } from "@/components/workspace/DatabaseSetupNotice";
import { getDatabaseSetupMessage } from "@/lib/db/migration-status";
import { requireMembership } from "@/lib/auth/authorization";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { connection } from "next/server";

export const instant = false;

export default async function PatientsPage() {
  await connection();
  const membership = await requireMembership([
    "lab_admin", "receptionist", "billing_staff", "reporting_doctor",
  ]);
  const supabase = await createSupabaseServerClient();
  const { data: hasPageAccess, error: pageAccessError } = await supabase.rpc(
    "has_lab_page_access",
    { target_lab: membership.labId, target_page: "patients" },
  );
  if (pageAccessError) {
    const message = getDatabaseSetupMessage(pageAccessError);
    if (message) return <DatabaseSetupNotice message={message} />;
    throw new Error(`Could not verify patient page access: ${pageAccessError.message}`);
  }
  if (!hasPageAccess) redirect("/lab");

  const [{ data: canRead, error: readPermissionError }, { data: canRegister, error: writePermissionError }] =
    await Promise.all([
      supabase.rpc("has_lab_permission", {
        target_lab: membership.labId,
        target_permission: "patients.read",
      }),
      supabase.rpc("has_lab_permission", {
        target_lab: membership.labId,
        target_permission: "patients.write",
      }),
    ]);

  if (readPermissionError) {
    throw new Error(`Could not verify patient access: ${readPermissionError.message}`);
  }
  if (writePermissionError) {
    throw new Error(`Could not verify patient registration access: ${writePermissionError.message}`);
  }
  if (!canRead) redirect("/lab");

  const [
    { data: patients, error },
    { data: invoices },
    { data: payments },
    { data: canPay, error: paymentPermissionError },
    { data: canReadBilling, error: billingReadError },
    { data: labSettings, error: settingsError },
  ] = await Promise.all([
    supabase
      .from("patients")
      .select("id, patient_code, full_name, phone, date_of_birth, gender, created_at")
      .eq("lab_id", membership.labId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("invoices")
      .select("id, patient_id, invoice_number, total, created_at, status")
      .eq("lab_id", membership.labId)
      .neq("status", "void")
      .neq("status", "credited")
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("payments")
      .select("invoice_id, amount")
      .eq("lab_id", membership.labId)
      .is("voided_at", null),
    supabase.rpc("has_lab_permission", {
      target_lab: membership.labId,
      target_permission: "billing.manage",
    }),
    supabase.rpc("has_lab_permission", {
      target_lab: membership.labId,
      target_permission: "billing.read",
    }),
    supabase.from("lab_settings").select("currency").eq("lab_id", membership.labId).maybeSingle(),
  ]);

  if (error) {
    throw new Error(`Could not load patient records: ${error.message}`);
  }
  if (paymentPermissionError) {
    throw new Error(`Could not verify patient payment access: ${paymentPermissionError.message}`);
  }
  if (billingReadError) {
    throw new Error(`Could not verify billing summary access: ${billingReadError.message}`);
  }
  if (settingsError) {
    throw new Error(`Could not load laboratory currency: ${settingsError.message}`);
  }

  const currency = labSettings?.currency ?? "PKR";
  const rangeTo = new Date().toISOString().slice(0, 10);
  const rangeFromAnchor = new Date(`${rangeTo}T12:00:00Z`);
  rangeFromAnchor.setUTCDate(rangeFromAnchor.getUTCDate() - 29);
  const rangeFrom = rangeFromAnchor.toISOString().slice(0, 10);
  let totalReceivables: number | null = null;
  if (canReadBilling) {
    const { data: finance, error: financeError } = await supabase.rpc("lab_financial_summary", {
      p_lab_id: membership.labId,
      p_from: rangeFrom,
      p_to: rangeTo,
    });
    if (financeError) {
      const message = getDatabaseSetupMessage(financeError);
      if (message) return <DatabaseSetupNotice message={message} />;
      throw new Error(`Could not load laboratory receivables: ${financeError.message}`);
    }
    const summary = finance as { outstanding?: number | string } | null;
    totalReceivables = Number(summary?.outstanding ?? 0);
  }

  const paidByInvoice = new Map<string, number>();
  for (const p of payments ?? []) {
    paidByInvoice.set(p.invoice_id, (paidByInvoice.get(p.invoice_id) ?? 0) + Number(p.amount));
  }
  const invoiceSummaries = (invoices ?? []).map((inv) => {
    const paid = paidByInvoice.get(inv.id) ?? 0;
    const total = Number(inv.total);
    return {
      id: inv.id,
      patient_id: inv.patient_id,
      invoice_number: inv.invoice_number,
      created_at: inv.created_at,
      total,
      paid,
      balance: Math.max(0, total - paid),
    };
  });

  return (
    <div className="workspace-page">
      <div className="workspace-page-heading">
        <div>
          <h1>Patients</h1>
          <p className="workspace-page-description">
            Search and manage patient records for this laboratory only.
          </p>
        </div>
        <span className="workspace-count-badge">{patients.length} recent records</span>
      </div>
      {totalReceivables !== null && (
        <section className="card patient-finance-summary">
          <span>Laboratory receivables</span>
          <strong>{currency} {totalReceivables.toLocaleString()}</strong>
        </section>
      )}
      <PatientDirectory
        patients={patients ?? []}
        invoices={invoiceSummaries}
        currency={currency}
        canRegister={canRegister === true}
        canPay={canPay === true}
      />
    </div>
  );
}
