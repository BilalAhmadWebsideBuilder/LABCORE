"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ALL_KEYS, MODULE_LABEL, ACTION_LABEL } from "@/lib/permissions";
import { CrudTableModal, type CrudField, type CrudRow } from "@/components/crud/CrudTableModal";
import {
  printReceipt,
  Receipt,
  type ReceiptData,
  type ReceiptFormat,
  type ReceiptTemplateId,
} from "@/components/billing/ReceiptTemplates";
import {
  createPrintRequest,
  inviteLabStaff,
  loadLabDemoData,
  removeLabDemoData,
  restoreLabItem,
  reviewPrintRequest,
  saveLabReceiptSettings,
  setStaffActive,
  updateStaffAccess,
  type AdminActionState,
} from "@/app/actions/workspace-admin";
import {
  assignOrder,
  cancelLabAppointment,
  cancelLabResourceBooking,
  cancelLabStaffShift,
  createLabResource,
  createLabAppointment,
  createLabInvoice,
  createLabResourceBooking,
  createLabStaffShift,
  publishReportResult,
  recordInvoicePayment,
  reviewReportResult,
  searchBillingPatients,
  saveReportResult,
  saveWorkingHour,
  setLabResourceActive,
  transitionOrder,
  transitionSample,
  type WorkflowActionState,
} from "@/app/actions/workflows";
import { recordLabReagentMovement, type CatalogActionState } from "@/app/actions/catalog";
import {
  uploadReportAttachment,
  type ReportFileActionState,
} from "@/app/actions/report-files";

const emptyWorkflow: WorkflowActionState = { error: null, success: null };
const emptyAdmin: AdminActionState = { error: null, success: null };
const emptyCatalog: CatalogActionState = { error: null, success: null };

function Feedback({ state }: { state: { error: string | null; success: string | null; link?: string | null } }) {
  return (
    <>
      {state.error && <p className="patient-form-message is-error" role="alert">{state.error}</p>}
      {state.success && <p className="patient-form-message" role="status">{state.success}</p>}
      {state.link && (
        <p className="patient-form-message">
          Patient link: <a href={state.link} target="_blank" rel="noreferrer">{state.link}</a>
        </p>
      )}
    </>
  );
}

export type PatientChoice = { id: string; label: string };
export type TestChoice = {
  id: string;
  code: string;
  name: string;
  price: number;
  category?: string;
  sampleType?: string;
  tatHours?: number;
  description?: string;
};
export type DoctorChoice = { id: string; full_name: string };
export type LabReceiptMeta = {
  labName: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  currency: string;
  receiptFormat: string;
  receiptFooter: string;
  receiptTemplate: ReceiptTemplateId;
  allowedFormats: ReceiptFormat[];
  receiptTerms: string[];
  receiptInstructions: string;
  receiptThankYou: string;
  receiptSignatoryName: string;
  receiptSignatoryTitle: string;
};
export type InvoiceRow = {
  id: string;
  invoice_number: string;
  patient_name: string;
  created_at: string;
  total: number;
  paid: number;
  balance: number;
  status: string;
};
export type SampleRow = {
  id: string;
  barcode: string;
  status: string;
  rejection_reason: string | null;
  collected_at: string | null;
  order_item_id: string;
  assigned_technician_id: string | null;
  technician_name: string | null;
  assigned_doctor_id: string | null;
  doctor_name: string | null;
  order_status: string;
  patient_name: string;
  patient_code: string;
  test_name: string;
};
export type OrderChoice = {
  id: string;
  patient_name: string;
  patient_code: string;
  test_name: string;
  status: string;
};
export type ReportRow = {
  id: string;
  order_item_id: string;
  result_text: string;
  status: string;
  patient_name: string;
  patient_code: string;
  test_name: string;
  entered_by: string | null;
  attachments: ReportAttachmentRow[];
};
export type ReportAttachmentRow = {
  file_id: string;
  report_result_id: string;
  file_name: string;
  mime_type: string;
  file_size_bytes: number;
  scanner_name: string;
  created_at: string;
};
export type RecordRow = {
  id: string;
  kind: "doctor" | "reagent" | "expense";
  label: string;
  secondary: string;
  fields: Record<string, string | number | null | undefined>;
};
export type StaffRow = {
  user_id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  email_confirmed: boolean;
  role: string;
  active: boolean;
  page_keys: string[];
  permission_keys: string[];
};
export type PrintRequestRow = {
  id: string;
  invoice_id: string;
  invoice_number: string;
  requested_by: string;
  status: string;
  decision_reason: string | null;
  created_at: string;
};
export type TrashRow = {
  item_id: string;
  item_kind: string;
  item_name: string;
  archived_at: string;
};
export type AppointmentRow = {
  appointment_id: string;
  patient_id: string;
  patient_name: string;
  patient_code: string;
  starts_at: string;
  ends_at: string;
  status: string;
  reason: string | null;
};
export type WorkingHourRow = {
  weekday: number;
  opens_at: string;
  closes_at: string;
  closed: boolean;
};
export type ScheduleResourceRow = {
  resource_id: string;
  name: string;
  resource_type: string;
  active: boolean;
};
export type ScheduleStaffChoice = {
  staff_id: string;
  full_name: string;
};
export type ResourceBookingRow = {
  booking_id: string;
  resource_id: string;
  resource_name: string;
  starts_at: string;
  ends_at: string;
};
export type StaffShiftRow = {
  shift_id: string;
  staff_id: string;
  staff_name: string;
  starts_at: string;
  ends_at: string;
  status: "scheduled" | "leave";
};
export type ReagentMovementRow = {
  movement_id: string;
  reagent_id: string;
  reagent_name: string;
  movement_type: string;
  quantity_delta: number;
  quantity_before: number;
  quantity_after: number;
  note: string;
  reference: string | null;
  created_by_name: string;
  created_at: string;
};

const availablePages = [
  ["dashboard", "Dashboard"], ["test_billing", "Test billing"], ["tests", "Tests"],
  ["departments", "Departments"], ["appointments", "Appointments"], ["scheduling", "Scheduling"],
  ["samples", "Samples"], ["patients", "Patients"],
  ["reports", "Reports"], ["invoice_history", "Invoice history"],
  ["referring_doctors", "Referring doctors"], ["reagent_stock", "Reagent stock"],
  ["expenses", "Expenses"], ["analytics", "Analytics"], ["manage_users", "Manage users"],
  ["print_requests", "Print requests"], ["my_print_requests", "My print requests"],
  ["settings", "Settings"], ["trash_bin", "Trash bin"], ["help", "Help"],
] as const;

const defaultPages: Record<string, string[]> = {
  lab_admin: availablePages.map(([key]) => key),
  lab_manager: ["dashboard", "tests", "departments", "appointments", "scheduling", "samples", "reports", "referring_doctors", "reagent_stock", "analytics", "help"],
  receptionist: ["dashboard", "test_billing", "patients", "appointments", "samples", "invoice_history", "my_print_requests", "help"],
  technician: ["dashboard", "samples", "reports", "help"],
  billing_staff: ["dashboard", "invoice_history", "patients", "expenses", "analytics", "help"],
  reporting_doctor: ["dashboard", "reports", "patients", "help"],
};

const staffRoleLabels: Record<string, string> = {
  lab_admin: "Lab Admin",
  lab_manager: "Lab Manager",
  receptionist: "Receptionist",
  technician: "Technician",
  billing_staff: "Billing Staff",
  reporting_doctor: "Reporting Doctor",
};

function ActionMessage({ state }: { state: { error: string | null; success: string | null } }) {
  return (
    <>
      {state.error && <p className="patient-form-message is-error" role="alert">{state.error}</p>}
      {state.success && <p className="patient-form-message" role="status">{state.success}</p>}
    </>
  );
}

export function InvoiceBuilder({
  patients,
  tests,
  categories = [],
  doctors = [],
  labMeta,
  canDiscount,
  canRegisterPatient,
  previewMode = false,
}: {
  patients: PatientChoice[];
  tests: TestChoice[];
  categories?: string[];
  doctors?: DoctorChoice[];
  labMeta?: LabReceiptMeta;
  canDiscount: boolean;
  canRegisterPatient: boolean;
  previewMode?: boolean;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState(createLabInvoice, emptyWorkflow);
  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState("All");
  const [sampleFilter, setSampleFilter] = useState("All");
  const [sortBy, setSortBy] = useState<"name" | "price" | "tat">("name");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [patientId, setPatientId] = useState(patients[0]?.id ?? (canRegisterPatient ? "__new__" : ""));
  const [patientSearch, setPatientSearch] = useState(patients[0]?.label ?? "");
  const [patientResults, setPatientResults] = useState(patients);
  const [patientSearchOpen, setPatientSearchOpen] = useState(false);
  const [patientSearchError, setPatientSearchError] = useState("");
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newDateOfBirth, setNewDateOfBirth] = useState("");
  const [newGender, setNewGender] = useState("male");
  const [newPatientCategory, setNewPatientCategory] = useState("Walk-in");
  const [discount, setDiscount] = useState(0);
  const [discountReason, setDiscountReason] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [amountPaid, setAmountPaid] = useState("");
  const [referredBy, setReferredBy] = useState("");
  const [receiptOpen, setReceiptOpen] = useState(true);

  useEffect(() => {
    if (previewMode) return;
    const query = patientSearch.trim();
    if (query.length < 2) return;

    let active = true;
    const timer = window.setTimeout(() => {
      searchBillingPatients(query)
        .then((results) => {
          if (active) {
            setPatientResults(results);
            setPatientSearchError("");
          }
        })
        .catch((error: unknown) => {
          if (active) {
            setPatientResults([]);
            setPatientSearchError(error instanceof Error ? error.message : "Patient search failed.");
          }
        });
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [patientSearch, patients, previewMode]);

  const currency = labMeta?.currency ?? "PKR";
  const fmt = (n: number) => `${currency} ${Number(n).toLocaleString()}`;

  const deptList = categories.length
    ? categories
    : Array.from(new Set(tests.map((t) => t.category).filter(Boolean))) as string[];
  const sampleTypes = Array.from(new Set(tests.map((t) => t.sampleType).filter(Boolean))) as string[];

  const filteredTests = tests
    .filter((t) => {
      const q = search.trim().toLowerCase();
      if (q && !`${t.name} ${t.code}`.toLowerCase().includes(q)) return false;
      if (selectedCat !== "All" && (t.category || "General") !== selectedCat) return false;
      if (sampleFilter !== "All" && (t.sampleType || "Blood") !== sampleFilter) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "price") return a.price - b.price;
      if (sortBy === "tat") return (a.tatHours ?? 24) - (b.tatHours ?? 24);
      return a.name.localeCompare(b.name);
    });

  const cartTests = Object.entries(cart)
    .map(([id, quantity]) => ({ test: tests.find((t) => t.id === id), quantity }))
    .filter((item): item is { test: TestChoice; quantity: number } => Boolean(item.test));
  const testGroups = Array.from(
    filteredTests.reduce((groups, test) => {
      const department = test.category || "Uncategorized";
      groups.set(department, [...(groups.get(department) ?? []), test]);
      return groups;
    }, new Map<string, TestChoice[]>()),
  );

  const subtotal = cartTests.reduce((sum, { test, quantity }) => sum + Number(test.price) * quantity, 0);
  const total = Math.max(0, subtotal - (Number(discount) || 0));
  const paidNum = amountPaid === "" ? total : Math.min(total, Math.max(0, Number(amountPaid) || 0));
  const balance = Math.max(0, total - paidNum);

  const setTestQuantity = (id: string, quantity: number) => {
    setCart((previous) => {
      const next = { ...previous };
      if (quantity <= 0) delete next[id];
      else next[id] = Math.min(20, Math.trunc(quantity));
      return next;
    });
  };

  const selectedPatientLabel =
    patientId === "__new__"
      ? newName || "Walk-in patient"
      : patientResults.find((patient) => patient.id === patientId)?.label ??
        patients.find((patient) => patient.id === patientId)?.label ?? patientSearch;
  const receiptTemplate: ReceiptTemplateId = labMeta?.receiptTemplate ?? "thermal";
  const receiptFormats: ReceiptFormat[] = labMeta?.allowedFormats ?? ["thermal80"];
  const receiptData: ReceiptData | null = state.receipt ? {
    lab: {
      name: state.receipt.lab.name,
      address: state.receipt.lab.address,
      city: state.receipt.lab.city || labMeta?.city || "",
      phone: state.receipt.lab.phone,
      email: state.receipt.lab.email || labMeta?.email || "",
      logoUrl: state.receipt.lab.logoPath || undefined,
    },
    invoice: state.receipt.invoice,
    patient: state.receipt.patient,
    items: state.receipt.items,
    totals: state.receipt.totals,
    currency: state.receipt.currency,
    footer: {
      terms: labMeta?.receiptTerms ?? state.receipt.footer.terms,
      instructions: labMeta?.receiptInstructions || undefined,
      thankYou: labMeta?.receiptThankYou || state.receipt.footer.thankYou,
      signatoryName: labMeta?.receiptSignatoryName || undefined,
      signatoryTitle: labMeta?.receiptSignatoryTitle || undefined,
    },
  } : null;

  return (
    <>
      {tests.length === 0 ? (
        <div className="card">
          <p className="em">Add an active catalog test before billing.</p>
        </div>
      ) : (
        <div className="bl">
          <div>
            <div className="tb">
              <input
                placeholder="Search tests by name or code…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                style={{ maxWidth: 170 }}
                value={sampleFilter}
                onChange={(e) => setSampleFilter(e.target.value)}
                aria-label="Filter by sample type"
              >
                {["All", ...sampleTypes].map((s) => (
                  <option key={s} value={s}>
                    {s === "All" ? "All sample types" : s}
                  </option>
                ))}
              </select>
              <select
                style={{ maxWidth: 170 }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "name" | "price" | "tat")}
                aria-label="Sort tests"
              >
                <option value="name">Sort: name</option>
                <option value="price">Sort: lowest price</option>
                <option value="tat">Sort: fastest report</option>
              </select>
            </div>

            <div className="chips">
              {["All", ...deptList].map((cat) => (
                <button
                  type="button"
                  key={cat}
                  className={`chip${selectedCat === cat ? " on" : ""}`}
                  onClick={() => setSelectedCat(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            {filteredTests.length === 0 ? (
              <div className="em">No tests match this search.</div>
            ) : testGroups.map(([department, departmentTests]) => (
              <section key={department} className="invoice-test-group">
                {selectedCat === "All" && <h3 className="invoice-department-heading">{department}</h3>}
                <div className="tg">
                  {departmentTests.map((t) => {
                    const quantity = cart[t.id] ?? 0;
                    const inCart = quantity > 0;
                    return (
                      <button
                        type="button"
                        key={t.id}
                        className={`tc${inCart ? " in" : ""}`}
                        onClick={() => setTestQuantity(t.id, quantity + 1)}
                      >
                        <div>
                          <b>{t.name}</b>
                          <br />
                          <small style={{ color: "var(--mut)" }}>
                            {t.code}{t.sampleType ? ` · ${t.sampleType}` : ""}
                          </small>
                          {t.description && <span className="invoice-test-description">{t.description}</span>}
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
                          <b>{fmt(t.price)}</b>
                          <span className={`bd${inCart ? "" : " w"}`}>
                            {inCart ? "✓ Added" : t.tatHours ? `${t.tatHours} h` : "TAT not set"}
                          </span>
                        </div>
                        <span className="invoice-add-label">{inCart ? "✓ In cart" : "＋ Add to Cart"}</span>
                      </button>
                    );
                    })}
                </div>
              </section>
            ))}
          </div>

          <form
            action={previewMode ? undefined : action}
            className="card cart"
            onSubmit={previewMode ? (event) => event.preventDefault() : () => setReceiptOpen(true)}
          >
            <h3>🛒 Cart</h3>
            <ActionMessage state={state} />
            <label htmlFor="bp">Patient</label>
            {!canRegisterPatient && (
              <p className="workspace-form-note">You do not have permission to register new patients.</p>
            )}
            <input type="hidden" name="patientId" value={patientId} />
            <input
              id="bp"
              type="search"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={patientSearchOpen}
              aria-controls="billing-patient-results"
              placeholder="Search patients by name, ID, or phone"
              value={patientSearch}
              onFocus={() => setPatientSearchOpen(true)}
              onChange={(event) => {
                setPatientSearch(event.target.value);
                setPatientId("");
                setPatientSearchOpen(true);
              }}
            />
            {patientSearchOpen && patientSearch.trim().length >= 2 && (
              <div id="billing-patient-results" className="invoice-patient-results" role="listbox">
                {patientResults.length > 0 ? patientResults.map((patient) => (
                  <button
                    type="button"
                    key={patient.id}
                    role="option"
                    aria-selected={patient.id === patientId}
                    onClick={() => {
                      setPatientId(patient.id);
                      setPatientSearch(patient.label);
                      setPatientSearchOpen(false);
                    }}
                  >
                    {patient.label}
                  </button>
                )) : !patientSearchError && <p className="em">No matching patients.</p>}
              </div>
            )}
            {patientSearchError && patientSearch.trim().length >= 2 && <p className="patient-form-message is-error" role="alert">{patientSearchError}</p>}
            <div className="invoice-patient-actions">
              <span>{patientId && patientId !== "__new__" ? `Selected: ${selectedPatientLabel}` : ""}</span>
              {canRegisterPatient && (
                <button
                  type="button"
                  className="workspace-secondary-button"
                  onClick={() => {
                    setPatientId("__new__");
                    setPatientSearch("");
                    setPatientSearchOpen(false);
                  }}
                >
                  ＋ New patient
                </button>
              )}
            </div>

            {patientId === "__new__" && canRegisterPatient && (
              <div className="fg" style={{ margin: "8px 0" }}>
                <div className="full">
                  <label>Full name *</label>
                  <input
                    name="newPatientName"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label>Phone *</label>
                  <input
                    name="newPatientPhone"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label>Gender</label>
                  <select
                    name="newPatientGender"
                    value={newGender}
                    onChange={(e) => setNewGender(e.target.value)}
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="full">
                  <label htmlFor="new-patient-dob">Date of birth (for age)</label>
                  <input
                    id="new-patient-dob"
                    name="newPatientDateOfBirth"
                    type="date"
                    value={newDateOfBirth}
                    onChange={(e) => setNewDateOfBirth(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="new-patient-category">Category</label>
                  <select
                    id="new-patient-category"
                    name="newPatientCategory"
                    value={newPatientCategory}
                    onChange={(event) => {
                      setNewPatientCategory(event.target.value);
                      if (event.target.value === "Walk-in") setReferredBy("");
                    }}
                  >
                    <option value="Walk-in">Walk-in</option>
                    <option value="Referred">Referred</option>
                  </select>
                </div>
                <div>
                  <label>Email</label>
                  <input name="newPatientEmail" type="email" maxLength={254} />
                </div>
                <div className="full">
                  <label>Address</label>
                  <input name="newPatientAddress" maxLength={500} />
                </div>
                <div className="full">
                  <label>Clinical information</label>
                  <textarea name="newPatientClinicalInfo" rows={2} maxLength={2000} />
                </div>
              </div>
            )}

            <input
              type="hidden"
              name="itemsJson"
              value={JSON.stringify(cartTests.map(({ test, quantity }) => ({ serviceId: test.id, quantity })))}
            />
            <input type="hidden" name="initialPayment" value={paidNum} />
            <input type="hidden" name="discountReason" value={discountReason} />

            <div style={{ margin: "10px 0" }}>
              {cartTests.length === 0 ? (
                <div className="em">No tests yet. Tap a test to add it.</div>
              ) : (
                <div className="invoice-cart-lines">
                  {cartTests.map(({ test, quantity }) => (
                    <div className="invoice-cart-line" key={test.id}>
                      <div className="invoice-cart-line-copy">
                        <b>{test.name}</b>
                        <small>{test.category || "Uncategorized"}{test.tatHours ? ` · ${test.tatHours} h` : ""}</small>
                      </div>
                      <b className="invoice-cart-line-price">{fmt(test.price * quantity)}</b>
                      <div className="invoice-cart-quantity" role="group" aria-label={`Quantity of ${test.name}`}>
                        <button type="button" aria-label={`Decrease ${test.name}`} onClick={() => setTestQuantity(test.id, quantity - 1)}>−</button>
                        <span>{quantity}</span>
                        <button type="button" aria-label={`Increase ${test.name}`} onClick={() => setTestQuantity(test.id, quantity + 1)} disabled={quantity >= 20}>+</button>
                      </div>
                      <button
                        type="button"
                        className="btn g s ib"
                        aria-label={`Remove ${test.name}`}
                        onClick={() => setTestQuantity(test.id, 0)}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="fg">
              <div>
                <label>Discount ({currency})</label>
                <input
                  name="discount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={discount || ""}
                  disabled={!canDiscount}
                  onChange={(e) => setDiscount(Number(e.target.value) || 0)}
                />
              </div>
              {canDiscount && discount > 0 && (
                <div className="full">
                  <label htmlFor="discount-reason">Discount reason *</label>
                  <input
                    id="discount-reason"
                    value={discountReason}
                    onChange={(e) => setDiscountReason(e.target.value)}
                    maxLength={240}
                    required
                  />
                </div>
              )}
              <div>
                <label>Payment</label>
                <select
                  name="paymentMethod"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="bank_transfer">Bank transfer</option>
                  <option value="mobile_wallet">Mobile wallet</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="full">
                <label>Amount paid (blank = full)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder={String(total)}
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                />
              </div>
              {(doctors.length > 0 || patientId === "__new__") && (
                <div className="full">
                  <label>Referred by</label>
                  <select
                    name="referringDoctorId"
                    value={referredBy}
                    required={patientId === "__new__" && newPatientCategory === "Referred"}
                    onChange={(e) => setReferredBy(e.target.value)}
                  >
                    <option value="">Self / walk-in</option>
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.full_name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {doctors.length === 0 && patientId !== "__new__" && (
                <input type="hidden" name="referringDoctorId" value="" />
              )}
            </div>

            <div className="sm" style={{ margin: "10px 0" }}>
              <p><span>Subtotal</span><b>{fmt(subtotal)}</b></p>
              <p><span>Discount</span><b>− {fmt(Math.min(subtotal, Math.max(0, discount)))}</b></p>
              <p><span>Total after discount</span><b>{fmt(total)}</b></p>
              <p><span>Paid</span><b>{fmt(paidNum)}</b></p>
              <p><span>Balance due</span><b>{fmt(balance)}</b></p>
              <p><span>Payment status</span><b>{balance === 0 && total > 0 ? "Paid" : paidNum > 0 ? "Partially Paid" : "Unpaid"}</b></p>
            </div>

            <button
              type="submit"
              className="btn"
              style={{ width: "100%" }}
              disabled={pending || Boolean(state.success) || cartTests.length === 0 || !patientId || (patientId === "__new__" && !canRegisterPatient)}
            >
              {pending ? "Saving…" : state.success ? "Bill saved" : "Complete bill"}
            </button>
            {state.success && state.invoiceId && !state.receipt && (
              <a className="workspace-secondary-button" href={`/lab/print/invoice/${state.invoiceId}`} style={{ display: "block", marginTop: 8, textAlign: "center" }}>
                Open saved invoice
              </a>
            )}
          </form>
        </div>
      )}

      {state.success && state.invoiceNumber && state.receipt && receiptOpen && (
        <div className="ov" onClick={(e) => { if (e.target === e.currentTarget) setReceiptOpen(false); }}>
          <div className="pap fm">
            <h3 style={{ margin: "0 0 12px" }}>Receipt preview</h3>
            {receiptData && <Receipt template={receiptTemplate} data={receiptData} />}
            <div className="np" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
              {receiptFormats.map((format) => (
                <button key={format} type="button" className="btn" onClick={() => printReceipt(format)}>
                  Print {format === "a4" ? "A4" : "80mm"}
                </button>
              ))}
              {state.invoiceId && (
                <a className="btn g" href={`/lab/print/invoice/${state.invoiceId}`}>Open print view</a>
              )}
              <button type="button" className="btn g" onClick={() => router.push("/lab")}>Return to dashboard</button>
              <button type="button" className="btn g" onClick={() => setReceiptOpen(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function AppointmentsManager({
  appointments,
  patients,
  timezone,
  canManage,
}: {
  appointments: AppointmentRow[];
  patients: PatientChoice[];
  timezone: string;
  canManage: boolean;
}) {
  return (
    <div className="workspace-module-grid">
      {canManage && (
        <section className="workspace-card">
          <p className="workspace-eyebrow">Patient scheduling</p>
          <h2>New appointment</h2>
          <AppointmentForm patients={patients} />
        </section>
      )}
      <section className="workspace-card">
        <p className="workspace-eyebrow">Next 30 days</p>
        <h2>Appointments</h2>
        <div className="workspace-record-list">
          {appointments.length === 0 && <p className="patient-empty">No appointments in this date range.</p>}
          {appointments.map((appointment) => (
            <article className="workspace-record-card" key={appointment.appointment_id}>
              <div className="workspace-record-row">
                <span>
                  <strong>{appointment.patient_name} · {appointment.patient_code}</strong>
                  <small>
                    {new Intl.DateTimeFormat("en", {
                      dateStyle: "medium", timeStyle: "short", timeZone: timezone,
                    }).format(new Date(appointment.starts_at))}
                    {" – "}
                    {new Intl.DateTimeFormat("en", {
                      timeStyle: "short", timeZone: timezone,
                    }).format(new Date(appointment.ends_at))}
                  </small>
                </span>
                <span className="workspace-status">{appointment.status}</span>
              </div>
              {appointment.reason && <p className="workspace-page-description">{appointment.reason}</p>}
              {canManage && appointment.status === "scheduled" && (
                <CancelAppointmentForm appointmentId={appointment.appointment_id} />
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function AppointmentForm({ patients }: { patients: PatientChoice[] }) {
  const [state, action, pending] = useActionState(createLabAppointment, emptyWorkflow);
  return (
    <form action={action} className="patient-form">
      <label className="patient-form-full">Patient
        <select name="patientId" required defaultValue="">
          <option value="" disabled>Select patient</option>
          {patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.label}</option>)}
        </select>
      </label>
      <label>Starts<input name="startsAt" type="datetime-local" required /></label>
      <label>Ends<input name="endsAt" type="datetime-local" required /></label>
      <label className="patient-form-full">Reason<input name="reason" maxLength={240} /></label>
      <ActionMessage state={state} />
      <button className="workspace-primary-button patient-form-full" type="submit" disabled={pending}>
        {pending ? "Scheduling…" : "Schedule appointment"}
      </button>
    </form>
  );
}

function CancelAppointmentForm({ appointmentId }: { appointmentId: string }) {
  const [state, action, pending] = useActionState(cancelLabAppointment, emptyWorkflow);
  return (
    <form action={action} className="workspace-inline-form">
      <input type="hidden" name="appointmentId" value={appointmentId} />
      <input name="reason" maxLength={240} minLength={2} placeholder="Cancellation reason" required />
      <button className="workspace-secondary-button" type="submit" disabled={pending}>
        {pending ? "Cancelling…" : "Cancel appointment"}
      </button>
      <ActionMessage state={state} />
    </form>
  );
}

export function ScheduleSettings({
  hours,
  resources,
  resourceBookings,
  staffChoices,
  staffShifts,
  timezone,
  canManage,
}: {
  hours: WorkingHourRow[];
  resources: ScheduleResourceRow[];
  resourceBookings: ResourceBookingRow[];
  staffChoices: ScheduleStaffChoice[];
  staffShifts: StaffShiftRow[];
  timezone: string;
  canManage: boolean;
}) {
  const byWeekday = new Map(hours.map((hour) => [hour.weekday, hour]));
  return (
    <>
      <section className="workspace-card">
        <h2>Laboratory working hours</h2>
        <div className="workspace-record-list">
          {Array.from({ length: 7 }, (_, weekday) => (
            <WorkingHourForm key={weekday} weekday={weekday} value={byWeekday.get(weekday)} canManage={canManage} />
          ))}
        </div>
      </section>
      <section className="workspace-card">
        <h2>Resources</h2>
        {canManage && <ResourceCreateForm />}
        <div className="workspace-record-list">
          {resources.length === 0 ? <p className="patient-empty">No resources are configured.</p> : resources.map((resource) => (
            <div className="workspace-record-row" key={resource.resource_id}>
              <strong>{resource.name}</strong>
              <span>{resource.resource_type} · {resource.active ? "Active" : "Inactive"}</span>
              {canManage && <ResourceStatusForm resource={resource} />}
            </div>
          ))}
        </div>
        {canManage && <ResourceBookingForm resources={resources.filter((resource) => resource.active)} />}
        <div className="workspace-record-list">
          <h3>Upcoming resource bookings</h3>
          {resourceBookings.length === 0 ? <p className="patient-empty">No upcoming resource bookings.</p> : resourceBookings.map((booking) => (
            <div className="workspace-record-row" key={booking.booking_id}>
              <strong>{booking.resource_name}</strong>
              <span>{formatScheduleTime(booking.starts_at, timezone)} – {formatScheduleTime(booking.ends_at, timezone)}</span>
              {canManage && <ResourceBookingCancelForm bookingId={booking.booking_id} />}
            </div>
          ))}
        </div>
      </section>
      <section className="workspace-card">
        <h2>Staff shifts</h2>
        {canManage && <StaffShiftForm staff={staffChoices} />}
        <div className="workspace-record-list">
          {staffShifts.length === 0 ? <p className="patient-empty">No upcoming staff shifts.</p> : staffShifts.map((shift) => (
            <div className="workspace-record-row" key={shift.shift_id}>
              <strong>{shift.staff_name || "Staff member"}</strong>
              <span>{shift.status === "leave" ? "Leave" : "Scheduled"} · {formatScheduleTime(shift.starts_at, timezone)} – {formatScheduleTime(shift.ends_at, timezone)}</span>
              {canManage && <StaffShiftCancelForm shiftId={shift.shift_id} />}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function formatScheduleTime(value: string, timezone: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: timezone,
  }).format(new Date(value));
}

function ResourceCreateForm() {
  const [state, action, pending] = useActionState(createLabResource, emptyWorkflow);
  return (
    <form action={action} className="workspace-inline-form">
      <label>Resource name<input name="name" maxLength={80} required /></label>
      <label>Type<input name="resourceType" maxLength={60} placeholder="Room, analyzer, collection station" required /></label>
      <button className="workspace-secondary-button" type="submit" disabled={pending}>
        {pending ? "Adding…" : "Add resource"}
      </button>
      <ActionMessage state={state} />
    </form>
  );
}

function ResourceStatusForm({ resource }: { resource: ScheduleResourceRow }) {
  const [state, action, pending] = useActionState(setLabResourceActive, emptyWorkflow);
  return (
    <form action={action} className="workspace-inline-form">
      <input type="hidden" name="resourceId" value={resource.resource_id} />
      <input type="hidden" name="active" value={resource.active ? "false" : "true"} />
      <button className="workspace-secondary-button" type="submit" disabled={pending}>
        {pending ? "Saving…" : resource.active ? "Deactivate" : "Activate"}
      </button>
      <ActionMessage state={state} />
    </form>
  );
}

function ResourceBookingForm({ resources }: { resources: ScheduleResourceRow[] }) {
  const [state, action, pending] = useActionState(createLabResourceBooking, emptyWorkflow);
  if (resources.length === 0) return <p className="patient-empty">Add an active resource before booking it.</p>;
  return (
    <form action={action} className="workspace-inline-form">
      <label>Resource
        <select name="resourceId" required defaultValue="">
          <option value="" disabled>Select resource</option>
          {resources.map((resource) => <option key={resource.resource_id} value={resource.resource_id}>{resource.name}</option>)}
        </select>
      </label>
      <label>Starts<input name="startsAt" type="datetime-local" required /></label>
      <label>Ends<input name="endsAt" type="datetime-local" required /></label>
      <button className="workspace-secondary-button" type="submit" disabled={pending}>
        {pending ? "Booking…" : "Book resource"}
      </button>
      <ActionMessage state={state} />
    </form>
  );
}

function ResourceBookingCancelForm({ bookingId }: { bookingId: string }) {
  const [state, action, pending] = useActionState(cancelLabResourceBooking, emptyWorkflow);
  return (
    <form action={action} className="workspace-inline-form">
      <input type="hidden" name="bookingId" value={bookingId} />
      <button className="workspace-secondary-button" type="submit" disabled={pending}>
        {pending ? "Cancelling…" : "Cancel booking"}
      </button>
      <ActionMessage state={state} />
    </form>
  );
}

function StaffShiftForm({ staff }: { staff: ScheduleStaffChoice[] }) {
  const [state, action, pending] = useActionState(createLabStaffShift, emptyWorkflow);
  if (staff.length === 0) return <p className="patient-empty">Invite an active staff member before scheduling a shift.</p>;
  return (
    <form action={action} className="workspace-inline-form">
      <label>Staff member
        <select name="staffId" required defaultValue="">
          <option value="" disabled>Select staff</option>
          {staff.map((member) => <option key={member.staff_id} value={member.staff_id}>{member.full_name || member.staff_id}</option>)}
        </select>
      </label>
      <label>Starts<input name="startsAt" type="datetime-local" required /></label>
      <label>Ends<input name="endsAt" type="datetime-local" required /></label>
      <label>Type
        <select name="status" defaultValue="scheduled">
          <option value="scheduled">Scheduled shift</option>
          <option value="leave">Leave</option>
        </select>
      </label>
      <button className="workspace-secondary-button" type="submit" disabled={pending}>
        {pending ? "Saving…" : "Add shift"}
      </button>
      <ActionMessage state={state} />
    </form>
  );
}

function StaffShiftCancelForm({ shiftId }: { shiftId: string }) {
  const [state, action, pending] = useActionState(cancelLabStaffShift, emptyWorkflow);
  return (
    <form action={action} className="workspace-inline-form">
      <input type="hidden" name="shiftId" value={shiftId} />
      <button className="workspace-secondary-button" type="submit" disabled={pending}>
        {pending ? "Cancelling…" : "Cancel shift"}
      </button>
      <ActionMessage state={state} />
    </form>
  );
}

function WorkingHourForm({
  weekday,
  value,
  canManage,
}: {
  weekday: number;
  value?: WorkingHourRow;
  canManage: boolean;
}) {
  const [state, action, pending] = useActionState(saveWorkingHour, emptyWorkflow);
  const day = new Date(Date.UTC(2024, 0, 7 + weekday)).toLocaleDateString("en", { weekday: "long", timeZone: "UTC" });
  if (!canManage) {
    return (
      <div className="workspace-record-row">
        <strong>{day}</strong><span>{value?.closed ? "Closed" : `${value?.opens_at?.slice(0, 5) ?? "Not set"} – ${value?.closes_at?.slice(0, 5) ?? "Not set"}`}</span>
      </div>
    );
  }
  return (
    <form action={action} className="workspace-inline-form workspace-hours-form">
      <input type="hidden" name="weekday" value={weekday} />
      <strong>{day}</strong>
      <label>Open<input name="opensAt" type="time" defaultValue={value?.opens_at?.slice(0, 5) ?? "09:00"} /></label>
      <label>Close<input name="closesAt" type="time" defaultValue={value?.closes_at?.slice(0, 5) ?? "17:00"} /></label>
      <label className="workspace-check-row">
        <input name="closed" type="checkbox" value="true" defaultChecked={value?.closed ?? weekday > 4} />
        Closed
      </label>
      <input type="hidden" name="closed" value="false" />
      <button className="workspace-secondary-button" type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </button>
      <ActionMessage state={state} />
    </form>
  );
}

function PaymentForm({ invoice }: { invoice: InvoiceRow }) {
  const [state, action, pending] = useActionState(recordInvoicePayment, emptyWorkflow);
  return (
    <form action={action} className="workspace-inline-form">
      <input type="hidden" name="invoiceId" value={invoice.id} />
      <input name="amount" type="number" min="0.01" max={invoice.balance} step="0.01" defaultValue={invoice.balance} required aria-label="Payment amount" />
      <select name="method" defaultValue="cash" aria-label="Payment method">
        <option value="cash">Cash</option><option value="card">Card</option>
        <option value="bank_transfer">Bank transfer</option><option value="mobile_wallet">Mobile wallet</option>
        <option value="other">Other</option>
      </select>
      <input name="reference" maxLength={120} placeholder="Reference (optional)" aria-label="Payment reference" />
      <button className="workspace-secondary-button" type="submit" disabled={pending}>
        {pending ? "Saving…" : "Record payment"}
      </button>
      <ActionMessage state={state} />
    </form>
  );
}

export function InvoiceHistory({
  invoices,
  canPay,
  canRequestPrint,
  currency = "PKR",
}: {
  invoices: InvoiceRow[];
  canPay: boolean;
  canRequestPrint: boolean;
  currency?: string;
}) {
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRow | null>(null);
  const money = (amount: number) => `${currency} ${amount.toLocaleString()}`;

  return (
    <>
      <section className="card">
        <h3 style={{ margin: "0 0 10px" }}>Invoice history</h3>
        {invoices.length === 0 ? (
          <p className="em">No invoices yet.</p>
        ) : (
          <div className="w">
            <table className="proto-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Patient</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Paid</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <td><b>{invoice.invoice_number}</b></td>
                    <td>{invoice.patient_name}</td>
                    <td>{new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(invoice.created_at))}</td>
                    <td>{money(Number(invoice.total))}</td>
                    <td>{money(Number(invoice.paid))}</td>
                    <td>
                      {invoice.balance <= 0 ? (
                        <span className="bd">Paid</span>
                      ) : (
                        <span className="bd w">Due {money(Number(invoice.balance))}</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                        <button
                          type="button"
                          className="btn g s"
                          onClick={() => setSelectedInvoice(invoice)}
                        >
                          View receipt
                        </button>
                        <a className="btn g s" href={`/lab/print/invoice/${invoice.id}`}>
                          Print PDF
                        </a>
                        {canRequestPrint && <PrintRequestForm invoiceId={invoice.id} />}
                      </div>
                      {canPay && invoice.balance > 0 && (
                        <div style={{ marginTop: 6 }}>
                          <PaymentForm invoice={invoice} />
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedInvoice && (
        <div className="ov" onClick={(e) => { if (e.target === e.currentTarget) setSelectedInvoice(null); }}>
          <div className="pap">
            <h3 style={{ margin: 0 }}>LabCore</h3>
            <small>Receipt · {selectedInvoice.invoice_number} · {new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(selectedInvoice.created_at))}</small>
            <p>Patient: <b>{selectedInvoice.patient_name}</b></p>
            <p>
              Total <b>{money(Number(selectedInvoice.total))}</b><br />
              Paid {money(Number(selectedInvoice.paid))}<br />
              Balance due {money(Number(selectedInvoice.balance))}
            </p>
            <p className="np" style={{ display: "flex", gap: 8 }}>
              <a className="btn" href={`/lab/print/invoice/${selectedInvoice.id}`}>Full print view</a>
              <button type="button" className="btn" onClick={() => window.print()}>Print</button>
              <button type="button" className="btn g" onClick={() => setSelectedInvoice(null)}>Close</button>
            </p>
          </div>
        </div>
      )}
    </>
  );
}

function PrintRequestForm({ invoiceId }: { invoiceId: string }) {
  const [state, action, pending] = useActionState(createPrintRequest, emptyAdmin);
  return (
    <form action={action} className="workspace-inline-form">
      <input type="hidden" name="invoiceId" value={invoiceId} />
      <button className="workspace-secondary-button" type="submit" disabled={pending}>
        {pending ? "Submitting…" : "Request print"}
      </button>
      <ActionMessage state={state} />
    </form>
  );
}

export function SampleQueue({
  samples,
  assignableStaff,
  canAssign,
  canUpdate,
}: {
  samples: SampleRow[];
  assignableStaff: StaffRow[];
  canAssign: boolean;
  canUpdate: boolean;
}) {
  const [query, setQuery] = useState("");
  const [technicianFilter, setTechnicianFilter] = useState("");
  const [assigningSample, setAssigningSample] = useState<SampleRow | null>(null);
  const [rejectingSample, setRejectingSample] = useState<SampleRow | null>(null);
  const technicians = assignableStaff.filter((staff) => staff.role === "technician" && staff.active);
  const doctors = assignableStaff.filter((staff) => staff.role === "reporting_doctor" && staff.active);
  const technicianOptions = Array.from(samples.reduce((options, sample) => {
    if (sample.assigned_technician_id) {
      options.set(sample.assigned_technician_id, {
        id: sample.assigned_technician_id,
        name: sample.technician_name || "Assigned technician",
      });
    }
    return options;
  }, new Map<string, { id: string; name: string }>()).values());
  const columns = [
    { key: "collected", label: "Collected", icon: "🧫" },
    { key: "processing", label: "Processing", icon: "⚙️" },
    { key: "done", label: "Done", icon: "✅" },
  ] as const;

  const classify = (s: SampleRow): "collected" | "processing" | "done" => {
    if (["awaiting_doctor_review", "report_available", "reported", "approved", "published"].includes(s.order_status)) {
      return "done";
    }
    if (s.order_status === "in_progress") return "processing";
    return "collected";
  };
  const visibleSamples = samples.filter((sample) => {
    const needle = query.trim().toLowerCase();
    const matchesText = !needle ||
      `${sample.barcode} ${sample.test_name} ${sample.patient_name} ${sample.patient_code}`.toLowerCase().includes(needle);
    return matchesText && (!technicianFilter || sample.assigned_technician_id === technicianFilter);
  });
  const initials = (name: string | null) =>
    name?.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "—";

  return (
    <>
    <div className="sample-board-toolbar">
      <input
        type="search"
        placeholder="Search sample, test, or patient…"
        aria-label="Search samples"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <select
        aria-label="Filter by technician"
        value={technicianFilter}
        onChange={(event) => setTechnicianFilter(event.target.value)}
      >
        <option value="">All technicians</option>
        {technicianOptions.map((staff) => (
          <option key={staff.id} value={staff.id}>{staff.name}</option>
        ))}
      </select>
    </div>
    <div className="kb">
      {columns.map((col) => {
        const list = visibleSamples.filter((s) => classify(s) === col.key);
        return (
          <div className="kc" key={col.key}>
            <h4>
              <span>{col.icon} {col.label}</span>
              <span className="bd">{list.length}</span>
            </h4>
            {list.length === 0 ? (
              <div className="em">No samples here.</div>
            ) : (
              list.map((sample) => (
                <article className="k sample-card" key={sample.id}>
                  <div className="sample-card-heading">
                    <b>{sample.barcode}</b>
                    <span className={`bd ${sample.status === "rejected" ? "b" : ""}`}>
                      {sample.status?.replaceAll("_", " ") ?? "Unknown status"}
                    </span>
                  </div>
                  <strong className="sample-test-name">{sample.test_name}</strong>
                  <small style={{ color: "var(--mut)" }}>
                    {sample.patient_name} · {sample.patient_code}
                  </small>
                  <small className="sample-card-meta">
                    {sample.collected_at
                      ? `Collected ${new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(sample.collected_at))}`
                      : "Waiting for collection"}
                    {" · "}Tech {initials(sample.technician_name)}
                    {" · "}Doctor {initials(sample.doctor_name)}
                  </small>
                  {sample.rejection_reason && (
                    <p className="sample-rejection">
                      Reason: {sample.rejection_reason}
                    </p>
                  )}
                  <div className="sample-card-actions">
                  {canAssign && (
                    <button type="button" className="workspace-secondary-button" onClick={() => setAssigningSample(sample)}>
                      Assign…
                    </button>
                  )}
                  {canUpdate && sample.status === "pending" && (
                    <>
                      <SampleTransitionForm sample={sample} status="collected" />
                      <button type="button" className="workspace-secondary-button danger" onClick={() => setRejectingSample(sample)}>
                        Reject…
                      </button>
                    </>
                  )}
                  {canUpdate && sample.status === "rejected" && (
                    <SampleTransitionForm sample={sample} status="recollected" />
                  )}
                  {canUpdate && sample.status === "collected" && sample.order_status === "sample_collected" && (
                      <OrderTransitionForm orderItemId={sample.order_item_id} status="in_progress" label="Start processing →" />
                  )}
                  {canUpdate && sample.order_status === "in_progress" && (
                    <OrderTransitionForm orderItemId={sample.order_item_id} status="awaiting_doctor_review" label="Mark done →" />
                  )}
                  </div>
                </article>
              ))
            )}
          </div>
        );
      })}
    </div>
    {assigningSample && (
      <div className="ov" onClick={(event) => { if (event.target === event.currentTarget) setAssigningSample(null); }}>
        <div className="pap fm">
          <div className="mh">
            <h3>Assign sample {assigningSample.barcode}</h3>
            <button type="button" className="btn g s" aria-label="Close" onClick={() => setAssigningSample(null)}>✕</button>
          </div>
          <AssignOrderForm
            sample={assigningSample}
            technicians={technicians}
            doctors={doctors}
            onCancel={() => setAssigningSample(null)}
          />
        </div>
      </div>
    )}
    {rejectingSample && (
      <div className="ov" onClick={(event) => { if (event.target === event.currentTarget) setRejectingSample(null); }}>
        <div className="pap fm">
          <div className="mh">
            <h3>Reject sample {rejectingSample.barcode}</h3>
            <button type="button" className="btn g s" aria-label="Close" onClick={() => setRejectingSample(null)}>✕</button>
          </div>
          <SampleTransitionForm
            sample={rejectingSample}
            status="rejected"
            onCancel={() => setRejectingSample(null)}
          />
        </div>
      </div>
    )}
    </>
  );
}

function SampleTransitionForm({
  sample,
  status,
  onCancel,
}: {
  sample: SampleRow;
  status: "collected" | "rejected" | "recollected";
  onCancel?: () => void;
}) {
  const [state, action, pending] = useActionState(transitionSample, emptyWorkflow);
  return (
    <form action={action} className="workspace-inline-form">
      <input type="hidden" name="sampleId" value={sample.id} />
      <input type="hidden" name="status" value={status} />
      {status === "rejected" && (
        <label>
          Rejection reason *
          <textarea name="reason" placeholder="Explain why this sample cannot be processed" maxLength={240} minLength={2} required />
        </label>
      )}
      <button className="workspace-secondary-button" type="submit" disabled={pending}>
        {pending ? "Saving…" : status === "collected" ? "Mark collected →" : status === "recollected" ? "Mark recollected →" : "Confirm rejection"}
      </button>
      {onCancel && <button type="button" className="workspace-secondary-button" onClick={onCancel}>Cancel</button>}
      <ActionMessage state={state} />
    </form>
  );
}

function OrderTransitionForm({
  orderItemId,
  status,
  label,
}: {
  orderItemId: string;
  status: string;
  label: string;
}) {
  const [state, action, pending] = useActionState(transitionOrder, emptyWorkflow);
  return (
    <form action={action} className="workspace-inline-form">
      <input type="hidden" name="orderItemId" value={orderItemId} />
      <input type="hidden" name="status" value={status} />
      <button className="workspace-secondary-button" type="submit" disabled={pending}>
        {pending ? "Saving…" : label}
      </button>
      <ActionMessage state={state} />
    </form>
  );
}

function AssignOrderForm({
  sample,
  technicians,
  doctors,
  onCancel,
}: {
  sample: SampleRow;
  technicians: StaffRow[];
  doctors: StaffRow[];
  onCancel: () => void;
}) {
  const [state, action, pending] = useActionState(assignOrder, emptyWorkflow);
  return (
    <form action={action} className="workspace-inline-form">
      <input type="hidden" name="orderItemId" value={sample.order_item_id} />
      <label>Technician
      <select name="technicianId" defaultValue={sample.assigned_technician_id ?? ""} aria-label="Assign technician">
        <option value="">Unassigned technician</option>
        {technicians.map((staff) => <option key={staff.user_id} value={staff.user_id}>{staff.full_name}</option>)}
      </select>
      </label>
      <label>Reporting doctor
      <select name="doctorId" defaultValue={sample.assigned_doctor_id ?? ""} aria-label="Assign reporting doctor">
        <option value="">Unassigned doctor</option>
        {doctors.map((staff) => <option key={staff.user_id} value={staff.user_id}>{staff.full_name}</option>)}
      </select>
      </label>
      <div className="mf">
      <button className="btn g" type="button" onClick={onCancel}>Cancel</button>
      <button className="btn" type="submit" disabled={pending}>
        {pending ? "Saving…" : "Assign"}
      </button>
      </div>
      <ActionMessage state={state} />
    </form>
  );
}

export function ReportsWorkspace({
  reports,
  eligibleOrders,
  canUpload,
  canReview,
  canPublish,
}: {
  reports: ReportRow[];
  eligibleOrders: OrderChoice[];
  canUpload: boolean;
  canReview: boolean;
  canPublish: boolean;
}) {
  const [viewReport, setViewReport] = useState<ReportRow | null>(null);

  const statusBadge = (status: string) => {
    const label = status.replaceAll("_", " ");
    const cls = status === "published" || status === "approved" ? "bd" : status === "changes_required" ? "bd b" : "bd w";
    return <span className={cls} style={{ textTransform: "capitalize" }}>{label}</span>;
  };

  return (
    <>
      <section className="card">
        <h3 style={{ margin: "0 0 10px" }}>Reports</h3>
        {eligibleOrders.length === 0 && reports.length === 0 ? (
          <p className="em">No reports available yet. They appear here once samples are processed.</p>
        ) : (
          <div className="w">
            <table className="proto-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Test</th>
                  <th>Result</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {canUpload && eligibleOrders.map((order) => (
                  <tr key={`order-${order.id}`}>
                    <td>
                      <b>{order.patient_name}</b>
                      <br />
                      <small style={{ color: "var(--mut)" }}>{order.patient_code}</small>
                    </td>
                    <td>{order.test_name}</td>
                    <td><span className="em">–</span></td>
                    <td><span className="bd b">Awaiting result</span></td>
                    <td>
                      {order.status === "in_progress" ? (
                        <InlineResultForm orderItemId={order.id} />
                      ) : (
                        <OrderTransitionForm orderItemId={order.id} status="in_progress" label="Resume processing" />
                      )}
                    </td>
                  </tr>
                ))}
                {reports.map((report) => (
                  <tr key={report.id}>
                    <td>
                      <b>{report.patient_name}</b>
                      <br />
                      <small style={{ color: "var(--mut)" }}>{report.patient_code}</small>
                    </td>
                    <td>{report.test_name}</td>
                    <td>
                      <div style={{ maxWidth: 280, whiteSpace: "pre-wrap", fontSize: 13 }}>
                        {report.result_text || <span className="em">–</span>}
                      </div>
                      {report.attachments.length > 0 && (
                        <div style={{ marginTop: 4, display: "flex", gap: 8, flexWrap: "wrap" }}>
                          {report.attachments.map((file) => (
                            <a key={file.file_id} href={`/lab/attachments/${file.file_id}`} style={{ fontSize: 12, color: "var(--pri)" }}>
                              📎 {file.file_name}
                            </a>
                          ))}
                        </div>
                      )}
                    </td>
                    <td>{statusBadge(report.status)}</td>
                    <td>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                        {canReview && report.status === "entered" && (
                          <ReviewForm reportResultId={report.id} />
                        )}
                        {canPublish && report.status === "approved" && (
                          <PublishForm reportResultId={report.id} />
                        )}
                        {report.status === "published" && (
                          <>
                            <button type="button" className="btn s g" onClick={() => setViewReport(report)}>
                              View report
                            </button>
                            <a className="btn s g" href={`/lab/print/report/${report.id}`}>
                              Print PDF
                            </a>
                          </>
                        )}
                        {canUpload && report.status !== "published" && (
                          <ReportAttachmentForm reportResultId={report.id} />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {viewReport && (
        <div className="ov" onClick={(e) => { if (e.target === e.currentTarget) setViewReport(null); }}>
          <div className="pap">
            <h3 style={{ margin: 0 }}>Laboratory report</h3>
            <small>{viewReport.patient_code} · Verified clinical result</small>
            <p>
              Patient: <b>{viewReport.patient_name}</b><br />
              Test: <b>{viewReport.test_name}</b>
            </p>
            <p style={{ whiteSpace: "pre-wrap" }}>Result: {viewReport.result_text}</p>
            <p><small>Reference ranges apply</small></p>
            <p className="np" style={{ display: "flex", gap: 8 }}>
              <a className="btn" href={`/lab/print/report/${viewReport.id}`}>Full print view</a>
              <button type="button" className="btn" onClick={() => window.print()}>Print</button>
              <button type="button" className="btn g" onClick={() => setViewReport(null)}>Close</button>
            </p>
          </div>
        </div>
      )}
    </>
  );
}

function InlineResultForm({ orderItemId }: { orderItemId: string }) {
  const [state, action, pending] = useActionState(saveReportResult, emptyWorkflow);
  return (
    <form action={action} style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
      <input type="hidden" name="orderItemId" value={orderItemId} />
      <input name="resultText" placeholder="Result" style={{ width: 150 }} minLength={1} maxLength={10000} required />
      <button className="btn s" type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save result"}
      </button>
      <ActionMessage state={state} />
    </form>
  );
}

function ReportAttachmentForm({ reportResultId }: { reportResultId: string }) {
  const [state, action, pending] = useActionState<ReportFileActionState, FormData>(
    uploadReportAttachment,
    { error: null, success: null },
  );
  return (
    <form action={action} className="workspace-inline-form">
      <input type="hidden" name="reportResultId" value={reportResultId} />
      <label>Attach report file
        <input name="file" type="file" accept="application/pdf,image/jpeg,image/png" required />
      </label>
      <button className="workspace-secondary-button" type="submit" disabled={pending}>
        {pending ? "Scanning and uploading…" : "Scan and attach"}
      </button>
      {state.error && <p className="patient-form-message is-error" role="alert">{state.error}</p>}
      {state.success && <p className="patient-form-message" role="status">{state.success}</p>}
    </form>
  );
}

function ReviewForm({ reportResultId }: { reportResultId: string }) {
  const [state, action, pending] = useActionState(reviewReportResult, emptyWorkflow);
  return (
    <form action={action} className="workspace-inline-form">
      <input type="hidden" name="reportResultId" value={reportResultId} />
      <button className="workspace-primary-button" name="decision" value="approved" disabled={pending}>Approve</button>
      <button className="workspace-secondary-button" name="decision" value="changes_required" disabled={pending}>Request changes</button>
      <ActionMessage state={state} />
    </form>
  );
}

function PublishForm({ reportResultId }: { reportResultId: string }) {
  const [state, action, pending] = useActionState(publishReportResult, emptyWorkflow);
  return (
    <form action={action} className="workspace-inline-form">
      <input type="hidden" name="reportResultId" value={reportResultId} />
      <button className="workspace-primary-button" type="submit" disabled={pending}>
        {pending ? "Publishing…" : "Publish secure link"}
      </button>
      <Feedback state={state} />
    </form>
  );
}

export function DepartmentsManager({
  departments,
  canManage = true,
}: {
  departments: { id: string; name: string; sort_order: number; description?: string }[];
  canManage?: boolean;
}) {
  const columns = [
    { key: "name", label: "Name" },
    { key: "description", label: "Description" },
    { key: "sortOrder", label: "Display order" },
  ];
  const fields: CrudField[] = [
    { name: "name", label: "Department name", required: true },
    { name: "description", label: "Description" },
    { name: "sortOrder", label: "Display order", type: "number" },
  ];
  const rows: CrudRow[] = departments.map((d) => ({
    id: d.id,
    cells: {
      name: d.name,
      description: d.description || "–",
      sortOrder: d.sort_order,
    },
    raw: {
      name: d.name,
      description: d.description || "",
      sortOrder: d.sort_order,
    },
  }));

  return (
    <CrudTableModal
      title="Departments"
      singular="Department"
      kind="category"
      columns={columns}
      fields={fields}
      rows={rows}
      canManage={canManage}
    />
  );
}

export function DoctorsManager({ rows, canManage = true }: { rows: RecordRow[]; canManage?: boolean }) {
  const columns = [
    { key: "name", label: "Doctor name" },
    { key: "clinic", label: "Clinic / hospital" },
    { key: "phone", label: "Phone" },
    { key: "commissionPercent", label: "Commission %" },
    { key: "specialty", label: "Specialty" },
  ];
  const fields: CrudField[] = [
    { name: "name", label: "Doctor name", required: true },
    { name: "clinic", label: "Clinic / hospital", required: true },
    { name: "phone", label: "Phone", required: true },
    { name: "commissionPercent", label: "Commission %", type: "number", required: true, step: "0.01" },
    { name: "specialty", label: "Specialty" },
    { name: "email", label: "Email", type: "email" },
    { name: "address", label: "Address", type: "textarea", fullWidth: true },
  ];
  const crudRows: CrudRow[] = rows.map((r) => ({
    id: r.id,
    cells: {
      name: r.fields.name,
      clinic: r.fields.clinic || "–",
      phone: r.fields.phone || "–",
      commissionPercent: r.fields.commissionPercent ? `${r.fields.commissionPercent}%` : "0%",
      specialty: r.fields.specialty || "–",
    },
    raw: r.fields,
  }));

  return (
    <CrudTableModal
      title="Referring Doctors"
      singular="Doctor"
      kind="doctor"
      columns={columns}
      fields={fields}
      rows={crudRows}
      canManage={canManage}
    />
  );
}

export function ReagentsManager({
  rows,
  movements,
  canManage,
}: {
  rows: RecordRow[];
  movements: ReagentMovementRow[];
  canManage: boolean;
}) {
  const [selectedReagentId, setSelectedReagentId] = useState(rows[0]?.id ?? "");
  const [movementOpen, setMovementOpen] = useState(false);
  const [nowMs] = useState(() => Date.now());
  const columns = [
    { key: "name", label: "Reagent" },
    { key: "quantity", label: "Quantity" },
    { key: "reorderLevel", label: "Reorder level" },
    { key: "expiryDate", label: "Expiry" },
  ];
  const fields: CrudField[] = [
    { name: "name", label: "Reagent name", required: true },
    { name: "initialQuantity", label: "Opening stock (new reagent only)", type: "number", step: "0.01" },
    { name: "reorderLevel", label: "Reorder level", type: "number", required: true, step: "1" },
    { name: "expiryDate", label: "Expiry date", type: "date", required: true },
    { name: "supplier", label: "Supplier" },
    { name: "batchNumber", label: "Batch no." },
    { name: "unitPrice", label: "Unit price (PKR)", type: "number", step: "0.01" },
    {
      name: "storage",
      label: "Storage",
      type: "select",
      options: [
        { value: "Room temp", label: "Room temp" },
        { value: "Fridge 2-8°C", label: "Fridge 2-8°C" },
        { value: "Freezer", label: "Freezer" },
      ],
    },
  ];

  const crudRows: CrudRow[] = rows.map((r) => {
    const qty = Number(r.fields.quantity ?? 0);
    const min = Number(r.fields.reorderLevel ?? 0);
    const badges: { text: string; variant?: "b" | "w" | "" }[] = [];
    if (qty === 0) {
      badges.push({ text: "Out", variant: "b" });
    } else if (qty <= min) {
      badges.push({ text: "Low", variant: "b" });
    }
    if (r.fields.expiryDate) {
      const expiry = new Date(`${String(r.fields.expiryDate).slice(0, 10)}T00:00:00`);
      const daysRemaining = Math.ceil((expiry.getTime() - nowMs) / 86400000);
      if (Number.isFinite(daysRemaining) && daysRemaining < 0) {
        badges.push({ text: "Expired", variant: "b" });
      } else if (Number.isFinite(daysRemaining) && daysRemaining <= 30) {
        badges.push({ text: "Expiring", variant: "w" });
      }
    }

    return {
      id: r.id,
      cells: {
        name: r.fields.name,
        quantity: qty,
        reorderLevel: min,
        expiryDate: r.fields.expiryDate ? String(r.fields.expiryDate).slice(0, 10) : "–",
      },
      badges,
      raw: r.fields,
    };
  });

  return (
    <div className="flex flex-col gap-4">
      <CrudTableModal
        title="Reagent Stock"
        singular="Reagent"
        kind="reagent"
        columns={columns}
        fields={fields}
        rows={crudRows}
        canManage={canManage}
      />

      {canManage && rows.length > 0 && (
        <section className="card reagent-stock-actions">
          <div>
            <h3>Receive or adjust stock</h3>
            <p className="em">Every change is recorded in stock movement history.</p>
          </div>
          <select
            aria-label="Select reagent for stock movement"
            value={selectedReagentId}
            onChange={(event) => setSelectedReagentId(event.target.value)}
          >
            {rows.map((reagent) => (
              <option key={reagent.id} value={reagent.id}>{reagent.fields.name}</option>
            ))}
          </select>
          <button type="button" className="btn" onClick={() => setMovementOpen(true)}>
            Receive / Adjust
          </button>
        </section>
      )}

      <section className="card">
        <h3 className="m-0 mb-3 text-[15px] font-bold">Stock movement history</h3>
        <div className="w">
          {movements.length === 0 ? (
            <p className="em">No stock movements have been recorded.</p>
          ) : (
            <table className="proto-table">
              <thead>
                <tr>
                  <th>Reagent &amp; Movement</th>
                  <th>Quantity Delta</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((movement) => (
                  <tr key={movement.movement_id}>
                    <td>
                      <b>{movement.reagent_name}</b> · {movement.movement_type.replaceAll("_", " ")}
                      <br />
                      <small className="text-[var(--mut)]">
                        {movement.created_by_name || "Staff"} · {new Date(movement.created_at).toLocaleString()}
                      </small>
                    </td>
                    <td>
                      <b className={movement.quantity_delta > 0 ? "text-[var(--success)]" : "text-[var(--bad)]"}>
                        {movement.quantity_delta > 0 ? "+" : ""}
                        {Number(movement.quantity_delta).toFixed(2)}
                      </b>
                      <br />
                      <small className="text-[var(--mut)]">
                        {Number(movement.quantity_before).toFixed(2)} → {Number(movement.quantity_after).toFixed(2)}
                      </small>
                    </td>
                    <td>
                      {movement.note}
                      {movement.reference ? ` · Ref: ${movement.reference}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {movementOpen && (
        <div className="ov" onClick={(event) => { if (event.target === event.currentTarget) setMovementOpen(false); }}>
          <div className="pap fm">
            <div className="mh">
              <h3>Reagent stock movement</h3>
              <button type="button" className="btn g s" aria-label="Close" onClick={() => setMovementOpen(false)}>✕</button>
            </div>
            <ReagentMovementForm
              reagentId={selectedReagentId}
              onClose={() => setMovementOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function ReagentMovementForm({ reagentId, onClose }: { reagentId: string; onClose: () => void }) {
  const [state, action, pending] = useActionState(recordLabReagentMovement, emptyCatalog);
  return (
    <form action={action} className="workspace-inline-form">
      <input type="hidden" name="reagentId" value={reagentId} />
      <label>Movement
        <select name="movementType" defaultValue="received">
          <option value="received">Receive stock</option>
          <option value="adjustment_increase">Adjust up</option>
          <option value="adjustment_decrease">Adjust down</option>
        </select>
      </label>
      <label>Quantity
        <input name="quantity" type="number" min="0.01" max="100000000" step="0.01" required />
      </label>
      <label>Reason *
        <input name="note" minLength={2} maxLength={240} required />
      </label>
      <label>Reference
        <input name="reference" maxLength={80} />
      </label>
      <ActionMessage state={state} />
      <div className="mf">
        <button type="button" className="btn g" onClick={onClose}>Close</button>
        <button type="submit" className="btn" disabled={pending}>
          {pending ? "Saving…" : "Record movement"}
        </button>
      </div>
    </form>
  );
}

export function ExpensesManager({ rows, canManage = true }: { rows: RecordRow[]; canManage?: boolean }) {
  const columns = [
    { key: "expenseDate", label: "Date" },
    { key: "name", label: "Category" },
    { key: "note", label: "Note" },
    { key: "amount", label: "Amount (PKR)" },
    { key: "paidVia", label: "Paid via" },
  ];
  const fields: CrudField[] = [
    { name: "expenseDate", label: "Date", type: "date", required: true },
    {
      name: "name",
      label: "Category",
      type: "select",
      required: true,
      options: [
        { value: "Utilities", label: "Utilities" },
        { value: "Salaries", label: "Salaries" },
        { value: "Reagents", label: "Reagents" },
        { value: "Rent", label: "Rent" },
        { value: "Maintenance", label: "Maintenance" },
        { value: "Other", label: "Other" },
      ],
    },
    { name: "note", label: "Note", required: true },
    { name: "amount", label: "Amount (PKR)", type: "number", step: "0.01", required: true },
    {
      name: "paidVia",
      label: "Paid via",
      type: "select",
      options: [
        { value: "cash", label: "Cash" },
        { value: "bank_transfer", label: "Bank" },
        { value: "card", label: "Card" },
        { value: "other", label: "Other" },
      ],
    },
    { name: "receiptNumber", label: "Receipt no." },
  ];

  const crudRows: CrudRow[] = rows.map((r) => ({
    id: r.id,
    cells: {
      expenseDate: r.fields.expenseDate ? String(r.fields.expenseDate).slice(0, 10) : "–",
      name: r.fields.name,
      note: r.fields.note || "–",
      amount: `PKR ${Number(r.fields.amount || 0).toLocaleString()}`,
      paidVia: String(r.fields.paidVia || "cash").toUpperCase(),
    },
    raw: r.fields,
  }));

  return (
    <CrudTableModal
      title="Expenses"
      singular="Expense"
      kind="expense"
      columns={columns}
      fields={fields}
      rows={crudRows}
      canManage={canManage}
    />
  );
}

export function AnalyticsCards({
  values,
  byDepartment = [],
  currency = "PKR",
  collectionsByDay = [],
  samplePipeline,
}: {
  values: Record<string, string | number | null>;
  byDepartment?: { department: string; revenue: number }[];
  currency?: string;
  collectionsByDay?: { date: string; amount: number }[];
  samplePipeline: { collected: number; processing: number; done: number };
}) {
  const money = (amount: number) => `${currency} ${amount.toLocaleString()}`;
  const metrics = [
    ["Patients", values.patients, ""],
    ["Visits", values.visits, "v"],
    ["Pending samples", values.pending_samples, "a"],
    ["Pending reports", values.pending_reports, "t"],
    ["Revenue", values.revenue, "m"],
    ["Outstanding", values.outstanding, "o"],
    ["Expenses", values.expenses, "o"],
    ["Estimated margin", values.estimated_margin, "m"],
  ] as const;

  const maxCollection = Math.max(1, ...collectionsByDay.map((day) => day.amount));
  const departmentColors = ["#0d9ab4", "#13368f", "#25c6bc", "#f59e0b", "#8b5cf6", "#e11d48"];
  const departments = byDepartment.map((department, index) => ({
    ...department,
    color: departmentColors[index % departmentColors.length],
    percentage: byDepartment.reduce((sum, item) => sum + item.revenue, 0) > 0
      ? (department.revenue / byDepartment.reduce((sum, item) => sum + item.revenue, 0)) * 100
      : 0,
  }));
  const donutGradient = departments.length
    ? `conic-gradient(${departments.map((department, index) => {
        const from = departments.slice(0, index).reduce((sum, item) => sum + item.percentage, 0);
        return `${department.color} ${from}% ${from + department.percentage}%`;
      }).join(", ")})`
    : "conic-gradient(#2563eb 0% 100%)";
  const totalDepartmentRevenue = byDepartment.reduce((sum, department) => sum + department.revenue, 0);
  const totalPipeline = samplePipeline.collected + samplePipeline.processing + samplePipeline.done || 1;

  return (
    <>
      <div className="stats">
        {metrics.map(([label, value, variant]) => (
          <div className={`st ${variant}`} key={String(label)}>
            <span>{label}</span>
            <div>
              {value === null || value === undefined
                ? "Restricted"
                : typeof value === "number"
                    ? ["Revenue", "Outstanding", "Expenses", "Estimated margin"].includes(label)
                      ? money(value)
                      : value.toLocaleString()
                  : value}
            </div>
          </div>
        ))}
      </div>
      {values.margin_note && (
        <p style={{ color: "var(--mut)", marginBottom: 14, fontSize: 13 }}>{values.margin_note}</p>
      )}
      <div className="workspace-module-grid">
        <section className="card">
          <h3>Collections, last 7 days</h3>
          <div className="ch">
            {collectionsByDay.map((day, index) => (
              <div
                key={day.date}
                style={{
                  height: `${Math.max(4, Math.round((day.amount / maxCollection) * 100))}%`,
                  animationDelay: `${index * 0.09}s`,
                }}
              >
                <span>{day.amount >= 1000 ? `${Math.round(day.amount / 100) / 10}k` : day.amount}</span>
              </div>
            ))}
          </div>
          <div className="cl">
            {collectionsByDay.map((day) => (
              <span key={day.date}>
                {new Date(`${day.date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}
              </span>
            ))}
          </div>
        </section>
        <section className="card">
          <h3>Revenue by department</h3>
          {byDepartment.length > 0 ? (
            <div className="flex gap-5 items-center flex-wrap pt-2">
              <div className="dn" style={{ background: donutGradient }}>
                <span>{money(totalDepartmentRevenue)}</span>
              </div>
              <div className="lgd flex-1 min-w-[160px]">
                {departments.map((department) => (
                  <p key={department.department}>
                    <span
                      style={{
                        display: "inline-block",
                        width: 11,
                        height: 11,
                        borderRadius: 3,
                        background: department.color,
                        marginRight: 6,
                      }}
                    />
                    {department.department} · <b>{money(department.revenue)}</b> ({Math.round(department.percentage)}%)
                  </p>
                ))}
              </div>
            </div>
          ) : (
            <div className="em">No sales yet.</div>
          )}
        </section>
        <section className="card">
          <h3>Sample pipeline</h3>
          {([
            ["Collected", samplePipeline.collected],
            ["Processing", samplePipeline.processing],
            ["Done", samplePipeline.done],
          ] as const).map(([label, count]) => (
            <div key={label} className="mb-3">
              <div className="flex justify-between text-xs font-medium mb-1">
                <span>{label}</span>
                <b>{count}</b>
              </div>
              <div className="pr">
                <i style={{ width: `${Math.round((count / totalPipeline) * 100)}%` }} />
              </div>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}

export function StaffManager({ staff }: { staff: StaffRow[] }) {
  const [search, setSearch] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<StaffRow | null>(null);

  const visible = staff.filter((m) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${m.full_name} ${m.email ?? ""} ${m.role} ${m.phone ?? ""}`.toLowerCase().includes(q);
  });

  return (
    <>
      <div className="tb">
        <input
          placeholder="Search users…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="button" className="btn" onClick={() => setInviteOpen(true)}>
          ＋ Add User
        </button>
      </div>

      <div className="card">
        {visible.length === 0 ? (
          <div className="em">No users yet. Use Add User to create one.</div>
        ) : (
          <div className="w">
            <table className="proto-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Access</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((member) => (
                  <tr key={member.user_id}>
                    <td><b>{member.full_name || member.email || "Invitation pending"}</b></td>
                    <td>{member.email || "–"}</td>
                    <td>{member.phone || "–"}</td>
                    <td>{staffRoleLabels[member.role] ?? member.role}</td>
                    <td>
                      <span className="bd">
                        {(member.page_keys.length || (defaultPages[member.role] ?? []).length)} pages
                      </span>
                    </td>
                    <td>
                      <span className={`bd ${member.active ? "" : "b"}`}>
                        {member.active
                          ? member.email_confirmed ? "Active" : "Invitation pending"
                          : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn g s ib"
                        title="Edit user and pages"
                        aria-label="Edit"
                        onClick={() => setEditingMember(member)}
                      >
                        ✏️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {inviteOpen && (
        <div className="ov" onClick={(e) => { if (e.target === e.currentTarget) setInviteOpen(false); }}>
          <div className="pap fm">
            <div className="mh">
              <h3>Add User</h3>
              <button type="button" className="btn g s" aria-label="Close" onClick={() => setInviteOpen(false)}>✕</button>
            </div>
            <InviteStaffForm onClose={() => setInviteOpen(false)} />
          </div>
        </div>
      )}

      {editingMember && (
        <div className="ov" onClick={(e) => { if (e.target === e.currentTarget) setEditingMember(null); }}>
          <div className="pap fm">
            <div className="mh">
              <h3>Edit User</h3>
              <button type="button" className="btn g s" aria-label="Close" onClick={() => setEditingMember(null)}>✕</button>
            </div>
            <StaffAccessForm member={editingMember} onClose={() => setEditingMember(null)} />
          </div>
        </div>
      )}
    </>
  );
}

function InviteStaffForm({ onClose }: { onClose: () => void }) {
  const [state, action, pending] = useActionState(inviteLabStaff, emptyAdmin);
  const [role, setRole] = useState("receptionist");
  const [selectedPages, setSelectedPages] = useState(defaultPages.receptionist);

  function changeRole(value: string) {
    setRole(value);
    setSelectedPages(defaultPages[value] ?? []);
  }

  return (
    <form action={action}>
      <ActionMessage state={state} />
      <div className="fg">
        <div>
          <label>Full name *</label>
          <input name="fullName" minLength={2} maxLength={120} required />
        </div>
        <div>
          <label>Email (login) *</label>
          <input name="email" type="email" required />
        </div>
        <div>
          <label>Phone</label>
          <input name="phone" type="tel" maxLength={32} />
        </div>
        <div>
          <label>Role *</label>
          <select name="role" value={role} onChange={(event) => changeRole(event.target.value)}>
            {Object.keys(defaultPages).map((value) => (
              <option key={value} value={value}>{staffRoleLabels[value] ?? value}</option>
            ))}
          </select>
        </div>
      </div>

      <h4 style={{ margin: "16px 0 4px" }}>Pages this user can open</h4>
      <p className="em" style={{ padding: "0 0 8px", fontSize: 13 }}>
        Ticked pages appear in their sidebar. Role defaults are pre-ticked; change them freely.
      </p>
      <div className="pks">
        {availablePages.map(([key, label]) => (
          <label className="pk" key={key}>
            <input
              type="checkbox"
              name="pageKeys"
              value={key}
              checked={selectedPages.includes(key)}
              onChange={(event) => setSelectedPages((current) =>
                event.target.checked
                  ? [...current, key]
                  : current.filter((page) => page !== key),
              )}
            />
            <span className="bx">✓</span>
            <span>{label}</span>
          </label>
        ))}
      </div>
      <h4 style={{ margin: "16px 0 4px" }}>Action permissions</h4>
      <p className="em" style={{ padding: "0 0 8px", fontSize: 13 }}>
        Page access and action permissions are separate. The role can be refined after the invitation is created.
      </p>
      <div className="pks">
        {ALL_KEYS.map((permission) => (
          <label className="pk" key={permission}>
            <input type="checkbox" name="permissionKeys" value={permission} />
            <span className="bx">✓</span>
            <span>{permission.includes(".") ? `${permission.split(".")[0]} · ${permission.split(".").slice(1).join(".")}` : permission}</span>
          </label>
        ))}
      </div>

      <div className="mf">
        <button type="button" className="btn g" onClick={onClose}>Cancel</button>
        <button className="btn" type="submit" disabled={pending}>
          {pending ? "Sending invitation…" : "Create user"}
        </button>
      </div>
    </form>
  );
}

function StaffAccessForm({ member, onClose }: { member: StaffRow; onClose: () => void }) {
  const [state, action, pending] = useActionState(updateStaffAccess, emptyAdmin);
  const [activeState, activeAction, activePending] = useActionState(setStaffActive, emptyAdmin);
  const [role, setRole] = useState(member.role);
  const initialPages = member.page_keys.length > 0 ? member.page_keys : (defaultPages[member.role] ?? defaultPages.receptionist);
  const [selectedPages, setSelectedPages] = useState<string[]>(initialPages);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>(member.permission_keys ?? []);

  return (
    <div>
      <form action={action}>
        <ActionMessage state={state} />
        <input type="hidden" name="userId" value={member.user_id} />
        <div className="fg">
          <div>
            <label>Name</label>
            <input value={member.full_name || "Invited staff"} disabled />
          </div>
          <div>
            <label>Role *</label>
            <select
              name="role"
              value={role}
              onChange={(event) => {
                const nextRole = event.target.value;
                setRole(nextRole);
                setSelectedPages(defaultPages[nextRole] ?? []);
              }}
            >
              {Object.keys(defaultPages).map((value) => (
                <option key={value} value={value}>{staffRoleLabels[value] ?? value}</option>
              ))}
            </select>
          </div>
        </div>

        <h4 style={{ margin: "16px 0 4px" }}>Pages this user can open</h4>
        <div className="pks" style={{ marginTop: 8 }}>
          {availablePages.map(([key, label]) => (
            <label className="pk" key={key}>
              <input
                type="checkbox"
                name="pageKeys"
                value={key}
                checked={selectedPages.includes(key)}
                onChange={(event) => setSelectedPages((current) =>
                  event.target.checked
                    ? [...current, key]
                    : current.filter((p) => p !== key),
                )}
              />
              <span className="bx">✓</span>
              <span>{label}</span>
            </label>
          ))}
        </div>

        <h4 style={{ margin: "16px 0 4px" }}>View / Add / Edit / Delete / Manage permissions</h4>
        <div className="pks" style={{ marginTop: 8 }}>
          {ALL_KEYS.map((permission) => (
            <label className="pk" key={permission}>
              <input
                type="checkbox"
                name="permissionKeys"
                value={permission}
                checked={selectedPermissions.includes(permission)}
                onChange={(event) => setSelectedPermissions((current) =>
                  event.target.checked
                    ? [...current, permission]
                    : current.filter((key) => key !== permission),
                )}
              />
              <span className="bx">✓</span>
              <span>
                {permission.includes(".")
                  ? `${MODULE_LABEL[permission.split(".")[0] as keyof typeof MODULE_LABEL] ?? permission.split(".")[0]} · ${ACTION_LABEL[permission.split(".")[1] as keyof typeof ACTION_LABEL] ?? permission.split(".").slice(1).join(".")}`
                  : permission}
              </span>
            </label>
          ))}
        </div>

        <div className="mf">
          <button type="button" className="btn g" onClick={onClose}>Cancel</button>
          <button className="btn" type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>

      <form action={activeAction} style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--line)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <input type="hidden" name="userId" value={member.user_id} />
        <input type="hidden" name="active" value={String(!member.active)} />
        <span style={{ fontSize: 13, color: "var(--mut)" }}>
          Account is currently {member.active ? "active" : "inactive"}
        </span>
        <button className="btn d s" type="submit" disabled={activePending}>
          {activePending ? "Updating…" : member.active ? "Deactivate user" : "Activate user"}
        </button>
        <ActionMessage state={activeState} />
      </form>
    </div>
  );
}

export function SettingsForm({
  values,
  receiptSettings,
  canManage,
}: {
  values: {
    name: string;
    city: string;
    phone: string;
    email: string;
    address: string;
    currency: string;
    timezone: string;
    receipt_format: string;
    receipt_footer: string;
    logo_path?: string | null;
  };
  receiptSettings: {
    template_id: ReceiptTemplateId;
    allowed_formats: ReceiptFormat[];
    terms: string[];
    instructions: string;
    thank_you: string;
    signatory_name: string;
    signatory_title: string;
  };
  canManage: boolean;
}) {
  const [state, action, pending] = useActionState(saveLabReceiptSettings, emptyAdmin);
  const previewData: ReceiptData = {
    lab: {
      name: values.name || "LabCore Laboratory",
      address: values.address || "123 Health Avenue",
      city: values.city || "Lahore",
      phone: values.phone || "+92 300 0000000",
      email: values.email || "hello@example.test",
      logoUrl: values.logo_path || "/brand/logo-mark-dark.svg",
    },
    invoice: {
      no: "INV-DEMO-0001",
      issuedAt: "01 Dec 2026, 10:30",
      paymentMethod: "Cash",
      paymentStatus: "Partially Paid",
      cashier: "Preview",
    },
    patient: {
      name: "Sample Patient",
      patientId: "LAB-000123",
      age: "34",
      gender: "Female",
      phone: "+92 300 0000000",
      address: "Sample address",
      referredBy: "Self",
      category: "Walk-in",
      registeredAt: "01 Dec 2026, 10:20",
      clinicalInfo: "Preview data only",
    },
    items: [
      { name: "Complete Blood Count", department: "Hematology", qty: 1, price: 1200, eta: "4 hours" },
      { name: "Liver Function Tests", department: "Biochemistry", qty: 2, price: 1800, eta: "24 hours" },
    ],
    totals: { subtotal: 4800, discount: 300, total: 4500, paid: 2000, balance: 2500 },
    footer: {
      terms: receiptSettings.terms,
      instructions: receiptSettings.instructions,
      thankYou: receiptSettings.thank_you,
      signatoryName: receiptSettings.signatory_name,
      signatoryTitle: receiptSettings.signatory_title,
    },
    currency: values.currency || "PKR",
  };
  const formatChoices: Array<{ value: ReceiptFormat; label: string }> = [
    { value: "thermal80", label: "Thermal 80 mm" },
    { value: "a5", label: "A5" },
    { value: "a4", label: "A4" },
  ];

  return (
    <>
      <section className="card">
        <h3>Protected laboratory identity</h3>
        <p className="workspace-page-description">
          🔒 Name, logo, address, city, phone, and email are read-only here. Contact a platform developer to request an identity change.
        </p>
        <dl className="workspace-settings-list">
          {[
            ["Name", values.name], ["Address", values.address], ["City", values.city],
            ["Phone", values.phone], ["Email", values.email],
          ].map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value || "Not set"}</dd></div>
          ))}
          <div><dt>Logo</dt><dd>{values.logo_path ? "Configured" : "LabCore default branding"}</dd></div>
          <div><dt>Currency</dt><dd>{values.currency}</dd></div>
          <div><dt>Timezone</dt><dd>{values.timezone}</dd></div>
        </dl>
      </section>

      <section className="card receipt-settings">
        <h3>Receipt Settings</h3>
        <p className="workspace-page-description">
          Preview templates with sample values. Previews do not contain real patient information.
        </p>
        <div className="receipt-template-previews">
          {(["thermal", "invoice", "fullpage"] as const).map((template) => (
            <article key={template} className="receipt-template-preview">
              <h4>{template === "thermal" ? "Compact Thermal Receipt" : template === "invoice" ? "Diagnostic Invoice" : "Full-Page Premium Receipt"}</h4>
              <Receipt template={template} data={previewData} />
            </article>
          ))}
        </div>
        <form action={action}>
          <ActionMessage state={state} />
          <fieldset disabled={!canManage} className="receipt-settings-fields">
            <legend>Active receipt design and print formats</legend>
            <label>Active template
              <select name="template" defaultValue={receiptSettings.template_id}>
                <option value="thermal">Compact Thermal Receipt</option>
                <option value="invoice">Diagnostic Invoice (Letterhead)</option>
                <option value="fullpage">Full-Page Premium Receipt</option>
              </select>
            </label>
            <fieldset className="receipt-format-options">
              <legend>Allowed print formats</legend>
              {formatChoices.map((format) => (
                <label key={format.value} className="receipt-format-choice">
                  <input
                    type="checkbox"
                    name="allowedFormats"
                    value={format.value}
                    defaultChecked={receiptSettings.allowed_formats.includes(format.value)}
                  />
                  {format.label}
                </label>
              ))}
            </fieldset>
            <div className="fg">
              <div className="full">
                <label>Terms (one per line)</label>
                <textarea name="terms" maxLength={2400} defaultValue={receiptSettings.terms.join("\n")} />
              </div>
              <div className="full">
                <label>Patient instructions</label>
                <textarea name="instructions" maxLength={1000} defaultValue={receiptSettings.instructions} />
              </div>
              <div><label>Thank-you message</label><input name="thankYou" maxLength={240} defaultValue={receiptSettings.thank_you} required /></div>
              <div><label>Signatory name</label><input name="signatoryName" maxLength={120} defaultValue={receiptSettings.signatory_name} /></div>
              <div><label>Signatory title</label><input name="signatoryTitle" maxLength={120} defaultValue={receiptSettings.signatory_title} /></div>
            </div>
          </fieldset>
          {canManage ? (
            <div className="mf">
              <button className="btn" type="submit" disabled={pending}>
                {pending ? "Saving…" : "Save Receipt Settings"}
              </button>
            </div>
          ) : <p className="workspace-page-description">Your role can view but not change Receipt Settings.</p>}
        </form>
      </section>
    </>
  );
}

export function DemoDataManager({ hasDemoData }: { hasDemoData: boolean }) {
  const [loadState, loadAction, loadPending] = useActionState(loadLabDemoData, emptyAdmin);
  const [removeState, removeAction, removePending] = useActionState(removeLabDemoData, emptyAdmin);
  const busy = loadPending || removePending;

  return (
    <section className="workspace-card">
      <h2>Demo data</h2>
      <p className="workspace-page-description">
        Load sample departments, tests, patients, invoices, stock, and expenses to explore the workspace. Remove only
        tagged demo records; any demo record referenced by real activity is kept.
      </p>
      <ActionMessage state={loadState} />
      <ActionMessage state={removeState} />
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
        <form action={loadAction}>
          <button className="btn" type="submit" disabled={busy}>
            {loadPending ? "Loading demo data…" : hasDemoData ? "Load or refresh demo data" : "Load demo data"}
          </button>
        </form>
        <form action={removeAction}>
          <button className="btn d" type="submit" disabled={busy || !hasDemoData}>
            {removePending ? "Removing demo data…" : "Remove demo data"}
          </button>
        </form>
      </div>
    </section>
  );
}

export function PrintRequests({
  requests,
  canReview,
}: {
  requests: PrintRequestRow[];
  canReview: boolean;
}) {
  return (
    <section className="card">
      <h3>{canReview ? "Print request queue" : "My print requests"}</h3>
      {requests.length === 0 ? (
        <div className="em">
          {canReview
            ? "No print requests waiting."
            : "You have not asked for any reprints. Request one from Invoice History."}
        </div>
      ) : (
        <div className="w">
          <table className="proto-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Requested</th>
                <th>Status</th>
                <th>Notes</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => (
                <tr key={request.id}>
                  <td><b>{request.invoice_number}</b></td>
                  <td>{new Date(request.created_at).toLocaleString()}</td>
                  <td>
                    <span className={`bd ${request.status === "rejected" ? "b" : request.status === "approved" ? "" : "w"}`} style={{ textTransform: "capitalize" }}>
                      {request.status}
                    </span>
                  </td>
                  <td>{request.decision_reason || "–"}</td>
                  <td>
                    {canReview && request.status === "pending" && (
                      <PrintDecisionForm requestId={request.id} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function PrintDecisionForm({ requestId }: { requestId: string }) {
  const [state, action, pending] = useActionState(reviewPrintRequest, emptyAdmin);
  return (
    <form action={action} style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
      <input type="hidden" name="requestId" value={requestId} />
      <input name="reason" maxLength={240} placeholder="Reason if rejecting" style={{ width: 150 }} />
      <button className="btn s" name="decision" value="approved" type="submit" disabled={pending}>
        Approve
      </button>
      <button className="btn s d" name="decision" value="rejected" type="submit" disabled={pending}>
        Reject
      </button>
      <ActionMessage state={state} />
    </form>
  );
}

export function TrashBin({ items }: { items: TrashRow[] }) {
  return (
    <section className="card">
      <h3>Trash Bin</h3>
      {items.length === 0 ? (
        <div className="em">Trash is empty. Deleted tests, users and stock items land here.</div>
      ) : (
        <div className="w">
          <table className="proto-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Item</th>
                <th>Archived</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={`${item.item_kind}:${item.item_id}`}>
                  <td style={{ textTransform: "capitalize" }}>{item.item_kind}</td>
                  <td><b>{item.item_name}</b></td>
                  <td>{new Date(item.archived_at).toLocaleDateString()}</td>
                  <td><RestoreForm id={item.item_id} kind={item.item_kind} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function RestoreForm({ id, kind }: { id: string; kind: string }) {
  const [state, action, pending] = useActionState(restoreLabItem, emptyAdmin);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} /><input type="hidden" name="kind" value={kind} />
      <button className="btn s" type="submit" disabled={pending}>Restore</button>
      <ActionMessage state={state} />
    </form>
  );
}
