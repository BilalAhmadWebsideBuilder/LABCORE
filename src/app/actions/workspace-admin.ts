"use server";

import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireMembership } from "@/lib/auth/authorization";
import { getDatabaseSetupMessage } from "@/lib/db/migration-status";
import { getSupabaseEnvironment } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AdminActionState = {
  error: string | null;
  success: string | null;
};

const emptyState: AdminActionState = { error: null, success: null };
const id = z.uuid();

function message(error: { code?: string; message: string }) {
  return getDatabaseSetupMessage(error) ?? error.message;
}

const workspaceRoles = [
  "lab_admin", "lab_manager", "receptionist", "technician", "billing_staff", "reporting_doctor",
] as const;

export async function archiveLabItem(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = z.object({
    kind: z.enum(["patient", "test", "category", "doctor", "reagent", "expense"]),
    id,
  }).safeParse({ kind: formData.get("kind"), id: formData.get("id") });
  if (!parsed.success) return { ...emptyState, error: "Select a valid record to archive." };
  const membership = await requireMembership(workspaceRoles);
  const supabase = await createSupabaseServerClient();
  const permissionByKind = {
    patient: "patients.write",
    test: "services.manage",
    category: "services.manage",
    doctor: "doctors.manage",
    reagent: "inventory.manage",
    expense: "expenses.manage",
  } as const;
  const { data: allowed, error: permissionError } = await supabase.rpc("has_lab_permission", {
    target_lab: membership.labId,
    target_permission: permissionByKind[parsed.data.kind],
  });
  if (permissionError) return { ...emptyState, error: message(permissionError) };
  if (!allowed) return { ...emptyState, error: "Your role cannot archive this record." };
  const { error } = await supabase.rpc("archive_lab_item", {
    p_lab_id: membership.labId,
    p_kind: parsed.data.kind,
    p_id: parsed.data.id,
  });
  if (error) {
    console.error("Could not archive record:", error);
    return { ...emptyState, error: message(error) };
  }
  revalidatePath("/lab/trash-bin");
  revalidatePath("/lab/patients");
  revalidatePath("/lab/tests");
  revalidatePath("/lab/referring-doctors");
  revalidatePath("/lab/reagent-stock");
  revalidatePath("/lab/expenses");
  return { ...emptyState, success: "Record moved to the trash bin." };
}

export async function restoreLabItem(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = z.object({
    kind: z.enum(["patient", "test", "category", "doctor", "reagent", "expense"]),
    id,
  }).safeParse({ kind: formData.get("kind"), id: formData.get("id") });
  if (!parsed.success) return { ...emptyState, error: "Select a valid archived record." };
  const membership = await requireMembership(["lab_admin"]);
  const supabase = await createSupabaseServerClient();
  const { data: allowed, error: permissionError } = await supabase.rpc("has_lab_page_access", {
    target_lab: membership.labId,
    target_page: "trash_bin",
  });
  if (permissionError) return { ...emptyState, error: message(permissionError) };
  if (!allowed) return { ...emptyState, error: "Your role cannot restore archived records." };
  const { error } = await supabase.rpc("restore_lab_item", {
    p_lab_id: membership.labId,
    p_kind: parsed.data.kind,
    p_id: parsed.data.id,
  });
  if (error) {
    console.error("Could not restore record:", error);
    return { ...emptyState, error: message(error) };
  }
  revalidatePath("/lab/trash-bin");
  revalidatePath("/lab/patients");
  revalidatePath("/lab/tests");
  revalidatePath("/lab/referring-doctors");
  revalidatePath("/lab/reagent-stock");
  revalidatePath("/lab/expenses");
  return { ...emptyState, success: "Record restored." };
}

export async function saveLabSettings(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = z.object({
    name: z.string().trim().min(2).max(120),
    city: z.string().trim().max(80),
    phone: z.string().trim().max(32),
    email: z.union([z.literal(""), z.email()]),
    address: z.string().trim().max(240),
    currency: z.string().regex(/^[A-Z]{3}$/),
    timezone: z.string().trim().min(1).max(80),
    receiptFormat: z.enum(["thermal_80mm", "a4_lab_memo"]),
    receiptFooter: z.string().trim().max(500),
  }).safeParse({
    name: formData.get("name"),
    city: formData.get("city") || "",
    phone: formData.get("phone") || "",
    email: formData.get("email") || "",
    address: formData.get("address") || "",
    currency: formData.get("currency"),
    timezone: formData.get("timezone"),
    receiptFormat: formData.get("receiptFormat"),
    receiptFooter: formData.get("receiptFooter") || "",
  });
  if (!parsed.success) return { ...emptyState, error: parsed.error.issues[0]?.message ?? "Check settings." };
  const membership = await requireMembership(["lab_admin"]);
  const supabase = await createSupabaseServerClient();
  const { data: allowed, error: permissionError } = await supabase.rpc("has_lab_permission", {
    target_lab: membership.labId,
    target_permission: "settings.manage",
  });
  if (permissionError) return { ...emptyState, error: message(permissionError) };
  if (!allowed) return { ...emptyState, error: "Your role cannot change laboratory settings." };
  const { error } = await supabase.rpc("save_lab_settings", {
    p_lab_id: membership.labId,
    p_name: parsed.data.name,
    p_city: parsed.data.city,
    p_phone: parsed.data.phone,
    p_email: parsed.data.email || null,
    p_address: parsed.data.address,
    p_currency: parsed.data.currency,
    p_timezone: parsed.data.timezone,
    p_receipt_format: parsed.data.receiptFormat,
    p_receipt_footer: parsed.data.receiptFooter,
  });
  if (error) {
    console.error("Could not save laboratory settings:", error);
    return { ...emptyState, error: message(error) };
  }
  const logoDataUrl = formData.get("logoDataUrl");
  if (typeof logoDataUrl === "string" && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(logoDataUrl) && logoDataUrl.length <= 700_000) {
    await supabase.rpc("set_lab_logo_by_admin", {
      p_lab_id: membership.labId,
      p_logo_path: logoDataUrl,
    });
  }
  revalidatePath("/lab/settings");
  revalidatePath("/lab");
  return { ...emptyState, success: "Laboratory settings saved." };
}

export async function saveRetentionPolicy(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = z.object({
    retentionDays: z.coerce.number().int().min(365).max(36500),
    legalHoldEnabled: z.enum(["true", "false"]),
  }).safeParse({
    retentionDays: formData.get("retentionDays"),
    legalHoldEnabled: formData.get("legalHoldEnabled"),
  });
  if (!parsed.success) return { ...emptyState, error: "Choose a retention period between 365 and 36500 days." };

  const membership = await requireMembership(["lab_admin"]);
  const supabase = await createSupabaseServerClient();
  const { data: allowed, error: permissionError } = await supabase.rpc("has_lab_permission", {
    target_lab: membership.labId,
    target_permission: "settings.manage",
  });
  if (permissionError) return { ...emptyState, error: message(permissionError) };
  if (!allowed) return { ...emptyState, error: "Your role cannot change retention settings." };

  const { error } = await supabase.rpc("save_lab_retention_policy", {
    p_lab_id: membership.labId,
    p_retention_days: parsed.data.retentionDays,
    p_legal_hold_enabled: parsed.data.legalHoldEnabled === "true",
  });
  if (error) {
    console.error("Could not save retention policy:", error);
    return { ...emptyState, error: message(error) };
  }
  revalidatePath("/lab/settings");
  return { ...emptyState, success: "Retention policy saved. Clinical records are not automatically deleted." };
}

export async function updateStaffAccess(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = z.object({
    userId: id,
    role: z.enum(workspaceRoles),
    pageKeys: z.array(z.string()).min(1).max(20),
  }).safeParse({
    userId: formData.get("userId"),
    role: formData.get("role"),
    pageKeys: formData.getAll("pageKeys"),
  });
  if (!parsed.success) return { ...emptyState, error: "Select a role and at least one page." };
  const membership = await requireMembership(["lab_admin"]);
  const supabase = await createSupabaseServerClient();
  const { data: allowed, error: permissionError } = await supabase.rpc("has_lab_permission", {
    target_lab: membership.labId,
    target_permission: "roles.manage",
  });
  if (permissionError) return { ...emptyState, error: message(permissionError) };
  if (!allowed) return { ...emptyState, error: "Your role cannot manage staff access." };
  const { error } = await supabase.rpc("set_staff_access", {
    p_lab_id: membership.labId,
    p_user_id: parsed.data.userId,
    p_role: parsed.data.role,
    p_page_keys: parsed.data.pageKeys,
  });
  if (error) {
    console.error("Could not update staff access:", error);
    return { ...emptyState, error: message(error) };
  }
  revalidatePath("/lab/manage-users");
  return { ...emptyState, success: "Staff role and page access updated." };
}

export async function setStaffActive(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = z.object({
    userId: id,
    active: z.enum(["true", "false"]),
  }).safeParse({ userId: formData.get("userId"), active: formData.get("active") });
  if (!parsed.success) return { ...emptyState, error: "Select a valid staff account." };
  const membership = await requireMembership(["lab_admin"]);
  const supabase = await createSupabaseServerClient();
  const { data: allowed, error: permissionError } = await supabase.rpc("has_lab_permission", {
    target_lab: membership.labId,
    target_permission: "staff.manage",
  });
  if (permissionError) return { ...emptyState, error: message(permissionError) };
  if (!allowed) return { ...emptyState, error: "Your role cannot manage staff." };
  const { error } = await supabase.rpc("set_staff_active", {
    p_lab_id: membership.labId,
    p_user_id: parsed.data.userId,
    p_active: parsed.data.active === "true",
  });
  if (error) {
    console.error("Could not update staff status:", error);
    return { ...emptyState, error: message(error) };
  }
  revalidatePath("/lab/manage-users");
  return { ...emptyState, success: parsed.data.active === "true" ? "Staff account activated." : "Staff account deactivated." };
}

export async function inviteLabStaff(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = z.object({
    email: z.email(),
    fullName: z.string().trim().min(2).max(120),
    phone: z.string().trim().max(32),
    role: z.enum(workspaceRoles),
    pageKeys: z.array(z.string()).min(1).max(20),
  }).safeParse({
    email: formData.get("email"),
    fullName: formData.get("fullName"),
    phone: formData.get("phone") || "",
    role: formData.get("role"),
    pageKeys: formData.getAll("pageKeys"),
  });
  if (!parsed.success) return { ...emptyState, error: parsed.error.issues[0]?.message ?? "Check invitation details." };
  const membership = await requireMembership(["lab_admin"]);
  const supabase = await createSupabaseServerClient();
  const { data: allowed, error: permissionError } = await supabase.rpc("has_lab_permission", {
    target_lab: membership.labId,
    target_permission: "staff.manage",
  });
  if (permissionError) return { ...emptyState, error: message(permissionError) };
  if (!allowed) return { ...emptyState, error: "Your role cannot invite staff." };

  const { error } = await supabase.functions.invoke("invite-lab-staff", {
    body: {
      labId: membership.labId,
      email: parsed.data.email,
      fullName: parsed.data.fullName,
      phone: parsed.data.phone || null,
      role: parsed.data.role,
      pageKeys: parsed.data.pageKeys,
    },
  });
  if (error) {
    console.error("Could not invite staff member:", error);
    return {
      ...emptyState,
      error: error.message.includes("not found")
        ? "The staff invitation Edge Function is not deployed."
        : "Invitation failed. Confirm the Edge Function and Auth email settings, then try again.",
    };
  }
  revalidatePath("/lab/manage-users");
  return { ...emptyState, success: "Invitation email sent." };
}

export async function createPrintRequest(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const invoiceId = id.safeParse(formData.get("invoiceId"));
  if (!invoiceId.success) return { ...emptyState, error: "Select a valid invoice." };
  const membership = await requireMembership(workspaceRoles);
  const supabase = await createSupabaseServerClient();
  const { data: allowed, error: permissionError } = await supabase.rpc("has_lab_permission", {
    target_lab: membership.labId,
    target_permission: "print_requests.manage",
  });
  if (permissionError) return { ...emptyState, error: message(permissionError) };
  if (!allowed) return { ...emptyState, error: "Your role cannot request invoice printing." };
  const { error } = await supabase.rpc("create_print_request", {
    p_lab_id: membership.labId,
    p_invoice_id: invoiceId.data,
  });
  if (error) {
    console.error("Could not create print request:", error);
    return { ...emptyState, error: message(error) };
  }
  revalidatePath("/lab/my-print-requests");
  revalidatePath("/lab/print-requests");
  return { ...emptyState, success: "Print request submitted." };
}

export async function reviewPrintRequest(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = z.object({
    requestId: id,
    decision: z.enum(["approved", "rejected", "completed"]),
    reason: z.string().trim().max(240),
  }).safeParse({
    requestId: formData.get("requestId"),
    decision: formData.get("decision"),
    reason: formData.get("reason") || "",
  });
  if (!parsed.success) return { ...emptyState, error: "Select a valid print decision." };
  const membership = await requireMembership(["lab_admin"]);
  const supabase = await createSupabaseServerClient();
  const { data: allowed, error: permissionError } = await supabase.rpc("has_lab_permission", {
    target_lab: membership.labId,
    target_permission: "print_requests.manage",
  });
  if (permissionError) return { ...emptyState, error: message(permissionError) };
  if (!allowed) return { ...emptyState, error: "Your role cannot review print requests." };
  const { error } = await supabase.rpc("review_print_request", {
    p_lab_id: membership.labId,
    p_request_id: parsed.data.requestId,
    p_decision: parsed.data.decision,
    p_reason: parsed.data.reason || null,
  });
  if (error) {
    console.error("Could not review print request:", error);
    return { ...emptyState, error: message(error) };
  }
  revalidatePath("/lab/print-requests");
  revalidatePath("/lab/my-print-requests");
  return { ...emptyState, success: "Print request updated." };
}

function getServiceAdminClient() {
  const env = getSupabaseEnvironment();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!env || !serviceKey) return null;
  return createClient(env.url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function revalidateLabAll() {
  revalidatePath("/lab");
  revalidatePath("/lab/departments");
  revalidatePath("/lab/tests");
  revalidatePath("/lab/patients");
  revalidatePath("/lab/test-billing");
  revalidatePath("/lab/samples");
  revalidatePath("/lab/reports");
  revalidatePath("/lab/invoice-history");
  revalidatePath("/lab/referring-doctors");
  revalidatePath("/lab/reagent-stock");
  revalidatePath("/lab/expenses");
  revalidatePath("/lab/analytics");
  revalidatePath("/lab/settings");
}

export async function loadLabDemoData(
  _previousState: AdminActionState,
): Promise<AdminActionState> {
  const membership = await requireMembership(["lab_admin"]);
  const adminClient = getServiceAdminClient();
  if (!adminClient) {
    return {
      ...emptyState,
      error: "SUPABASE_SERVICE_ROLE_KEY is required on the server to load demo data.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const labId = membership.labId;

  const { data: existingDemo } = await adminClient
    .from("patients")
    .select("id")
    .eq("lab_id", labId)
    .like("patient_code", "DEMO-%")
    .limit(1);

  if (existingDemo && existingDemo.length > 0) {
    return { ...emptyState, success: "Demo data is already loaded in this laboratory." };
  }

  const deptNames = [
    { name: "Hematology", sort_order: 1 },
    { name: "Biochemistry", sort_order: 2 },
    { name: "Immunology", sort_order: 3 },
    { name: "Clinical Pathology", sort_order: 4 },
  ];

  const { data: categories, error: catErr } = await adminClient
    .from("service_categories")
    .upsert(
      deptNames.map((d) => ({ lab_id: labId, ...d })),
      { onConflict: "lab_id,name" },
    )
    .select("id, name");

  if (catErr) return { ...emptyState, error: `Could not create demo departments: ${catErr.message}` };
  const catMap = new Map((categories ?? []).map((c) => [c.name, c.id]));

  const demoTests = [
    { code: "DEMO-CBC", name: "Complete Blood Count (CBC)", category: "Hematology", price: 900 },
    { code: "DEMO-GLU", name: "Fasting Blood Glucose", category: "Biochemistry", price: 450 },
    { code: "DEMO-LFT", name: "Liver Function Test (LFT)", category: "Biochemistry", price: 1500 },
    { code: "DEMO-TSH", name: "Thyroid Stimulating Hormone (TSH)", category: "Immunology", price: 1200 },
    { code: "DEMO-UR", name: "Urine Routine Examination", category: "Clinical Pathology", price: 400 },
  ];

  const { data: insertedServices, error: svcErr } = await adminClient
    .from("services")
    .upsert(
      demoTests.map((t) => ({
        lab_id: labId,
        category_id: catMap.get(t.category) ?? null,
        code: t.code,
        name: t.name,
        service_type: "laboratory",
        price: t.price,
        active: true,
        patient_visible: true,
      })),
      { onConflict: "lab_id,code" },
    )
    .select("id, code");

  if (svcErr) return { ...emptyState, error: `Could not create demo tests: ${svcErr.message}` };
  const svcMap = new Map((insertedServices ?? []).map((s) => [s.code, s.id]));

  await adminClient.from("referring_doctors").insert([
    {
      lab_id: labId,
      full_name: "Dr. Tariq Mahmood",
      clinic: "[Demo] City Medical Center",
      phone: "0300-1112233",
      specialty: "Internal Medicine",
      commission_percent: 10,
    },
    {
      lab_id: labId,
      full_name: "Dr. Nadia Siddiqui",
      clinic: "[Demo] Care Diagnostics",
      phone: "0321-4445566",
      specialty: "Endocrinology",
      commission_percent: 12,
    },
  ]);

  const { data: demoPatients, error: patErr } = await adminClient
    .from("patients")
    .upsert(
      [
        { lab_id: labId, patient_code: "DEMO-P01", full_name: "Ayesha Khan", phone: "0300-0001001" },
        { lab_id: labId, patient_code: "DEMO-P02", full_name: "Hamza Ali", phone: "0300-0001002" },
        { lab_id: labId, patient_code: "DEMO-P03", full_name: "Noor Fatima", phone: "0300-0001003" },
      ],
      { onConflict: "lab_id,patient_code" },
    )
    .select("id, patient_code");

  if (patErr) return { ...emptyState, error: `Could not create demo patients: ${patErr.message}` };
  const patMap = new Map((demoPatients ?? []).map((p) => [p.patient_code, p.id]));

  const future30 = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);
  const future10 = new Date(Date.now() + 10 * 86400_000).toISOString().slice(0, 10);
  const demoReagents = [
    { name: "Glucose Strips (Demo)", quantity: 3, reorder_level: 8, expiry_date: future10, batch_number: "DEMO-B01", unit_price: 450 },
    { name: "Urine Strips (Demo)", quantity: 0, reorder_level: 5, expiry_date: future30, batch_number: "DEMO-B02", unit_price: 380 },
    { name: "CBC Diluent 20L (Demo)", quantity: 14, reorder_level: 4, expiry_date: future30, batch_number: "DEMO-B03", unit_price: 2200 },
  ];
  for (const r of demoReagents) {
    await supabase.rpc("save_lab_reagent", {
      p_lab_id: labId,
      p_id: null,
      p_name: r.name,
      p_quantity: r.quantity,
      p_reorder_level: r.reorder_level,
      p_expiry_date: r.expiry_date,
      p_supplier: "Demo Supplier",
      p_batch_number: r.batch_number,
      p_unit_price: r.unit_price,
      p_storage: "2–8 °C",
    });
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  await adminClient.from("expenses").insert([
    {
      lab_id: labId,
      expense_date: todayStr,
      category: "Supplies",
      note: "[Demo] Sample collection tubes & gloves",
      amount: 650,
      paid_via: "cash",
      receipt_number: "DEMO-EXP-01",
      created_by: membership.userId,
    },
    {
      lab_id: labId,
      expense_date: todayStr,
      category: "Utilities",
      note: "[Demo] Lab backup generator fuel",
      amount: 500,
      paid_via: "cash",
      receipt_number: "DEMO-EXP-02",
      created_by: membership.userId,
    },
  ]);

  const invoicePlans = [
    { patientCode: "DEMO-P01", serviceCodes: ["DEMO-CBC", "DEMO-GLU"], payment: 1350 },
    { patientCode: "DEMO-P02", serviceCodes: ["DEMO-LFT"], payment: 1000 },
    { patientCode: "DEMO-P03", serviceCodes: ["DEMO-TSH", "DEMO-UR"], payment: 1600 },
  ];
  for (const plan of invoicePlans) {
    const pId = patMap.get(plan.patientCode);
    const sIds = plan.serviceCodes.map((c) => svcMap.get(c)).filter((v): v is string => Boolean(v));
    if (pId && sIds.length > 0) {
      await supabase.rpc("create_lab_invoice", {
        p_lab_id: labId,
        p_patient_id: pId,
        p_service_ids: sIds,
        p_discount: 0,
        p_discount_reason: null,
        p_initial_payment: plan.payment,
        p_payment_method: "cash",
      });
    }
  }

  revalidateLabAll();
  return { ...emptyState, success: "Demo data loaded across your laboratory profile." };
}

export async function removeLabDemoData(
  _previousState: AdminActionState,
): Promise<AdminActionState> {
  const membership = await requireMembership(["lab_admin"]);
  const adminClient = getServiceAdminClient();
  if (!adminClient) {
    return {
      ...emptyState,
      error: "SUPABASE_SERVICE_ROLE_KEY is required on the server to remove demo data.",
    };
  }

  const labId = membership.labId;

  const { data: demoPatients } = await adminClient
    .from("patients")
    .select("id")
    .eq("lab_id", labId)
    .like("patient_code", "DEMO-%");

  const demoPatientIds = (demoPatients ?? []).map((p) => p.id);

  if (demoPatientIds.length > 0) {
    const { data: demoInvoices } = await adminClient
      .from("invoices")
      .select("id")
      .eq("lab_id", labId)
      .in("patient_id", demoPatientIds);
    const demoInvoiceIds = (demoInvoices ?? []).map((i) => i.id);

    if (demoInvoiceIds.length > 0) {
      await adminClient.from("print_requests").delete().eq("lab_id", labId).in("invoice_id", demoInvoiceIds);
      await adminClient.from("payments").delete().eq("lab_id", labId).in("invoice_id", demoInvoiceIds);
      await adminClient.from("invoice_items").delete().eq("lab_id", labId).in("invoice_id", demoInvoiceIds);
      await adminClient.from("invoices").delete().eq("lab_id", labId).in("id", demoInvoiceIds);
    }

    await adminClient.from("report_results").delete().eq("lab_id", labId).in("patient_id", demoPatientIds);
    await adminClient.from("reports").delete().eq("lab_id", labId).in("patient_id", demoPatientIds);

    const { data: demoVisits } = await adminClient
      .from("visits")
      .select("id")
      .eq("lab_id", labId)
      .in("patient_id", demoPatientIds);
    const demoVisitIds = (demoVisits ?? []).map((v) => v.id);

    if (demoVisitIds.length > 0) {
      await adminClient.from("samples").delete().eq("lab_id", labId).in("visit_id", demoVisitIds);
      await adminClient.from("order_items").delete().eq("lab_id", labId).in("visit_id", demoVisitIds);
      await adminClient.from("visits").delete().eq("lab_id", labId).in("id", demoVisitIds);
    }

    await adminClient.from("patients").delete().eq("lab_id", labId).in("id", demoPatientIds);
  }

  await adminClient.from("services").delete().eq("lab_id", labId).like("code", "DEMO-%");
  await adminClient.from("referring_doctors").delete().eq("lab_id", labId).like("clinic", "[Demo]%");

  const { data: demoReagents } = await adminClient
    .from("reagent_stock")
    .select("id")
    .eq("lab_id", labId)
    .like("batch_number", "DEMO-%");
  const demoReagentIds = (demoReagents ?? []).map((r) => r.id);
  if (demoReagentIds.length > 0) {
    await adminClient.from("reagent_stock_movements").delete().eq("lab_id", labId).in("reagent_id", demoReagentIds);
    await adminClient.from("reagent_stock").delete().eq("lab_id", labId).in("id", demoReagentIds);
  }

  await adminClient.from("expenses").delete().eq("lab_id", labId).like("receipt_number", "DEMO-%");

  // Clean up demo categories only if no services remain attached
  const { data: demoCats } = await adminClient
    .from("service_categories")
    .select("id")
    .eq("lab_id", labId)
    .in("name", ["Hematology", "Biochemistry", "Immunology", "Clinical Pathology"]);

  for (const cat of demoCats ?? []) {
    const { data: remainingSvc } = await adminClient
      .from("services")
      .select("id")
      .eq("lab_id", labId)
      .eq("category_id", cat.id)
      .limit(1);
    if (!remainingSvc || remainingSvc.length === 0) {
      await adminClient.from("service_categories").delete().eq("lab_id", labId).eq("id", cat.id);
    }
  }

  revalidateLabAll();
  return { ...emptyState, success: "All demo data removed. Your laboratory is fresh." };
}
