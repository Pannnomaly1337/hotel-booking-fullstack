import { useQuery } from "@tanstack/react-query";
import type { ApiResponse } from "@repo/types";
import { api } from "@/lib/api";

export interface AnalyticsDaily {
  date: string;
  roomNightsSold: number;
  occupancyPct: number;
  revenue: number;
}

export interface AnalyticsByRoomType {
  roomTypeId: string;
  name: string;
  roomNightsSold: number;
  revenue: number;
  adr: number;
}

export interface AnalyticsOverview {
  range: { from: string; to: string; nights: number };
  totals: {
    roomsAvailable: number;
    roomNightsAvailable: number;
    roomNightsSold: number;
    occupancyPct: number;
    adr: number;
    revpar: number;
    roomRevenue: number;
    bookings: number;
  };
  daily: AnalyticsDaily[];
  byRoomType: AnalyticsByRoomType[];
}

export function useAnalytics(from?: string, to?: string) {
  return useQuery({
    queryKey: ["analytics", from ?? null, to ?? null],
    queryFn: async () => {
      const p = new URLSearchParams();
      if (from) p.set("from", from);
      if (to) p.set("to", to);
      const qs = p.toString();
      const { data } = await api.get<ApiResponse<AnalyticsOverview>>(
        `/analytics${qs ? `?${qs}` : ""}`,
      );
      return data.data!;
    },
  });
}
