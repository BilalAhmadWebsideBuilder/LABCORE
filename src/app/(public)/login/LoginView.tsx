"use client";
// Drop-in LabCore login screen. Keeps YOUR existing auth: pass your server action as `action`.
// `logo` = your existing animated logo component (do NOT redraw it).
import { useRef, type MouseEvent, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import LabIllustration from "./LabIllustration";
import "./login.css";

type Demo = { email: string; label: string; hint: string };
type Props = {
  logo: ReactNode;
  action: (formData: FormData) => void | Promise<void>; // your sign-in server action (reads "email" and "password")
  error?: string;
  forgotHref?: string;
  statusHref?: string;
  version?: string;
  demoAccounts?: Demo[]; // only pass in non-production demo mode; buttons only fill the email, never a password
};

function Submit() {
  const { pending } = useFormStatus();
  const ripple = (e: MouseEvent<HTMLButtonElement>) => {
    const b = e.currentTarget, r = b.getBoundingClientRect(), s = document.createElement("span");
    s.className = "lc-ripple"; s.style.left = e.clientX - r.left + "px"; s.style.top = e.clientY - r.top + "px";
    b.appendChild(s); setTimeout(() => s.remove(), 600);
  };
  return (
    <button className="lc-btn" type="submit" disabled={pending} onClick={ripple}>
      {pending ? "Signing in…" : "Sign in"}
    </button>
  );
}

export default function LoginView({ logo, action, error, forgotHref = "/forgot-password", statusHref, version = "v1.0", demoAccounts }: Props) {
  const email = useRef<HTMLInputElement>(null);
  const pass = useRef<HTMLInputElement>(null);
  return (
    <div className="lc-login">
      <section className="lc-brand">
        <i className="lc-bub" style={{ width: 140, height: 140, top: -30, right: -30 }} />
        <i className="lc-bub" style={{ width: 90, height: 90, bottom: 40, left: 30, animationDelay: "1.5s" }} />
        <i className="lc-bub" style={{ width: 50, height: 50, top: "45%", right: "18%", animationDelay: "3s" }} />
        <div className="lc-lock">
          <div className="lc-logo">{logo}</div>
          <div>
            <h1 className="lc-word">Lab<span>Core</span></h1>
            <p className="lc-tag">Accurate results. Trusted care.</p>
          </div>
        </div>
        <p className="lc-lead">One workspace for billing, samples, results and reports. Every lab sees only its own data.</p>
        <LabIllustration />
        <div className="lc-fl">
          <span>🧾 Fast test billing with receipts</span>
          <span>🧫 Live sample tracking</span>
          <span>📄 Verified reports for patients</span>
          <span>🔐 Role-based access per lab</span>
        </div>
      </section>

      <section className="lc-form">
        <h2>Sign in</h2>
        <p className="lc-sub">Welcome back. Enter your details to open your lab workspace.</p>
        {error ? <div className="lc-err" role="alert">{error}</div> : null}
        <form action={action} style={{ display: "grid", gap: 14 }}>
          <div>
            <label htmlFor="lc-email">Email</label>
            <input id="lc-email" name="email" type="email" autoComplete="username" required ref={email} />
          </div>
          <div>
            <div className="lc-row">
              <label htmlFor="lc-pass">Password</label>
              <a className="lc-link" href={forgotHref}>Forgot password?</a>
            </div>
            <input id="lc-pass" name="password" type="password" autoComplete="current-password" required ref={pass} />
          </div>
          <Submit />
        </form>
        {demoAccounts?.length ? (
          <>
            <label>Demo accounts (non-production only)</label>
            <div className="lc-demo">
              {demoAccounts.map((d) => (
                <button key={d.email} type="button" onClick={() => { if (email.current) email.current.value = d.email; pass.current?.focus(); }}>
                  {d.label}<small>{d.hint}</small>
                </button>
              ))}
            </div>
          </>
        ) : null}
        <div className="lc-foot">
          <span>LabCore {version}</span>
          {statusHref ? <a className="lc-link" href={statusHref}>System status</a> : <span />}
        </div>
      </section>
    </div>
  );
}
