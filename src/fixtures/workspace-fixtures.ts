import {
  buildDemoInvoices,
  DEMO_DEPARTMENTS,
  DEMO_DOCTORS,
  DEMO_PATIENTS,
  DEMO_REAGENTS,
  DEMO_TESTS,
  type DemoInvoice,
} from "@/lib/demo-data";

export type PreviewRole =
  | "admin"
  | "manager"
  | "receptionist"
  | "technician"
  | "accountant"
  | "pathologist"
  | "developer";

export const previewLab = {
  name: "LabCore Central Diagnostics",
  city: "Bahawalpur",
  phone: "+92 62 1234567",
  email: "care@labcore.test",
  address: "12 Medical Avenue, Bahawalpur",
  logoPath: null,
  currency: "PKR",
};

export const previewDepartments = DEMO_DEPARTMENTS.map((department) => department.name);

export const previewTests = DEMO_TESTS.map((test, index) => ({
  id: `preview-test-${index + 1}`,
  code: `DEMO-${test.code}`,
  name: test.name,
  price: test.price,
  category: DEMO_DEPARTMENTS.find((department) => department.key === test.dept)?.name ?? "Uncategorized",
  sampleType: test.sample,
  tatHours: test.etaHours,
  description: test.description,
}));

export const previewPatients = DEMO_PATIENTS.map((patient, index) => ({
  id: `preview-patient-${index + 1}`,
  patient_code: `DEMO-P${String(index + 1).padStart(3, "0")}`,
  full_name: patient.name,
  phone: patient.phone,
  date_of_birth: new Date(Date.UTC(new Date().getUTCFullYear() - patient.age, 0, 15)).toISOString().slice(0, 10),
  gender: patient.gender.toLowerCase(),
  created_at: new Date(Date.UTC(2026, 11, 1)).toISOString(),
}));

export const previewPatientChoices = previewPatients.map((patient) => ({
  id: patient.id,
  label: `${patient.patient_code} · ${patient.full_name}`,
}));

export const previewDoctors = DEMO_DOCTORS.map((doctor, index) => ({
  id: `preview-doctor-${index + 1}`,
  full_name: doctor.name,
}));

export const previewInvoices = buildDemoInvoices().map((invoice: DemoInvoice, index) => {
  const patientIndex = DEMO_PATIENTS.findIndex((patient) => patient.key === invoice.patient);
  const total = invoice.tests.reduce((sum, code) => {
    const test = DEMO_TESTS.find((item) => item.code === code);
    return sum + (test?.price ?? 0);
  }, 0);
  const discounted = total - Math.round(total * invoice.discountPct / 100);
  const paid = Math.round(discounted * invoice.paidPct / 100);
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - invoice.daysAgo);
  date.setUTCHours(invoice.hour, 0, 0, 0);
  return {
    id: `preview-invoice-${index + 1}`,
    patient_id: `preview-patient-${patientIndex + 1}`,
    invoice_number: `INV-2026-${String(index + 1).padStart(4, "0")}`,
    patient_name: DEMO_PATIENTS[patientIndex]?.name ?? "Demo patient",
    created_at: date.toISOString(),
    total: discounted,
    paid,
    balance: discounted - paid,
    status: paid === discounted ? "Paid" : paid > 0 ? "Partially Paid" : "Unpaid",
  };
});

export const previewReagents = DEMO_REAGENTS.map((reagent, index) => ({
  id: `preview-reagent-${index + 1}`,
  name: reagent.name,
  quantity: reagent.qty,
  reorder_level: reagent.reorder,
  expiry_date: new Date(Date.now() + reagent.expiresInDays * 86400000).toISOString().slice(0, 10),
  supplier: reagent.supplier,
  batch_number: `DEMO-${reagent.key.toUpperCase()}`,
  unit_price: reagent.unitPrice,
  storage: reagent.storage,
  movements: [],
}));

export const previewSamples = previewTests.flatMap((test, testIndex) =>
  previewPatients.slice(0, 5).map((patient, patientIndex) => ({
    sample_id: `preview-sample-${testIndex * 5 + patientIndex + 1}`,
    barcode: `S-${String(testIndex * 5 + patientIndex + 1).padStart(6, "0")}`,
    sample_status: patientIndex < 2 ? "pending" : patientIndex < 4 ? "collected" : "processing",
    rejection_reason: null,
    collected_at: patientIndex >= 2 ? new Date(Date.UTC(2026, 11, 12, 9, 15)).toISOString() : null,
    order_item_id: `preview-order-${testIndex * 5 + patientIndex + 1}`,
    assigned_technician_id: null,
    technician_name: patientIndex === 4 ? "Sarah Khan" : null,
    assigned_doctor_id: null,
    doctor_name: null,
    order_status: patientIndex < 2 ? "test_scheduled" : patientIndex < 4 ? "sample_collected" : "in_progress",
    patient_name: patient.full_name,
    patient_code: patient.patient_code,
    test_name: test.name,
  })),
).slice(0, 24);

export const previewStaff = [
  { user_id: "preview-user-admin", full_name: "Lab Administrator", phone: "+92 300 1000001", email: "admin@labcore.test", email_confirmed: true, role: "lab_admin", active: true, page_keys: [], permission_keys: [] },
  { user_id: "preview-user-reception", full_name: "Sara Reception", phone: "+92 300 1000002", email: "reception@labcore.test", email_confirmed: true, role: "receptionist", active: true, page_keys: [], permission_keys: [] },
  { user_id: "preview-user-tech", full_name: "Ali Technician", phone: "+92 300 1000003", email: "tech@labcore.test", email_confirmed: false, role: "technician", active: true, page_keys: [], permission_keys: [] },
];

export const previewNotifications = [
  { name: "Urine dipsticks", quantity: 0, reorderLevel: 5, severity: "b" as const, emoji: "🚫", message: "Out of stock: Urine dipsticks", href: "/lab/reagent-stock" },
  { name: "samples", message: "5 samples waiting for processing", severity: "w" as const, emoji: "🧫", href: "/lab/samples" },
  { name: "reports", message: "4 reports need attention", severity: "w" as const, emoji: "📄", href: "/lab/reports" },
  { name: "prints", message: "2 print requests need review", severity: "w" as const, emoji: "🖨️", href: "/lab/print-requests" },
];

export function previewRoleLabel(role: PreviewRole) {
  return {
    admin: "Lab Admin",
    manager: "Lab Manager",
    receptionist: "Receptionist",
    technician: "Technician",
    accountant: "Billing Staff",
    pathologist: "Reporting Doctor",
    developer: "Platform Developer",
  }[role];
}
