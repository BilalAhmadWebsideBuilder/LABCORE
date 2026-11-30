"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { signOut } from "@/app/actions/auth";
import { Logo } from "@/components/brand/Logo";

export type StockAlertItem = {
  name: string;
  quantity?: number;
  reorderLevel?: number;
  expiryDays?: number;
  message?: string;
  severity?: "b" | "w";
  href?: string;
  emoji?: string;
};

type WorkspaceShellProps = {
  children: ReactNode;
  labName: string;
  userName: string;
  roleLabel: string;
  grantedPages: string[];
  stockAlerts?: StockAlertItem[];
  labLogo?: string | null;
  platformMode?: boolean;
};

type NavItem = {
  label: string;
  page: string;
  href: string;
  emoji: string;
};

const NAVIGATION_ITEMS: NavItem[] = [
  { label: "Dashboard", page: "dashboard", href: "/lab", emoji: "🏠" },
  { label: "Test Billing", page: "test_billing", href: "/lab/test-billing", emoji: "🧾" },
  { label: "Tests", page: "tests", href: "/lab/tests", emoji: "🧪" },
  { label: "Departments", page: "departments", href: "/lab/departments", emoji: "🗂️" },
  { label: "Samples", page: "samples", href: "/lab/samples", emoji: "🧫" },
  { label: "Patients", page: "patients", href: "/lab/patients", emoji: "👥" },
  { label: "Reports", page: "reports", href: "/lab/reports", emoji: "📄" },
  { label: "Invoice History", page: "invoice_history", href: "/lab/invoice-history", emoji: "📚" },
  { label: "Referring Doctors", page: "referring_doctors", href: "/lab/referring-doctors", emoji: "🩺" },
  { label: "Reagent Stock", page: "reagent_stock", href: "/lab/reagent-stock", emoji: "📦" },
  { label: "Expenses", page: "expenses", href: "/lab/expenses", emoji: "💸" },
  { label: "Analytics", page: "analytics", href: "/lab/analytics", emoji: "📈" },
  { label: "Manage Users", page: "manage_users", href: "/lab/manage-users", emoji: "🔐" },
  { label: "Print Requests", page: "print_requests", href: "/lab/print-requests", emoji: "🖨️" },
  { label: "My Print Requests", page: "my_print_requests", href: "/lab/my-print-requests", emoji: "🖨️" },
  { label: "Settings", page: "settings", href: "/lab/settings", emoji: "⚙️" },
  { label: "Trash Bin", page: "trash_bin", href: "/lab/trash-bin", emoji: "🗑️" },
  { label: "Labs", page: "labs", href: "/platform", emoji: "🏢" },
  { label: "Demo", page: "demo", href: "/lab/demo", emoji: "🎭" },
  { label: "Help", page: "help", href: "/lab/help", emoji: "❓" },
  { label: "My Reports", page: "my_reports", href: "/portal", emoji: "📄" },
];

const mobileViewport = "(max-width: 760px)";

function subscribeToViewport(callback: () => void) {
  const mediaQuery = window.matchMedia(mobileViewport);
  mediaQuery.addEventListener("change", callback);
  return () => mediaQuery.removeEventListener("change", callback);
}

function getMobileViewport() {
  return window.matchMedia(mobileViewport).matches;
}

export function WorkspaceShell({
  children,
  labName,
  userName,
  roleLabel,
  grantedPages,
  stockAlerts = [],
  labLogo = null,
  platformMode = false,
}: WorkspaceShellProps) {
  const pathname = usePathname();
  const mobileViewportMatch = useSyncExternalStore(subscribeToViewport, getMobileViewport, () => false);
  const [currentDate, setCurrentDate] = useState("");
  const [sidebarOverride, setSidebarOverride] = useState<boolean | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [isLargeText, setIsLargeText] = useState(false);

  const collapsed = sidebarOverride ?? mobileViewportMatch;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const storedTheme = window.localStorage.getItem("labcore-theme");
      const dark =
        storedTheme === "dark" ||
        (storedTheme === null && window.matchMedia("(prefers-color-scheme: dark)").matches);
      const large = window.localStorage.getItem("labcore-large-text") === "true";

      document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
      document.documentElement.classList.toggle("lg", large);
      setIsDark(dark);
      setIsLargeText(large);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setCurrentDate(new Date().toISOString().slice(0, 10));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function toggleTheme() {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.setAttribute("data-theme", next ? "dark" : "light");
    window.localStorage.setItem("labcore-theme", next ? "dark" : "light");
  }

  function toggleTextSize() {
    const next = !isLargeText;
    setIsLargeText(next);
    document.documentElement.classList.toggle("lg", next);
    window.localStorage.setItem("labcore-large-text", String(next));
  }

  // Filter visible items based on granted pages or fallback
  const visibleNavigation = NAVIGATION_ITEMS.filter((item) => {
    if (platformMode) {
      return ["labs", "demo", "help"].includes(item.page);
    }
    return grantedPages.includes(item.page);
  }).map((item) => {
    if (platformMode && item.page === "help") {
      return { ...item, href: "/platform/help" };
    }
    if (platformMode && item.page === "demo") {
      return { ...item, href: "/platform/demo" };
    }
    return item;
  });

  // Current page detection
  const currentPage = visibleNavigation.find((item) => {
    if (item.href === "/lab" || item.href === "/platform") return pathname === item.href;
    return pathname.startsWith(item.href);
  }) || (platformMode ? { label: "Labs", emoji: "🏢" } : { label: "Dashboard", emoji: "🏠" });

  const formattedDate = currentDate
    ? new Intl.DateTimeFormat("en", {
        weekday: "short",
        day: "numeric",
        month: "short",
      }).format(new Date(`${currentDate}T12:00:00`))
    : "";

  const alertCount = stockAlerts.length;

  return (
    <div className="shell flex min-h-screen">
      {/* Sidebar */}
      <aside
        className={`workspace-sidebar flex flex-col sticky top-0 h-screen overflow-y-auto z-20 ${
          collapsed ? "c is-collapsed w-[62px] px-2 py-3.5" : "w-[208px] px-2.5 py-3.5"
        }`}
        style={{
          background: "linear-gradient(185deg, #13368f 0%, #0d2966 45%, #081b3d 100%)",
          color: "#cfdcf3",
          transition: "width 0.3s, padding 0.3s",
        }}
      >
        <Link
          href={platformMode ? "/platform" : "/lab"}
          className={`flex items-center gap-2 px-2 py-3 mb-1 text-white font-bold no-underline ${
            collapsed ? "justify-center" : ""
          }`}
          aria-label="LabCore homepage"
        >
          <div className="lg0 w-[34px] h-[34px] rounded-lg bg-white flex items-center justify-center p-1 shadow-sm shrink-0">
            <Logo variant="mark" theme="light" className="w-full h-full" />
          </div>
          {!collapsed && <span className="lb text-[17px] tracking-tight">LabCore</span>}
        </Link>

        <nav className="flex flex-col gap-1 flex-1" aria-label="Main Navigation">
          {visibleNavigation.map(({ label, href, emoji }) => {
            const isActive =
              href === "/lab" || href === "/platform"
                ? pathname === href
                : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                title={collapsed ? label : undefined}
                className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium no-underline transition-all ${
                  isActive
                    ? "on text-white"
                    : "text-[#cfdcf3] hover:text-white"
                } ${collapsed ? "justify-center !px-0" : ""}`}
                style={
                  isActive
                    ? {
                        background: "linear-gradient(90deg, #0d9ab4, #0d2966aa)",
                        boxShadow: "0 4px 14px #0d9ab455, inset 3px 0 0 #a7f3d0",
                      }
                    : undefined
                }
              >
                <span className="ic text-[17px] shrink-0 w-5 text-center transition-transform">{emoji}</span>
                {!collapsed && <span className="lb truncate">{label}</span>}
              </Link>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="pt-3 pb-1 border-t border-white/10 text-[11px] text-[#93a9cc] truncate px-2">
            <span title={labName}>🏢 {labName}</span>
          </div>
        )}
      </aside>

      {/* Main Column */}
      <div className="col flex-1 min-w-0 flex flex-col">
        {/* Header (60px translucent) */}
        <header
          className="sticky top-0 z-30 flex items-center justify-between gap-2.5 px-4 h-[60px] border-b border-[var(--line)] shadow-xs"
          style={{
            background: "color-mix(in srgb, var(--card) 82%, transparent)",
            backdropFilter: "blur(8px)",
          }}
        >
          {/* Left: LabCore mark + lab name + subtitle + toggle arrow */}
          <div className="hl flex items-center gap-2.5 min-w-0">
            <div className="lg0 w-[34px] h-[34px] rounded-lg bg-white flex items-center justify-center p-1 shadow-xs shrink-0" data-lab-logo={labLogo ? "set" : "none"}>
              <Logo variant="mark" theme="light" className="w-full h-full" />
            </div>
            <div className="hn flex flex-col leading-tight min-w-0">
              <b className="nm truncate max-w-[160px] sm:max-w-[200px] text-[13px] font-bold text-[var(--ink)]">
                {labName}
              </b>
              <small className="text-[11px] text-[var(--mut)] hidden sm:block">
                {platformMode ? "Platform console" : "Laboratory workspace"}
              </small>
            </div>
            <button
              type="button"
              className={`arrow ${collapsed ? "r" : ""}`}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() => setSidebarOverride(!collapsed)}
            >
              ‹
            </button>
          </div>

          {/* Centred page emoji + title */}
          <h2 className="m-0 text-[16px] sm:text-[18px] font-bold text-center flex items-center justify-center gap-2 text-[var(--ink)] truncate">
            <span className="ti text-xl">{currentPage.emoji}</span>
            <span className="truncate">{currentPage.label}</span>
          </h2>

          {/* Right actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="chip2 hidden sm:inline-block">📅 {formattedDate}</span>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                className={`hb ${alertCount > 0 ? "rg" : ""}`}
                aria-label="Notifications"
                onClick={() => {
                  setNotificationsOpen(!notificationsOpen);
                  setAccountOpen(false);
                }}
              >
                🔔
                {alertCount > 0 && <b>{alertCount > 99 ? "99+" : alertCount}</b>}
              </button>

              {notificationsOpen && (
                <div className="dd nl">
                  <div className="flex justify-between items-center px-1.5 py-1 border-b border-[var(--line)]">
                    <b className="text-[13px]">Notifications</b>
                    <span className="text-[11px] text-[var(--mut)]">{alertCount} alert(s)</span>
                  </div>
                  {alertCount > 0 ? (
                    stockAlerts.map((alert, i) => (
                      <Link
                        key={i}
                        href={alert.href || "/lab/reagent-stock"}
                        onClick={() => setNotificationsOpen(false)}
                        className="nt"
                      >
                        <span className="text-base shrink-0">{alert.emoji || (alert.severity === "b" ? "🚫" : "📉")}</span>
                        <div className="flex-1 min-w-0">
                          <div className="text-[12px] font-medium leading-snug">
                            {alert.message || `${alert.name} (${alert.quantity ?? 0} left, reorder at ${alert.reorderLevel ?? 0})`}
                          </div>
                          <span className={`bd mt-1 ${alert.severity === "b" ? "b" : "w"}`}>
                            {alert.severity === "b" ? "Urgent" : "Soon"}
                          </span>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <div className="ok py-4">
                      <div className="okc">✅</div>
                      <b className="text-[14px]">All caught up</b>
                      <small className="text-[11px] text-[var(--mut)]">No alerts or pending items right now.</small>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Avatar & Account Menu */}
            <div className="relative">
              <button
                type="button"
                className="p-0 border-0 bg-transparent rounded-lg cursor-pointer"
                aria-label="Account menu"
                onClick={() => {
                  setAccountOpen(!accountOpen);
                  setNotificationsOpen(false);
                }}
              >
                {labLogo ? (
                  <img src={labLogo} alt="" className="lg0 w-[34px] h-[34px] rounded-lg object-cover" />
                ) : (
                  <div className="lg0 w-[34px] h-[34px] rounded-lg bg-white flex items-center justify-center p-1 shadow-xs border border-[var(--line)]">
                    <Logo variant="mark" theme="light" className="w-full h-full" />
                  </div>
                )}
              </button>

              {accountOpen && (
                <div className="dd min-w-[190px]">
                  <div className="px-2 py-1.5 border-b border-[var(--line)]">
                    <b className="block text-[13px] truncate">{userName}</b>
                    <small className="text-[11px] text-[var(--mut)]">{roleLabel}</small>
                  </div>
                  <div className="row">
                    <span>Theme</span>
                    <button
                      type="button"
                      className={`sw ${isDark ? "on" : ""}`}
                      aria-label="Toggle theme"
                      onClick={toggleTheme}
                    />
                  </div>
                  <div className="row">
                    <span>Text size</span>
                    <button
                      type="button"
                      className={`sw tx ${isLargeText ? "on" : ""}`}
                      aria-label="Toggle text size"
                      onClick={toggleTextSize}
                    />
                  </div>
                  <div className="pt-1 mt-1 border-t border-[var(--line)]">
                    <form action={signOut}>
                      <button type="submit" className="btn g s w-full text-left">
                        Sign out
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content area */}
        <main className="p-4 sm:p-5 flex-1">{children}</main>
      </div>
    </div>
  );
}
