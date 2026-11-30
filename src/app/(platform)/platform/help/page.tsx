import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { requirePlatformDeveloper } from "@/lib/auth/authorization";
import { connection } from "next/server";

export const metadata = { robots: { index: false, follow: false } };
export const instant = false;

export default async function PlatformHelp() {
  await connection();
  await requirePlatformDeveloper();

  return (
    <WorkspaceShell
      platformMode
      labName="LabCore Platform"
      userName="Developer"
      roleLabel="Platform Super Admin"
      grantedPages={["labs", "demo", "help"]}
    >
      <div className="pg">
        <div className="card" style={{ padding: 20 }}>
          <Link className="btn g s" href="/platform" style={{ marginBottom: 14 }}>
            ← Back to Labs
          </Link>
          <h2 style={{ margin: "0 0 8px" }}>Platform Developer Help</h2>
          <p style={{ color: "var(--mut)", margin: "0 0 16px", maxWidth: "65ch" }}>
            Platform developer access is limited to laboratory metadata, administrator onboarding, page
            grants, and subscription access durations. Patient, billing, and clinical records are strictly
            isolated inside each laboratory.
          </p>
          <h3 style={{ margin: "0 0 6px" }}>Access Duration & Freezing</h3>
          <p style={{ color: "var(--mut)", margin: 0, maxWidth: "65ch" }}>
            You can assign a preset duration (1 Month, 2 Months, 6 Months, 1 Year, Lifetime) or a custom
            number of days when creating or managing a lab. Once expired or manually frozen, all lab
            staff access is blocked at the database RLS layer without deleting any records.
          </p>
        </div>
      </div>
    </WorkspaceShell>
  );
}
