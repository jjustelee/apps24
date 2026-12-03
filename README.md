# apps24

Multilingual utility platform rebuilt for Vercel + Cloudflare DNS.

## Stack

- Next.js App Router
- TypeScript
- Vercel hosting
- Cloudflare DNS only

## Commands

```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm run build
```

## Project rules

- Keep routes path-based.
- Add tools through the registry.
- Reuse the shared tool shell.
- Keep locale and SEO metadata in sync.
- Prefer small, surgical changes.

## Search Page Publishing Standard

Apply this checklist to every indexable URL and each published locale.

- **Purpose and language.** Give each page one clear task. Write the title, visible H1, and unique description in the page language. Use the words visitors would use for the task. Describe supported inputs, outputs, and limits accurately. Keep one main H1 and nest H2 and H3 in order.
- **First screen.** Identify the task and show where to start. A tool opens with its usable controls and the information needed to use them. A hub helps visitors pick a tool. A guide names the problem it answers. About, contact, and legal pages get directly to the information visitors need.
- **Useful content.** For tools, include steps and a verifiable example. For guides, show the input, result, interpretation, limits, and a descriptive link to the working tool. For hubs, explain when to choose each tool. Cite firsthand evidence or primary references where they clarify a claim. Review each translation for accuracy. Do not pad pages to meet a word count or create duplicate pages for keyword variants.
- **Discovery.** Link to each indexable page from another page with descriptive anchor text. Keep sitemap URLs, canonical URLs, share metadata, and reciprocal language links consistent. Keep equivalent presets on the canonical tool page.
- **Review.** Read changed content and try the described workflow on mobile and desktop. Run the checks below against a production build before shipping. The crawl checks the rendered page structure and metadata. It cannot judge copy accuracy or predict search rankings.

```bash
npm run check
npm test
npm run build
npm run start
# In a second terminal:
node scripts/verify-search-pages.mjs http://127.0.0.1:3000
node --import ./tests/register-typescript.mjs scripts/verify-site.mjs http://127.0.0.1:3000
```

After release, rerun the crawl against the live site. Use Search Console to inspect updated URLs and compare impressions, clicks, CTR, and average position by page, query, and country with the previous 28-day period.

[Google Search Central: helpful content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content), [title links](https://developers.google.com/search/docs/appearance/title-link), and [crawlable links](https://developers.google.com/search/docs/crawling-indexing/links-crawlable).

