// Turns the live app's movie data into one tidy shape. No page code, so tests can run it.
export const picture = (url, width) => { const file = /\/([\w-]+\.(?:jpg|png))$/i.exec(url ?? '')?.[1]; return file ? `https://image.tmdb.org/t/p/w${width}/${file}` : null; };

export function tidy(raw) {
  const score = Number(raw.vote_average ?? raw.votes);
  return { id: Number(raw.id), title: String(raw.title ?? 'Untitled'), about: String(raw.overview ?? '').trim(), year: /\b(?:19|20)\d{2}\b/.exec(raw.release_date ?? '')?.[0] ?? '', score: score > 0 ? score : null, poster: raw.image ?? '', wide: raw.backdrop ?? '' };
}

/** Remembers every movie seen, so a list that lacks a rating or wide picture can borrow it from another list */
export class Shelf {
  #all = new Map();
  add(list) {
    const seen = new Set();
    return list.map(tidy).filter((m) => m.id && !seen.has(m.id) && seen.add(m.id)).map((m) => {
      const old = this.#all.get(m.id);
      const one = old ? Object.assign(old, { score: m.score ?? old.score, wide: m.wide || old.wide, about: m.about || old.about, year: m.year || old.year, poster: m.poster || old.poster }) : m;
      this.#all.set(m.id, one);
      return one;
    });
  }
  get(id) { return this.#all.get(id); }
}
export const byRating = (list) => [...list].sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
/** "Dune." or "Search for Dune" becomes "Dune" */
export const spokenTitle = (text) => text.replace(/^\W*(?:(?:please )?(?:search(?: for)?|find(?: me)?|show(?: me)?|look (?:for|up)|play)\s+)/i, '').replace(/[.!?,\s]+$/, '').trim();
