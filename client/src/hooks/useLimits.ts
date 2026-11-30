import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export const LIMITS_QUERY_KEY = ["limits"] as const;

/*
  Upload limits and today's remaining allowances from the server.
  Refetched whenever a screen that shows them mounts, because the
  allowances change as documents are processed and questions asked.
*/
export const useLimits = (enabled = true) =>
  useQuery({
    queryKey: LIMITS_QUERY_KEY,
    queryFn: api.limits.get,
    enabled,
    staleTime: 30_000,
    refetchOnMount: "always",
  });
