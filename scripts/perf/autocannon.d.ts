// autocannon publishes no types; only the parts run.ts uses.
declare module "autocannon" {
  type Result = { errors: number; non2xx: number };
  type Instance = PromiseLike<Result> & {
    on(
      event: "response",
      fn: (client: unknown, status: number, bytes: number, ms: number) => void,
    ): void;
  };
  export default function autocannon(options: {
    url: string;
    connections: number;
    duration: number;
    headers: Record<string, string>;
  }): Instance;
}
