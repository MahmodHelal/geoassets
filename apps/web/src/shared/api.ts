/** PS §5.2 / §9: one fetch wrapper; problem+json → ApiError; an ended session → sign-in. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly body: Record<string, unknown>;

  constructor(status: number, code: string, body: Record<string, unknown> = {}) {
    super(code);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.body = body;
  }
}

export type ApiOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  json?: unknown;
  form?: FormData;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** The HTTP status of an answer, for calls where 200 and 201 mean different things. */
  onStatus?: (status: number) => void;
};

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

export function createApi({
  fetchImpl = (url, init) => fetch(url, init),
  onUnauthenticated = () => {},
  onForbidden = () => {},
}: { fetchImpl?: Fetch; onUnauthenticated?: () => void; onForbidden?: () => void } = {}) {
  return async function api<T = unknown>(path: string, options: ApiOptions = {}): Promise<T> {
    const headers = new Headers(options.headers);
    let body: BodyInit | undefined;
    if (options.json !== undefined) {
      headers.set("content-type", "application/json");
      body = JSON.stringify(options.json);
    } else if (options.form) {
      body = options.form; // the browser sets the multipart boundary
    }
    let res: Response;
    try {
      res = await fetchImpl(path, {
        method: options.method ?? "GET",
        headers,
        body,
        credentials: "same-origin",
        signal: options.signal,
      });
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") throw e;
      throw new ApiError(0, "network");
    }
    options.onStatus?.(res.status);
    if (res.status === 204) return undefined as T;
    const type = res.headers.get("content-type") ?? "";
    const data: unknown = type.includes("json") ? await res.json() : undefined;
    if (res.ok) return data as T;
    const problem = (data ?? {}) as Record<string, unknown>;
    const code = typeof problem.code === "string" ? problem.code : `http_${res.status}`;
    if (res.status === 401 && code === "unauthenticated") onUnauthenticated();
    if (res.status === 403 && code === "forbidden") onForbidden();
    throw new ApiError(res.status, code, problem);
  };
}

export type Api = ReturnType<typeof createApi>;
