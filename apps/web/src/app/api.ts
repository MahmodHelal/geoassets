import { createApi } from "../shared/api.ts";

/** One API client for the app; the router installs the "session ended" handler at start-up. */
const handlers = { unauthenticated: () => {} };
export const onUnauthenticated = (fn: () => void) => {
  handlers.unauthenticated = fn;
};
export const api = createApi({ onUnauthenticated: () => handlers.unauthenticated() });
