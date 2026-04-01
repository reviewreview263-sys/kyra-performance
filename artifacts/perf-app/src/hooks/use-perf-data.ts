import { useQuery, useMutation, useQueryClient, useQueries } from "@tanstack/react-query";
import { 
  useGetScores, useSaveScores, 
  useGetNotes, useSaveNotes, 
  useGetGoals, useSaveGoals,
  useGetMeetings, useSaveMeetings,
  useGenerateProfile,
  getGetScoresQueryOptions
} from "@workspace/api-client-react";

export function useScores(personId: string) {
  return useGetScores(personId, { query: { enabled: !!personId, retry: false } });
}

export function useSaveScoresMutation() {
  const qc = useQueryClient();
  return useSaveScores({
    mutation: {
      onSuccess: (_, variables) => {
        qc.invalidateQueries({ queryKey: [`/api/scores/${variables.personId}`] });
      }
    }
  });
}

export function useNotes(personId: string) {
  return useGetNotes(personId, { query: { enabled: !!personId, retry: false } });
}

export function useSaveNotesMutation() {
  const qc = useQueryClient();
  return useSaveNotes({
    mutation: {
      onSuccess: (_, variables) => {
        qc.invalidateQueries({ queryKey: [`/api/notes/${variables.personId}`] });
      }
    }
  });
}

export function useGoals(personId: string) {
  return useGetGoals(personId, { query: { enabled: !!personId, retry: false } });
}

export function useSaveGoalsMutation() {
  const qc = useQueryClient();
  return useSaveGoals({
    mutation: {
      onSuccess: (_, variables) => {
        qc.invalidateQueries({ queryKey: [`/api/goals/${variables.personId}`] });
      }
    }
  });
}

export function useMeetings(personId: string) {
  return useGetMeetings(personId, { query: { enabled: !!personId, retry: false } });
}

export function useSaveMeetingsMutation() {
  const qc = useQueryClient();
  return useSaveMeetings({
    mutation: {
      onSuccess: (_, variables) => {
        qc.invalidateQueries({ queryKey: [`/api/meetings/${variables.personId}`] });
      }
    }
  });
}

export function useProfileMutation() {
  return useGenerateProfile();
}

export function useSuggestGoalsMutation() {
  return useMutation({
    mutationFn: async ({ personId, transcript, sessionTitle, existingGoals }: {
      personId: string;
      transcript: string;
      sessionTitle: string;
      existingGoals: any[];
    }) => {
      const resp = await fetch(`/api/goals/${personId}/suggest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript, sessionTitle, existingGoals }),
      });
      if (!resp.ok) throw new Error("AI suggestion failed");
      return resp.json() as Promise<{ suggestions: any[] }>;
    },
  });
}

const BONUS_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export function useBonus(personId: string) {
  return useQuery({
    queryKey: ["bonus", personId],
    queryFn: async () => {
      const r = await fetch(`${BONUS_BASE}/api/bonus/${personId}`, { credentials: "include" });
      if (!r.ok) throw new Error("Failed to load bonus");
      return r.json();
    },
    enabled: !!personId,
    retry: false,
  });
}

export function useSaveBonusMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ personId, data }: { personId: string; data: any }) => {
      const r = await fetch(`${BONUS_BASE}/api/bonus/${personId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (!r.ok) throw new Error("Failed to save bonus");
      return r.json();
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ["bonus", variables.personId] });
    },
  });
}

export function useAllScores(ids: string[]): Record<string, any> {
  const results = useQueries({
    queries: ids.map(id => ({
      ...getGetScoresQueryOptions(id),
      enabled: !!id,
      retry: false,
    }))
  });
  const map: Record<string, any> = {};
  ids.forEach((id, i) => {
    if (results[i].data) map[id] = results[i].data;
  });
  return map;
}
