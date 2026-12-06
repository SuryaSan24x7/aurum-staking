interface SeoPage {
  path: string;
  title: string;
  description: string;
}

export function pageSeo({ path, title, description }: SeoPage) {
  const siteUrl = import.meta.env["VITE_SITE_URL"]?.replace(/\/+$/, "");
  const canonicalUrl = siteUrl
    ? new URL(path.replace(/^\/+/, ""), `${siteUrl}/`).toString()
    : undefined;

  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "index,follow" },
      { property: "og:site_name", content: "Aurum Stake" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      ...(canonicalUrl ? [{ property: "og:url", content: canonicalUrl }] : []),
    ],
    links: canonicalUrl ? [{ rel: "canonical", href: canonicalUrl }] : [],
  };
}
