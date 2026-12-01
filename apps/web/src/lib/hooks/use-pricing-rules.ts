import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiResponse } from "@repo/types";
import { api } from "@/lib/api";

export type PricingRuleType =
  | "date_range"
  | "day_of_week"
  | "length_of_stay"
  | "occupancy"
  | "lead_time";

export interface PricingRule {
  id: string;
  name: string;
  type: PricingRuleType;
  adjustmentPct: string;
  priority: number;
  active: boolean;
  roomTypeId: string | null;
  startDate: string | null;
  endDate: string | null;
  daysOfWeek: number[];
  minNights: number | null;
  minLeadDays: number | null;
  maxLeadDays: number | null;
  minOccupancy: string | null;
  createdAt: string;
  updatedAt: string;
}

export type RuleInput = Record<string, unknown>;

const KEY = ["pricing-rules"];
const QUOTE_KEY = ["pricing-quote"];

function invalidateRulesAndQuotes(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: KEY });
  qc.invalidateQueries({ queryKey: QUOTE_KEY });
}

export function usePricingRules() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<PricingRule[]>>("/pricing/rules");
      return data.data;
    },
  });
}

export function useCreateRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: RuleInput) => {
      const { data } = await api.post<ApiResponse<PricingRule>>("/pricing/rules", input);
      return data.data;
    },
    onSuccess: () => invalidateRulesAndQuotes(qc),
  });
}

export function useUpdateRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: RuleInput }) => {
      const { data } = await api.patch<ApiResponse<PricingRule>>(`/pricing/rules/${id}`, input);
      return data.data;
    },
    onSuccess: () => invalidateRulesAndQuotes(qc),
  });
}

export function useDeleteRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/pricing/rules/${id}`);
      return id;
    },
    onSuccess: () => invalidateRulesAndQuotes(qc),
  });
}
