import type { QueryClient } from "@tanstack/react-query";
import { meKey, type Me } from "./auth.tsx";

/**
 * B-46: the tabs of one browser share the session cookie, so a sign-in or sign-out in one tab is told
 * to the others: the id of the signed-in user, or null.
 */
const channel = typeof BroadcastChannel === "undefined" ? undefined : new BroadcastChannel("ga.me");

export const tellOtherTabs = (userId: string | null) => channel?.postMessage(userId);

export const currentUserId = (queryClient: QueryClient) =>
  queryClient.getQueryData<Me>(meKey)?.id ?? null;

/**
 * Runs `end` when another tab signed out or signed in as someone else. A tab that is still asking who
 * is signed in asks again, because the answer under way may name the previous user.
 */
export function onOtherTabs(queryClient: QueryClient, end: () => void) {
  channel?.addEventListener("message", (e: MessageEvent<string | null>) => {
    const id = currentUserId(queryClient);
    if (id !== null) {
      if (id !== e.data) end();
    } else if (queryClient.isFetching({ queryKey: meKey })) {
      void queryClient
        .cancelQueries({ queryKey: meKey })
        .then(() => queryClient.invalidateQueries({ queryKey: meKey }));
    }
  });
}
