import type { AssetDetail } from "./AssetDetails.tsx";
import type { FormValues } from "./assetForm.ts";

/**
 * B-50 / NFR-09: the session can end while an asset form is open. Its input is kept in memory during
 * the sign-in and given back once, only to the same user. Nothing is written to the browser's storage.
 */
export type Draft = {
  userId: string;
  asset?: AssetDetail;
  /** With the point; BRL-20: the same key, so a retry cannot register the asset twice. */
  values: FormValues;
  idempotencyKey: string;
  sent: FormValues[];
};

let live: Draft | null = null;
let kept: Draft | null = null;

/** The form reports its state while it is open, and null when it closes. */
export const setLiveDraft = (draft: Draft | null) => void (live = draft);
/** The session ended: the open form is about to disappear. */
export const keepDraft = () => void (kept = live ?? kept);
export const draftFor = (userId: string | undefined) => (kept?.userId === userId ? kept : null);
export const dropDraft = () => void (kept = null);
