import assert from "node:assert/strict";
import { PATH_REDIRECTS, requestTarget } from "../redirects.ts";

const HOSTS = [
  "https://fripseai.com",
  "https://www.fripseai.com",
  "https://fripse.com",
  "https://www.fripse.com",
];

function targetOf(raw: string): { type: string; location?: string; noindex?: boolean } {
  return requestTarget(new URL(raw));
}

for (const [path, destination] of Object.entries(PATH_REDIRECTS)) {
  const slash = path === "/" ? "/" : `${path}/`;
  for (const host of HOSTS) {
    for (const variant of [path, slash, `${path}/index.html`]) {
      const result = targetOf(`${host}${variant}`);
      assert.equal(result.type, "redirect", variant);
      assert.equal(result.location, destination, `${host}${variant}`);
    }
    const cased = path === "/" ? "/" : path.replace("/blog/", "/Blog/");
    if (cased !== path) {
      const result = targetOf(`${host}${cased}/`);
      assert.equal(result.location, destination, cased);
    }
  }
}

for (const host of HOSTS) {
  assert.equal(targetOf(`${host}/no-such-page`).location, "https://foundforai.com/");
  assert.equal(targetOf(`${host}/booking/`).location, "https://foundforai.com/");
  assert.equal(targetOf(`${host}/api/lead`).location, "https://foundforai.com/");
  assert.equal(
    targetOf(`${host}/about/?foo=1&gclid=abc`).location,
    "https://foundforai.com/about",
  );
  assert.equal(
    targetOf(`${host}/?utm_source=newsletter&foo=1&utm_medium=email`).location,
    "https://foundforai.com/?utm_source=newsletter&utm_medium=email",
  );
  assert.equal(
    targetOf(`${host}/quiz/?UTM_CAMPAIGN=spring&ref=ad`).location,
    "https://foundforai.com/agentic-web-assessment?UTM_CAMPAIGN=spring",
  );
  assert.equal(targetOf(`${host}/it/`).location, "https://foundforai.com/contact");
  assert.equal(targetOf(`${host}/assessment/`).location, "https://foundforai.com/live-build");
  assert.equal(targetOf(`${host}/book/`).location, "https://foundforai.com/live-build");
  assert.equal(
    targetOf(`${host}/blog/can-i-use-ai-for-my-business/`).location,
    "https://foundforai.com/live-build",
  );
}

assert.equal(targetOf("https://fripseai.com/sitemap.xml").type, "asset");
assert.equal(targetOf("https://fripseai.com/robots.txt").type, "asset");
assert.equal(targetOf("https://fripseai.com/sitemap.xml").noindex, false);
assert.equal(targetOf("https://fripse.example.workers.dev/robots.txt").type, "asset");
assert.equal(targetOf("https://fripse.example.workers.dev/robots.txt").noindex, true);

for (const host of ["https://www.fripseai.com", "https://fripse.com", "https://www.fripse.com"]) {
  assert.equal(
    targetOf(`${host}/sitemap.xml?utm_source=keep&foo=drop`).location,
    "https://fripseai.com/sitemap.xml?utm_source=keep&foo=drop",
  );
  assert.equal(
    targetOf(`${host}/robots.txt`).location,
    "https://fripseai.com/robots.txt",
  );
}

assert.equal(targetOf("https://fripseai.com/sitemap.xml/").location, "https://foundforai.com/");
assert.equal(
  targetOf("https://www.fripse.com/about/?utm_source=one").location,
  "https://foundforai.com/about?utm_source=one",
);

console.log(`redirect map ok (${Object.keys(PATH_REDIRECTS).length} paths, ${HOSTS.length} hosts)`);
