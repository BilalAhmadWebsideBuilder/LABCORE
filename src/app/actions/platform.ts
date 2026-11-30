"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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

  const nameValue = formData.get("name");
  const slugValue = formData.get("slug");
  const currencyValue = formData.get("currency");
  const timezoneValue = formData.get("timezone");
  const adminNameValue = formData.get("adminName");
  const adminEmailValue = formData.get("adminEmail");
  const durationValue = formData.get("accessDuration");
  const customDaysValue = formData.get("customDays");

  const name = typeof nameValue === "string" ? nameValue.trim() : "";
  const slug = typeof slugValue === "string" ? slugValue.trim() : "";
  const currency =
    typeof currencyValue === "string" ? currencyValue.trim().toUpperCase() : "";
  const timezone = typeof timezoneValue === "string" ? timezoneValue.trim() : "";
  const adminName =
    typeof adminNameValue === "string" ? adminNameValue.trim() : "";
  const adminEmail =
    typeof adminEmailValue === "string" ? adminEmailValue.trim().toLowerCase() : "";
  const accessDuration = typeof durationValue === "string" ? durationValue.trim() : "lifetime";
  const customDays = typeof customDaysValue === "string" ? customDaysValue.trim() : "";

  if (name.length < 2 || name.length > 120) {
    return { error: "Lab name must be between 2 and 120 characters.", success: null };
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return {
      error: "Use a lowercase slug with letters, numbers, and hyphens only.",
      success: null,
    };
  }

  if (!/^[A-Z]{3}$/.test(currency)) {
    return { error: "Currency must be a three-letter code, such as PKR or USD.", success: null };
  }

  if (timezone.length === 0) {
    return { error: "Enter a valid timezone, such as Asia/Karachi.", success: null };
  }
  if (adminName.length < 2 || adminName.length > 120) {
    return { error: "Enter the laboratory administrator name.", success: null };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
    return { error: "Enter a valid laboratory administrator email.", success: null };
  }

  const expiry = computeExpiryIso(accessDuration, customDays);
  if (expiry.error) {
    return { error: expiry.error, success: null };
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
          "Create this administrator in Supabase Authentication first, then create the laboratory again.",
        success: null,
      };
    }

    console.error("Could not create lab:", error);
    return { error: "Lab creation failed. Check the Supabase logs and try again.", success: null };
  }

  if (expiry.expiresAt) {
    const { data: createdLab } = await supabase
      .from("labs")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (createdLab?.id) {
      const { error: expiryError } = await supabase.rpc("set_lab_access_duration", {
        p_lab_id: createdLab.id,
        p_expires_at: expiry.expiresAt,
        p_status: "active",
      });
      if (expiryError) {
        return {
          error: null,
          success: "Laboratory created, but access duration requires migration 202611300019_lab_access_expiry.sql.",
        };
      }
    }
  }

  revalidatePath("/platform");
  return { error: null, success: "Laboratory created." };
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
