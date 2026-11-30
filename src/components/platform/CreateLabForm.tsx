"use client";

import { useActionState, useState } from "react";
import { createLab, type CreateLabState } from "@/app/actions/platform";

export type PlatformLabRow = {
  id: string;
  name: string;
  slug: string;
  status: string;
  created_at: string;
};

const ALL_PAGES = [
  ["dashboard", "🏠 Dashboard"],
  ["test_billing", "🧾 Test Billing"],
  ["tests", "🧪 Tests"],
  ["departments", "🗂️ Departments"],
  ["samples", "🧫 Samples"],
  ["patients", "👥 Patients"],
  ["reports", "📄 Reports"],
  ["invoice_history", "📚 Invoice History"],
  ["referring_doctors", "🩺 Referring Doctors"],
  ["reagent_stock", "📦 Reagent Stock"],
  ["expenses", "💸 Expenses"],
  ["analytics", "📈 Analytics"],
  ["manage_users", "🔐 Manage Users"],
  ["print_requests", "🖨️ Print Requests"],
  ["my_print_requests", "🖨️ My Print Requests"],
  ["settings", "⚙️ Settings"],
  ["trash_bin", "🗑️ Trash Bin"],
  ["help", "❓ Help"],
] as const;

const initialState: CreateLabState = { error: null, success: null };

export function PlatformLabsConsole({ labs }: { labs: PlatformLabRow[] }) {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const visible = labs.filter((l) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${l.name} ${l.slug} ${l.status}`.toLowerCase().includes(q);
  });

  return (
    <>
      <div className="card" style={{ background: "var(--wbg)", color: "var(--warn)" }}>
        Developer view: labs, their first admin and page access only. Patients, reports and billing are not available to this account.
      </div>

      <div className="tb">
        <input
          placeholder="Search labs…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="button" className="btn" onClick={() => setModalOpen(true)}>
          ＋ Create New Lab
        </button>
      </div>

      <div className="card">
        {visible.length === 0 ? (
          <div className="em">No labs yet. Use Create New Lab.</div>
        ) : (
          <div className="w">
            <table className="proto-table">
              <thead>
                <tr>
                  <th>Lab</th>
                  <th>Slug</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((lab) => (
                  <tr key={lab.id}>
                    <td><b>{lab.name}</b></td>
                    <td className="mono">{lab.slug}</td>
                    <td><span className="bd" style={{ textTransform: "capitalize" }}>{lab.status}</span></td>
                    <td>{new Date(lab.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="ov" onClick={(e) => { if (e.target === e.currentTarget) setModalOpen(false); }}>
          <div className="pap fm" role="dialog" aria-modal="true">
            <div className="mh">
              <h3>Create New Lab</h3>
              <button type="button" className="btn g s" aria-label="Close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <CreateLabForm onClose={() => setModalOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}

export function CreateLabForm({ onClose }: { onClose?: () => void }) {
  const [state, formAction, isPending] = useActionState(createLab, initialState);
  const [selectedPages, setSelectedPages] = useState<string[]>(ALL_PAGES.map(([k]) => k));

  return (
    <form action={formAction}>
      {state.error && (
        <p role="alert" className="patient-form-message is-error">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="patient-form-message">
          {state.success}
        </p>
      )}
      <div className="fg">
        <div>
          <label>Lab name *</label>
          <input name="name" required minLength={2} maxLength={120} placeholder="Northside Diagnostics" />
        </div>
        <div>
          <label>Web address (slug) *</label>
          <input name="slug" required maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="northside-diagnostics" />
        </div>
        <div>
          <label>Currency *</label>
          <input name="currency" required minLength={3} maxLength={3} defaultValue="PKR" />
        </div>
        <div>
          <label>Timezone *</label>
          <input name="timezone" required defaultValue="Asia/Karachi" />
        </div>
        <div>
          <label>Admin name *</label>
          <input name="adminName" required minLength={2} maxLength={120} placeholder="Lab Admin" />
        </div>
        <div>
          <label>Admin email (login) *</label>
          <input name="adminEmail" type="email" required placeholder="lab-admin@example.com" />
        </div>
      </div>

      <h4 style={{ margin: "16px 0 4px" }}>Pages the lab administrator can open</h4>
      <p className="em" style={{ padding: "0 0 8px", fontSize: 13 }}>
        Only the ticked pages appear for this admin, and they can only share these with their own staff.
      </p>
      <div className="pks">
        {ALL_PAGES.map(([key, label]) => (
          <label className="pk" key={key}>
            <input
              type="checkbox"
              name="pageKeys"
              value={key}
              checked={selectedPages.includes(key)}
              onChange={(e) =>
                setSelectedPages((curr) =>
                  e.target.checked ? [...curr, key] : curr.filter((p) => p !== key),
                )
              }
            />
            <span className="bx">✓</span>
            <span>{label}</span>
          </label>
        ))}
      </div>

      <div className="mf">
        {onClose && (
          <button type="button" className="btn g" onClick={onClose}>
            Cancel
          </button>
        )}
        <button type="submit" disabled={isPending} className="btn">
          {isPending ? "Creating lab…" : "Create lab"}
        </button>
      </div>
    </form>
  );
}
