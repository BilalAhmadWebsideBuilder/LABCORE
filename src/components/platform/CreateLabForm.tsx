"use client";
/* eslint-disable @next/next/no-img-element */

import { useActionState, useState } from "react";
import {
  createLab,
  updateLabAccess,
  updateLabAndAdminAction,
  type CreateLabState,
} from "@/app/actions/platform";

export type PlatformLabRow = {
  id: string;
  name: string;
  slug: string;
  status: string;
  city?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  currency?: string;
  timezone?: string;
  logo_path?: string | null;
  created_at: string;
  access_expires_at?: string | null;
  admin_user_id?: string | null;
  admin_name?: string | null;
  admin_email?: string | null;
  admin_pages?: string[];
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

const CURRENCIES = [
  ["PKR", "PKR — Pakistani Rupee"],
  ["USD", "USD — US Dollar"],
  ["EUR", "EUR — Euro"],
  ["GBP", "GBP — British Pound"],
  ["AED", "AED — UAE Dirham"],
  ["SAR", "SAR — Saudi Riyal"],
  ["INR", "INR — Indian Rupee"],
  ["CAD", "CAD — Canadian Dollar"],
  ["AUD", "AUD — Australian Dollar"],
  ["QAR", "QAR — Qatari Riyal"],
  ["KWD", "KWD — Kuwaiti Dinar"],
  ["OMR", "OMR — Omani Rial"],
  ["BHD", "BHD — Bahraini Dinar"],
  ["MYR", "MYR — Malaysian Ringgit"],
  ["SGD", "SGD — Singapore Dollar"],
] as const;

const TIMEZONES = [
  "Asia/Karachi",
  "Asia/Dubai",
  "Asia/Riyadh",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Australia/Sydney",
  "UTC",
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

function LogoUploadField({ initialLogo }: { initialLogo?: string | null }) {
  const [logoPreview, setLogoPreview] = useState<string>(initialLogo ?? "");

  return (
    <div style={{ marginTop: 12, display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
      <input type="hidden" name="logoDataUrl" value={logoPreview} />
      {logoPreview ? (
        <img
          src={logoPreview}
          alt="Lab receipt logo"
          style={{ width: 56, height: 56, borderRadius: 10, objectFit: "contain", border: "1px solid var(--line)", background: "#fff" }}
        />
      ) : (
        <div
          style={{ width: 56, height: 56, borderRadius: 10, border: "1px dashed var(--line)", display: "grid", placeItems: "center", fontSize: 11, color: "var(--mut)" }}
        >
          No logo
        </div>
      )}
      <div style={{ flex: 1, minWidth: 200 }}>
        <label>Lab logo for printed receipts (PNG/JPG, optional)</label>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result === "string") setLogoPreview(reader.result);
            };
            reader.readAsDataURL(file);
          }}
        />
        <small style={{ color: "var(--mut)", display: "block", marginTop: 2 }}>
          Shown only on this lab&apos;s printed receipts. Only Superadmin or Lab Admin can change it.
        </small>
      </div>
      {logoPreview && (
        <button type="button" className="btn g s" onClick={() => setLogoPreview("")}>
          Remove
        </button>
      )}
    </div>
  );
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
  const [accessLab, setAccessLab] = useState<PlatformLabRow | null>(null);
  const [editingLab, setEditingLab] = useState<PlatformLabRow | null>(null);
  const [nowMs] = useState<number>(() => Date.now());

  const visible = labs.filter((l) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${l.name} ${l.slug} ${l.status} ${l.admin_name ?? ""} ${l.admin_email ?? ""}`.toLowerCase().includes(q);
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
                      <td>
                        <b>{lab.name}</b>
                        {lab.admin_name && (
                          <small style={{ display: "block", color: "var(--mut)" }}>
                            Admin: {lab.admin_name}
                          </small>
                        )}
                      </td>
                      <td className="mono">{lab.slug}</td>
                      <td>
                        <span className={`bd ${frozen ? "r" : ""}`} style={{ textTransform: "capitalize" }}>
                          {frozen ? "Frozen" : lab.status}
                        </span>
                      </td>
                      <td>{formatExpiry(lab, nowMs)}</td>
                      <td>{new Date(lab.created_at).toLocaleDateString()}</td>
                      <td>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className="btn g s"
                            onClick={() => setAccessLab(lab)}
                          >
                            ⏳ Duration / Freeze
                          </button>
                          <button
                            type="button"
                            className="btn g s"
                            onClick={() => setEditingLab(lab)}
                          >
                            ✏️ Edit
                          </button>
                        </div>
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

      {accessLab && (
        <div className="ov" onClick={(e) => { if (e.target === e.currentTarget) setAccessLab(null); }}>
          <div className="pap fm" role="dialog" aria-modal="true">
            <div className="mh">
              <h3>Manage Access — {accessLab.name}</h3>
              <button type="button" className="btn g s" aria-label="Close" onClick={() => setAccessLab(null)}>✕</button>
            </div>
            <ManageLabAccessForm lab={accessLab} nowMs={nowMs} onClose={() => setAccessLab(null)} />
          </div>
        </div>
      )}

      {editingLab && (
        <div className="ov" onClick={(e) => { if (e.target === e.currentTarget) setEditingLab(null); }}>
          <div className="pap fm" role="dialog" aria-modal="true">
            <div className="mh">
              <h3>Edit Lab & Admin — {editingLab.name}</h3>
              <button type="button" className="btn g s" aria-label="Close" onClick={() => setEditingLab(null)}>✕</button>
            </div>
            <EditLabForm lab={editingLab} onClose={() => setEditingLab(null)} />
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

function EditLabForm({ lab, onClose }: { lab: PlatformLabRow; onClose: () => void }) {
  const [state, formAction, isPending] = useActionState(updateLabAndAdminAction, initialState);
  const [selectedPages, setSelectedPages] = useState<string[]>(
    lab.admin_pages && lab.admin_pages.length > 0 ? lab.admin_pages : ALL_PAGES.map(([k]) => k),
  );

  return (
    <form action={formAction}>
      <input type="hidden" name="labId" value={lab.id} />
      <input type="hidden" name="adminUserId" value={lab.admin_user_id ?? ""} />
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
          <input name="name" required minLength={2} maxLength={120} defaultValue={lab.name} />
        </div>
        <div>
          <label>City</label>
          <input name="city" maxLength={80} defaultValue={lab.city ?? ""} />
        </div>
        <div>
          <label>Phone</label>
          <input name="phone" type="tel" maxLength={32} defaultValue={lab.phone ?? ""} />
        </div>
        <div>
          <label>Lab email</label>
          <input name="email" type="email" maxLength={254} defaultValue={lab.email ?? ""} />
        </div>
        <div className="full">
          <label>Address</label>
          <input name="address" maxLength={240} defaultValue={lab.address ?? ""} />
        </div>
        <div>
          <label>Currency *</label>
          <select name="currency" defaultValue={lab.currency ?? "PKR"}>
            {CURRENCIES.map(([code, label]) => (
              <option key={code} value={code}>{label}</option>
            ))}
          </select>
        </div>
        <div>
          <label>Timezone *</label>
          <select name="timezone" defaultValue={lab.timezone ?? "Asia/Karachi"}>
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>{tz}</option>
            ))}
          </select>
        </div>
        <div>
          <label>Admin name</label>
          <input name="adminName" minLength={2} maxLength={120} defaultValue={lab.admin_name ?? ""} placeholder="Lab Admin" />
        </div>
        <div>
          <label>Admin email</label>
          <input name="adminEmail" type="email" defaultValue={lab.admin_email ?? ""} placeholder="contact-001@example.invalid" />
        </div>
        <div>
          <label>Set new admin password (locked)</label>
          <input name="adminPassword" type="password" minLength={8} placeholder="Leave blank to keep current" />
        </div>
      </div>

      <LogoUploadField initialLogo={lab.logo_path} />

      <h4 style={{ margin: "16px 0 4px" }}>Pages the lab administrator can open</h4>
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
        <button type="button" className="btn g" onClick={onClose}>
          Close
        </button>
        <button type="submit" disabled={isPending} className="btn">
          {isPending ? "Saving changes…" : "Save changes"}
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
          <label>Web address (slug — optional)</label>
          <input name="slug" maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="Auto-generated if blank" />
        </div>
        <div>
          <label>Currency *</label>
          <select name="currency" defaultValue="PKR">
            {CURRENCIES.map(([code, label]) => (
              <option key={code} value={code}>{label}</option>
            ))}
          </select>
        </div>
        <div>
          <label>Timezone *</label>
          <select name="timezone" defaultValue="Asia/Karachi">
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>{tz}</option>
            ))}
          </select>
        </div>
        <div>
          <label>Admin name *</label>
          <input name="adminName" required minLength={2} maxLength={120} placeholder="Lab Admin" />
        </div>
        <div>
          <label>Admin email (login) *</label>
          <input name="adminEmail" type="email" required placeholder="lab-admin@example.com" />
        </div>
        <div>
          <label>Admin password * (locked — only you can change it)</label>
          <input name="adminPassword" type="password" required minLength={8} placeholder="Min 8 characters" />
        </div>
      </div>

      <LogoUploadField />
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
