import { randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const demoLabId = "10000000-0000-4000-8000-000000000001";
const demoPatientId = "10000000-0000-4000-8000-000000000501";
const accounts = [
  { email: "developer@labcore.demo", role: "developer", fullName: "Dev Account" },
  { email: "admin@lab2.demo", role: "lab_admin", fullName: "Bilal Ahmad" },
  { email: "manager@lab2.demo", role: "lab_manager", fullName: "Zara Iqbal" },
  { email: "reception@lab2.demo", role: "receptionist", fullName: "Sana Malik" },
  { email: "tech@lab2.demo", role: "technician", fullName: "Usman Raza" },
  { email: "accounts@lab2.demo", role: "billing_staff", fullName: "Hira Tariq" },
  { email: "doctor@lab2.demo", role: "reporting_doctor", fullName: "Dr. Imran Qureshi" },
  { email: "patient@lab2.demo", role: "patient", fullName: "Ayesha Khan" },
];

function requiredLocalUrl(value) {
  if (!value) {
    throw new Error("Set SUPABASE_URL to the local Supabase API URL (normally http://127.0.0.1:54321).");
  }

  const url = new URL(value);
  if (!["localhost", "127.0.0.1", "::1"].includes(url.hostname)) {
    throw new Error("Refusing to seed accounts: this script only permits localhost Supabase URLs.");
  }
  return url.toString().replace(/\/$/, "");
}

function generatedPassword() {
  return randomBytes(24).toString("base64url");
}

async function requireData(operation, result) {
  if (result.error) {
    throw new Error(`${operation} failed: ${result.error.message}`);
  }
  return result.data;
}

const url = requiredLocalUrl(process.env.SUPABASE_URL);
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!serviceRoleKey) {
  throw new Error("Set SUPABASE_SERVICE_ROLE_KEY from local Supabase only. Do not use a hosted key.");
}

const supabase = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const lab = await requireData(
  "Checking the synthetic parity lab",
  await supabase.from("labs").select("id").eq("id", demoLabId).maybeSingle(),
);
const patient = await requireData(
  "Checking the synthetic parity patient",
  await supabase.from("patients").select("id").eq("id", demoPatientId).maybeSingle(),
);
if (!lab || !patient) {
  throw new Error("Local migrations and supabase/seed.sql must be applied before seeding parity accounts.");
}

const existingAccounts = new Map();
for (let page = 1; ; page += 1) {
  const data = await requireData(
    "Listing local auth users",
    await supabase.auth.admin.listUsers({ page, perPage: 1000 }),
  );
  for (const user of data.users) {
    if (user.email) existingAccounts.set(user.email.toLowerCase(), user);
  }
  if (data.users.length < 1000) break;
}

const localCredentials = [];
for (const account of accounts) {
  const password = generatedPassword();
  const userMetadata = { full_name: account.fullName, parity_role: account.role };
  const existing = existingAccounts.get(account.email);
  const result = existing
    ? await supabase.auth.admin.updateUserById(existing.id, {
        password,
        user_metadata: userMetadata,
      })
    : await supabase.auth.admin.createUser({
        email: account.email,
        password,
        email_confirm: true,
        user_metadata: userMetadata,
      });
  const user = await requireData(`Creating local account ${account.email}`, result);

  await requireData(
    `Saving profile for ${account.email}`,
    await supabase.from("profiles").upsert(
      { id: user.user.id, full_name: account.fullName },
      { onConflict: "id" },
    ),
  );

  if (account.role === "developer") {
    await requireData(
      "Granting local platform-developer fixture role",
      await supabase.from("platform_developers").upsert(
        { user_id: user.user.id },
        { onConflict: "user_id" },
      ),
    );
  } else if (account.role === "patient") {
    await requireData(
      "Linking local patient fixture",
      await supabase.from("patient_accounts").upsert(
        {
          lab_id: demoLabId,
          patient_id: demoPatientId,
          user_id: user.user.id,
          activated_at: new Date().toISOString(),
        },
        { onConflict: "lab_id,patient_id" },
      ),
    );
  } else {
    await requireData(
      `Creating ${account.role} membership`,
      await supabase.from("memberships").upsert(
        {
          lab_id: demoLabId,
          user_id: user.user.id,
          role: account.role,
          active: true,
        },
        { onConflict: "lab_id,user_id" },
      ),
    );
  }

  localCredentials.push({
    email: account.email,
    password,
    role: account.role,
  });
  console.log(`Seeded local ${account.role} account: ${account.email}`);
}

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const credentialsPath = path.join(scriptDirectory, "accounts.local.json");
await writeFile(
  credentialsPath,
  `${JSON.stringify({ baseUrl: "http://127.0.0.1:3001", accounts: localCredentials }, null, 2)}\n`,
  { encoding: "utf8", mode: 0o600 },
);
console.log(`Throwaway credentials saved to ${credentialsPath}; the file is gitignored.`);
