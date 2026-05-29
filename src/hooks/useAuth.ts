import { useState, useEffect, useCallback } from "react";
import { User, Session, AuthError } from "@supabase/supabase-js";
import { supabase, isSupabaseAvailable } from "@/lib/supabase";

export type AuthState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "authenticated"; user: User; session: Session }
  | { status: "offline" }; // Supabase not configured → localStorage-only mode

interface UseAuthReturn {
  authState: AuthState;
  signIn: (email: string, password: string) => Promise<AuthError | null>;
  signUp: (email: string, password: string) => Promise<AuthError | null>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<AuthError | null>;
  familyId: string | null; // = user.id (used as namespace for all data)
}

export function useAuth(): UseAuthReturn {
  const [authState, setAuthState] = useState<AuthState>({ status: "loading" });

  useEffect(() => {
    if (!isSupabaseAvailable || !supabase) {
      setAuthState({ status: "offline" });
      return;
    }

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setAuthState({
          status: "authenticated",
          user: session.user,
          session,
        });
      } else {
        setAuthState({ status: "unauthenticated" });
      }
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setAuthState({
          status: "authenticated",
          user: session.user,
          session,
        });
      } else {
        setAuthState({ status: "unauthenticated" });
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthError | null> => {
      if (!supabase) return null;
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      return error;
    },
    []
  );

  const signUp = useCallback(
    async (email: string, password: string): Promise<AuthError | null> => {
      if (!supabase) return null;
      const { error } = await supabase.auth.signUp({ email, password });
      return error;
    },
    []
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;

    // Clear ALL family-related cache before signing out
    // so the next user starts with a clean slate
    const keysToRemove = [
      "family-planner-family-id",
      "family-planner-my-member-id",
      "family-planner-pending-join",
      "family-planner-push-asked",
    ];
    keysToRemove.forEach((key) => localStorage.removeItem(key));

    await supabase.auth.signOut();
  }, []);

  const resetPassword = useCallback(
    async (email: string): Promise<AuthError | null> => {
      if (!supabase) return null;
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      return error;
    },
    []
  );

  const familyId =
    authState.status === "authenticated" ? authState.user.id : null;

  return { authState, signIn, signUp, signOut, resetPassword, familyId };
}
