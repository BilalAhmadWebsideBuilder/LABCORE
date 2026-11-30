import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import { Logo } from "@/components/brand/Logo";
import { requireMembership } from "@/lib/auth/authorization";
import { connection } from "next/server";

export const instant = false;

const destinations = [
  { title: "Reports", description: "Review and manage reports available to your role.", href: "/lab/reports" },
  { title: "Patients", description: "Find patient records permitted for your laboratory account.", href: "/lab/patients" },
  { title: "Help and setup", description: "Review safe setup and workflow guidance.", href: "/lab/help" },
];

export default async function DoctorDashboard() {
  await connection();
  await requireMembership(["reporting_doctor"]);

  return (
    <main className="min-h-screen bg-[#F6F9FA] p-4 text-[#0A1A1F] lg:p-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Logo variant="horizontal" theme="light" />
            <h1 className="mt-5 font-heading text-3xl font-bold">Doctor workspace</h1>
            <p className="mt-2 text-sm text-[#4A5A60]">
              Access reports and patient records permitted for your laboratory account.
            </p>
          </div>
          <form action={signOut}>
            <button className="h-11 rounded-lg border border-[#DCE6E8] bg-white px-4 text-sm font-bold">
              Sign out
            </button>
          </form>
        </header>
        <nav className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Doctor workspace">
          {destinations.map((destination) => (
            <Link
              key={destination.href}
              href={destination.href}
              className="rounded-xl border border-[#DCE6E8] bg-white p-5 transition hover:border-[#0A7490]"
            >
              <h2 className="font-heading text-lg font-bold">{destination.title}</h2>
              <p className="mt-2 text-sm text-[#4A5A60]">{destination.description}</p>
              <span className="mt-5 inline-block text-sm font-bold text-[#0A7490]">Open page</span>
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
