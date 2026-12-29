/**
 * Finds the entry whose keyword describes a German product name best.
 *
 * German compounds carry their meaning at the end ("Tomatensaft" is a juice,
 * "Milchreis" is rice pudding), so a keyword at the end of a word beats one
 * in the middle, and a longer keyword beats a shorter one.
 */
const fold = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

const cache = new WeakMap<object, string[][]>();

export function bestMatch<T extends { keywords: string[] }>(name: string, entries: T[]): T | null {
  const text = fold(name).replace(/\(.*?\)/g, " ").trim();
  if (!text) return null;
  const words = text.split(/[^a-z0-9ß]+/).filter(Boolean);

  let folded = cache.get(entries);
  if (!folded) {
    folded = entries.map((e) => e.keywords.map(fold));
    cache.set(entries, folded);
  }

  let best: T | null = null;
  let bestScore = 0;
  entries.forEach((entry, i) => {
    for (const kw of folded![i]) {
      const score = scoreKeyword(text, words, kw);
      if (score > bestScore) {
        bestScore = score;
        best = entry;
      }
    }
  });
  return best;
}

function scoreKeyword(text: string, words: string[], kw: string): number {
  if (!kw) return 0;
  if (text === kw) return 1000;
  if (words.includes(kw)) return 100 + kw.length;
  // Short keywords ("ei", "öl", "tee") only count as a word ending, otherwise
  // "Reis" becomes an egg and "Fanta" a laundry detergent.
  const endsWord = words.some((w) => w.endsWith(kw));
  if (kw.length <= 2) return 0;
  if (kw.length === 3) return endsWord ? 40 + kw.length : 0;
  if (endsWord || text.endsWith(kw)) return 40 + kw.length;
  if (text.includes(kw)) return 10 + kw.length;
  // Still typing: "Kartof" already means "Kartoffeln"
  if (text.length >= 4 && kw.startsWith(text)) return 5;
  return 0;
}
