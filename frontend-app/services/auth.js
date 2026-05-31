import { supabase, isSupabaseConfigured } from "../lib/supabase";

/** Must match Supabase: Authentication → Providers → Email → Email OTP length (default 6). */
const OTP_LENGTH = 6;

export function getOtpLength() {
  return OTP_LENGTH;
}

/** Send email OTP (no magic link — do not pass emailRedirectTo). */
export async function requestOtp(email) {
  const normalized = email.trim().toLowerCase();

  if (!isSupabaseConfigured()) {
    throw new Error(
      "Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to frontend-app/.env"
    );
  }

  const { error } = await supabase.auth.signInWithOtp({
    email: normalized,
    options: {
      shouldCreateUser: true,
      // No emailRedirectTo — required for OTP-only (see Supabase Magic Link template)
    },
  });

  if (error) {
    throw new Error(error.message || "Could not send OTP.");
  }

  return { ok: true };
}

/** Verify email OTP. */
export async function verifyOtp(email, otp) {
  const normalized = email.trim().toLowerCase();
  const token = otp.replace(/\D/g, "");

  if (token.length !== OTP_LENGTH) {
    throw new Error(`Enter the ${OTP_LENGTH}-digit code from your email.`);
  }

  if (!isSupabaseConfigured()) {
    throw new Error("Supabase is not configured.");
  }

  const { data, error } = await supabase.auth.verifyOtp({
    email: normalized,
    token,
    type: "email",
  });

  if (error) {
    throw new Error(error.message || "Invalid or expired OTP.");
  }

  if (!data.session?.access_token) {
    throw new Error("Sign-in failed. Request a new OTP and try again.");
  }

  return {
    token: data.session.access_token,
    refreshToken: data.session.refresh_token,
    email: normalized,
  };
}

async function purgeLocalAuth() {
  const { clearAuthSession } = await import("../utils/storage");
  await clearAuthSession();
}

/** Clear Supabase + local auth storage. */
export async function signOut() {
  if (isSupabaseConfigured()) {
    await supabase.auth.signOut();
  }
  await purgeLocalAuth();
}

/**
 * Returns a session only if the token is valid on Supabase servers.
 * getSession() alone reads cache — deleted users can still appear logged in.
 */
export async function getSupabaseSession() {
  if (!isSupabaseConfigured()) return null;

  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();
  if (sessionError || !sessionData.session?.access_token) {
    return null;
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    if (isSupabaseConfigured()) {
      await supabase.auth.signOut();
    }
    await purgeLocalAuth();
    return null;
  }

  return {
    token: sessionData.session.access_token,
    email: userData.user.email ?? "",
  };
}
