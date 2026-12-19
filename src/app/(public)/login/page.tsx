"use client";

import { useActionState } from "react";
import { signIn, type SignInState } from "@/app/actions/auth";
import { Logo } from "@/components/brand/Logo";
import LoginView from "./LoginView";

const initialState: SignInState = { error: null };

const IS_DEMO_MODE =
  process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_DEMO_MODE === "true";

const DEMO_ACCOUNTS = IS_DEMO_MODE
  ? [
      { email: "developer@labcore.demo", label: "Developer", hint: "Platform owner: labs only" },
      { email: "admin@lab2.demo", label: "Lab Admin", hint: "Everything in the lab" },
      { email: "manager@lab2.demo", label: "Lab Manager", hint: "Tests, samples, stock" },
      { email: "reception@lab2.demo", label: "Receptionist", hint: "Billing and patients" },
      { email: "tech@lab2.demo", label: "Lab Technician", hint: "Samples and results" },
      { email: "accounts@lab2.demo", label: "Accountant", hint: "Invoices and reports" },
      { email: "doctor@lab2.demo", label: "Pathologist", hint: "Verify and publish" },
      { email: "patient@lab2.demo", label: "Patient", hint: "Own reports only" },
    ]
  : undefined;

export default function LoginPage() {
  const [state, formAction] = useActionState(signIn, initialState);

  return (
    <LoginView
      logo={<Logo variant="mark" theme="light" loading className="w-full h-full" />}
      action={formAction}
      error={state.error ?? undefined}
      forgotHref="/forgot-password"
      statusHref="/status"
      version="v1.0"
      demoAccounts={DEMO_ACCOUNTS}
    />
  );
}
