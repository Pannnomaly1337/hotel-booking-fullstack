import { useQuery } from "@tanstack/react-query";
import type { ApiResponse } from "@repo/types";
import { api } from "@/lib/api";

export interface QuoteNight {
  date: string;
  baseRate: string;
  finalRate: string;
  occupancyPct: number;
  appliedRuleIds: string[];
  clamped: "floor" | "ceiling" | null;
}

export interface PricingQuote {
  roomTypeId: string;
  nights: number;
  basePrice: string;
  flatSubtotal: string;
  roomSubtotal: string;
  perNight: QuoteNight[];
  appliedRules: { id: string; name: string; type: string; adjustmentPct: string }[];
  currency: string;
}

export function usePricingQuote(roomTypeId: string, checkIn: string, checkOut: string) {
  const enabled = Boolean(roomTypeId && checkIn && checkOut && checkOut > checkIn);

  return useQuery({
    queryKey: ["pricing-quote", roomTypeId, checkIn, checkOut],
    enabled,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<PricingQuote>>("/pricing/quote", {
        params: { roomTypeId, checkIn, checkOut },
      });
      return data.data;
    },
  });
}
