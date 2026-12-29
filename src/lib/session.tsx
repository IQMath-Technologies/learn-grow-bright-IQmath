import { useRouter } from "@tanstack/react-router";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { authClient, authProblem } from "@/lib/auth-client";
import { getViewerFn } from "@/lib/platform/platform.functions";

export type UserRole = "student" | "mentor" | "organizer" | "admin";
export type PlanId = "free" | "pro" | "pro-plus";

/** Name, email and `emailVerified` come from the server. The rest is only used by the hidden learning pages. */
export interface UserProfile extends LearnerExtras {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
}

interface LearnerExtras {
  role: UserRole;
  college: string;
  interests: string[];
  goals: string;
  onboarded: boolean;
  plan: PlanId;
  photo: string;
  bio: string;
  skills: string;
  isPublic: boolean;
  handle: string;
}

interface SessionValue {
  /** False until the server has said who is signed in. */
  ready: boolean;
  user: UserProfile | null;
  /** These answer with a sentence to show when something is wrong, or null when it worked. */
  signup: (name: string, email: string, password: string, next: string | null) => Promise<string | null>;
  login: (email: string, password: string, remember: boolean) => Promise<string | null>;
  logout: () => Promise<void>;
  /** Reads the account again, after a change to the name or a confirmed email. */
  refresh: () => Promise<void>;
  /** Saves learner extras in this browser. Account details are saved from the profile page. */
  updateProfile: (patch: Partial<LearnerExtras>) => void;
}

const SessionContext = createContext<SessionValue>({
  ready: false,
  user: null,
  signup: async () => "Session is not ready.",
  login: async () => "Session is not ready.",
  logout: async () => undefined,
  refresh: async () => undefined,
  updateProfile: () => undefined,
});

export function blankProfile(account: Pick<UserProfile, "id" | "name" | "email">): UserProfile {
  return {
    emailVerified: false,
    role: "student",
    college: "",
    interests: [],
    goals: "",
    onboarded: false,
    plan: "free",
    photo: "",
    bio: "",
    skills: "",
    isPublic: false,
    handle: "",
    ...account,
  };
}

function extrasKey(userId: string) {
  return `iqmath.learner.${userId}`;
}

function readExtras(userId: string): object {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(extrasKey(userId)) ?? "{}");
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

/** Where the link in the confirmation email ends up. */
export function verifiedPath(next: string | null) {
  return next ? `/verify-email?next=${encodeURIComponent(next)}` : "/verify-email";
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);

  const refresh = useCallback(async () => {
    try {
      const viewer = await getViewerFn();
      setUser(viewer ? { ...blankProfile(viewer), ...readExtras(viewer.id), ...viewer } : null);
    } catch {
      setUser(null);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const signup = useCallback(
    async (name: string, email: string, password: string, next: string | null) => {
      const { error } = await authClient.signUp.email({ name, email, password, callbackURL: verifiedPath(next) });
      const problem = authProblem(error);
      if (!problem) await refresh();
      return problem;
    },
    [refresh],
  );

  const login = useCallback(
    async (email: string, password: string, remember: boolean) => {
      const { error } = await authClient.signIn.email({ email, password, rememberMe: remember });
      const problem = authProblem(error);
      if (!problem) await refresh();
      return problem;
    },
    [refresh],
  );

  const logout = useCallback(async () => {
    await authClient.signOut();
    setUser(null);
    await router.navigate({ to: "/" });
    // Drops anything loaded for the person who just left.
    await router.invalidate();
  }, [router]);

  const updateProfile = useCallback(
    (patch: Partial<LearnerExtras>) => {
      if (!user) return;
      localStorage.setItem(extrasKey(user.id), JSON.stringify({ ...readExtras(user.id), ...patch }));
      setUser({ ...user, ...patch });
    },
    [user],
  );

  const value = useMemo(
    () => ({ ready, user, signup, login, logout, refresh, updateProfile }),
    [ready, user, signup, login, logout, refresh, updateProfile],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  return useContext(SessionContext);
}
