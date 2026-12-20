/** BRL-24. Only use for search text and the asset's name_search copy. */
export function normalizeArabic(text: string): string {
  return text
    .normalize("NFC")
    .replace(/[\u064b-\u065f\u0670]/gu, "")
    .replace(/\u0640/gu, "")
    .replace(/[أإآٱ]/gu, "ا")
    .replace(/ى/gu, "ي")
    .replace(/ة(?![\p{L}\p{M}\p{N}_])/gu, "ه")
    .replace(/\p{Script=Latin}/gu, (letter) => letter.toLowerCase())
    .trim()
    .replace(/\s+/gu, " ");
}
