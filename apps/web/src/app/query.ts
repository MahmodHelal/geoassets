import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "../shared/api.ts";

/** Server state (ADR-002). Retries only for network failures and 5xx, never for 4xx answers. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (count, error) =>
        count < 2 && (!(error instanceof ApiError) || error.status === 0 || error.status >= 500),
      refetchOnWindowFocus: false,
    },
    mutations: { retry: false },
  },
});
