// Plain 301 map from the Fripse hostnames to Found For AI.
// Query strings are dropped except for utm_ parameters.
// /sitemap.xml and /robots.txt stay on fripseai.com until cutover is verified.

export const CANONICAL_HOST = "fripseai.com";
export const CATCH_ALL = "https://foundforai.com/";

// Keys are paths without a trailing slash. "/" is the only exception.
// /it uses Option A: https://foundforai.com/contact.
export const PATH_REDIRECTS: Readonly<Record<string, string>> = {
  "/": "https://foundforai.com/",
  "/assessment": "https://foundforai.com/live-build",
  "/book": "https://foundforai.com/live-build",
  "/quiz": "https://foundforai.com/agentic-web-assessment",
  "/proof": "https://foundforai.com/case-studies/salt-lake-orthodontist",
  "/about": "https://foundforai.com/about",
  "/it": "https://foundforai.com/contact",
  "/pricing": "https://foundforai.com/services",
  "/services": "https://foundforai.com/services",
  "/blog": "https://foundforai.com/blog",
  "/blog/how-to-prepare-website-age-ai-search":
    "https://foundforai.com/blog/how-to-make-website-ai-discoverable",
  "/blog/what-is-geo-generative-engine-optimization-business-needs":
    "https://foundforai.com/aeo",
  "/blog/seo-changing-fast-website-ai-schema-markup-optimization":
    "https://foundforai.com/what-is-ai-seo",
  "/blog/perplexity-780m-query-surge-small-business-ai-strategy":
    "https://foundforai.com/blog/mental-model-shift-ai-search",
  "/blog/time-is-money-ai-buys-you-both": "https://foundforai.com/services",
  "/blog/can-i-use-ai-for-my-business": "https://foundforai.com/live-build",
  "/blog/internal-company-ai-assistant-handbook-cloudflare-ai-search":
    "https://foundforai.com/blog",
  "/blog/meta-ai-power-play-human-created-advertising-way-out":
    "https://foundforai.com/blog",
  "/blog/ai-gets-heart-emotional-intelligence-next-frontier-language-models":
    "https://foundforai.com/blog",
};

export type RequestTarget =
  | { type: "redirect"; location: string }
  | { type: "asset"; noindex: boolean };

export function isPassthroughPath(pathname: string): boolean {
  return pathname === "/sitemap.xml" || pathname === "/robots.txt";
}

export function normalizePath(pathname: string): string {
  let path = pathname || "/";
  try {
    path = decodeURIComponent(path);
  } catch {
    // Keep the raw pathname when percent-encoding is invalid.
  }
  path = path.toLowerCase();
  if (path.endsWith("/index.html")) {
    path = path.slice(0, -"/index.html".length) || "/";
  }
  if (path.length > 1 && path.endsWith("/")) {
    path = path.slice(0, -1);
  }
  return path || "/";
}

export function utmQuery(params: URLSearchParams): string {
  const kept = new URLSearchParams();
  for (const [key, value] of params) {
    if (key.toLowerCase().startsWith("utm_")) {
      kept.append(key, value);
    }
  }
  return kept.toString();
}

export function redirectLocation(url: URL): string {
  const target = PATH_REDIRECTS[normalizePath(url.pathname)] ?? CATCH_ALL;
  const query = utmQuery(url.searchParams);
  return query ? `${target}?${query}` : target;
}

// Sitemap and robots stay on fripseai.com. Every other path on every host
// this Worker receives, including www and fripse.com, 301s straight to Found.
export function requestTarget(url: URL): RequestTarget {
  if (isPassthroughPath(url.pathname)) {
    if (url.hostname !== CANONICAL_HOST && !url.hostname.endsWith(".workers.dev")) {
      const next = new URL(url.href);
      next.hostname = CANONICAL_HOST;
      return { type: "redirect", location: next.toString() };
    }
    return { type: "asset", noindex: url.hostname !== CANONICAL_HOST };
  }
  return { type: "redirect", location: redirectLocation(url) };
}
