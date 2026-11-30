"use client";

import { useActionState, useState } from "react";
import { createLab, updateLabAccess, type CreateLabState } from "@/app/actions/platform";

export type PlatformLabRow = {
  id: string;
  name: string;
  slug: string;
  status: string;
  created_at: string;
  access_expires_at?: string | null;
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

const DURATION_OPTIONS = [
  { value: "1m", label: "1 Month (30 days)", days: 30 },
  { value: "2m", label: "2 Months (60 days)", days: 60 },
  { value: "6m", label: "6 Months (180 days)", days: 180 },
  { value: "1y", label: "1 Year (365 days)", days: 365 },
  { value: "lifetime", label: "Lifetime (No expiry)", days: null },
  { value: "custom", label: "Custom (Type days)", days: null },
] as const;

const initialState: CreateLabState = { error: null, success: null };

function isLabFrozen(lab: PlatformLabRow, nowMs: number): boolean {
  if (lab.status !== "active") return true;
  if (!lab.access_expires_at) return false;
  return new Date(lab.access_expires_at).getTime() <= nowMs;
}

function formatExpiry(lab: PlatformLabRow, nowMs: number): string {
  if (lab.status !== "active") return "Frozen (Suspended)";
  if (!lab.access_expires_at) return "Lifetime";
  const d = new Date(lab.access_expires_at);
  if (d.getTime() <= nowMs) return `Frozen (${d.toLocaleDateString()})`;
  return `Expires ${d.toLocaleDateString()}`;
}

function DurationFields() {
  const [duration, setDuration] = useState<string>("lifetime");
  const [customDays, setCustomDays] = useState<string>("30");
  const [nowMs] = useState<number>(() => Date.now());

  const preset = DURATION_OPTIONS.find((o) => o.value === duration);
  const days =
    duration === "custom"
      ? Number.parseInt(customDays, 10)
      : preset?.days ?? null;

  const previewDate =
    days && Number.isFinite(days) && days > 0
      ? new Date(nowMs + days * 86400_000).toLocaleDateString()
      : null;

  return (
    <div style={{ marginTop: 14 }}>
      <h4 style={{ margin: "0 0 6px" }}>Access duration & auto-freeze</h4>
      <div className="fg">
        <div>
          <label>Duration</label>
          <select
            name="accessDuration"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          >
            {DURATION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        {duration === "custom" ? (
          <div>
            <label>Custom duration (days) *</label>
            <input
              name="customDays"
              type="number"
              min={1}
              max={36500}
              required
              value={customDays}
              onChange={(e) => setCustomDays(e.target.value)}
              placeholder="e.g. 45"
            />
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "flex-end", paddingBottom: 8 }}>
            <small style={{ color: "var(--mut)" }}>
              {previewDate
                ? `Account freezes automatically on ${previewDate}`
                : "No automatic expiry (Lifetime access)"}
            </small>
          </div>
        )}
      </div>
      {duration === "custom" && previewDate && (
        <p style={{ margin: "6px 0 0", fontSize: 12, color: "var(--mut)" }}>
          Account will freeze automatically on <b>{previewDate}</b>.
        </p>
      )}
    </div>
  );
}

export function PlatformLabsConsole({ labs }: { labs: PlatformLabRow[] }) {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLab, setEditingLab] = useState<PlatformLabRow | null>(null);
  const [nowMs] = useState<number>(() => Date.now());

  const visible = labs.filter((l) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${l.name} ${l.slug} ${l.status}`.toLowerCase().includes(q);
  });

  const activeCount = labs.filter((l) => !isLabFrozen(l, nowMs)).length;
  const frozenCount = labs.length - activeCount;

  return (
    <>
      <div className="stats">
        <div className="st">
          <i className="si2">🏢</i>
          <span>Total labs</span>
          <div>{labs.length}</div>
        </div>
        <div className="st m">
          <i className="si2">✅</i>
          <span>Active labs</span>
          <div>{activeCount}</div>
        </div>
        <div className="st a">
          <i className="si2">❄️</i>
          <span>Frozen / Suspended</span>
          <div>{frozenCount}</div>
        </div>
      </div>

      <div className="card" style={{ background: "var(--wbg)", color: "var(--warn)", marginBottom: 14, padding: "10px 14px" }}>
        Developer view: labs, their first admin, access duration, and page access only. Patients, reports and billing are not available to this account.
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
                  <th>Access / Expiry</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((lab) => {
                  const frozen = isLabFrozen(lab, nowMs);
                  return (
                    <tr key={lab.id}>
                      <td><b>{lab.name}</b></td>
                      <td className="mono">{lab.slug}</td>
                      <td>
                        <span className={`bd ${frozen ? "r" : ""}`} style={{ textTransform: "capitalize" }}>
                          {frozen ? "Frozen" : lab.status}
                        </span>
                      </td>
                      <td>{formatExpiry(lab, nowMs)}</td>
                      <td>{new Date(lab.created_at).toLocaleDateString()}</td>
                      <td>
                        <button
                          type="button"
                          className="btn g s"
                          onClick={() => setEditingLab(lab)}
                        >
                          ⏳ Duration / Freeze
                        </button>
                      </td>
                    </tr>
                  );
                })}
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

      {editingLab && (
        <div className="ov" onClick={(e) => { if (e.target === e.currentTarget) setEditingLab(null); }}>
          <div className="pap fm" role="dialog" aria-modal="true">
            <div className="mh">
              <h3>Manage Access — {editingLab.name}</h3>
              <button type="button" className="btn g s" aria-label="Close" onClick={() => setEditingLab(null)}>✕</button>
            </div>
            <ManageLabAccessForm lab={editingLab} nowMs={nowMs} onClose={() => setEditingLab(null)} />
          </div>
        </div>
      )}
    </>
  );
}

function ManageLabAccessForm({ lab, nowMs, onClose }: { lab: PlatformLabRow; nowMs: number; onClose: () => void }) {
  const [state, formAction, isPending] = useActionState(updateLabAccess, initialState);

  return (
    <form action={formAction}>
      <input type="hidden" name="labId" value={lab.id} />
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
      <p style={{ margin: "0 0 10px", color: "var(--mut)", fontSize: 13 }}>
        Current status: <b>{formatExpiry(lab, nowMs)}</b>. Choose a new duration to activate/extend access, or freeze immediately.
      </p>
      <DurationFields />
      <div className="mf">
        <button type="button" className="btn g" onClick={onClose}>
          Close
        </button>
        <button type="submit" name="mode" value="freeze" disabled={isPending} className="btn d">
          ❄️ Freeze Now
        </button>
        <button type="submit" name="mode" value="duration" disabled={isPending} className="btn">
          {isPending ? "Saving…" : "Save Duration"}
        </button>
      </div>
    </form>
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

      <DurationFields />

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
