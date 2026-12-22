import { createApi } from "../shared/api.ts";

/** One API client for the app; the router installs the "session ended" handler at start-up. */
const handlers = { unauthenticated: () => {}, forbidden: () => {} };
export const onUnauthenticated = (fn: () => void) => {
  handlers.unauthenticated = fn;
};
export const onForbidden = (fn: () => void) => {
  handlers.forbidden = fn;
};
export const api = createApi({
  onUnauthenticated: () => handlers.unauthenticated(),
  onForbidden: () => handlers.forbidden(),
});
