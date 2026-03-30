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

interface AppDataCtx {
  staff: StaffMember[];
  criteria: CriteriaMap;
  staffLoading: boolean;
  criteriaLoading: boolean;
  refetchStaff: () => void;
  refetchCriteria: () => void;
}

const defaultCriteria: CriteriaMap = { IF_MAP: DEFAULT_IF_MAP, BH_MAP: DEFAULT_BH_MAP };

const AppDataContext = createContext<AppDataCtx>({
  staff: DEFAULT_STAFF,
  criteria: defaultCriteria,
  staffLoading: false,
  criteriaLoading: false,
  refetchStaff: () => {},
  refetchCriteria: () => {},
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

  return (
    <AppDataContext.Provider value={{
      staff: staffQ.data ?? DEFAULT_STAFF,
      criteria: criteriaQ.data ?? defaultCriteria,
      staffLoading: staffQ.isLoading,
      criteriaLoading: criteriaQ.isLoading,
      refetchStaff: () => qc.invalidateQueries({ queryKey: ["admin_staff"] }),
      refetchCriteria: () => qc.invalidateQueries({ queryKey: ["admin_criteria"] }),
    }}>
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  return useContext(AppDataContext);
}
