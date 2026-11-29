export const normalizeText = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/œ/gi, "oe")
    .replace(/[’‘]/g, "'")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** Recherche un fragment d'expression régulière comme mot entier dans un texte normalisé. */
export const hasWord = (normalized: string, fragment: string) =>
  new RegExp(`(^|[^a-z0-9])(?:${fragment})(?![a-z0-9])`).test(normalized);

export const hasAnyWord = (normalized: string, fragments: string[]) =>
  fragments.some((fragment) => hasWord(normalized, fragment));
