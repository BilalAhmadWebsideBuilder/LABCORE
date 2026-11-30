"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { signIn, type SignInState } from "@/app/actions/auth";
import { Logo } from "@/components/brand/Logo";

const initialState: SignInState = { error: null };

const IS_DEMO_MODE =
  process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_DEMO_MODE === "true";

const DEMO_ACCOUNTS = [
  { email: "developer@labcore.demo", role: "dev", title: "Developer", desc: "Platform owner: labs only" },
  { email: "admin@lab2.demo", role: "admin", title: "Lab Admin", desc: "Everything in the lab" },
  { email: "manager@lab2.demo", role: "manager", title: "Lab Manager", desc: "Tests, samples, stock" },
  { email: "reception@lab2.demo", role: "reception", title: "Receptionist", desc: "Billing and patients" },
  { email: "tech@lab2.demo", role: "tech", title: "Lab Technician", desc: "Samples and results" },
  { email: "accounts@lab2.demo", role: "acct", title: "Accountant", desc: "Invoices and reports" },
  { email: "doctor@lab2.demo", role: "path", title: "Pathologist", desc: "Verify and publish" },
  { email: "patient@lab2.demo", role: "patient", title: "Patient", desc: "Own reports only" },
];

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [state, formAction, isPending] = useActionState(signIn, initialState);

  function pickDemo(demoEmail: string) {
    setEmail(demoEmail);
  }

  return (
    <div className="login min-h-screen">
      {/* Left Column: Navy hero, floating bubbles, animated logo, wordmark, tagline, illustration, chips */}
      <section className="brand">
        <i style={{ width: 140, height: 140, top: "-30px", right: "-30px" }} />
        <i style={{ width: 90, height: 90, bottom: 40, left: 30, animationDelay: "1.5s" }} />
        <i style={{ width: 50, height: 50, top: "45%", right: "18%", animationDelay: "3s" }} />

        <div className="flex items-center gap-3">
          <div className="lg0 w-[46px] h-[46px] rounded-xl bg-white flex items-center justify-center p-1.5 shadow-md shrink-0">
            <Logo variant="mark" theme="light" loading className="w-full h-full" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight m-0">LabCore</h1>
        </div>

        <p className="text-[#aac4ea] text-[15px] max-w-[42ch] m-0 font-medium">
          Accurate results. Trusted care.
        </p>

        {/* Animated Lab Illustration */}
        <svg
          className="ill my-2"
          viewBox="0 0 360 230"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <ellipse cx="180" cy="216" rx="165" ry="8" fill="#ffffff14" />
          {/* Molecule */}
          <g className="fm1" stroke="#ffffff88" strokeWidth="2" fill="#ffffff22">
            <circle cx="70" cy="34" r="8" />
            <circle cx="112" cy="20" r="6" />
            <circle cx="140" cy="50" r="9" />
            <path d="M76 31l30-9M117 24l20 20" fill="none" />
          </g>
          {/* Test Tubes Liquid */}
          <g fill="#60a5fa">
            <path className="lq" d="M53 100h22v40a11 11 0 0 1-22 0z" />
          </g>
          <g>
            <path className="lq" fill="#34d399" d="M89 88h22v52a11 11 0 0 1-22 0z" />
            <path className="lq" fill="#fbbf24" d="M125 112h22v28a11 11 0 0 1-22 0z" />
            <path className="lq" fill="#f472b6" d="M161 96h22v44a11 11 0 0 1-22 0z" />
          </g>
          {/* Rack and Flask Outline */}
          <g stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <rect x="34" y="150" width="148" height="9" rx="4" fill="#ffffff30" />
            <path d="M52 78v62a12 12 0 0 0 24 0V78M88 78v62a12 12 0 0 0 24 0V78M124 78v62a12 12 0 0 0 24 0V78M160 78v62a12 12 0 0 0 24 0V78" />
            <path d="M272 56h36M278 56v50L240 176a10 10 0 0 0 9 16h82a10 10 0 0 0 9-16L302 106V56" />
          </g>
          {/* Flask Liquid */}
          <path className="lq" fill="#34d399cc" d="M256 146h68l16 30a10 10 0 0 1-9 16h-82a10 10 0 0 1-9-16z" />
          {/* Bubbles */}
          <g fill="#ffffffcc">
            <circle className="bb" cx="285" cy="176" r="4" />
            <circle className="bb" cx="304" cy="168" r="3" style={{ animationDelay: "1s" }} />
            <circle className="bb" cx="272" cy="182" r="3" style={{ animationDelay: "2s" }} />
            <circle className="bb" cx="64" cy="130" r="3" style={{ animationDelay: "0.5s" }} />
            <circle className="bb" cx="100" cy="128" r="3" style={{ animationDelay: "1.5s" }} />
          </g>
        </svg>

        {/* Feature chips */}
        <div className="fl">
          <span>🧾 Fast test billing with receipts</span>
          <span>🧫 Live sample tracking</span>
          <span>📄 Verified reports for patients</span>
          <span>🔐 Role-based access per lab</span>
        </div>
      </section>

      {/* Right Column: Email/Password Form and Demo accounts */}
      <section className="fs">
        <h2 className="text-2xl font-bold text-[var(--ink)]">Sign in</h2>

        {state.error && (
          <div
            className="card p-3 rounded-lg text-sm"
            role="alert"
            style={{ background: "var(--bbg)", color: "var(--bad)", borderColor: "var(--bad)" }}
          >
            {state.error}
          </div>
        )}

        <form action={formAction} className="flex flex-col gap-3">
          <div>
            <label htmlFor="em" className="block text-xs text-[var(--mut)] mb-1 font-medium">
              Email
            </label>
            <input
              id="em"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@example.com"
              className="w-full bg-[var(--card)] border border-[var(--line)] rounded-lg p-2.5 text-sm"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label htmlFor="pw" className="text-xs text-[var(--mut)] font-medium">
                Password
              </label>
              <Link href="/forgot-password" className="text-xs text-[var(--pri)] hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              id="pw"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-[var(--card)] border border-[var(--line)] rounded-lg p-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="btn w-full mt-1.5 justify-center py-2.5 font-bold"
          >
            {isPending ? "Signing in…" : "Sign in"}
          </button>
        </form>

        {IS_DEMO_MODE && (
          <div className="mt-4 pt-4 border-t border-[var(--line)]">
            <label className="block text-xs text-[var(--mut)] mb-2 font-medium">
              Or select a dev demo account email
            </label>
            <div className="dm">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => pickDemo(acc.email)}
                  className="text-left"
                >
                  <div className="text-sm font-semibold">{acc.title}</div>
                  <small className="block text-[11px] text-[var(--mut)] truncate">{acc.desc}</small>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-between items-center mt-3 text-xs text-[var(--mut)]">
          <span>LabCore v1.0</span>
          <Link href="/status" className="hover:text-[var(--pri)]">
            System status
          </Link>
        </div>
      </section>
    </div>
  );
}
