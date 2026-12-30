import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/app/actions/auth";
import { Logo } from "@/components/brand/Logo";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { connection } from "next/server";

export const metadata = { robots: { index: false, follow: false } };
export const instant = false;

export default async function PatientPortalHelp() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  if (claimsError || typeof claims?.claims?.sub !== "string") redirect("/login");

  const { data: isPatient, error: accessError } = await supabase.rpc("is_patient_portal_user");
  if (accessError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F6F9FA] px-5">
        <section className="card w-full max-w-lg rounded-2xl p-8 text-center">
          <Logo variant="horizontal" theme="light" />
          <h1 className="mt-4 font-heading text-2xl font-bold">Patient portal setup is incomplete</h1>
          <p className="mt-3 text-sm text-[#4A5A60]">
            We could not verify portal access. Please contact your laboratory administrator.
          </p>
          <form action={signOut}>
            <button className="mt-6 rounded-lg bg-[#ECFEFB] px-5 py-3 text-sm font-bold text-[#0A7490]">
              Sign out
            </button>
          </form>
        </section>
      </main>
    );
  }
  if (!isPatient) redirect("/login");

  return (
    <main className="min-h-screen bg-[#F6F9FA] px-5 py-10">
      <section className="card mx-auto w-full max-w-3xl rounded-2xl p-6 sm:p-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Logo variant="horizontal" theme="light" />
            <h1 className="mt-3 font-heading text-2xl font-bold">Patient portal help</h1>
          </div>
          <div className="flex items-center gap-3">
            <Link className="text-sm font-semibold text-[#0A7490]" href="/portal">My reports</Link>
            <form action={signOut}>
              <button className="rounded-lg border border-[#DCE6E8] px-4 py-2 text-sm font-semibold">
                Sign out
              </button>
            </form>
          </div>
        </header>
        <section className="mt-8 space-y-5 text-sm leading-6 text-[#4A5A60]">
          <div>
            <h2 className="font-semibold text-[#0A1A1F]">Finding a report</h2>
            <p>Only reports published by your laboratory and linked to your account appear in My reports.</p>
          </div>
          <div>
            <h2 className="font-semibold text-[#0A1A1F]">Questions or missing results</h2>
            <p>Contact the laboratory that issued the report. Its contact details are included with your laboratory paperwork.</p>
          </div>
          <div>
            <h2 className="font-semibold text-[#0A1A1F]">Keeping your account safe</h2>
            <p>Do not share your password or leave your account open on a shared device. Sign out when you finish.</p>
          </div>
        </section>
      </section>
    </main>
  );
}
