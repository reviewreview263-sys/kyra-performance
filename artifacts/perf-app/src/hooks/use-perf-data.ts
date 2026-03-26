import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  useGetScores, useSaveScores, 
  useGetNotes, useSaveNotes, 
  useGetGoals, useSaveGoals,
  useGetMeetings, useSaveMeetings,
  useGenerateProfile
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
