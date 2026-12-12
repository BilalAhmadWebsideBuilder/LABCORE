"use server";

import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireMembership } from "@/lib/auth/authorization";
import {
  buildDemoInvoices,
  DEMO_DEPARTMENTS,
  DEMO_DOCTORS,
  DEMO_EXPENSES,
  DEMO_PATIENTS,
  DEMO_REAGENTS,
  DEMO_TESTS,
} from "@/lib/demo-data";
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

function demoFailure(operation: string, error: { code?: string; message: string }): AdminActionState {
  console.error(`${operation}:`, error);
  return { ...emptyState, error: `${operation}: ${message(error)}` };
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
  _formData: FormData,
): Promise<AdminActionState> {
  return {
    ...emptyState,
    error: "Laboratory identity is protected. Contact a platform developer to request a change.",
  };
}

export async function saveLabReceiptSettings(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = z.object({
    template: z.enum(["thermal", "invoice", "fullpage"]),
    formats: z.array(z.enum(["thermal80", "a5", "a4"])).min(1).max(3),
    terms: z.array(z.string().trim().min(1).max(240)).max(10),
    instructions: z.string().trim().max(1000),
    thankYou: z.string().trim().min(1).max(240),
    signatoryName: z.string().trim().max(120),
    signatoryTitle: z.string().trim().max(120),
  }).safeParse({
    template: formData.get("template"),
    formats: formData.getAll("allowedFormats"),
    terms: String(formData.get("terms") ?? "")
      .split(/\r?\n/)
      .map((term) => term.trim())
      .filter(Boolean),
    instructions: formData.get("instructions") || "",
    thankYou: formData.get("thankYou"),
    signatoryName: formData.get("signatoryName") || "",
    signatoryTitle: formData.get("signatoryTitle") || "",
  });
  if (!parsed.success) {
    return { ...emptyState, error: parsed.error.issues[0]?.message ?? "Check receipt settings." };
  }
  const membership = await requireMembership(workspaceRoles);
  const supabase = await createSupabaseServerClient();
  const { data: allowed, error: permissionError } = await supabase.rpc("has_lab_permission", {
    target_lab: membership.labId,
    target_permission: "settings.manage",
  });
  if (permissionError) return { ...emptyState, error: message(permissionError) };
  if (!allowed) return { ...emptyState, error: "Your role cannot change receipt settings." };
  const { error } = await supabase.rpc("save_lab_receipt_settings", {
    p_lab_id: membership.labId,
    p_template_id: parsed.data.template,
    p_allowed_formats: parsed.data.formats,
    p_terms: parsed.data.terms,
    p_instructions: parsed.data.instructions || null,
    p_thank_you: parsed.data.thankYou,
    p_signatory_name: parsed.data.signatoryName || null,
    p_signatory_title: parsed.data.signatoryTitle || null,
  });
  if (error) {
    console.error("Could not save receipt settings:", error);
    return { ...emptyState, error: message(error) };
  }
  revalidatePath("/lab/settings");
  revalidatePath("/lab/test-billing");
  return { ...emptyState, success: "Receipt settings saved." };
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
    permissionKeys: z.array(z.string()).max(100),
  }).safeParse({
    userId: formData.get("userId"),
    role: formData.get("role"),
    pageKeys: formData.getAll("pageKeys"),
    permissionKeys: formData.getAll("permissionKeys"),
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
  const { error: permissionErrorOverride } = await supabase.rpc("set_staff_permission_overrides", {
    p_lab_id: membership.labId,
    p_user_id: parsed.data.userId,
    p_permission_keys: parsed.data.permissionKeys,
  });
  if (permissionErrorOverride) {
    console.error("Could not update staff permissions:", permissionErrorOverride);
    return { ...emptyState, error: message(permissionErrorOverride) };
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

  const { data: categories, error: categoryError } = await adminClient
    .from("service_categories")
    .select("id, name")
    .eq("lab_id", labId)
    .is("deleted_at", null);
  if (categoryError) return demoFailure("Could not read departments", categoryError);
  const categoryMap = new Map((categories ?? []).map((category) => [category.name, category.id]));
  for (const [index, department] of DEMO_DEPARTMENTS.entries()) {
    let categoryId = categoryMap.get(department.name);
    if (!categoryId) {
      const { data, error } = await adminClient
        .from("service_categories")
        .insert({
          lab_id: labId,
          name: department.name,
          note: department.note,
          sort_order: index + 1,
          is_demo: true,
          demo_key: `department:${department.key}`,
        })
        .select("id")
        .single();
      if (error) return demoFailure(`Could not create demo department ${department.name}`, error);
      categoryId = data.id;
      categoryMap.set(department.name, categoryId);
    }
  }
  const departmentByKey = new Map(DEMO_DEPARTMENTS.map((department) => [department.key, department.name]));

  const servicesToSave = DEMO_TESTS.map((test) => ({
    lab_id: labId,
    category_id: categoryMap.get(departmentByKey.get(test.dept) ?? "") ?? null,
    code: `DEMO-${test.code}`,
    name: test.name,
    description: test.description,
    service_type: "laboratory",
    sample_type: test.sample,
    price: test.price,
    duration_minutes: 15,
    turnaround_minutes: test.etaHours * 60,
    preparation_instructions: test.fasting ? "Fasting required" : null,
    active: true,
    patient_visible: true,
    is_demo: true,
    demo_key: `test:${test.code}`,
  }));
  const { data: services, error: serviceError } = await adminClient
    .from("services")
    .upsert(servicesToSave, { onConflict: "lab_id,code" })
    .select("id, code, price, category_id");
  if (serviceError) return demoFailure("Could not create demo tests", serviceError);
  const serviceMap = new Map((services ?? []).map((service) => [service.code, service]));
  const departmentNameById = new Map([...categoryMap.entries()].map(([name, categoryId]) => [categoryId, name]));

  const doctorMap = new Map<string, string>();
  for (const doctor of DEMO_DOCTORS) {
    const demoKey = `doctor:${doctor.key}`;
    const { data: existing, error: findError } = await adminClient
      .from("referring_doctors")
      .select("id")
      .eq("lab_id", labId)
      .eq("demo_key", demoKey)
      .maybeSingle();
    if (findError) return demoFailure("Could not check demo doctors", findError);
    const values = {
      lab_id: labId,
      full_name: doctor.name,
      clinic: doctor.clinic,
      specialty: doctor.specialty,
      phone: doctor.phone,
      commission_percent: doctor.commissionPct,
      is_demo: true,
      demo_key: demoKey,
    };
    const savedDoctor = existing
      ? await adminClient.from("referring_doctors").update(values).eq("id", existing.id).select("id").single()
      : await adminClient.from("referring_doctors").insert(values).select("id").single();
    if (savedDoctor.error) return demoFailure(`Could not save demo doctor ${doctor.name}`, savedDoctor.error);
    doctorMap.set(doctor.key, savedDoctor.data.id);
  }

  const today = new Date();
  const patientRows = DEMO_PATIENTS.map((patient) => {
    const birthDate = new Date(Date.UTC(today.getUTCFullYear() - patient.age, today.getUTCMonth(), today.getUTCDate()));
    return {
      lab_id: labId,
      patient_code: `DEMO-${patient.key.toUpperCase()}`,
      full_name: patient.name,
      phone: patient.phone,
      date_of_birth: birthDate.toISOString().slice(0, 10),
      gender: patient.gender.toLowerCase(),
      registration_category: patient.category,
      referring_doctor_id: patient.doctor ? doctorMap.get(patient.doctor) ?? null : null,
      is_demo: true,
      demo_key: `patient:${patient.key}`,
    };
  });
  const { data: patients, error: patientError } = await adminClient
    .from("patients")
    .upsert(patientRows, { onConflict: "lab_id,patient_code" })
    .select("id, patient_code");
  if (patientError) return demoFailure("Could not create demo patients", patientError);
  const patientMap = new Map(DEMO_PATIENTS.map((patient) => [
    patient.key,
    patients?.find((saved) => saved.patient_code === `DEMO-${patient.key.toUpperCase()}`)?.id ?? "",
  ]));
  for (const patient of DEMO_PATIENTS) {
    const patientId = patientMap.get(patient.key);
    if (!patientId) return { ...emptyState, error: `Could not resolve demo patient ${patient.name}.` };
    const contacts = [
      patient.email ? { contact_type: "email", value: patient.email, is_primary: true } : null,
      patient.address ? { contact_type: "address", value: patient.address, is_primary: true } : null,
      patient.emergency ? { contact_type: "emergency", value: patient.emergency, is_primary: false } : null,
    ].filter((contact): contact is NonNullable<typeof contact> => contact !== null);
    for (const contact of contacts) {
      const { data: existing, error: contactLookupError } = await adminClient
        .from("patient_contacts")
        .select("id")
        .eq("lab_id", labId)
        .eq("patient_id", patientId)
        .eq("contact_type", contact.contact_type)
        .eq("value", contact.value)
        .maybeSingle();
      if (contactLookupError) return demoFailure("Could not check demo patient contact", contactLookupError);
      if (!existing) {
        const { error } = await adminClient.from("patient_contacts").insert({
          lab_id: labId,
          patient_id: patientId,
          ...contact,
        });
        if (error) return demoFailure("Could not save demo patient contact", error);
      }
    }
    if (patient.clinical) {
      const demoKey = `patient-note:${patient.key}`;
      const { data: existingNote, error: noteLookupError } = await adminClient
        .from("patient_notes")
        .select("id")
        .eq("lab_id", labId)
        .eq("demo_key", demoKey)
        .maybeSingle();
      if (noteLookupError) return demoFailure("Could not check demo patient note", noteLookupError);
      if (existingNote) {
        const { error } = await adminClient.from("patient_notes")
          .update({ note: patient.clinical, is_demo: true })
          .eq("id", existingNote.id)
          .eq("lab_id", labId);
        if (error) return demoFailure("Could not update demo patient note", error);
      } else {
        const { error } = await adminClient.from("patient_notes").insert({
          lab_id: labId,
          patient_id: patientId,
          author_id: membership.userId,
          note: patient.clinical,
          visibility: "clinical",
          is_demo: true,
          demo_key: demoKey,
        });
        if (error) return demoFailure("Could not create demo patient note", error);
      }
    }
  }

  const reagentExpiry = (days: number) => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  };
  for (const reagent of DEMO_REAGENTS) {
    const demoKey = `reagent:${reagent.key}`;
    const { data: existing, error: findError } = await adminClient
      .from("reagent_stock")
      .select("id")
      .eq("lab_id", labId)
      .eq("demo_key", demoKey)
      .maybeSingle();
    if (findError) return demoFailure("Could not check demo reagent", findError);
    if (existing) continue;

    const { data: reagentId, error: saveError } = await supabase.rpc("save_lab_reagent", {
      p_lab_id: labId,
      p_id: null,
      p_values: {
        name: reagent.name,
        reorder_level: reagent.reorder,
        expiry_date: reagentExpiry(reagent.expiresInDays),
        supplier: reagent.supplier,
        batch_number: `DEMO-${reagent.key.toUpperCase()}`,
        unit_price: reagent.unitPrice,
        storage: reagent.storage,
      },
    });
    if (saveError) return demoFailure(`Could not save demo reagent ${reagent.name}`, saveError);
    if (!reagentId) return { ...emptyState, error: `Could not resolve demo reagent ${reagent.name}.` };
    if (reagent.qty > 0) {
      const { error: movementError } = await supabase.rpc("record_lab_reagent_movement", {
        p_lab_id: labId,
        p_reagent_id: reagentId,
        p_movement_type: "received",
        p_quantity: reagent.qty,
        p_note: "Initial demo stock",
        p_reference: `DEMO-${reagent.key}`,
      });
      if (movementError) return demoFailure(`Could not set demo reagent stock ${reagent.name}`, movementError);
      const { error: movementTagError } = await adminClient.from("reagent_stock_movements")
        .update({ is_demo: true, demo_key: `stock-movement:${reagent.key}` })
        .eq("lab_id", labId)
        .eq("reagent_id", reagentId)
        .eq("reference", `DEMO-${reagent.key}`);
      if (movementTagError) return demoFailure(`Could not tag demo stock movement ${reagent.name}`, movementTagError);
    }
    const { error: tagError } = await adminClient.from("reagent_stock")
      .update({ is_demo: true, demo_key: demoKey })
      .eq("id", reagentId)
      .eq("lab_id", labId);
    if (tagError) return demoFailure(`Could not tag demo reagent ${reagent.name}`, tagError);
  }

  const expenseToday = new Date();
  for (const expense of DEMO_EXPENSES) {
    const demoKey = `expense:${expense.key}`;
    const { data: existing, error: findError } = await adminClient
      .from("expenses")
      .select("id")
      .eq("lab_id", labId)
      .eq("demo_key", demoKey)
      .maybeSingle();
    if (findError) return demoFailure("Could not check demo expense", findError);
    if (existing) continue;
    const expenseDate = new Date(expenseToday);
    expenseDate.setUTCDate(expenseDate.getUTCDate() - expense.daysAgo);
    const { error } = await adminClient.from("expenses").insert({
      lab_id: labId,
      expense_date: expenseDate.toISOString().slice(0, 10),
      category: expense.category,
      note: expense.note,
      amount: expense.amount,
      paid_via: expense.via.toLowerCase() === "bank" ? "bank_transfer" : expense.via.toLowerCase(),
      receipt_number: `DEMO-${expense.key.toUpperCase()}`,
      created_by: membership.userId,
      is_demo: true,
      demo_key: demoKey,
    });
    if (error) return demoFailure(`Could not create demo expense ${expense.key}`, error);
  }

  const demoInvoices = buildDemoInvoices();
  for (const [index, plan] of demoInvoices.entries()) {
    const demoKey = `invoice:${plan.key}`;
    const { data: existing, error: findError } = await adminClient
      .from("invoices")
      .select("id")
      .eq("lab_id", labId)
      .eq("demo_key", demoKey)
      .maybeSingle();
    if (findError) return demoFailure("Could not check demo invoice", findError);
    if (existing) continue;

    const patientId = patientMap.get(plan.patient);
    const selectedServices = plan.tests.map((code) => serviceMap.get(`DEMO-${code}`)).filter(Boolean);
    if (!patientId || selectedServices.length !== plan.tests.length) {
      return { ...emptyState, error: `Demo invoice ${plan.key} references missing demo data.` };
    }
    const subtotal = selectedServices.reduce((sum, service) => sum + Number(service?.price ?? 0), 0);
    const discount = Math.round(subtotal * plan.discountPct) / 100;
    const total = subtotal - discount;
    const initialPayment = Math.round(total * plan.paidPct) / 100;
    const { data: createdRows, error: invoiceError } = await supabase.rpc("complete_lab_invoice", {
      p_lab_id: labId,
      p_patient_id: patientId,
      p_new_patient: null,
      p_referring_doctor_id: null,
      p_items: selectedServices.map((service) => ({ service_id: service!.id, quantity: 1 })),
      p_discount: discount,
      p_discount_reason: discount > 0 ? "Demo promotion" : null,
      p_initial_payment: initialPayment,
      p_payment_method: plan.method === "Credit" ? "cash" : plan.method.toLowerCase() === "online" ? "mobile_wallet" : plan.method.toLowerCase(),
    });
    if (invoiceError) return demoFailure(`Could not create demo invoice ${plan.key}`, invoiceError);
    const created = Array.isArray(createdRows) ? createdRows[0] as {
      invoice_id: string;
      visit_code: string;
    } | undefined : undefined;
    if (!created) return { ...emptyState, error: `Demo invoice ${plan.key} returned no invoice record.` };

    const issuedAt = new Date();
    issuedAt.setUTCDate(issuedAt.getUTCDate() - plan.daysAgo);
    issuedAt.setUTCHours(plan.hour, 0, 0, 0);
    const { error: invoiceTagError } = await adminClient.from("invoices")
      .update({ is_demo: true, demo_key: demoKey, created_at: issuedAt.toISOString() })
      .eq("id", created.invoice_id)
      .eq("lab_id", labId);
    if (invoiceTagError) return demoFailure(`Could not tag demo invoice ${plan.key}`, invoiceTagError);

    const { data: visit, error: visitError } = await adminClient.from("visits")
      .select("id")
      .eq("lab_id", labId)
      .eq("visit_code", created.visit_code)
      .single();
    if (visitError) return demoFailure(`Could not resolve demo visit ${plan.key}`, visitError);
    const { error: visitTagError } = await adminClient.from("visits")
      .update({ is_demo: true, demo_key: `visit:${plan.key}`, created_at: issuedAt.toISOString() })
      .eq("id", visit.id)
      .eq("lab_id", labId);
    if (visitTagError) return demoFailure(`Could not tag demo visit ${plan.key}`, visitTagError);

    const { data: orderItems, error: orderError } = await adminClient.from("order_items")
      .select("id, service_id")
      .eq("lab_id", labId)
      .eq("visit_id", visit.id);
    if (orderError) return demoFailure(`Could not read demo orders ${plan.key}`, orderError);
    const reportStatus = plan.daysAgo > 10 ? "published" : plan.daysAgo > 2 ? "entered" : "awaiting_result";
    for (const orderItem of orderItems ?? []) {
      const service = selectedServices.find((item) => item?.id === orderItem.service_id);
      const serviceCode = plan.tests.find((code) => serviceMap.get(`DEMO-${code}`)?.id === orderItem.service_id) ?? "item";
      const { error: itemTagError } = await adminClient.from("order_items")
        .update({
          is_demo: true,
          demo_key: `order:${plan.key}:${serviceCode}`,
          status: reportStatus === "published" ? "report_available" : reportStatus === "entered" ? "in_progress" : "test_scheduled",
          created_at: issuedAt.toISOString(),
        })
        .eq("id", orderItem.id)
        .eq("lab_id", labId);
      if (itemTagError) return demoFailure(`Could not tag demo order ${plan.key}`, itemTagError);

      const { error: itemInvoiceTagError } = await adminClient.from("invoice_items")
        .update({
          department: departmentNameById.get(service?.category_id ?? "") ?? "Uncategorized",
          is_demo: true,
          demo_key: `invoice-item:${plan.key}:${serviceCode}`,
        })
        .eq("lab_id", labId)
        .eq("invoice_id", created.invoice_id)
        .eq("order_item_id", orderItem.id);
      if (itemInvoiceTagError) return demoFailure(`Could not tag demo invoice item ${plan.key}`, itemInvoiceTagError);

      const { error: sampleTagError } = await adminClient.from("samples")
        .update({
          is_demo: true,
          demo_key: `sample:${plan.key}:${serviceCode}`,
          status: plan.daysAgo > 2 ? "collected" : "pending",
          collected_at: plan.daysAgo > 2 ? issuedAt.toISOString() : null,
          collected_by: plan.daysAgo > 2 ? membership.userId : null,
          created_at: issuedAt.toISOString(),
        })
        .eq("lab_id", labId)
        .eq("order_item_id", orderItem.id);
      if (sampleTagError) return demoFailure(`Could not tag demo sample ${plan.key}`, sampleTagError);

      const { error: reportTagError } = await adminClient.from("report_results")
        .update({
          is_demo: true,
          demo_key: `report:${plan.key}:${serviceCode}`,
          status: reportStatus,
          entered_by: reportStatus === "awaiting_result" ? null : membership.userId,
          entered_at: reportStatus === "awaiting_result" ? null : issuedAt.toISOString(),
          reviewed_by: reportStatus === "published" ? membership.userId : null,
          reviewed_at: reportStatus === "published" ? issuedAt.toISOString() : null,
          published_by: reportStatus === "published" ? membership.userId : null,
          published_at: reportStatus === "published" ? issuedAt.toISOString() : null,
          created_at: issuedAt.toISOString(),
        })
        .eq("lab_id", labId)
        .eq("order_item_id", orderItem.id);
      if (reportTagError) return demoFailure(`Could not tag demo report ${plan.key}`, reportTagError);
    }

    const { error: paymentTagError } = await adminClient.from("payments")
      .update({ is_demo: true, demo_key: `payment:${plan.key}`, received_at: issuedAt.toISOString() })
      .eq("lab_id", labId)
      .eq("invoice_id", created.invoice_id);
    if (paymentTagError) return demoFailure(`Could not tag demo payment ${plan.key}`, paymentTagError);
    const { error: receiptTagError } = await adminClient.from("receipts")
      .update({ is_demo: true, demo_key: `receipt:${plan.key}`, created_at: issuedAt.toISOString() })
      .eq("lab_id", labId)
      .eq("invoice_id", created.invoice_id);
    if (receiptTagError) return demoFailure(`Could not tag demo receipt ${plan.key}`, receiptTagError);
    if (index % 10 === 0) revalidateLabAll();
  }

  revalidateLabAll();
  return { ...emptyState, success: "Demo data loaded or refreshed without duplicating tagged records." };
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

  const { data: demoInvoices, error: invoiceLookupError } = await adminClient
    .from("invoices")
    .select("id, visit_id")
    .eq("lab_id", labId)
    .eq("is_demo", true);
  if (invoiceLookupError) return demoFailure("Could not find tagged demo invoices", invoiceLookupError);
  const protectedInvoiceIds: string[] = [];
  for (const invoice of demoInvoices ?? []) {
    const [{ count: realPaymentCount, error: paymentCheckError }, { count: printRequestCount, error: printCheckError }] =
      await Promise.all([
        adminClient.from("payments").select("id", { count: "exact", head: true })
          .eq("lab_id", labId).eq("invoice_id", invoice.id).eq("is_demo", false),
        adminClient.from("print_requests").select("id", { count: "exact", head: true })
          .eq("lab_id", labId).eq("invoice_id", invoice.id),
      ]);
    if (paymentCheckError) return demoFailure("Could not check demo invoice payments", paymentCheckError);
    if (printCheckError) return demoFailure("Could not check demo invoice print requests", printCheckError);
    if ((realPaymentCount ?? 0) > 0 || (printRequestCount ?? 0) > 0) {
      protectedInvoiceIds.push(invoice.id);
      continue;
    }
  }

  if (protectedInvoiceIds.length > 0) {
    const { error: invoicePreserveError } = await adminClient.from("invoices")
      .update({ is_demo: false, demo_key: null })
      .eq("lab_id", labId).in("id", protectedInvoiceIds);
    if (invoicePreserveError) return demoFailure("Could not preserve demo invoices with real activity", invoicePreserveError);
    for (const invoiceId of protectedInvoiceIds) {
      const { data: invoice, error: invoiceReadError } = await adminClient.from("invoices")
        .select("visit_id").eq("lab_id", labId).eq("id", invoiceId).single();
      if (invoiceReadError) return demoFailure("Could not read protected demo invoice", invoiceReadError);
      const { error: paymentPreserveError } = await adminClient.from("payments")
        .update({ is_demo: false, demo_key: null })
        .eq("lab_id", labId).eq("invoice_id", invoiceId);
      if (paymentPreserveError) return demoFailure("Could not preserve invoice payments", paymentPreserveError);
      const { error: receiptPreserveError } = await adminClient.from("receipts")
        .update({ is_demo: false, demo_key: null })
        .eq("lab_id", labId).eq("invoice_id", invoiceId);
      if (receiptPreserveError) return demoFailure("Could not preserve invoice receipts", receiptPreserveError);
      const { error: itemPreserveError } = await adminClient.from("invoice_items")
        .update({ is_demo: false, demo_key: null })
        .eq("lab_id", labId).eq("invoice_id", invoiceId);
      if (itemPreserveError) return demoFailure("Could not preserve invoice items", itemPreserveError);
      if (!invoice.visit_id) continue;
      const { error: visitPreserveError } = await adminClient.from("visits")
        .update({ is_demo: false, demo_key: null })
        .eq("lab_id", labId).eq("id", invoice.visit_id);
      if (visitPreserveError) return demoFailure("Could not preserve invoice visit", visitPreserveError);
      const { data: orderItems, error: orderReadError } = await adminClient.from("order_items")
        .select("id").eq("lab_id", labId).eq("visit_id", invoice.visit_id);
      if (orderReadError) return demoFailure("Could not read protected invoice orders", orderReadError);
      const orderItemIds = (orderItems ?? []).map((item) => item.id);
      if (orderItemIds.length === 0) continue;
      const { error: orderPreserveError } = await adminClient.from("order_items")
        .update({ is_demo: false, demo_key: null })
        .eq("lab_id", labId).in("id", orderItemIds);
      if (orderPreserveError) return demoFailure("Could not preserve invoice orders", orderPreserveError);
      const { error: samplePreserveError } = await adminClient.from("samples")
        .update({ is_demo: false, demo_key: null })
        .eq("lab_id", labId).in("order_item_id", orderItemIds);
      if (samplePreserveError) return demoFailure("Could not preserve invoice samples", samplePreserveError);
      const { error: reportPreserveError } = await adminClient.from("report_results")
        .update({ is_demo: false, demo_key: null })
        .eq("lab_id", labId).in("order_item_id", orderItemIds);
      if (reportPreserveError) return demoFailure("Could not preserve invoice reports", reportPreserveError);
    }
  }

  const invoiceIds = (demoInvoices ?? [])
    .filter((invoice) => !protectedInvoiceIds.includes(invoice.id))
    .map((invoice) => invoice.id);
  if (invoiceIds.length > 0) {
    const { error: printError } = await adminClient.from("print_requests").delete()
      .eq("lab_id", labId).in("invoice_id", invoiceIds);
    if (printError) return demoFailure("Could not remove demo print requests", printError);
    const { error: receiptError } = await adminClient.from("receipts").delete()
      .eq("lab_id", labId).in("invoice_id", invoiceIds).eq("is_demo", true);
    if (receiptError) return demoFailure("Could not remove demo receipts", receiptError);
    const { error: paymentError } = await adminClient.from("payments").delete()
      .eq("lab_id", labId).in("invoice_id", invoiceIds).eq("is_demo", true);
    if (paymentError) return demoFailure("Could not remove demo payments", paymentError);
    const { error: itemError } = await adminClient.from("invoice_items").delete()
      .eq("lab_id", labId).in("invoice_id", invoiceIds).eq("is_demo", true);
    if (itemError) return demoFailure("Could not remove demo invoice items", itemError);
    const { error } = await adminClient.from("invoices").delete().eq("lab_id", labId).in("id", invoiceIds);
    if (error) return demoFailure("Could not remove demo invoices", error);
  }

  const { error: resultsError } = await adminClient.from("report_results").delete()
    .eq("lab_id", labId).eq("is_demo", true);
  if (resultsError) return demoFailure("Could not remove demo results", resultsError);
  const { error: reportsError } = await adminClient.from("reports").delete()
    .eq("lab_id", labId).eq("is_demo", true);
  if (reportsError) return demoFailure("Could not remove demo reports", reportsError);
  const { error: samplesError } = await adminClient.from("samples").delete()
    .eq("lab_id", labId).eq("is_demo", true);
  if (samplesError) return demoFailure("Could not remove demo samples", samplesError);
  const { error: orderItemsError } = await adminClient.from("order_items").delete()
    .eq("lab_id", labId).eq("is_demo", true);
  if (orderItemsError) return demoFailure("Could not remove demo orders", orderItemsError);
  const { error: visitsError } = await adminClient.from("visits").delete()
    .eq("lab_id", labId).eq("is_demo", true);
  if (visitsError) return demoFailure("Could not remove demo visits", visitsError);

  const { data: demoExpenses, error: expenseLookupError } = await adminClient.from("expenses")
    .select("id").eq("lab_id", labId).eq("is_demo", true);
  if (expenseLookupError) return demoFailure("Could not find tagged demo expenses", expenseLookupError);
  if (demoExpenses?.length) {
    const { error } = await adminClient.from("expenses").delete()
      .eq("lab_id", labId).in("id", demoExpenses.map((expense) => expense.id));
    if (error) return demoFailure("Could not remove demo expenses", error);
  }

  const { data: demoReagents, error: reagentLookupError } = await adminClient.from("reagent_stock")
    .select("id").eq("lab_id", labId).eq("is_demo", true);
  if (reagentLookupError) return demoFailure("Could not find tagged demo reagents", reagentLookupError);
  const reagentIds = (demoReagents ?? []).map((reagent) => reagent.id);
  if (reagentIds.length > 0) {
    const { error: movementError } = await adminClient.from("reagent_stock_movements").delete()
      .eq("lab_id", labId).eq("is_demo", true).in("reagent_id", reagentIds);
    if (movementError) return demoFailure("Could not remove demo stock movements", movementError);
    for (const reagentId of reagentIds) {
      const { count, error: remainingMovementError } = await adminClient.from("reagent_stock_movements")
        .select("id", { count: "exact", head: true })
        .eq("lab_id", labId)
        .eq("reagent_id", reagentId);
      if (remainingMovementError) return demoFailure("Could not check demo reagent usage", remainingMovementError);
      if ((count ?? 0) > 0) continue;
      const { error } = await adminClient.from("reagent_stock").delete()
        .eq("lab_id", labId).eq("id", reagentId).eq("is_demo", true);
      if (error) return demoFailure("Could not remove unused demo reagent", error);
    }
  }

  const { data: demoPatients, error: patientLookupError } = await adminClient.from("patients")
    .select("id").eq("lab_id", labId).eq("is_demo", true);
  if (patientLookupError) return demoFailure("Could not find tagged demo patients", patientLookupError);
  for (const patient of demoPatients ?? []) {
    const [
      { count: invoiceCount, error: invoiceError },
      { count: visitCount, error: visitError },
      { count: reportCount, error: reportError },
      { count: appointmentCount, error: appointmentError },
      { count: accountCount, error: accountError },
      { count: tokenCount, error: tokenError },
    ] = await Promise.all([
      adminClient.from("invoices").select("id", { count: "exact", head: true })
        .eq("lab_id", labId).eq("patient_id", patient.id),
      adminClient.from("visits").select("id", { count: "exact", head: true })
        .eq("lab_id", labId).eq("patient_id", patient.id),
      adminClient.from("reports").select("id", { count: "exact", head: true })
        .eq("lab_id", labId).eq("patient_id", patient.id),
      adminClient.from("appointments").select("id", { count: "exact", head: true })
        .eq("lab_id", labId).eq("patient_id", patient.id),
      adminClient.from("patient_accounts").select("id", { count: "exact", head: true })
        .eq("lab_id", labId).eq("patient_id", patient.id),
      adminClient.from("portal_tokens").select("id", { count: "exact", head: true })
        .eq("lab_id", labId).eq("patient_id", patient.id),
    ]);
    if (invoiceError) return demoFailure("Could not check demo patient invoices", invoiceError);
    if (visitError) return demoFailure("Could not check demo patient visits", visitError);
    if (reportError) return demoFailure("Could not check demo patient reports", reportError);
    if (appointmentError) return demoFailure("Could not check demo patient appointments", appointmentError);
    if (accountError) return demoFailure("Could not check demo patient accounts", accountError);
    if (tokenError) return demoFailure("Could not check demo patient portal tokens", tokenError);
    if (
      (invoiceCount ?? 0) > 0
      || (visitCount ?? 0) > 0
      || (reportCount ?? 0) > 0
      || (appointmentCount ?? 0) > 0
      || (accountCount ?? 0) > 0
      || (tokenCount ?? 0) > 0
    ) continue;
    const { error } = await adminClient.from("patients").delete()
      .eq("lab_id", labId).eq("id", patient.id).eq("is_demo", true);
    if (error) return demoFailure("Could not remove unused demo patient", error);
  }

  const { data: demoDoctors, error: doctorLookupError } = await adminClient.from("referring_doctors")
    .select("id").eq("lab_id", labId).eq("is_demo", true);
  if (doctorLookupError) return demoFailure("Could not find tagged demo doctors", doctorLookupError);
  for (const doctor of demoDoctors ?? []) {
    const [{ count: patientCount, error: patientError }, { count: visitCount, error: visitError }] = await Promise.all([
      adminClient.from("patients").select("id", { count: "exact", head: true })
        .eq("lab_id", labId).eq("referring_doctor_id", doctor.id),
      adminClient.from("visits").select("id", { count: "exact", head: true })
        .eq("lab_id", labId).eq("referring_doctor_id", doctor.id),
    ]);
    if (patientError) return demoFailure("Could not check demo doctor patients", patientError);
    if (visitError) return demoFailure("Could not check demo doctor visits", visitError);
    if ((patientCount ?? 0) > 0 || (visitCount ?? 0) > 0) continue;
    const { error } = await adminClient.from("referring_doctors").delete()
      .eq("lab_id", labId).eq("id", doctor.id).eq("is_demo", true);
    if (error) return demoFailure("Could not remove unused demo doctor", error);
  }

  const { data: demoServices, error: serviceLookupError } = await adminClient.from("services")
    .select("id").eq("lab_id", labId).eq("is_demo", true);
  if (serviceLookupError) return demoFailure("Could not find tagged demo tests", serviceLookupError);
  for (const service of demoServices ?? []) {
    const { count, error: orderLookupError } = await adminClient.from("order_items")
      .select("id", { count: "exact", head: true })
      .eq("lab_id", labId).eq("service_id", service.id);
    if (orderLookupError) return demoFailure("Could not check demo test usage", orderLookupError);
    if ((count ?? 0) > 0) continue;
    const { error } = await adminClient.from("services").delete()
      .eq("lab_id", labId).eq("id", service.id).eq("is_demo", true);
    if (error) return demoFailure("Could not remove unused demo test", error);
  }

  const { data: demoCategories, error: categoryLookupError } = await adminClient.from("service_categories")
    .select("id").eq("lab_id", labId).eq("is_demo", true);
  if (categoryLookupError) return demoFailure("Could not find tagged demo departments", categoryLookupError);
  for (const category of demoCategories ?? []) {
    const { count, error: serviceCountError } = await adminClient.from("services")
      .select("id", { count: "exact", head: true })
      .eq("lab_id", labId).eq("category_id", category.id);
    if (serviceCountError) return demoFailure("Could not check demo department usage", serviceCountError);
    if ((count ?? 0) > 0) continue;
    const { error } = await adminClient.from("service_categories").delete()
      .eq("lab_id", labId).eq("id", category.id).eq("is_demo", true);
    if (error) return demoFailure("Could not remove unused demo department", error);
  }

  revalidateLabAll();
  return { ...emptyState, success: "Tagged demo records were removed; demo records used by real activity were kept." };
}
