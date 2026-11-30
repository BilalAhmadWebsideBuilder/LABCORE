import { signOut } from "@/app/actions/auth";
import { PlatformLabsConsole } from "@/components/platform/CreateLabForm";
import Link from "next/link";
import { requirePlatformDeveloper } from "@/lib/auth/authorization";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { connection } from "next/server";

export const instant = false;

export default async function PlatformDashboard() {
  await connection();
  await requirePlatformDeveloper();
  const supabase = await createSupabaseServerClient();
  const { data: labs, error } = await supabase
    .from("labs")
    .select("id, name, slug, status, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Could not load laboratory directory: ${error.message}`);
  }

  return (
    <div style={{ minHeight: "100vh" }}>
      <header>
        <div className="hl">
          <div className="hn">
            <b className="nm">LabCore platform</b>
            <small>Platform console</small>
          </div>
        </div>
        <h2><span className="ti">🏢</span> Labs</h2>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <Link className="btn g s" href="/platform/help">
            ❓ Help
          </Link>
          <form action={signOut}>
            <button type="submit" className="btn g s">
              Sign out
            </button>
          </form>
        </div>
      </header>
      <main style={{ maxWidth: 1200, margin: "0 auto", padding: 18 }}>
        <div className="pg">
          <PlatformLabsConsole labs={labs ?? []} />
        </div>
      </main>
    </div>
  );
}
