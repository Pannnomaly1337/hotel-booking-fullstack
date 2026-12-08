import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiResponse, Room, RoomType } from "@repo/types";
import { api } from "@/lib/api";

export interface RoomTypeInput {
  name: string;
  slug: string;
  description: string;
  basePrice: number;
  baseCost?: number;
  maxAdults: number;
  maxChildren?: number;
  bedType: string;
  sizeSqm: number;
  images?: string[];
  amenities?: string[];
}

const KEY = ["room-types"];

function invalidate(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: KEY });
  qc.invalidateQueries({ queryKey: ["rooms"] });
}

export function useRoomTypes() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<RoomType[]>>("/room-types");
      return data.data ?? [];
    },
  });
}

export function useCreateRoomType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: RoomTypeInput) => {
      const { data } = await api.post<ApiResponse<RoomType>>(
        "/room-types",
        input,
      );
      return data.data;
    },
    onSuccess: () => invalidate(qc),
  });
}

export function useUpdateRoomType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: string;
      input: Partial<RoomTypeInput>;
    }) => {
      const { data } = await api.patch<ApiResponse<RoomType>>(
        `/room-types/${id}`,
        input,
      );
      return data.data;
    },
    onSuccess: () => invalidate(qc),
  });
}

export function useDeleteRoomType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/room-types/${id}`);
      return id;
    },
    onSuccess: () => invalidate(qc),
  });
}

const ADMIN_KEY = ["room-types", "admin"];

export function useAdminRoomTypes() {
  return useQuery({
    queryKey: ADMIN_KEY,
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<RoomType[]>>(
        "/room-types/manage/all",
      );
      return data.data ?? [];
    },
  });
}

export function useArchiveRoomType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      archived,
    }: {
      id: string;
      archived: boolean;
    }) => {
      const { data } = await api.patch<ApiResponse<RoomType>>(
        `/room-types/${id}/archive`,
        { archived },
      );
      return data.data;
    },
    onSuccess: () => invalidate(qc),
  });
}

export interface CreateRoomInput {
  roomNumber: number;
  floor: number;
  roomTypeId: string;
}

function invalidateRooms(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ["staff-rooms"] });
  qc.invalidateQueries({ queryKey: ["rooms"] });
}

export function useCreateRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateRoomInput) => {
      const { data } = await api.post<ApiResponse<Room>>("/rooms", input);
      return data.data;
    },
    onSuccess: () => invalidateRooms(qc),
  });
}

export interface UpdateRoomInput {
  roomNumber?: number;
  floor?: number;
}

export function useUpdateRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: string;
      input: UpdateRoomInput;
    }) => {
      const { data } = await api.patch<ApiResponse<Room>>(
        `/rooms/${id}`,
        input,
      );
      return data.data;
    },
    onSuccess: () => invalidateRooms(qc),
  });
}

export function useDeleteRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/rooms/${id}`);
      return id;
    },
    onSuccess: () => invalidateRooms(qc),
  });
}
