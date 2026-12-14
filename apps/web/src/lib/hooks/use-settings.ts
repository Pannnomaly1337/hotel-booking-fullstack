import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiResponse } from "@repo/types";
import { api } from "@/lib/api";

export type AppSettings = Record<string, string>;

export const SETTING_KEYS = {
  MAX_INCREASE_PCT: "pricing.max_increase_pct",
} as const;

const KEY = ["settings"];

export function useSettings() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<AppSettings>>("/settings");
      return data.data ?? {};
    },
  });
}

export function useUpdateSetting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ key, value }: { key: string; value: string }) => {
      const { data } = await api.patch<ApiResponse<{ key: string; value: string }>>(
        `/settings/${key}`,
        { value },
      );
      return data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      qc.invalidateQueries({ queryKey: ["pricing-quote"] });
    },
  });
}
