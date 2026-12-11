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

  const [{ data: profile }, primaryQuery, { data: adminMemberships }, { data: grantRows }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
    supabase
      .from("labs")
      .select("id, name, slug, status, city, phone, email, address, logo_path, created_at, access_expires_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("memberships")
      .select("lab_id, user_id")
      .eq("role", "lab_admin")
      .eq("active", true),
    supabase.from("page_grants").select("lab_id, user_id, page_key"),
  ]);

  let rawLabs: PlatformLabRow[] = [];
  if (primaryQuery.error) {
    if (primaryQuery.error.message.includes("access_expires_at")) {
      const fallback = await supabase
        .from("labs")
        .select("id, name, slug, status, city, phone, email, address, logo_path, created_at")
        .order("created_at", { ascending: false });
      if (fallback.error) {
        throw new Error(`Could not load laboratory directory: ${fallback.error.message}`);
      }
      rawLabs = fallback.data ?? [];
    } else {
      throw new Error(`Could not load laboratory directory: ${primaryQuery.error.message}`);
    }
  } else {
    rawLabs = primaryQuery.data ?? [];
  }

  const adminIds = [...new Set((adminMemberships ?? []).map((m) => m.user_id))];
  const { data: adminProfiles } = adminIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", adminIds)
    : { data: [] };

  const profileMap = new Map((adminProfiles ?? []).map((p) => [p.id, p.full_name]));
  const adminByLab = new Map((adminMemberships ?? []).map((m) => [m.lab_id, m.user_id]));

  const labs: PlatformLabRow[] = rawLabs.map((lab) => {
    const adminUserId = adminByLab.get(lab.id) ?? null;
    const adminPages = (grantRows ?? [])
      .filter((g) => g.lab_id === lab.id && g.user_id === adminUserId)
      .map((g) => g.page_key);
    return {
      ...lab,
      admin_user_id: adminUserId,
      admin_name: adminUserId ? profileMap.get(adminUserId) ?? null : null,
      admin_pages: adminPages,
    };
  });

  return (
    <WorkspaceShell
      platformMode
      labName="LabCore Platform"
      userName={profile?.full_name?.trim() || "Developer"}
      roleLabel="Platform Super Admin"
      grantedPages={["labs", "demo", "help"]}
    >
      <div className="pg">
        <PlatformLabsConsole labs={labs} />
      </div>
    </WorkspaceShell>
  );
}
