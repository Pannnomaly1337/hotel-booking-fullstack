import type { ApiResponse } from "@repo/types";

const API_ORIGIN = process.env.API_ORIGIN ?? "http://localhost:3000";

export async function serverFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T | null> {
  try {
    const res = await fetch(`${API_ORIGIN}/api/v1${path}`, init);
    if (!res.ok) return null;
    const json = (await res.json()) as ApiResponse<T>;
    return json.data ?? null;
  } catch {
    return null;
  }
}
