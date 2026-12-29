/** Reads name and year out of a calendar entry such as "🎂 Geburtstag von Oma Inge (1954)". */
export function parseBirthday(title: string): { name: string; year?: number } {
  const year = /(?:^|[^\d])((?:19|20)\d{2})(?!\d)/.exec(title)?.[1];
  const name = title
    .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, " ")
    .replace(/[(*]*\s*(?:19|20)\d{2}(?!\d)\s*\)?/g, " ")
    .replace(/\d{1,3}\.\s*(?=geburtstag)/gi, " ")
    .replace(/(?:['’]s)?\s*(?:hat\s+)?\b(?:geburtstag|geb\.|birthday|b-?day)(?:\s+(?:von|of)\b)?/gi, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s:,–-]+|[\s:,–-]+$/g, "");
  return { name: name || title, year: year ? Number(year) : undefined };
}

const words = (name: string) => name.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** "Inge" and "Oma Inge" are the same person, "Oma Inge" and "Oma Rosa" are not. */
export function samePerson(a: string, b: string): boolean {
  const [short, long] = [words(a), words(b)].sort((x, y) => x.length - y.length);
  return short.length > 0 && short.every((w) => long.includes(w));
}
