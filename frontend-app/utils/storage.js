import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { getSupabaseSession } from "../services/auth";

const KEYS = {
  ONBOARDING_DONE: "@twiq/onboarding_done",
  AUTH_TOKEN: "@twiq/auth_token",
  AUTH_EMAIL: "@twiq/auth_email",
};

export async function isOnboardingDone() {
  return (await AsyncStorage.getItem(KEYS.ONBOARDING_DONE)) === "1";
}

export async function setOnboardingDone() {
  await AsyncStorage.setItem(KEYS.ONBOARDING_DONE, "1");
}

/**
 * Valid session only after Supabase confirms the user still exists (getUser).
 * Clears stale tokens left on the device after dashboard user delete.
 */
export async function getAuthSession() {
  if (isSupabaseConfigured()) {
    const supa = await getSupabaseSession();
    if (supa?.token) {
      await setAuthSession({ token: supa.token, email: supa.email });
      return supa;
    }
    await clearAuthSession();
    if (isSupabaseConfigured()) {
      await supabase.auth.signOut();
    }
    return null;
  }

  const token = await AsyncStorage.getItem(KEYS.AUTH_TOKEN);
  const email = await AsyncStorage.getItem(KEYS.AUTH_EMAIL);
  return token?.length > 0 ? { token, email: email ?? "" } : null;
}

export async function setAuthSession({ token, email }) {
  await AsyncStorage.setItem(KEYS.AUTH_TOKEN, token);
  await AsyncStorage.setItem(KEYS.AUTH_EMAIL, email || "");
}

export async function clearAuthSession() {
  await AsyncStorage.multiRemove([KEYS.AUTH_TOKEN, KEYS.AUTH_EMAIL]);
}
