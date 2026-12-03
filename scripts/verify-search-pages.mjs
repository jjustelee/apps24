// Run against a local production build or the deployed canonical site.
const base = process.argv[2] ?? "http://127.0.0.1:3000";
const sitemap = await fetch(`${base}/sitemap.xml`);
if (!sitemap.ok) throw new Error(`Sitemap returned HTTP ${sitemap.status}`);

const decode = (value = "") => value.replace(/&(?:amp|quot|apos|lt|gt|nbsp|#\d+|#x[0-9a-f]+);/gi, (entity) => {
  const named = { "&amp;": "&", "&quot;": '"', "&apos;": "'", "&lt;": "<", "&gt;": ">", "&nbsp;": " " };
  if (entity.startsWith("&#x")) return String.fromCodePoint(Number.parseInt(entity.slice(3, -1), 16));
  if (entity.startsWith("&#")) return String.fromCodePoint(Number(entity.slice(2, -1)));
  return named[entity] ?? entity;
});
const normalize = (value = "") => value.replace(/\s+/g, " ").trim();
const clean = (value = "") => normalize(decode(value.replace(/<[^>]*>/g, "")));
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "gi"))].map(([tag]) =>
  Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, key, value]) => [key.toLowerCase(), decode(value)])),
);
const entries = [...(await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => decode(url));
const urls = new Map(entries.map((url) => [new URL(url).pathname, url]));
if (!urls.size || urls.size !== entries.length) throw new Error("Empty or duplicate sitemap paths");

const paths = [...urls.keys()];
const pages = new Map();
const failures = [];
let index = 0;

await Promise.all(Array.from({ length: 5 }, async () => {
  while (index < paths.length) {
    const path = paths[index++];
    try {
      const response = await fetch(base + path, { redirect: "manual", signal: AbortSignal.timeout(20_000) });
      if (response.status !== 200) {
        failures.push({ path, issue: `HTTP ${response.status}` });
        continue;
      }
      const html = (await response.text()).replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
      const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? "";
      pages.set(path, {
        lang: tags(html, "html")[0]?.lang,
        title: clean(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]),
        metas: tags(html, "meta"),
        links: tags(html, "link"),
        anchors: tags(html, "a").map(({ href }) => href).filter(Boolean),
        headings: [...main.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map(([, level, title]) => ({ level: Number(level), title: clean(title) })),
        hasParagraphAfterH1: /<\/h1>[\s\S]*?<p\b[^>]*>([\s\S]*?)<\/p>/gi.test(main),
        robots: response.headers.get("x-robots-tag") ?? "",
      });
    } catch (error) {
      failures.push({ path, issue: error.message });
    }
  }
}));

const titles = new Map();
const descriptions = new Map();
const inbound = new Set();
for (const [path, page] of pages) {
  const fail = (issue) => failures.push({ path, issue });
  const url = urls.get(path);
  const locale = path.split("/")[1];
  const h1s = page.headings.filter(({ level }) => level === 1);
  const meta = (name, attribute = "name") => page.metas.filter((tag) => tag[attribute] === name).map((tag) => normalize(tag.content));
  const [description] = meta("description");
  const pageTitle = page.title.replace(/\s*\|\s*Apps24$/i, "");
  if (page.lang !== locale) fail(`HTML language ${page.lang} differs from ${locale}`);
  if (h1s.length !== 1 || !h1s[0]?.title || page.headings[0]?.level !== 1) fail("Expected one main H1 before other headings");
  if (!page.hasParagraphAfterH1) fail("No visible page copy after H1");
  if (!pageTitle || pageTitle !== h1s[0]?.title) fail(`Title and H1 differ: ${pageTitle} / ${h1s[0]?.title}`);
  for (const [offset, { level, title }] of page.headings.entries()) {
    if (!title || (offset > 0 && level > page.headings[offset - 1].level + 1)) fail(`Invalid H${level} order or empty heading: ${title}`);
  }
  if (meta("description").length !== 1 || !description) fail("Expected one nonempty meta description");
  for (const [value, seen, label] of [[page.title, titles, "title"], [description, descriptions, "description"]]) {
    if (!value) continue;
    const key = `${locale}:${value.toLowerCase()}`;
    if (seen.has(key)) fail(`Duplicate ${label} with ${seen.get(key)}`);
    seen.set(key, path);
  }
  if (page.links.filter(({ rel }) => rel === "canonical").map(({ href }) => href).join(" ") !== url) fail("Incorrect canonical");
  if (/\b(?:noindex|none)\b/i.test([page.robots, ...meta("robots"), ...meta("googlebot")].join(" "))) fail("Indexing blocked");
  if (meta("og:title", "property").join(" ") !== pageTitle || meta("og:description", "property").join(" ") !== description || meta("og:url", "property").join(" ") !== url) {
    fail("Open Graph does not describe this page");
  }

  const alternates = page.links.filter(({ rel, hreflang }) => rel === "alternate" && hreflang);
  if (!alternates.some(({ hreflang, href }) => hreflang === locale && href === url)) fail("Missing self hreflang");
  if (alternates.filter(({ hreflang }) => hreflang === "x-default").length !== 1) fail("Expected one x-default hreflang");
  for (const { hreflang, href } of alternates) {
    const target = new URL(href, url).pathname;
    if (urls.get(target) !== href || (hreflang !== "x-default" && hreflang !== pages.get(target)?.lang)) {
      fail(`Invalid hreflang ${hreflang}: ${href}`);
    } else if (!pages.get(target)?.links.some((link) => link.rel === "alternate" && link.hreflang === locale && link.href === url)) {
      fail(`Missing reciprocal hreflang on ${target}`);
    }
  }

  for (const href of page.anchors) {
    const target = new URL(href, url);
    if (target.origin === new URL(url).origin && urls.has(target.pathname) && target.pathname !== path) inbound.add(target.pathname);
  }
}
for (const path of paths) {
  if (!inbound.has(path)) failures.push({ path, issue: "No incoming HTML link from another sitemap page" });
}

const issueCounts = {};
for (const { issue } of failures) {
  const key = issue.split(/: | with | on /, 1)[0];
  issueCounts[key] = (issueCounts[key] ?? 0) + 1;
}
console.log(JSON.stringify({
  pages: paths.length,
  failedPages: new Set(failures.map(({ path }) => path)).size,
  failureCount: failures.length,
  issueCounts,
  failures: process.argv.includes("--verbose") ? failures : failures.slice(0, 12),
}, null, 2));
if (failures.length) process.exitCode = 1;
