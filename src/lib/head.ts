/** Head tags for a public, indexable content page. */
export function publicHead(title: string, description: string) {
  const full = `${title} — EstateIQ`;
  return {
    meta: [
      { title: full },
      { name: "description", content: description },
      { property: "og:title", content: full },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}

/** Head tags for a signed-in page: titled, described and kept out of search results. */
export function appHead(title: string, description: string) {
  const full = `${title} — EstateIQ`;
  return {
    meta: [
      { title: full },
      { name: "description", content: description },
      { property: "og:title", content: full },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  };
}
