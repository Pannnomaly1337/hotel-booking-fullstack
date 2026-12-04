import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiResponse, PublicUser, Role } from "@repo/types";
import { api } from "@/lib/api";

export type StaffRole = Exclude<Role, "customer">;

export const ASSIGNABLE_ROLES: StaffRole[] = [
  "frontdesk",
  "housekeeping",
  "manager",
  "admin",
];

export interface CreateStaffInput {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
  role: StaffRole;
}

export interface UpdateStaffInput {
  firstName?: string;
  lastName?: string;
  phone?: string;
  role?: StaffRole;
  isActive?: boolean;
}

const KEY = ["staff-accounts"];

export function useStaffAccounts() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<PublicUser[]>>("/staff");
      return data.data ?? [];
    },
  });
}

export function useCreateStaff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateStaffInput) => {
      const { data } = await api.post<ApiResponse<PublicUser>>("/staff", input);
      return data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateStaff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: string;
      input: UpdateStaffInput;
    }) => {
      const { data } = await api.patch<ApiResponse<PublicUser>>(
        `/staff/${id}`,
        input,
      );
      return data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
