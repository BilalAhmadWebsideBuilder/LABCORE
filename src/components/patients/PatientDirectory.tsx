"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { registerPatient, type RegisterPatientState } from "@/app/actions/patients";
import { recordInvoicePayment, type WorkflowActionState } from "@/app/actions/workflows";

export type PatientListItem = {
  id: string;
  patient_code: string;
  full_name: string;
  phone: string | null;
  date_of_birth: string | null;
  gender: string | null;
  created_at: string;
};

export type PatientInvoiceSummary = {
  id: string;
  patient_id: string;
  invoice_number: string;
  created_at: string;
  total: number;
  paid: number;
  balance: number;
};

const initialState: RegisterPatientState = { error: null, success: null };
const emptyWorkflow: WorkflowActionState = { error: null, success: null };

function calculateAge(dateOfBirth: string | null) {
  if (!dateOfBirth) return null;
  const birthDate = new Date(`${dateOfBirth}T00:00:00`);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  if (
    today.getMonth() < birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate())
  ) {
    age -= 1;
  }
  return age;
}

function PatientRegistrationForm({ onClose }: { onClose: () => void }) {
  const [state, formAction, isPending] = useActionState(registerPatient, initialState);

  useEffect(() => {
    if (state.success) onClose();
  }, [onClose, state.success]);

  return (
    <form action={formAction}>
      {state.error && <p className="patient-form-message is-error" role="alert">{state.error}</p>}
      <div className="fg">
        <div className="full">
          <label>Full name *</label>
          <input name="fullName" autoComplete="name" minLength={2} maxLength={120} required />
        </div>
        <div>
          <label>Phone number *</label>
          <input name="phone" type="tel" autoComplete="tel" minLength={5} maxLength={32} required />
        </div>
        <div>
          <label>Date of birth</label>
          <input name="dateOfBirth" type="date" />
        </div>
        <div>
          <label>Gender</label>
          <select name="gender" defaultValue="">
            <option value="">Not provided</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
            <option value="prefer_not_to_say">Prefer not to say</option>
          </select>
        </div>
        <div>
          <label>Emergency contact</label>
          <input name="emergencyContact" type="tel" maxLength={120} />
        </div>
      </div>
      <p style={{ fontSize: 12, color: "var(--mut)", marginTop: 10 }}>
        Only collect information needed for care. National ID is not collected by this form.
      </p>
      <div className="mf">
        <button type="button" className="btn g" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn" disabled={isPending}>
          {isPending ? "Registering…" : "Create Patient"}
        </button>
      </div>
    </form>
  );
}

function ReceivePaymentForm({ invoice }: { invoice: PatientInvoiceSummary }) {
  const [state, action, pending] = useActionState(recordInvoicePayment, emptyWorkflow);
  return (
    <form action={action} style={{ display: "inline-flex", gap: 6, alignItems: "center", flexWrap: "wrap", marginLeft: 8 }}>
      <input type="hidden" name="invoiceId" value={invoice.id} />
      <input type="hidden" name="method" value="cash" />
      <input
        name="amount"
        type="number"
        min="0.01"
        max={invoice.balance}
        step="0.01"
        defaultValue={invoice.balance}
        placeholder="Amount"
        style={{ width: 120 }}
        required
      />
      <button className="btn s" type="submit" disabled={pending}>
        {pending ? "Saving…" : "Receive payment"}
      </button>
      {state.error && <span style={{ color: "var(--bad)", fontSize: 12 }}>{state.error}</span>}
      {state.success && <span style={{ color: "var(--success)", fontSize: 12 }}>{state.success}</span>}
    </form>
  );
}

export function PatientDirectory({
  patients,
  invoices = [],
  currency = "PKR",
  canRegister,
  canPay = false,
}: {
  patients: PatientListItem[];
  invoices?: PatientInvoiceSummary[];
  currency?: string;
  canRegister: boolean;
  canPay?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(patients[0]?.id ?? "");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const money = (amount: number) => `${currency} ${amount.toLocaleString()}`;

  const balanceByPatient = useMemo(() => {
    const map = new Map<string, number>();
    for (const inv of invoices) {
      map.set(inv.patient_id, (map.get(inv.patient_id) ?? 0) + inv.balance);
    }
    return map;
  }, [invoices]);

  const visiblePatients = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    if (!search) return patients;
    return patients.filter((patient) =>
      `${patient.full_name} ${patient.patient_code} ${patient.phone ?? ""}`
        .toLocaleLowerCase()
        .includes(search),
    );
  }, [patients, query]);

  const selectedPatient =
    visiblePatients.find((patient) => patient.id === selectedId) ?? visiblePatients[0];

  const selectedInvoices = useMemo(
    () => (selectedPatient ? invoices.filter((inv) => inv.patient_id === selectedPatient.id) : []),
    [invoices, selectedPatient],
  );
  const selectedBalance = selectedPatient ? balanceByPatient.get(selectedPatient.id) ?? 0 : 0;
  const firstUnpaidInvoice = selectedInvoices.find((inv) => inv.balance > 0);

  return (
    <>
      <div className="tb">
        <input
          type="search"
          placeholder="Search patients by name, ID or phone…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {canRegister && (
          <button type="button" className="btn" onClick={() => setIsFormOpen(true)}>
            ＋ Add Patient
          </button>
        )}
      </div>

      <div className="sp2">
        <div>
          {visiblePatients.length === 0 ? (
            <div className="em">
              {patients.length === 0
                ? "No patients are registered in this laboratory yet."
                : "No patient matches."}
            </div>
          ) : (
            visiblePatients.map((patient) => {
              const bal = balanceByPatient.get(patient.id) ?? 0;
              return (
                <button
                  type="button"
                  key={patient.id}
                  className={`pc${patient.id === selectedPatient?.id ? " on" : ""}`}
                  onClick={() => setSelectedId(patient.id)}
                >
                  <span className="av">{patient.full_name.trim().charAt(0).toUpperCase() || "P"}</span>
                  <span>
                    <b>{patient.full_name}</b>
                    {patient.patient_code.startsWith("DEMO-") && (
                      <span className="bd" style={{ marginLeft: 6 }}>Demo</span>
                    )}
                    <br />
                    <small style={{ color: "var(--mut)" }}>
                      {patient.patient_code} · {patient.phone || "No phone"}
                    </small>
                  </span>
                  {bal > 0 && <span className="bd w" style={{ marginLeft: "auto" }}>Due</span>}
                </button>
              );
            })
          )}
        </div>

        <div className="card">
          {selectedPatient ? (
            <>
              <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 12 }}>
                <div className="av" style={{ width: 52, height: 52, fontSize: 20 }}>
                  {selectedPatient.full_name.trim().charAt(0).toUpperCase() || "P"}
                </div>
                <div>
                  <h3 style={{ margin: 0 }}>
                    {selectedPatient.full_name}
                    {selectedPatient.patient_code.startsWith("DEMO-") && (
                      <span className="bd" style={{ marginLeft: 8, verticalAlign: "middle" }}>Demo</span>
                    )}
                  </h3>
                  <small style={{ color: "var(--mut)" }}>{selectedPatient.patient_code}</small>
                </div>
              </div>

              <div className="kv">
                <div><small>Age</small><br /><b>{calculateAge(selectedPatient.date_of_birth) ?? "–"}</b></div>
                <div><small>Gender</small><br /><b style={{ textTransform: "capitalize" }}>{selectedPatient.gender?.replaceAll("_", " ") || "–"}</b></div>
                <div><small>Phone</small><br /><b>{selectedPatient.phone || "–"}</b></div>
                <div><small>Registered</small><br /><b>{new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(selectedPatient.created_at))}</b></div>
              </div>

              <h3 style={{ margin: "16px 0 8px" }}>Balance</h3>
              {selectedBalance > 0 ? (
                <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <span className="bd w">Due {money(selectedBalance)}</span>
                  {canPay && firstUnpaidInvoice && <ReceivePaymentForm invoice={firstUnpaidInvoice} />}
                </div>
              ) : (
                <span className="bd">Clear</span>
              )}

              <h3 style={{ margin: "16px 0 8px" }}>Invoices</h3>
              {selectedInvoices.length === 0 ? (
                <div className="em">No invoices yet.</div>
              ) : (
                <div className="w">
                  <table className="proto-table">
                    <thead>
                      <tr><th>Invoice</th><th>Date</th><th>Total</th><th>Paid</th></tr>
                    </thead>
                    <tbody>
                      {selectedInvoices.map((inv) => (
                        <tr key={inv.id}>
                          <td><b>{inv.invoice_number}</b></td>
                          <td>{new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(inv.created_at))}</td>
                          <td>{money(inv.total)}</td>
                          <td>{money(inv.paid)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            <div className="em">No patients yet.</div>
          )}
        </div>
      </div>

      {isFormOpen && (
        <div
          className="ov"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setIsFormOpen(false);
          }}
        >
          <div className="pap fm" role="dialog" aria-modal="true" aria-labelledby="register-patient-title">
            <div className="mh">
              <h3 id="register-patient-title">Add Patient</h3>
              <button type="button" className="btn g s" aria-label="Close" onClick={() => setIsFormOpen(false)}>✕</button>
            </div>
            <PatientRegistrationForm onClose={() => setIsFormOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
