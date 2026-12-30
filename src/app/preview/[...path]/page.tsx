import { notFound } from "next/navigation";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { PatientDirectory } from "@/components/patients/PatientDirectory";
import {
  AnalyticsCards,
  InvoiceBuilder,
  InvoiceHistory,
  ReagentsManager,
  SampleQueue,
  StaffManager,
  SettingsForm,
} from "@/components/workspace/WorkspaceModules";
import {
  previewLab,
  previewDepartments,
  previewInvoices,
  previewNotifications,
  previewPatientChoices,
  previewPatients,
  previewReagents,
  previewRoleLabel,
  previewSamples,
  previewStaff,
  previewTests,
  previewDoctors,
  type PreviewRole,
} from "@/fixtures/workspace-fixtures";

const pageTitles: Record<string, { label: string; emoji: string }> = {
  dashboard: { label: "Dashboard", emoji: "🏠" },
  "test-billing": { label: "Test Billing", emoji: "🧾" },
  tests: { label: "Tests", emoji: "🧪" },
  departments: { label: "Departments", emoji: "🗂️" },
  analytics: { label: "Analytics", emoji: "📈" },
  samples: { label: "Samples", emoji: "🧫" },
  patients: { label: "Patients", emoji: "👥" },
  reports: { label: "Reports", emoji: "📄" },
  "invoice-history": { label: "Invoice History", emoji: "📚" },
  "reagent-stock": { label: "Reagent Stock", emoji: "📦" },
  expenses: { label: "Expenses", emoji: "💸" },
  settings: { label: "Settings", emoji: "⚙️" },
  users: { label: "Manage Users", emoji: "🔐" },
  help: { label: "Help", emoji: "❓" },
  labs: { label: "Labs", emoji: "🏢" },
};

export default async function PreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ path: string[] }>;
  searchParams: Promise<{ role?: string; theme?: string; text?: string }>;
}) {
  if (process.env.NODE_ENV === "production" || process.env.LABCORE_PREVIEW !== "true") {
    notFound();
  }

  const [{ path }, query] = await Promise.all([params, searchParams]);
  const page = path?.[0] ?? "dashboard";
  const title = pageTitles[page];
  if (!title) notFound();

  const role = (["admin", "manager", "receptionist", "technician", "accountant", "pathologist", "developer"].includes(query.role ?? "")
    ? query.role
    : "admin") as PreviewRole;
  const isDark = query.theme === "dark";
  const isLarge = query.text === "large";

  const now = new Date("2026-12-14T12:00:00Z");
  const paidToday = previewInvoices.filter((invoice) => {
    const date = new Date(invoice.created_at);
    return date.toISOString().slice(0, 10) === now.toISOString().slice(0, 10);
  }).reduce((sum, invoice) => sum + invoice.paid, 0);
  const receivables = previewInvoices.reduce((sum, invoice) => sum + invoice.balance, 0);

  let content;
  if (page === "dashboard") {
    content = (
      <DashboardView
        userName="Lab Administrator"
        userRole="lab_admin"
        currency="PKR"
        todayCollection={paidToday || 4450}
        invoiceCount={previewInvoices.filter((invoice) => new Date(invoice.created_at).toISOString().slice(0, 10) === now.toISOString().slice(0, 10)).length}
        samplesInProgress={5}
        reportsToVerify={4}
        totalReceivables={receivables}
        lowReagentCount={previewReagents.filter((reagent) => reagent.quantity <= reagent.reorder_level).length}
        estimatedProfit={181500}
        canViewReceivables
        canViewStock
        canViewProfit
        recentInvoices={previewInvoices.slice(0, 5).map((invoice) => ({
          no: invoice.invoice_number,
          patientName: invoice.patient_name,
          total: invoice.total,
          paid: invoice.paid,
          date: new Date(invoice.created_at).toISOString().slice(0, 10),
        }))}
        reagentAlerts={previewReagents.filter((reagent) => reagent.quantity <= reagent.reorder_level).map((reagent) => ({
          name: reagent.name,
          quantity: reagent.quantity,
          min: reagent.reorder_level,
          expiryDate: reagent.expiry_date,
        }))}
      />
    );
  } else if (page === "analytics") {
    const byDepartment = previewDepartments.map((department) => ({
      department,
      revenue: previewInvoices.reduce((sum, invoice) => {
        const index = previewDepartments.indexOf(department);
        return sum + (index % 6 === 0 ? invoice.paid : 0);
      }, 0),
    })).filter((item) => item.revenue > 0);
    content = (
      <div className="workspace-page">
        <AnalyticsCards
          values={{
            patients: previewPatients.length,
            visits: previewInvoices.length,
            pending_samples: 5,
            pending_reports: 4,
            revenue: previewInvoices.reduce((sum, invoice) => sum + invoice.paid, 0),
            outstanding: receivables,
            expenses: 331700,
            estimated_margin: 9450,
          }}
          byDepartment={byDepartment}
          currency="PKR"
          collectionsByDay={Array.from({ length: 7 }, (_, index) => ({
            date: new Date(Date.UTC(2026, 11, 8 + index)).toISOString().slice(0, 10),
            amount: 1800 + index * 750,
          }))}
          samplePipeline={{ collected: 8, processing: 5, done: 11 }}
        />
      </div>
    );
  } else if (page === "test-billing") {
    content = (
      <div className="workspace-page">
        <InvoiceBuilder
          patients={previewPatientChoices}
          tests={previewTests}
          categories={previewDepartments}
          doctors={previewDoctors}
          labMeta={{
            labName: previewLab.name,
            address: previewLab.address,
            city: previewLab.city,
            phone: previewLab.phone,
            email: previewLab.email,
            currency: "PKR",
            receiptFormat: "thermal_80mm",
            receiptFooter: "Thank you for choosing LabCore.",
            receiptTemplate: "thermal",
            allowedFormats: ["thermal80", "a5", "a4"],
            receiptTerms: ["Please retain this invoice.", "Clinical values require physician interpretation."],
            receiptInstructions: "Bring the invoice for repeat or follow-up tests.",
            receiptThankYou: "Thank you for choosing LabCore.",
            receiptSignatoryName: "Dr. Sara Malik",
            receiptSignatoryTitle: "Chief Pathologist",
          }}
          canDiscount={role === "admin" || role === "manager" || role === "receptionist"}
          canRegisterPatient
          previewMode
        />
      </div>
    );
  } else if (page === "patients") {
    content = (
      <div className="workspace-page">
        <PatientDirectory
          patients={previewPatients}
          invoices={previewInvoices.map((invoice) => ({
            id: invoice.id,
            patient_id: invoice.patient_id,
            invoice_number: invoice.invoice_number,
            created_at: invoice.created_at,
            total: invoice.total,
            paid: invoice.paid,
            balance: invoice.balance,
          }))}
          currency="PKR"
          canRegister
          canPay
        />
      </div>
    );
  } else if (page === "samples") {
    const sampleRows = previewSamples.map((sample) => ({
      id: sample.sample_id,
      barcode: sample.barcode,
      status: sample.sample_status,
      rejection_reason: sample.rejection_reason,
      collected_at: sample.collected_at,
      order_item_id: sample.order_item_id,
      assigned_technician_id: sample.assigned_technician_id,
      technician_name: sample.technician_name,
      assigned_doctor_id: sample.assigned_doctor_id,
      doctor_name: sample.doctor_name,
      order_status: sample.order_status,
      patient_name: sample.patient_name,
      patient_code: sample.patient_code,
      test_name: sample.test_name,
    }));
    content = (
      <div className="workspace-page">
        <SampleQueue
          samples={sampleRows}
          assignableStaff={previewStaff}
          canAssign
          canUpdate
        />
      </div>
    );
  } else if (page === "invoice-history") {
    content = (
      <div className="workspace-page">
        <InvoiceHistory
          invoices={previewInvoices}
          currency="PKR"
          canPay
          canRequestPrint
        />
      </div>
    );
  } else if (page === "reagent-stock") {
    content = (
      <div className="workspace-page">
        <ReagentsManager
          rows={previewReagents.map((reagent) => ({
            id: reagent.id,
            kind: "reagent" as const,
            label: reagent.name,
            secondary: `${reagent.quantity} in stock · reorder at ${reagent.reorder_level}`,
            fields: {
              name: reagent.name,
              quantity: reagent.quantity,
              reorderLevel: reagent.reorder_level,
              expiryDate: reagent.expiry_date,
              supplier: reagent.supplier,
              batchNumber: reagent.batch_number,
              unitPrice: reagent.unit_price,
              storage: reagent.storage,
            },
          }))}
          movements={[]}
          canManage
        />
      </div>
    );
  } else if (page === "users") {
    content = (
      <div className="workspace-page">
        <StaffManager staff={previewStaff} />
      </div>
    );
  } else if (page === "settings") {
    content = (
      <div className="workspace-page">
        <SettingsForm
          values={{
            name: previewLab.name,
            city: previewLab.city,
            phone: previewLab.phone,
            email: previewLab.email,
            address: previewLab.address,
            currency: "PKR",
            timezone: "Asia/Karachi",
            receipt_format: "thermal_80mm",
            receipt_footer: "Thank you for choosing LabCore.",
          }}
          receiptSettings={{
            template_id: "thermal",
            allowed_formats: ["thermal80", "a5", "a4"],
            terms: ["Please retain this invoice.", "Clinical values require physician interpretation."],
            instructions: "Bring the invoice for repeat or follow-up tests.",
            thank_you: "Thank you for choosing LabCore.",
            signatory_name: "Dr. Sara Malik",
            signatory_title: "Chief Pathologist",
          }}
          canManage={role !== "receptionist" && role !== "technician"}
        />
      </div>
    );
  } else {
    content = (
      <div className="workspace-page">
        <section className="workspace-card">
          <h2>{title.label}</h2>
          <p className="workspace-page-description">
            Preview fixture for {previewRoleLabel(role)}. All controls are presentation-only.
          </p>
          <div className="workspace-record-list">
            {previewDepartments.map((department) => (
              <div className="workspace-record-row" key={department}>
                <strong>{department}</strong>
                <small>Preview record</small>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <>
      {isDark && (
        <script dangerouslySetInnerHTML={{ __html: `document.documentElement.setAttribute('data-theme','dark')` }} />
      )}
      {isLarge && (
        <script dangerouslySetInnerHTML={{ __html: `document.documentElement.classList.add('lg')` }} />
      )}
      <WorkspaceShell
        labName={previewLab.name}
        userName={previewRoleLabel(role)}
        roleLabel={previewRoleLabel(role)}
        grantedPages={["dashboard", "test_billing", "tests", "departments", "analytics", "samples", "patients", "reports", "invoice_history", "reagent_stock", "expenses", "manage_users", "settings", "help"]}
        stockAlerts={previewNotifications}
        labLogo={null}
      >
        {content}
      </WorkspaceShell>
    </>
  );
}
