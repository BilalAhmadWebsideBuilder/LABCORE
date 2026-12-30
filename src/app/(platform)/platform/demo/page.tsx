import { DemoConsole } from "@/components/platform/DemoConsole";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { requirePlatformDeveloper } from "@/lib/auth/authorization";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { connection } from "next/server";

export const metadata = { robots: { index: false, follow: false } };
export const instant = false;

export default async function PlatformDemoPage() {
  await connection();
  const { userId } = await requirePlatformDeveloper();
  const supabase = await createSupabaseServerClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", userId)
    .maybeSingle();

  return (
    <WorkspaceShell
      platformMode
      labName="LabCore Platform"
      userName={profile?.full_name?.trim() || "Developer"}
      roleLabel="Platform Super Admin"
      grantedPages={["labs", "demo", "help"]}
    >
      <div className="pg">
        <DemoConsole />
      </div>
    </WorkspaceShell>
  );
}
