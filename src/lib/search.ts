export interface SearchItem {
  text: string;
  title: string;
  url: string;
  desc: string;
  aliases?: string[];
}
export function normalizeTerms(input: string) {
  return input
    .normalize("NFKC")
    .toLowerCase()
    .replace(
      /¥\s*(\d+(?:\.\d+)?)\s*元?|(?<![\d.])(\d+(?:\.\d+)?)\s*元/g,
      (_, a, b) => " ¥" + Number(a || b) + " ",
    )
    .replace(/(\d+)\s*(gb|tb)/g, "$1$2")
    .trim()
    .replace(/\s+/g, " ");
}
export function buildSearch(items: SearchItem[]) {
  const entries = items.map((item) => ({
    item,
    body:
      " " +
      normalizeTerms(
        [item.text, item.title, item.desc, ...(item.aliases || [])].join(" "),
      ) +
      " ",
    title: normalizeTerms(item.title),
    aliases: (item.aliases || []).map(normalizeTerms),
    intro: " " + normalizeTerms(item.desc) + " ",
  }));
  return (input: string) => {
    const query = normalizeTerms(input);
    if (!query) return items;
    const words = query
      .split(" ")
      .map((word) => (/^¥\d/.test(word) ? " " + word + " " : word));
    const matches = entries.filter(({ body }) =>
      words.every((word) => body.includes(word)),
    );
    const score = (e: (typeof entries)[number]) =>
      (e.aliases.includes(query) || e.title === query ? 100 : 0) +
      words.reduce(
        (sum, w) =>
          sum + (e.title.includes(w) ? 10 : 0) + (e.intro.includes(w) ? 4 : 0),
        0,
      ) +
      (e.item.url.startsWith("/plans/") && e.intro.includes(" " + query + " ")
        ? 3
        : 0);
    return matches.sort((a, b) => score(b) - score(a)).map((e) => e.item);
  };
}
