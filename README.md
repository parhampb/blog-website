# parhambakhtiari.me

Personal site: portfolio plus a technical blog. Built with [Astro](https://astro.build) and the [AstroSage](https://github.com/chintak/astro-sage) theme (`astro-sage` on npm), and deployed as a fully static site to Cloudflare Workers static assets.

## Requirements

- Node 26 (current LTS). Run `nvm use` to pick it up from `.nvmrc`.
- pnpm 10. The version is pinned in `package.json` (`packageManager`), and pnpm switches to it automatically.

```bash
pnpm install
pnpm dev          # http://localhost:4321, drafts included
```

## Writing a post

Create `src/content/posts/<slug>.md`, or a folder `src/content/posts/<slug>/index.mdx` when the post has images or MDX components. The URL is `/posts/<slug>/`.

```yaml
---
title: "Building Sluice, part 1: ..."
description: "One line. Used in lists, RSS, link previews and llms.txt."
pubDatetime: 2026-12-01T09:00:00Z
modDatetime: 2026-12-03T09:00:00Z   # optional, shows "Updated"
tags: ["Sluice", "Architecture"]   # display case: "AI", "TypeScript" (URLs are lowercased)
series: "Building Sluice"           # optional, adds "Part N of M" navigation
draft: true                         # optional, never built
canonicalURL: "https://..."         # optional, only if the post started elsewhere
ogImage: "./cover.png"              # optional, otherwise one is generated (see "Cover images")
math: false                         # skip KaTeX CSS when there's no math
---
```

The theme defines the schema (`astro-sage/content`), which is why the field names differ from the original checklist: `pubDatetime`, `modDatetime` and `canonicalURL`. Every field and writing feature (callouts, footnotes, wiki-links, wide figures) is listed in [the theme's FEATURES.md](https://github.com/chintak/astro-sage/blob/main/FEATURES.md).

- **Tags**: write them as they should read on the page (`"AI"`, `"TypeScript"`). The URL slug is lowercased either way, so `"ai"` and `"AI"` are the same tag, but the label shown comes from whichever post the theme sees first; keep the casing consistent.
- **`modDatetime`**: set it when you meaningfully update a post. It becomes `dateModified` in the JSON-LD and `article:modified_time`, the freshness signal search and AI engines read.
- **Cover images**: drop an illustration at `src/assets/og-backgrounds/<slug>.webp` (16:9, ideally 2400px+ wide, compressed before committing so git history stays small). The post then shows it under the title, and its social card becomes the split layout: title on a cream panel, the right two-thirds of the image beside it, so keep the subject in the centre-right. No frontmatter needed; posts without one keep the text-only card.
- **Drafts**: `draft: true` shows the post under `pnpm dev` with a "Draft" badge. Builds leave it out completely: no page, no RSS entry, no sitemap entry, no llms.txt line.
- **Scheduled posts**: a future `pubDatetime` publishes on the first build after that time.
- **Files starting with `_`** are ignored. Use them for notes and templates.
- **Code**: fenced blocks use Expressive Code (Shiki, Gruvbox light and dark). Meta options include `title="file.ts"`, `{2-4}`, `ins={3}`, `del={5}` and `collapse={1-10}`.
- **Diagrams**: a ` ```mermaid ` block renders to inline SVG at build time, so readers download no Mermaid JS.

### Diagrams and `.sage-cache/`

Mermaid is rendered in headless Chrome (Playwright, using your installed Chrome or `pnpm exec playwright install chromium`), and the SVG is cached in `.sage-cache/diagrams/`. **Commit that folder.** Cloudflare's build machines have no browser, so they read the cache. With `SAGE_DIAGRAMS_STRICT=1` set there, a missing cache entry fails the build rather than shipping the raw source.

Before you push a post with a new or changed diagram, open it in `pnpm dev` (or run `pnpm build` if it's not a draft), then commit the new files in `.sage-cache/diagrams/`.

## Previewing

```bash
pnpm dev          # live reload, drafts visible
pnpm run preview  # production build served by wrangler, like Cloudflare does (http://localhost:8787)
pnpm run check    # type-check content and code (also part of `pnpm build`)
```

## Deploying

`pnpm run deploy` builds and runs `wrangler deploy`. Use `pnpm run deploy`, not `pnpm deploy`: `pnpm deploy` is a built-in pnpm command and won't run the script. The first time, run `pnpm exec wrangler login`.

### Cloudflare Workers Builds (push to deploy, PR previews)

1. In the Cloudflare dashboard, go to **Workers & Pages → Create → Import a repository** and pick this GitHub repo. Authorize the Cloudflare GitHub app for the `parhampb` account.
2. Build settings:
   - Build command: `pnpm run build`
   - Deploy command: `npx wrangler deploy`
   - Non-production branch deploy command: `npx wrangler versions upload`. This gives every PR a preview URL, posted on the PR.
   - Root directory: `/`
3. Build variables (**Settings → Build → Variables and secrets**):
   - `NODE_VERSION` = `26`. `.nvmrc` should be picked up too; this is a fallback.
   - `SAGE_DIAGRAMS_STRICT` = `1`
   - Optional: `PUBLIC_CF_WEB_ANALYTICS_TOKEN` and the four `PUBLIC_GISCUS_*` values (see `.env.example`).
4. The Worker name in the dashboard must match `name` in `wrangler.jsonc` (`parhambakhtiari-me`).

### Custom domain

The domain is registered at Porkbun, with its nameservers pointed at Cloudflare, so Cloudflare manages DNS. Both custom domains are attached through `routes` in `wrangler.jsonc`.

1. The zone must have no other `A`, `AAAA` or `CNAME` records for `parhambakhtiari.me` or `www` (for example Porkbun's parking records, which Cloudflare imports when you add the domain). Cloudflare refuses to attach a custom domain over them.
2. Deploy. Cloudflare creates the DNS records and the certificates. (Or use **Worker → Settings → Domains & Routes → Add → Custom domain**.)
3. `www` redirects to the apex with a Redirect Rule in the zone (**Rules → Redirect Rules**, template "Redirect from WWW to root": `www.parhambakhtiari.me/*` → `https://parhambakhtiari.me/${1}`, 301, preserve query string). Redirect Rules run before the Worker. Keep the `www` route: it provides the DNS record and certificate the redirect needs.
4. `workers_dev` is `false`, so the site isn't served twice (once on `*.workers.dev`). `preview_urls` stays on for PR previews.
5. Turn on **SSL/TLS → Edge Certificates → Always Use HTTPS** in the zone, so `http://` requests get a 301 to `https://`.

## Configuration

- `sage.config.ts`: site title, description, author, socials, home intro, comments.
- `src/content/pages/about.md`: the About page.
- `src/pages/projects.astro`: the Projects page. Edit the `projects` array.
- `.env` (copy `.env.example`): analytics token and giscus IDs. All optional.

### Comments (giscus)

Comments stay off until all four `PUBLIC_GISCUS_*` values are set. Posts map to discussions by pathname, and the widget loads only when a reader scrolls near it. One-time GitHub setup:

1. The repo that holds the discussions must be **public**. It can be this repo or a separate `blog-comments` repo.
2. **Settings → General → Features → Discussions**: enable it, and create a category (e.g. "Comments", type *Announcement*, so only giscus creates threads).
3. Install the giscus app on that repo: https://github.com/apps/giscus
4. Go to https://giscus.app, enter the repo, choose "Discussion title contains page pathname" and your category, and copy `data-repo`, `data-repo-id`, `data-category` and `data-category-id` into the four env vars.

### Analytics

Set `PUBLIC_CF_WEB_ANALYTICS_TOKEN` to the site token from **Cloudflare → Analytics & Logs → Web Analytics → Add a site** (choose manual setup to see the token). The beacon is added only to production builds, never under `pnpm dev`.

## What's customized vs. the theme

- `patches/astro-sage@0.2.1.patch` (applied by pnpm). Kept small: the logic lives in the site, under `src/`, and the patch only hooks it in.
  - `Layout.astro` calls `src/seo/page.ts` (imported as `@site/seo/page`; the alias is in `astro.config.ts`) for every page's meta description fallback, `noindex`, `article:*` meta and JSON-LD. `PostLayout.astro` no longer emits its own `BlogPosting`.
  - The series page shows the hand-written series description as its intro.
  - The home and about pages show the profile photo (`src/components/Avatar.astro`), and posts show their cover image (`src/components/PostCover.astro`).
  - Social cards come from `src/og/cards.ts`: `/og.png` (home and the default) and `/posts/<slug>/index.png` are theme routes pointed at it, and the theme's renderer gained avatar and split (cover image) layouts. `/about/og.png` is a site route (`src/pages/about/og.png.ts`), set as the about page's `ogImage`.
  - Adds a Projects nav link, and skips building `/archives/` while archives are off (the theme's version is a soft 404).
  - After `pnpm update astro-sage`, re-create it with `pnpm patch astro-sage` (or drop the parts the theme gains options for).
- `src/pages/llms.txt.ts`: `/llms.txt`: who writes the site, then series (in reading order, with their descriptions), standalone posts with dates, projects and pages.
- `src/data/projects.ts`: the project list, shared by the Projects page, its JSON-LD and llms.txt.
- `src/integrations/cloudflare-web-analytics.ts`: the analytics beacon.
- `public/_redirects`: `/archives` → `/posts/` (301).
- Post-build scripts (run by `pnpm build`, after Pagefind):
  - `scripts/sitemap-drop-noindex.mjs` removes every page with `noindex` from the sitemap.
  - `scripts/trailing-slash-redirects.mjs` appends a 301 from every page without its trailing slash (`/about` → `/about/`) to `dist/_redirects`; without it, Workers static assets answer with a 307.

Everything else comes from the theme: Open Graph and Twitter meta, the sitemap, full-content RSS at `/rss.xml` (dev.to and Hashnode can import from it), `robots.txt`, OG images per post, search, tags and series.

## SEO and structured data

Copy and facts live in `src/seo/data.ts`; `src/seo/page.ts` turns them into tags per page. Edit the data file, not the logic.

- **Person** (`profile` in `data.ts`): job title, employer, university, topics (`knowsAbout`), photo (`src/assets/profile.jpeg`, the same file as the avatar on `/` and `/about/`; replace it to change both) and `sameAs` (the `socials` in `sage.config.ts`). Declared in full on `/` and `/about/`; every other page refers to it by `@id` (`https://parhambakhtiari.me/#person`), so all pages tie back to one person.
- **Per page**:
  | Page | JSON-LD |
  |---|---|
  | `/` | `WebSite`, `Person` |
  | `/about/` | `ProfilePage` (main entity: the Person), `Person`, `WebSite`, breadcrumbs |
  | Posts | `BlogPosting` (bare title as headline, `dateModified`, keywords from tags, series via `isPartOf` and `position`), breadcrumbs (Home › Series › Post, or Home › Posts › Post) |
  | `/posts/` | `CollectionPage` with a `Blog` listing every post |
  | `/series/`, `/series/<name>/` | `CollectionPage` + `ItemList` in reading order; the series as a `CreativeWorkSeries` |
  | `/tags/`, `/tags/<tag>/` | `CollectionPage` + `ItemList` |
  | `/projects/` | `CollectionPage` + `ItemList` of `SoftwareSourceCode` (repo, language, license) |
- **Descriptions**: list pages get theirs from `descriptions` and `seriesDescriptions` in `data.ts`. A new series without an entry gets a generated line; add one (under ~155 characters), since it's also the series page's intro.
- **`noindex`**: `/search/`, the 404 page, and tag pages with fewer than `tagIndexMinPosts` (2) posts. They come off the sitemap automatically and go back on once a tag has enough posts.
- **Checking**: paste a built page into https://validator.schema.org or Google's Rich Results Test.

### Planned: link posts to what they're about (3C)

Not built yet; worth doing once Building Sluice has a few parts or a second project shows up.

1. Give each project in `src/data/projects.ts` a stable key (`id: "sluice"`) and emit its `SoftwareSourceCode` on `/projects/` with an `@id` (`https://parhambakhtiari.me/projects/#sluice`).
2. Add an optional `about` frontmatter field on posts (`about: ["sluice"]`, keys from the projects list). The theme's schema rejects unknown fields, so either extend it via the patch (`astro-sage/content`) or derive it: posts in the "Building Sluice" series are about Sluice, via a `series → project` map in `src/seo/data.ts` (no frontmatter change needed).
3. In `src/seo/page.ts`, set `BlogPosting.about` to `{ "@id": ".../projects/#sluice" }` (plus `name` and `codeRepository`, since crawlers don't follow `@id` across pages), and add `mentions` for other well-known things a post covers, using Wikipedia or Wikidata URLs in `sameAs` (Kotlin, Kafka, event sourcing).
4. Reverse link: each project's `subjectOf` lists the posts about it, not just the series page.
5. `llms.txt`: under each project, list the posts about it.

## Cross-posting

Publish here first. On dev.to, Hashnode or Medium, set the canonical URL to `https://parhambakhtiari.me/posts/<slug>/`. dev.to and Hashnode can import from `/rss.xml` and set it for you.

## License

Content is licensed under [CC BY 4.0](LICENSE).
