/** Shared metadata shape; each content route owns its unique title and description. */
export function pageHead(title: string, description: string) {
  return { meta: [
    { title: `${title} — SmartLock` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} — SmartLock` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] };
}