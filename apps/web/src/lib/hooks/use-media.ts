import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiResponse, RoomType } from "@repo/types";
import { api } from "@/lib/api";
import type { UploadSignature } from "@/lib/cloudinary";

export function useRoomTypesForMedia() {
  return useQuery({
    queryKey: ["room-types", "media"],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<RoomType[]>>("/room-types");
      return data.data;
    },
  });
}

export function useImageSignature() {
  return useMutation({
    mutationFn: async (roomTypeId: string) => {
      const { data } = await api.post<ApiResponse<UploadSignature>>(
        `/room-types/${roomTypeId}/images/signature`,
      );
      if (!data.data) throw new Error("No signature returned");
      return data.data;
    },
  });
}

export function useUpdateRoomTypeImages() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, images }: { id: string; images: string[] }) => {
      const { data } = await api.put<ApiResponse<RoomType>>(
        `/room-types/${id}/images`,
        { images },
      );
      return data.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["room-types"] });
      void qc.invalidateQueries({ queryKey: ["rooms"] });
      void qc.invalidateQueries({ queryKey: ["room"] });
    },
  });
}
