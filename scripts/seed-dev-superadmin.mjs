import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const TARGET_EMAIL = "contact-001@example.invalid";
const TARGET_NAME = "Bilal Ahmad";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;

  const content = readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

function assertSafeDevEnvironment() {
  if (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production") {
    throw new Error("Refusing to run dev seed script in production environment.");
  }

  if (process.env.LABCORE_ALLOW_DEV_SEED !== "true") {
    throw new Error("Refusing to run dev seed script: LABCORE_ALLOW_DEV_SEED=true is required.");
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) {
    throw new Error("Missing SUPABASE_URL or NEXT_PUBLIC_SUPABASE_URL.");
  }

  let parsed;
  try {
    parsed = new URL(supabaseUrl);
  } catch {
    throw new Error("Invalid Supabase URL.");
  }

  const prodUrl = process.env.LABCORE_PRODUCTION_SUPABASE_URL;
  if (prodUrl && supabaseUrl.replace(/\/$/, "") === prodUrl.replace(/\/$/, "")) {
    throw new Error("Refusing to run dev seed script against LABCORE_PRODUCTION_SUPABASE_URL.");
  }

  const hostname = parsed.hostname.toLowerCase();
  const isLocal = ["localhost", "127.0.0.1", "::1"].includes(hostname);
  const isSupabaseDevHost = hostname.endsWith(".supabase.co") && !hostname.includes("prod");

  if (!isLocal && !isSupabaseDevHost) {
    throw new Error(`Refusing to run dev seed script against non-dev host: ${hostname}`);
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY in server environment.");
  }

  const password = process.env.DEV_SUPERADMIN_PASSWORD;
  if (!password) {
    throw new Error("Missing DEV_SUPERADMIN_PASSWORD in .env.local or environment.");
  }

  return {
    supabaseUrl: supabaseUrl.replace(/\/$/, ""),
    serviceRoleKey,
    password,
  };
}

async function findUserByEmail(supabase, email) {
  for (let page = 1; ; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) {
      throw new Error(`Failed to list auth users: ${error.message}`);
    }
    const match = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (match) return match;
    if (data.users.length < 1000) return null;
  }
}

async function main() {
  loadEnvLocal();
  const { supabaseUrl, serviceRoleKey, password } = assertSafeDevEnvironment();

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const existing = await findUserByEmail(supabase, TARGET_EMAIL);
  let userId;
  let action;

  if (existing) {
    const { data, error } = await supabase.auth.admin.updateUserById(existing.id, {
      password,
      email_confirm: true,
      user_metadata: { full_name: TARGET_NAME },
    });
    if (error) {
      throw new Error(error.message);
    }
    userId = data.user.id;
    action = "updated";
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email: TARGET_EMAIL,
      password,
      email_confirm: true,
      user_metadata: { full_name: TARGET_NAME },
    });
    if (error) {
      throw new Error(error.message);
    }
    userId = data.user.id;
    action = "created";
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .upsert({ id: userId, full_name: TARGET_NAME }, { onConflict: "id" });

  if (profileError) {
    throw new Error(`Failed to upsert profile: ${profileError.message}`);
  }

  const { error: devError } = await supabase
    .from("platform_developers")
    .upsert({ user_id: userId }, { onConflict: "user_id" });

  if (devError) {
    throw new Error(`Failed to grant platform_developers role: ${devError.message}`);
  }

  console.log(action);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
