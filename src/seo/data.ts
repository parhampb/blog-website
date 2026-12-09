// Hand-written SEO copy and facts. src/seo/page.ts turns these into meta
// descriptions and JSON-LD; edit here, not there.

import profilePhoto from "../assets/profile.jpeg";

/** Person facts for JSON-LD (home and about pages; author on posts). */
export const profile = {
  jobTitle: "VP of Engineering",
  description:
    "VP of Engineering at ARB Interactive. Writes about designing systems that hold up at scale, growing engineers from junior to VP, and what agentic AI changes for both.",
  worksFor: { name: "ARB Interactive", url: "https://www.arbinteractive.com/" },
  alumniOf: {
    name: "Curtin University",
    url: "https://www.curtin.edu.au/",
    sameAs: "https://en.wikipedia.org/wiki/Curtin_University",
    locality: "Perth",
    country: "AU",
  },
  knowsAbout: [
    "System design",
    "Distributed systems",
    "Event sourcing",
    "Customer data platforms",
    "Engineering leadership",
    "Engineering management",
    "Agentic AI",
    "TypeScript",
    "Kotlin",
    "AWS",
  ],
  /** Square, at least 112px (Google's minimum). Also the avatar on / and /about/. */
  image: profilePhoto,
};

/**
 * <title> (and og:title) overrides. The site title stays the bare name, since
 * it's also the header logo, the home heading and every other page's suffix.
 */
export const titles = {
  home: "Parham Bakhtiari – Systems, Engineering Leadership & AI",
  about: "About Parham Bakhtiari – VP of Engineering",
};

/** Meta descriptions for list pages (the theme's pages pass none). */
export const descriptions = {
  posts:
    "Every post by Parham Bakhtiari, newest first: designing systems that hold up at scale, growing engineers, and what agentic AI changes for both.",
  series:
    "Multi-part series by Parham Bakhtiari, meant to be read in order: longer builds and deep dives on systems, leadership and AI.",
  tags: "Browse Parham Bakhtiari's posts by topic: system design, engineering leadership, AI and more.",
  projects:
    "Open-source projects Parham Bakhtiari is building, with the blog series that follow them.",
};

/**
 * Per-series description, keyed by series slug (the URL segment). Used as the
 * meta description (keep it under ~155 characters) and as the intro
 * paragraph on the series page. Series
 * without one fall back to a generated line.
 */
export const seriesDescriptions: Record<string, string> = {
  "building-sluice":
    "Sluice, a self-hosted customer data and segmentation engine, rebuilt in TypeScript and in the open: from the Kotlin original to an AI software factory.",
};

/**
 * Tag pages with fewer published posts than this get `noindex` and leave the
 * sitemap: a tag with one post is a thin copy of that post's card.
 */
export const tagIndexMinPosts = 2;
