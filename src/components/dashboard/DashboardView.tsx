"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type DashboardInvoice = {
  no: string;
  patientName: string;
  total: number;
  paid: number;
  date: string;
  department?: string;
};

export type DashboardReagent = {
  name: string;
  quantity: number;
  min: number;
  expiryDate?: string | null;
};

type DashboardViewProps = {
  userName: string;
  userRole: string;
  currency: string;
  todayCollection: number;
  invoiceCount: number;
  samplesInProgress: number;
  reportsToVerify: number;
  totalReceivables: number;
  lowReagentCount: number;
  estimatedProfit: number | null;
  profitSetupRequired?: boolean;
  canViewReceivables: boolean;
  canViewStock: boolean;
  canViewProfit: boolean;
  recentInvoices: DashboardInvoice[];
  reagentAlerts: DashboardReagent[];
};

export function DashboardView({
  userName,
  userRole,
  currency,
  todayCollection,
  invoiceCount,
  samplesInProgress,
  reportsToVerify,
  totalReceivables,
  lowReagentCount,
  estimatedProfit,
  profitSetupRequired = false,
  canViewReceivables,
  canViewStock,
  canViewProfit,
  recentInvoices,
  reagentAlerts,
}: DashboardViewProps) {
  const money = (amount: number) => `${currency} ${amount.toLocaleString()}`;
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  function showToast(msg: string) {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToastMessage(msg);
    toastTimeoutRef.current = setTimeout(() => setToastMessage(null), 3000);
  }

  function handleCloseDay() {
    showToast(
      `Day closed. Collected ${money(todayCollection)} across ${invoiceCount} invoices`
    );
  }

  // Count-up animation for stat numbers on mount
  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>(".st div[data-value]");
    elements.forEach((el) => {
      const raw = el.dataset.value;
      if (!raw) return;
      const target = Number(raw);
      if (isNaN(target)) return;
      const prefix = el.dataset.prefix || "";
      const startTime = performance.now();
      const duration = 800;

      function frame(now: number) {
        const progress = Math.min(1, (now - startTime) / duration);
        // ease-out cubic
        const current = Math.round(target * (1 - Math.pow(1 - progress, 3)));
        el.textContent = `${prefix}${current.toLocaleString()}`;
        if (progress < 1) {
          requestAnimationFrame(frame);
        }
      }
      requestAnimationFrame(frame);
    });
  }, [
    todayCollection,
    invoiceCount,
    samplesInProgress,
    reportsToVerify,
    totalReceivables,
    lowReagentCount,
    estimatedProfit,
  ]);

  return (
    <div className="pg">
      {/* Toast popup */}
      {toastMessage && (
        <div
          role="status"
          className="fixed left-1/2 bottom-6 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[var(--side)] text-white font-medium text-sm shadow-xl animate-[fade_0.2s_ease]"
        >
          {toastMessage}
        </div>
      )}

      {/* Welcome line */}
      <p className="m-0 mb-3 text-[15px] text-[var(--ink)]">
        Welcome back, <b>{userName}</b>
      </p>

      {/* Stat cards grid */}
      <div className="stats">
        <div className="st m">
          <i className="si2">💰</i>
          <span>Today’s collection</span>
          <div data-value={todayCollection} data-prefix={`${currency} `}>
            {money(todayCollection)}
          </div>
        </div>

        <div className="st v">
          <i className="si2">🧾</i>
          <span>Invoices today</span>
          <div data-value={invoiceCount}>{invoiceCount}</div>
        </div>

        <div className="st a">
          <i className="si2">🧫</i>
          <span>Samples in progress</span>
          <div data-value={samplesInProgress}>{samplesInProgress}</div>
        </div>

        <div className="st t">
          <i className="si2">📄</i>
          <span>Reports to verify</span>
          <div data-value={reportsToVerify}>{reportsToVerify}</div>
        </div>

        {canViewReceivables && (
          <div className="st o">
            <i className="si2">💳</i>
            <span>Receivables</span>
            <div data-value={totalReceivables} data-prefix={`${currency} `}>
              {money(totalReceivables)}
            </div>
          </div>
        )}

        {canViewStock && (
          <div className="st o">
            <i className="si2">📉</i>
            <span>Low reagent stock</span>
            <div data-value={lowReagentCount}>{lowReagentCount}</div>
          </div>
        )}

        {canViewProfit && (
          <div className="st m">
            <i className="si2">📈</i>
            <span>Estimated profit</span>
            {profitSetupRequired ? (
              <div className="text-[14px] text-[var(--warn)] font-medium mt-1">
                Setup required (migration 018)
              </div>
            ) : (
              <div data-value={estimatedProfit ?? 0} data-prefix={`${currency} `}>
                {money(estimatedProfit ?? 0)}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Quick Action Tiles */}
      <div className="qa">
        <Link href="/lab/test-billing">
          <span className="text-2xl block mb-1">🧾</span>
          New bill
        </Link>
        <Link href="/lab/tests">
          <span className="text-2xl block mb-1">🧪</span>
          Add a test
        </Link>
        <Link href="/lab/samples">
          <span className="text-2xl block mb-1">🧫</span>
          Track samples
        </Link>
        <Link href="/lab/reports">
          <span className="text-2xl block mb-1">📄</span>
          Enter results
        </Link>
        <Link href="/lab/invoice-history">
          <span className="text-2xl block mb-1">📚</span>
          Invoice history
        </Link>
        {["lab_admin", "receptionist", "billing_staff"].includes(userRole) && (
          <button type="button" onClick={handleCloseDay}>
            <span className="text-2xl block mb-1">🔒</span>
            Close day
          </button>
        )}
      </div>

      {/* Dashboard support panels */}
      <div className="gr2">
        {/* Stock Alerts Card */}
        {canViewStock && (
          <div className="card">
            <h3 className="m-0 mb-2.5 text-[15px] font-bold text-[var(--ink)] flex items-center justify-between">
              <span>
                📦 Stock alerts{" "}
                <span className={`bd ${reagentAlerts.length ? "b" : ""}`}>
                  {reagentAlerts.length}
                </span>
              </span>
            </h3>

            {reagentAlerts.length > 0 ? (
              reagentAlerts.map((r, i) => {
                const now = new Date();
                const expDate = r.expiryDate ? new Date(r.expiryDate) : null;
                const d = expDate
                  ? Math.round((expDate.getTime() - now.getTime()) / 86400000)
                  : 999;
                const pc = Math.min(100, Math.round((r.quantity / Math.max(1, r.min * 2)) * 100));
                const lv = r.quantity === 0 ? "b" : r.quantity <= r.min || d <= 14 ? "o" : d <= 45 ? "w" : "";
                const emoji = r.quantity === 0 ? "🚫" : r.quantity <= r.min ? "📉" : "⏳";

                return (
                  <div
                    key={r.name}
                    className={`si ${lv}`}
                    style={{ animationDelay: `${i * 0.1}s` }}
                  >
                    <div className="sic">{emoji}</div>
                    <div className="sib">
                      <b>{r.name}</b>
                      <small>
                        {r.quantity === 0
                          ? "Out of stock"
                          : r.quantity <= r.min
                          ? `${r.quantity} left · reorder at ${r.min}`
                          : `${r.quantity} in stock`}
                        {d <= 45 ? ` · expires in ${d} days` : ""}
                      </small>
                      <div className="pr">
                        <i style={{ width: `${Math.max(4, pc)}%` }} />
                      </div>
                    </div>
                    <Link href="/lab/reagent-stock" className="btn s g">
                      Restock
                    </Link>
                  </div>
                );
              })
            ) : (
              <div className="ok">
                <div className="okc">✅</div>
                <b>All stocked up</b>
                <small>No reagents are low or expiring soon.</small>
              </div>
            )}
          </div>
        )}

        {/* Recent Invoices */}
        <div className="card dashboard-recent-invoices">
          <h3 className="m-0 mb-2.5 text-[15px] font-bold text-[var(--ink)]">Recent invoices</h3>
          {recentInvoices.length > 0 ? (
            <div className="w">
              <table className="proto-table">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Patient</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {recentInvoices.slice(0, 4).map((v) => (
                    <tr key={v.no}>
                      <td>
                        <b>{v.no}</b>
                      </td>
                      <td>{v.patientName}</td>
                      <td>{money(v.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="em">No invoices yet.</div>
          )}
        </div>
      </div>
    </div>
  );
}
