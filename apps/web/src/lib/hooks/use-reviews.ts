import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiResponse } from "@repo/types";
import { api } from "@/lib/api";

export const REVIEW_EDIT_WINDOW_DAYS = 7;

export function canEditReview(createdAt: string): boolean {
  const deadline = new Date(createdAt);
  deadline.setDate(deadline.getDate() + REVIEW_EDIT_WINDOW_DAYS);
  return new Date() <= deadline;
}

export interface RoomReview {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  booker: { firstName: string };
}

export interface RoomReviews {
  count: number;
  average: number | null;
  items: RoomReview[];
}

export interface MyReview {
  id: string;
  bookingId: string;
  roomTypeId: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingReview {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  deletedAt: string | null;
}

const MINE_KEY = ["my-reviews"];

function invalidateReviews(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ["reviews"] });
  qc.invalidateQueries({ queryKey: MINE_KEY });
}

export function useRoomReviews(roomTypeId: string, initialData?: RoomReviews) {
  return useQuery({
    queryKey: ["reviews", roomTypeId],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<RoomReviews>>(
        `/reviews?roomTypeId=${encodeURIComponent(roomTypeId)}`,
      );
      return data.data;
    },
    enabled: !!roomTypeId,
    initialData,
  });
}

export function useBookingReview(bookingId: string) {
  return useQuery({
    queryKey: ["reviews", "booking", bookingId],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<BookingReview | null>>(
        `/reviews/booking/${bookingId}`,
      );
      return data.data;
    },
    enabled: !!bookingId,
  });
}

export function useMyReviews() {
  return useQuery({
    queryKey: MINE_KEY,
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<MyReview[]>>("/reviews/mine");
      return data.data;
    },
  });
}

export function useCreateReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      bookingId: string;
      rating: number;
      comment?: string;
    }) => {
      const { data } = await api.post<ApiResponse<MyReview>>("/reviews", input);
      return data.data;
    },
    onSuccess: () => invalidateReviews(qc),
  });
}

export function useUpdateReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: string;
      input: { rating?: number; comment?: string };
    }) => {
      const { data } = await api.patch<ApiResponse<MyReview>>(
        `/reviews/${id}`,
        input,
      );
      return data.data;
    },
    onSuccess: () => invalidateReviews(qc),
  });
}

export function useDeleteReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/reviews/${id}`);
      return id;
    },
    onSuccess: () => invalidateReviews(qc),
  });
}
