"use server";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseEnvironment } from "@/lib/supabase/env";

export type CreateLabState = {
  error: string | null;
  success: string | null;
};

function computeExpiryIso(duration: string, customDaysRaw: string): { expiresAt: string | null; error?: string } {
  if (!duration || duration === "lifetime") {
    return { expiresAt: null };
  }

  const presetDays: Record<string, number> = {
    "1m": 30,
    "2m": 60,
    "6m": 180,
    "1y": 365,
  };

  let days = presetDays[duration];
  if (duration === "custom") {
    const parsed = Number.parseInt(customDaysRaw, 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 36500) {
      return { expiresAt: null, error: "Custom duration must be between 1 and 36500 days." };
    }
    days = parsed;
  }

  if (!days) {
    return { expiresAt: null, error: "Invalid access duration selected." };
  }

  const expires = new Date(Date.now() + days * 86400_000);
  return { expiresAt: expires.toISOString() };
}

function generateSlug(name: string, rawSlug: string): string {
  const trimmed = rawSlug.trim().toLowerCase();
  if (trimmed) return trimmed;
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "lab"}-${suffix}`;
}

function getServiceAdminClient() {
  const env = getSupabaseEnvironment();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!env || !serviceKey) return null;
  return createClient(env.url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function ensureAdminAuthUser(
  adminEmail: string,
  adminName: string,
  adminPassword: string,
): Promise<{ userId: string | null; error?: string }> {
  const adminClient = getServiceAdminClient();
  if (!adminClient) {
    if (adminPassword) {
      return {
        userId: null,
        error: "SUPABASE_SERVICE_ROLE_KEY is required on the server to set an administrator password.",
      };
    }
    return { userId: null };
  }

  // Find existing user by email
  let existingUserId: string | null = null;
  for (let page = 1; ; page += 1) {
    const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return { userId: null, error: error.message };
    const found = data.users.find((u) => u.email?.toLowerCase() === adminEmail.toLowerCase());
    if (found) {
      existingUserId = found.id;
      break;
    }
    if (data.users.length < 1000) break;
  }

  if (existingUserId) {
    if (adminPassword) {
      const { error } = await adminClient.auth.admin.updateUserById(existingUserId, {
        password: adminPassword,
        email_confirm: true,
        user_metadata: { full_name: adminName, password_locked: true },
      });
      if (error) return { userId: null, error: error.message };
    }
    return { userId: existingUserId };
  }

  if (!adminPassword) {
    return {
      userId: null,
      error: "Enter an initial password (min 8 characters) to create this new administrator account.",
    };
  }

  const { data, error } = await adminClient.auth.admin.createUser({
    email: adminEmail,
    password: adminPassword,
    email_confirm: true,
    user_metadata: { full_name: adminName, password_locked: true },
  });
  if (error || !data.user) {
    return { userId: null, error: error?.message ?? "Could not create administrator auth user." };
  }
  return { userId: data.user.id };
}

async function requireDeveloperClient() {
  const supabase = await createSupabaseServerClient();
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;

  if (claimsError || typeof userId !== "string") {
    redirect("/login");
  }

  const { data: isDeveloper, error: roleError } = await supabase.rpc(
    "is_platform_developer",
  );

  if (roleError) {
    throw new Error(`Could not verify platform developer access: ${roleError.message}`);
  }

  if (!isDeveloper) {
    redirect("/login");
  }

  return supabase;
}

export async function createLab(
  _previousState: CreateLabState,
  formData: FormData,
): Promise<CreateLabState> {
  const supabase = await requireDeveloperClient();

  const name = String(formData.get("name") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "");
  const slug = generateSlug(name, rawSlug);
  const currency = String(formData.get("currency") ?? "PKR").trim().toUpperCase();
  const timezone = String(formData.get("timezone") ?? "Asia/Karachi").trim();
  const adminName = String(formData.get("adminName") ?? "").trim();
  const adminEmail = String(formData.get("adminEmail") ?? "").trim().toLowerCase();
  const adminPassword = String(formData.get("adminPassword") ?? "");
  const accessDuration = String(formData.get("accessDuration") ?? "lifetime").trim();
  const customDays = String(formData.get("customDays") ?? "").trim();
  const logoDataUrl = String(formData.get("logoDataUrl") ?? "").trim();
  const pageKeys = formData
    .getAll("pageKeys")
    .filter((v): v is string => typeof v === "string" && v.length > 0);

  if (name.length < 2 || name.length > 120) {
    return { error: "Lab name must be between 2 and 120 characters.", success: null };
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return {
      error: "Slug must use lowercase letters, numbers, and hyphens only (or leave blank to auto-generate).",
      success: null,
    };
  }
  if (!/^[A-Z]{3}$/.test(currency)) {
    return { error: "Currency must be a three-letter code, such as PKR or USD.", success: null };
  }
  if (timezone.length === 0) {
    return { error: "Choose a valid timezone.", success: null };
  }
  if (adminName.length < 2 || adminName.length > 120) {
    return { error: "Enter the laboratory administrator name.", success: null };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
    return { error: "Enter a valid laboratory administrator email.", success: null };
  }
  if (adminPassword && adminPassword.length < 8) {
    return { error: "Administrator password must be at least 8 characters.", success: null };
  }

  const validLogo =
    /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(logoDataUrl) &&
    logoDataUrl.length <= 700_000
      ? logoDataUrl
      : null;

  const expiry = computeExpiryIso(accessDuration, customDays);
  if (expiry.error) {
    return { error: expiry.error, success: null };
  }

  const ensured = await ensureAdminAuthUser(adminEmail, adminName, adminPassword);
  if (ensured.error) {
    return { error: ensured.error, success: null };
  }

  const { error } = await supabase.rpc("create_lab_with_admin", {
    p_name: name,
    p_slug: slug,
    p_currency: currency,
    p_timezone: timezone,
    p_admin_email: adminEmail,
    p_admin_full_name: adminName,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "That lab slug is already in use.", success: null };
    }
    if (error.code === "22023") {
      return { error: error.message, success: null };
    }
    if (error.code === "P0002") {
      return {
        error:
          "Administrator account not found in Supabase Auth. Provide an initial password so it can be created automatically.",
        success: null,
      };
    }

    console.error("Could not create lab:", error);
    return { error: "Lab creation failed. Check the Supabase logs and try again.", success: null };
  }

  const { data: createdLab } = await supabase
    .from("labs")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();

  if (createdLab?.id) {
    if (expiry.expiresAt) {
      await supabase.rpc("set_lab_access_duration", {
        p_lab_id: createdLab.id,
        p_expires_at: expiry.expiresAt,
        p_status: "active",
      });
    }
    if (validLogo || (ensured.userId && pageKeys.length > 0)) {
      await supabase.rpc("update_lab_and_admin", {
        p_lab_id: createdLab.id,
        p_name: name,
        p_currency: currency,
        p_timezone: timezone,
        p_logo_path: validLogo,
        p_admin_user_id: ensured.userId,
        p_admin_name: adminName,
        p_page_keys: pageKeys.length > 0 ? pageKeys : null,
      });
    }
  }

  revalidatePath("/platform");
  return { error: null, success: `Laboratory "${name}" created.` };
}

export async function updateLabAndAdminAction(
  _previousState: CreateLabState,
  formData: FormData,
): Promise<CreateLabState> {
  const supabase = await requireDeveloperClient();

  const labId = String(formData.get("labId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const currency = String(formData.get("currency") ?? "PKR").trim().toUpperCase();
  const timezone = String(formData.get("timezone") ?? "Asia/Karachi").trim();
  const city = String(formData.get("city") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const labEmail = String(formData.get("email") ?? "").trim().toLowerCase();
  const address = String(formData.get("address") ?? "").trim();
  const adminUserId = String(formData.get("adminUserId") ?? "").trim() || null;
  const adminName = String(formData.get("adminName") ?? "").trim() || null;
  const adminEmail = String(formData.get("adminEmail") ?? "").trim().toLowerCase();
  const newPassword = String(formData.get("adminPassword") ?? "");
  const logoDataUrl = String(formData.get("logoDataUrl") ?? "").trim();
  const pageKeys = formData
    .getAll("pageKeys")
    .filter((v): v is string => typeof v === "string" && v.length > 0);

  if (!labId) return { error: "Missing laboratory ID.", success: null };
  if (name.length < 2 || name.length > 120) {
    return { error: "Lab name must be between 2 and 120 characters.", success: null };
  }
  if (!/^[A-Z]{3}$/.test(currency)) {
    return { error: "Currency must be a 3-letter code.", success: null };
  }
  if (city.length > 80 || phone.length > 32 || address.length > 240 ||
    (labEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(labEmail))) {
    return { error: "Laboratory contact details are invalid.", success: null };
  }
  if (newPassword && newPassword.length < 8) {
    return { error: "New password must be at least 8 characters.", success: null };
  }

  const validLogo =
    /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(logoDataUrl) &&
    logoDataUrl.length <= 700_000
      ? logoDataUrl
      : null;

  if (adminUserId && (newPassword || adminEmail || adminName)) {
    const adminClient = getServiceAdminClient();
    if (adminClient) {
      const attrs: Record<string, unknown> = {
        user_metadata: {
          ...(adminName ? { full_name: adminName } : {}),
          ...(newPassword ? { password_locked: true } : {}),
        },
      };
      if (newPassword) attrs.password = newPassword;
      if (adminEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) attrs.email = adminEmail;

      const { error: authErr } = await adminClient.auth.admin.updateUserById(adminUserId, attrs);
      if (authErr) {
        return { error: `Could not update admin account: ${authErr.message}`, success: null };
      }
    } else if (newPassword) {
      return {
        error: "SUPABASE_SERVICE_ROLE_KEY is required on the server to update the administrator password.",
        success: null,
      };
    }
  }

  const { error } = await supabase.rpc("update_lab_and_admin", {
    p_lab_id: labId,
    p_name: name,
    p_currency: currency,
    p_timezone: timezone,
    p_logo_path: validLogo,
    p_admin_user_id: adminUserId,
    p_admin_name: adminName,
    p_page_keys: adminUserId ? pageKeys : null,
    p_city: city || null,
    p_phone: phone || null,
    p_email: labEmail || null,
    p_address: address || null,
  });

  if (error) {
    return {
      error: `Could not update lab (ensure migration 202611300020_platform_edit_lab.sql is applied): ${error.message}`,
      success: null,
    };
  }

  revalidatePath("/platform");
  return { error: null, success: "Laboratory and admin profile updated." };
}

export async function updateLabAccess(
  _previousState: CreateLabState,
  formData: FormData,
): Promise<CreateLabState> {
  const supabase = await requireDeveloperClient();

  const labId = String(formData.get("labId") ?? "").trim();
  const mode = String(formData.get("mode") ?? "duration").trim();
  const accessDuration = String(formData.get("accessDuration") ?? "lifetime").trim();
  const customDays = String(formData.get("customDays") ?? "").trim();

  if (!labId) {
    return { error: "Missing laboratory ID.", success: null };
  }

  if (mode === "freeze") {
    const { error } = await supabase.rpc("set_lab_access_duration", {
      p_lab_id: labId,
      p_expires_at: null,
      p_status: "suspended",
    });
    if (error) {
      return { error: `Could not freeze laboratory: ${error.message}`, success: null };
    }
    revalidatePath("/platform");
    return { error: null, success: "Laboratory account frozen." };
  }

  const expiry = computeExpiryIso(accessDuration, customDays);
  if (expiry.error) {
    return { error: expiry.error, success: null };
  }

  const { error } = await supabase.rpc("set_lab_access_duration", {
    p_lab_id: labId,
    p_expires_at: expiry.expiresAt,
    p_status: "active",
  });

  if (error) {
    return {
      error: `Could not update access duration (apply migration 202611300019_lab_access_expiry.sql): ${error.message}`,
      success: null,
    };
  }

  revalidatePath("/platform");
  return {
    error: null,
    success: expiry.expiresAt
      ? `Access updated — freezes on ${new Date(expiry.expiresAt).toLocaleDateString()}.`
      : "Access updated to Lifetime (active).",
  };
}

const DEMO_ACCOUNT_ROUTES: Record<string, string> = {
  "developer@labcore.demo": "/platform",
  "admin@lab2.demo": "/lab",
  "manager@lab2.demo": "/lab",
  "reception@lab2.demo": "/lab",
  "tech@lab2.demo": "/lab",
  "accounts@lab2.demo": "/lab",
  "doctor@lab2.demo": "/lab",
  "patient@lab2.demo": "/portal",
};

export async function signInAsDemoAccount(email: string): Promise<{ error: string | null }> {
  if (process.env.NODE_ENV === "production") {
    return { error: "Demo role switching is disabled in production builds." };
  }

  const normalizedEmail = email.trim().toLowerCase();
  const targetPath = DEMO_ACCOUNT_ROUTES[normalizedEmail];
  if (!targetPath) {
    return { error: "Unknown demo account." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: isDeveloper, error: devErr } = await supabase.rpc("is_platform_developer");
  if (devErr || !isDeveloper) {
    return { error: "Platform developer access required." };
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const superadminRefreshToken = sessionData?.session?.refresh_token ?? null;

  const adminClient = getServiceAdminClient();
  let signedIn = false;

  if (adminClient) {
    const { data: linkData, error: linkErr } = await adminClient.auth.admin.generateLink({
      type: "magiclink",
      email: normalizedEmail,
    });
    const emailOtp = linkData?.properties?.email_otp;
    const tokenHash = linkData?.properties?.hashed_token;
    if (!linkErr && (emailOtp || tokenHash)) {
      const otpResult = emailOtp
        ? await supabase.auth.verifyOtp({
            email: normalizedEmail,
            token: emailOtp,
            type: "email",
          })
        : await supabase.auth.verifyOtp({
            token_hash: tokenHash!,
            type: "email",
          });
      if (otpResult.error) {
        return { error: `Could not sign in as ${normalizedEmail}: ${otpResult.error.message}` };
      }
      signedIn = true;
    } else if (linkErr && !linkErr.message.toLowerCase().includes("not found")) {
      return { error: `Could not sign in as ${normalizedEmail}: ${linkErr.message}` };
    }
  }

  if (!signedIn) {
    let credentialsRaw: string;
    try {
      const filePath = path.join(process.cwd(), "parity", "accounts.local.json");
      credentialsRaw = await readFile(filePath, "utf8");
    } catch {
      return {
        error: `Account ${normalizedEmail} was not found in the active Supabase project, and parity/accounts.local.json is missing.`,
      };
    }

    let matchedPassword: string | null = null;
    try {
      const parsed = JSON.parse(credentialsRaw) as {
        accounts?: Array<{ email?: string; password?: string }>;
      };
      const found = parsed.accounts?.find(
        (a) => typeof a.email === "string" && a.email.toLowerCase() === normalizedEmail,
      );
      if (found && typeof found.password === "string" && found.password.length > 0) {
        matchedPassword = found.password;
      }
    } catch {
      return { error: "Could not read local demo credentials file." };
    }

    if (!matchedPassword) {
      return { error: `Account ${normalizedEmail} was not found in the active Supabase project.` };
    }

    const { error: signInErr } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: matchedPassword,
    });

    if (signInErr) {
      return {
        error: `Could not sign in as ${normalizedEmail}: ${signInErr.message}. Ensure this demo account exists in your active Supabase project.`,
      };
    }
  }

  const cookieStore = await cookies();
  cookieStore.set("demo_return_to", "/platform/demo", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 4,
  });
  if (superadminRefreshToken) {
    cookieStore.set("demo_superadmin_refresh", superadminRefreshToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 4,
    });
  }

  redirect(targetPath);
}
