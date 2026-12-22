// Text handling shared by the topic screen, exact matches and the evals.

/** Lower case, no accents, every run of punctuation becomes one space: "What’s Thanh Việt?" → "what s thanh viet". */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** A phrase from content as a whole-word pattern; a trailing * matches any ending ("politic*"). */
export function phrasePattern(phrase: string): RegExp {
  const open = phrase.trim().endsWith('*');
  const words = normalize(phrase); // letters, digits and spaces only, so nothing needs escaping
  return new RegExp(`(?:^| )${words}${open ? '' : '(?: |$)'}`);
}
