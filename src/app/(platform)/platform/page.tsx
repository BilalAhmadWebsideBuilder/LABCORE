import { PlatformLabsConsole, type PlatformLabRow } from "@/components/platform/CreateLabForm";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { requirePlatformDeveloper } from "@/lib/auth/authorization";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { connection } from "next/server";

export const instant = false;

export default async function PlatformDashboard() {
  await connection();
  const { userId } = await requirePlatformDeveloper();
  const supabase = await createSupabaseServerClient();

  const [{ data: profile }, primaryQuery] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
    supabase
      .from("labs")
      .select("id, name, slug, status, created_at, access_expires_at")
      .order("created_at", { ascending: false }),
  ]);

  let labs: PlatformLabRow[] = [];
  if (primaryQuery.error) {
    // Graceful fallback if migration 202611300019_lab_access_expiry.sql has not been applied yet
    if (primaryQuery.error.message.includes("access_expires_at")) {
      const fallback = await supabase
        .from("labs")
        .select("id, name, slug, status, created_at")
        .order("created_at", { ascending: false });
      if (fallback.error) {
        throw new Error(`Could not load laboratory directory: ${fallback.error.message}`);
      }
      labs = fallback.data ?? [];
    } else {
      throw new Error(`Could not load laboratory directory: ${primaryQuery.error.message}`);
    }
  } else {
    labs = primaryQuery.data ?? [];
  }

  return (
    <WorkspaceShell
      platformMode
      labName="LabCore Platform"
      userName={profile?.full_name?.trim() || "Developer"}
      roleLabel="Platform Super Admin"
      grantedPages={["labs", "help"]}
    >
      <div className="pg">
        <PlatformLabsConsole labs={labs} />
      </div>
    </WorkspaceShell>
  );
}
