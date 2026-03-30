import React, { createContext, useContext, ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { STAFF as DEFAULT_STAFF, IF_MAP as DEFAULT_IF_MAP, BH_MAP as DEFAULT_BH_MAP } from "./constants";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  dept: string;
  mgr: string | null;
  email?: string;
}

export interface CriteriaItem {
  id: string;
  t: string;
  w: number;
  rubric: [string, string, string, string];
}

export interface CriteriaMap {
  IF_MAP: Record<string, CriteriaItem[]>;
  BH_MAP: Record<string, CriteriaItem[]>;
}

export interface AuthUser {
  userId: string;
  name: string;
  role: string;
  dept: string;
  mgr: string | null;
  email?: string;
}

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  login: () => void;
  logout: () => void;
}

interface AppDataCtx {
  staff: StaffMember[];
  criteria: CriteriaMap;
  staffLoading: boolean;
  criteriaLoading: boolean;
  refetchStaff: () => void;
  refetchCriteria: () => void;
  auth: AuthState;
}

const defaultCriteria: CriteriaMap = { IF_MAP: DEFAULT_IF_MAP, BH_MAP: DEFAULT_BH_MAP };

const defaultAuth: AuthState = {
  user: null,
  isLoading: true,
  login: () => {},
  logout: () => {},
};

const AppDataContext = createContext<AppDataCtx>({
  staff: DEFAULT_STAFF,
  criteria: defaultCriteria,
  staffLoading: false,
  criteriaLoading: false,
  refetchStaff: () => {},
  refetchCriteria: () => {},
  auth: defaultAuth,
});

export function AppDataProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();

  const staffQ = useQuery<StaffMember[]>({
    queryKey: ["admin_staff"],
    queryFn: async () => {
      const r = await fetch(`${BASE}/api/admin/staff`);
      if (!r.ok) return DEFAULT_STAFF;
      return r.json();
    },
    staleTime: 30_000,
  });

  const criteriaQ = useQuery<CriteriaMap>({
    queryKey: ["admin_criteria"],
    queryFn: async () => {
      const r = await fetch(`${BASE}/api/admin/criteria`);
      if (!r.ok) return defaultCriteria;
      return r.json();
    },
    staleTime: 30_000,
  });

  const authQ = useQuery<AuthUser | null>({
    queryKey: ["auth_user"],
    queryFn: async () => {
      const r = await fetch(`${BASE}/api/auth/user`, { credentials: "include" });
      if (!r.ok) return null;
      const data = await r.json();
      return data.userId ? data : null;
    },
    staleTime: 60_000,
    retry: false,
  });

  const auth: AuthState = {
    user: authQ.data ?? null,
    isLoading: authQ.isLoading,
    login: () => { window.location.href = `${BASE}/api/auth/google`; },
    logout: async () => {
      await fetch(`${BASE}/api/auth/logout`, { method: "POST", credentials: "include" });
      qc.setQueryData(["auth_user"], null);
      window.location.href = `${BASE}/login`;
    },
  };

  return (
    <AppDataContext.Provider value={{
      staff: staffQ.data ?? DEFAULT_STAFF,
      criteria: criteriaQ.data ?? defaultCriteria,
      staffLoading: staffQ.isLoading,
      criteriaLoading: criteriaQ.isLoading,
      refetchStaff: () => qc.invalidateQueries({ queryKey: ["admin_staff"] }),
      refetchCriteria: () => qc.invalidateQueries({ queryKey: ["admin_criteria"] }),
      auth,
    }}>
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  return useContext(AppDataContext);
}
