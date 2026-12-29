import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { ApiResponse, Booking } from "@repo/types";
import { api } from "@/lib/api";

export interface CreateBookingInput {
  roomTypeId: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children?: number;
  guestFirstName: string;
  guestLastName: string;
  guestEmail: string;
  guestPhone: string;
  guestCountry?: string;
  specialRequest?: string;
  policyAccepted: boolean;
}

export type RefundPreview = {
  outcome:
    | "refunded"
    | "partially_refunded"
    | "forfeited"
    | "cancelled"
    | "none";
  refundedAmount: number;
  refundPercent: number;
};

export type BookingWithRoomType = Booking & {
  roomType?: { name: string; slug: string };
  cancellationRefund?: RefundPreview | null;
};

export function useCreateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateBookingInput) => {
      const { data } = await api.post<ApiResponse<Booking>>("/bookings", input);
      return data.data!;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["rooms"] });
      qc.invalidateQueries({ queryKey: ["my-bookings"] });
    },
  });
}

export function useBooking(id: string) {
  return useQuery({
    queryKey: ["booking", id],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<BookingWithRoomType>>(
        `/bookings/${id}`,
      );
      return data.data!;
    },
    enabled: Boolean(id),
    retry: false,
  });
}

export interface PaginatedBookings {
  items: BookingWithRoomType[];
  total: number;
  page: number;
  pageSize: number;
}

export function useMyBookings(page = 1, pageSize = 10) {
  return useQuery({
    queryKey: ["my-bookings", page, pageSize],
    queryFn: async () => {
      const p = new URLSearchParams();
      p.set("page", String(page));
      p.set("pageSize", String(pageSize));
      const { data } = await api.get<ApiResponse<PaginatedBookings>>(
        `/bookings?${p.toString()}`,
      );
      return data.data ?? { items: [], total: 0, page, pageSize };
    },
    placeholderData: keepPreviousData,
  });
}

export function useReconcileBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post<
        ApiResponse<{ status: string; reconciled: boolean }>
      >(`/payments/${id}/reconcile`, {});
      return data.data!;
    },
    onSuccess: (_res, id) => {
      qc.invalidateQueries({ queryKey: ["booking", id] });
      qc.invalidateQueries({ queryKey: ["my-bookings"] });
    },
  });
}

export function useResendConfirmation() {
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post<ApiResponse<{ sent: boolean; to: string }>>(
        `/bookings/${id}/resend-confirmation`,
        {},
      );
      return data.data;
    },
  });
}

export type RefundOutcome =
  | "refunded"
  | "partially_refunded"
  | "forfeited"
  | "cancelled"
  | "none";

export interface CancelResult extends Booking {
  refund?: {
    outcome: RefundOutcome;
    refundedAmount: number;
    refundPercent: number;
  };
}

export function useCancelBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post<ApiResponse<CancelResult>>(
        `/bookings/${id}/cancel`,
        {},
      );
      return data.data!;
    },
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: ["my-bookings"] });
      qc.invalidateQueries({ queryKey: ["booking", id] });
      qc.invalidateQueries({ queryKey: ["rooms"] });
    },
  });
}

export interface PaymentIntentResult {
  clientSecret: string;
  amount: number;
  currency: string;
  paymentIntentId: string;
}

export function useCreatePaymentIntent() {
  return useMutation({
    mutationFn: async (bookingId: string) => {
      const { data } = await api.post<ApiResponse<PaymentIntentResult>>(
        "/payments/create-intent",
        { bookingId },
      );
      return data.data!;
    },
  });
}
