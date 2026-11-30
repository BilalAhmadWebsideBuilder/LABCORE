"use client";

import { useState, useTransition } from "react";
import { signInAsDemoAccount } from "@/app/actions/platform";

type DemoRoleCard = {
  email: string;
  label: string;
  emoji: string;
  hint: string;
  destination: string;
};

const DEMO_ROLES: DemoRoleCard[] = [
  {
    email: "developer@labcore.demo",
    label: "Developer",
    emoji: "🛠️",
    hint: "Platform owner: labs only",
    destination: "/platform",
  },
  {
    email: "admin@lab2.demo",
    label: "Lab Admin",
    emoji: "👑",
    hint: "Everything in the lab",
    destination: "/lab",
  },
  {
    email: "manager@lab2.demo",
    label: "Lab Manager",
    emoji: "📋",
    hint: "Tests, samples, stock",
    destination: "/lab",
  },
  {
    email: "reception@lab2.demo",
    label: "Receptionist",
    emoji: "🧾",
    hint: "Billing and patients",
    destination: "/lab",
  },
  {
    email: "tech@lab2.demo",
    label: "Lab Technician",
    emoji: "🧫",
    hint: "Samples and results",
    destination: "/lab",
  },
  {
    email: "accounts@lab2.demo",
    label: "Accountant",
    emoji: "💰",
    hint: "Invoices and reports",
    destination: "/lab",
  },
  {
    email: "doctor@lab2.demo",
    label: "Pathologist",
    emoji: "🩺",
    hint: "Verify and publish",
    destination: "/lab",
  },
  {
    email: "patient@lab2.demo",
    label: "Patient",
    emoji: "👤",
    hint: "Own reports only",
    destination: "/portal",
  },
];

export function DemoConsole() {
  const [error, setError] = useState<string | null>(null);
  const [activeEmail, setActiveEmail] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleLaunch(role: DemoRoleCard) {
    setError(null);
    setActiveEmail(role.email);
    startTransition(async () => {
      const result = await signInAsDemoAccount(role.email);
      if (result?.error) {
        setError(result.error);
        setActiveEmail(null);
      }
    });
  }

  return (
    <>
      <div className="card" style={{ background: "var(--wbg)", color: "var(--warn)", marginBottom: 16, padding: "12px 16px" }}>
        <b>Superadmin Demo Switcher:</b> Click any role card below to sign in and test that workspace. When you click{" "}
        <b>Sign out</b> from that demo account, you will automatically return here as Superadmin.
      </div>

      {error && (
        <div role="alert" className="patient-form-message is-error" style={{ marginBottom: 14 }}>
          {error}
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))",
          gap: 14,
        }}
      >
        {DEMO_ROLES.map((role) => {
          const loading = isPending && activeEmail === role.email;
          return (
            <button
              key={role.email}
              type="button"
              disabled={isPending}
              onClick={() => handleLaunch(role)}
              className="card"
              style={{
                textAlign: "left",
                padding: "16px 18px",
                cursor: isPending ? "wait" : "pointer",
                display: "flex",
                flexDirection: "column",
                gap: 6,
                border: "1px solid var(--line)",
                transition: "transform .15s, border-color .15s, box-shadow .15s",
                opacity: isPending && !loading ? 0.65 : 1,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <span style={{ fontSize: 24 }}>{role.emoji}</span>
                <span className="bd" style={{ fontSize: 11 }}>{role.destination}</span>
              </div>
              <b style={{ fontSize: 15, color: "var(--ink)" }}>
                {loading ? `Opening ${role.label}…` : role.label}
              </b>
              <span style={{ fontSize: 13, color: "var(--mut)" }}>{role.hint}</span>
              <small className="mono" style={{ fontSize: 11.5, color: "var(--pri)", marginTop: 4 }}>
                {role.email}
              </small>
            </button>
          );
        })}
      </div>
    </>
  );
}
