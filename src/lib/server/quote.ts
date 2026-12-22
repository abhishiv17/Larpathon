const flatten = (s: string) =>
  s
    .normalize("NFKC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/** True only if the notes really contain the quote, ignoring spacing, case and curly quotes. */
export function quoteIsReal(quote: string, notes: string): boolean {
  const q = flatten(quote);
  return q.length >= 15 && flatten(notes).includes(q);
}
