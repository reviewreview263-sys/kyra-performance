import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { StaffMember, CriteriaMap } from "@/lib/app-context";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export function useSaveAdminStaff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (staff: StaffMember[]) => {
      const r = await fetch(`${BASE}/api/admin/staff`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(staff),
      });
      if (!r.ok) throw new Error("Failed to save staff");
      return r.json() as Promise<StaffMember[]>;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin_staff"] }),
  });
}

export function useSaveAdminCriteria() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (criteria: CriteriaMap) => {
      const r = await fetch(`${BASE}/api/admin/criteria`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(criteria),
      });
      if (!r.ok) throw new Error("Failed to save criteria");
      return r.json() as Promise<CriteriaMap>;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin_criteria"] }),
  });
}
