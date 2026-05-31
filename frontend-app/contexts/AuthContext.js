import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { signOut as authSignOut, getSupabaseSession } from "../services/auth";
import {
  getAuthSession,
  setAuthSession,
  clearAuthSession,
} from "../utils/storage";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [email, setEmail] = useState("");

  const applySession = useCallback(async (session) => {
    if (session?.token) {
      if (isSupabaseConfigured()) {
        const valid = await getSupabaseSession();
        if (!valid?.token) {
          await authSignOut();
          setEmail("");
          setIsAuthenticated(false);
          return;
        }
        session = valid;
      }
      await setAuthSession({
        token: session.token,
        email: session.email ?? "",
      });
      setEmail(session.email ?? "");
      setIsAuthenticated(true);
      return;
    }
    await clearAuthSession();
    setEmail("");
    setIsAuthenticated(false);
  }, []);

  const refreshSession = useCallback(async () => {
    const session = await getAuthSession();
    await applySession(session);
    return Boolean(session?.token);
  }, [applySession]);

  useEffect(() => {
    let mounted = true;
    let subscription = null;

    (async () => {
      await refreshSession();
      if (!mounted) return;
      setIsLoading(false);

      if (!isSupabaseConfigured()) return;

      const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (!mounted) return;
        if (event === "SIGNED_OUT" || !session?.access_token) {
          await applySession(null);
          return;
        }
        if (
          event === "SIGNED_IN" ||
          event === "TOKEN_REFRESHED" ||
          event === "INITIAL_SESSION"
        ) {
          await applySession({
            token: session.access_token,
            email: session.user?.email ?? "",
          });
        }
      });
      subscription = data.subscription;
    })();

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, [applySession, refreshSession]);

  const signIn = useCallback(
    async (session) => {
      await applySession(session);
    },
    [applySession]
  );

  const signOut = useCallback(async () => {
    await authSignOut();
    setEmail("");
    setIsAuthenticated(false);
  }, []);

  const value = useMemo(
    () => ({
      isLoading,
      isAuthenticated,
      email,
      signIn,
      signOut,
      refreshSession,
    }),
    [isLoading, isAuthenticated, email, signIn, signOut, refreshSession]
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
