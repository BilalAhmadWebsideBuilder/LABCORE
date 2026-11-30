import Link from "next/link";
import { requirePlatformDeveloper } from "@/lib/auth/authorization";
import { connection } from "next/server";

export const metadata = { robots: { index: false, follow: false } };
export const instant = false;

export default async function PlatformHelp() {
  await connection();
  await requirePlatformDeveloper();

  return (
    <main className="min-h-screen bg-[#061519] p-4 text-[#E8F6F5] lg:p-8">
      <section className="mx-auto max-w-3xl rounded-xl border border-[#1A4250] bg-[#0B2229] p-5 sm:p-8">
        <Link className="text-sm font-semibold text-[#5EE0D1]" href="/platform">
          Back to platform
        </Link>
        <h1 className="mt-5 font-heading text-3xl font-bold">Platform help</h1>
        <p className="mt-3 text-sm leading-6 text-[#9FB8BC]">
          Platform developer access is limited to laboratory metadata. Use Create a laboratory to
          onboard an administrator; patient and clinical records are managed only inside each lab.
        </p>
        <h2 className="mt-8 font-heading text-xl font-bold">Safe local demonstrations</h2>
        <p className="mt-2 text-sm leading-6 text-[#9FB8BC]">
          Use local parity accounts and synthetic seed data for demonstrations. Do not add shared
          demo passwords or one-click demo sign-in controls to a deployed login page.
        </p>
      </section>
    </main>
  );
}
