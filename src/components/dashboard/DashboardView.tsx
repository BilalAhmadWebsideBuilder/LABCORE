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
  samplePipeline: {
    collected: number;
    processing: number;
    done: number;
  };
  departmentRevenue: { name: string; amount: number; percentage: number; color: string }[];
  collections7Days: { day: string; value: number; isToday?: boolean }[];
  total7DaySum: number;
  dailyAverage: number;
  bestDay: string;
};

export function DashboardView({
  userName,
  userRole,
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
  samplePipeline,
  departmentRevenue,
  collections7Days,
  total7DaySum,
  dailyAverage,
  bestDay,
}: DashboardViewProps) {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  function showToast(msg: string) {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToastMessage(msg);
    toastTimeoutRef.current = setTimeout(() => setToastMessage(null), 3000);
  }

  function handleCloseDay() {
    showToast(
      `Day closed. Collected PKR ${todayCollection.toLocaleString()} across ${invoiceCount} invoices`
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

  const maxVal7Days = Math.max(...collections7Days.map((d) => d.value), 1);
  const totalPipeline =
    samplePipeline.collected + samplePipeline.processing + samplePipeline.done || 1;

  // Donut gradient conic definition
  const conicStops = departmentRevenue.map((d, i) => {
    const from = departmentRevenue
      .slice(0, i)
      .reduce((sum, item) => sum + item.percentage, 0);
    const to = from + d.percentage;
    return `${d.color} ${from}% ${to}%`;
  });
  const donutGradient =
    conicStops.length > 0 ? `conic-gradient(${conicStops.join(", ")})` : "conic-gradient(#2563eb 0% 100%)";

  const totalDeptRevenue = departmentRevenue.reduce((acc, d) => acc + d.amount, 0);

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
          <div data-value={todayCollection} data-prefix="PKR ">
            PKR {todayCollection.toLocaleString()}
          </div>
        </div>

        <div className="st v">
          <i className="si2">🧾</i>
          <span>Invoices</span>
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
            <div data-value={totalReceivables} data-prefix="PKR ">
              PKR {totalReceivables.toLocaleString()}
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
              <div data-value={estimatedProfit ?? 0} data-prefix="PKR ">
                PKR {(estimatedProfit ?? 0).toLocaleString()}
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

      {/* Extra Dashboard Panels Grid */}
      <div className="gr2">
        {/* Collections, last 7 days */}
        {canViewProfit && (
          <div className="card">
            <h3 className="m-0 mb-2.5 text-[15px] font-bold text-[var(--ink)]">
              Collections, last 7 days
            </h3>
            <div className="flex gap-4 flex-wrap mb-2.5 text-[13px] text-[var(--mut)]">
              <span>
                Total <b className="text-[var(--ink)]">PKR {total7DaySum.toLocaleString()}</b>
              </span>
              <span>
                Daily average{" "}
                <b className="text-[var(--ink)]">PKR {dailyAverage.toLocaleString()}</b>
              </span>
              <span>
                Best day <b className="text-[var(--ink)]">{bestDay}</b>
              </span>
            </div>

            <div className="ch">
              {collections7Days.map((item, i) => {
                const heightPct = Math.max(4, Math.round((item.value / maxVal7Days) * 100));
                return (
                  <div
                    key={item.day}
                    className={item.isToday ? "td" : ""}
                    style={{
                      height: `${heightPct}%`,
                      animationDelay: `${i * 0.09}s`,
                    }}
                  >
                    <span>
                      {item.value >= 1000
                        ? `${Math.round(item.value / 100) / 10}k`
                        : item.value}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="cl">
              {collections7Days.map((item) => (
                <span
                  key={item.day}
                  style={item.isToday ? { fontWeight: 700, color: "var(--ink)" } : undefined}
                >
                  {item.day}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Revenue by department donut */}
        {canViewProfit && (
          <div className="card">
            <h3 className="m-0 mb-2.5 text-[15px] font-bold text-[var(--ink)]">
              Revenue by department
            </h3>
            {departmentRevenue.length > 0 ? (
              <div className="flex gap-5 items-center flex-wrap pt-2">
                <div className="dn" style={{ background: donutGradient }}>
                  <span>PKR {totalDeptRevenue.toLocaleString()}</span>
                </div>
                <div className="lgd flex-1 min-w-[160px]">
                  {departmentRevenue.map((d, i) => (
                    <p key={d.name} style={{ animationDelay: `${0.3 + i * 0.12}s` }}>
                      <span
                        style={{
                          display: "inline-block",
                          width: 11,
                          height: 11,
                          borderRadius: 3,
                          background: d.color,
                          marginRight: 6,
                        }}
                      />
                      {d.name} · <b>PKR {d.amount.toLocaleString()}</b> ({d.percentage}%)
                    </p>
                  ))}
                </div>
              </div>
            ) : (
              <div className="em">No sales yet.</div>
            )}
          </div>
        )}

        {/* Sample Pipeline */}
        <div className="card">
          <h3 className="m-0 mb-2.5 text-[15px] font-bold text-[var(--ink)]">Sample pipeline</h3>
          <div className="flex flex-col gap-3 pt-1">
            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span>Collected</span>
                <b>{samplePipeline.collected}</b>
              </div>
              <div className="pr">
                <i
                  style={{
                    width: `${Math.round((samplePipeline.collected / totalPipeline) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span>Processing</span>
                <b>{samplePipeline.processing}</b>
              </div>
              <div className="pr">
                <i
                  style={{
                    width: `${Math.round((samplePipeline.processing / totalPipeline) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span>Done</span>
                <b>{samplePipeline.done}</b>
              </div>
              <div className="pr">
                <i
                  style={{
                    width: `${Math.round((samplePipeline.done / totalPipeline) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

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
        <div className="card">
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
                      <td>PKR {v.total.toLocaleString()}</td>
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
