// Type-only import: this file is also imported by content.config.ts, and a
// runtime import of the theme would pull its build tooling into the bundle.
import type { SageConfig } from "astro-sage";

// Astro doesn't load .env into process.env for config files. Values set in the
// shell or in Cloudflare Workers Builds (build variables) come through as-is.
try {
  process.loadEnvFile(".env");
} catch {
  // No .env file: fine, everything below is optional.
}

const env = (name: string) => process.env[name]?.trim() || undefined;

/**
 * giscus comments (GitHub Discussions). Off until all four values are set.
 * Get them from https://giscus.app after setting up the repo (see README).
 */
function giscus(): SageConfig["comments"] {
  const repo = env("PUBLIC_GISCUS_REPO");
  const repoId = env("PUBLIC_GISCUS_REPO_ID");
  const category = env("PUBLIC_GISCUS_CATEGORY");
  const categoryId = env("PUBLIC_GISCUS_CATEGORY_ID");
  if (!repo || !repoId || !category || !categoryId) return { provider: false };
  return {
    provider: "giscus",
    repo,
    repoId,
    category,
    categoryId,
    mapping: "pathname",
  };
}

const config: SageConfig = {
  site: {
    url: "https://parhambakhtiari.me/",
    title: "Parham Bakhtiari",
    // One line: meta tags, RSS, llms.txt.
    description:
      "Notes from a VP of engineering on designing systems that hold up at scale, growing engineers from junior to VP, and what agentic AI changes for both.",
    author: "Parham Bakhtiari",
    // Author URL in JSON-LD. The about page is a safe default.
    profile: "https://parhambakhtiari.me/about/",
    lang: "en",
    // TODO: your IANA timezone, e.g. "America/Toronto". Affects displayed dates.
    timezone: "UTC",
  },
  home: {
    // TODO: a short intro paragraph for the home page (inline HTML allowed).
    intro: 'VP of engineering by day and a hungry associate engineer by night. I write about designing systems that hold up at scale, growing engineers from junior to VP, and what agentic AI actually changes for both. These are my notes as I learn. <a href="/about/">More about me</a>.',
  },
  comments: giscus(),
  posts: { perPage: 8, perIndex: 6 },
  features: {
    lightAndDarkMode: true,
    dynamicOgImage: true,
    showArchives: false,
    showBackButton: false,
    editPost: { enabled: false },
    search: "pagefind",
  },
  socials: [
    { name: "github", url: "https://github.com/parhampb" },
    { name: "linkedin", url: "https://www.linkedin.com/in/parham-bakhtiari" },
    { name: "x", url: "https://x.com/parhambhl" },
    // { name: "mail", url: "mailto:TODO" },
  ],
  // shareLinks: theme default (X, LinkedIn, Bluesky, Reddit, Hacker News, email).
};

export default config;
