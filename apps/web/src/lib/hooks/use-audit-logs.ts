import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ApiResponse } from "@repo/types";
import { api } from "@/lib/api";

export interface AuditLog {
  id: string;
  actorId: string | null;
  actorEmail: string | null;
  actorRole: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  before: unknown;
  after: unknown;
  ipAddress: string | null;
  createdAt: string;
}

export interface AuditPage {
  items: AuditLog[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AuditFilters {
  entity?: string;
  action?: string;
  actorId?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export function useAuditLogs(filters: AuditFilters) {
  const params: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(filters)) {
    if (v !== "" && v != null) params[k] = v;
  }
  return useQuery({
    queryKey: ["audit-logs", params],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<AuditPage>>("/audit-logs", { params });
      return data.data;
    },
  });
}

export function useAuditTimeline(entity: string, entityId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["audit-timeline", entity, entityId],
    enabled,
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<AuditLog[]>>(
        `/audit-logs/timeline/${entity}/${entityId}`,
      );
      return data.data;
    },
  });
}
