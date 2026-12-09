// Hand-written SEO facts. src/seo/page.ts turns these into JSON-LD; edit
// here, not there.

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
  /** In public/. Square, at least 112px (Google's minimum). */
  image: { path: "/profile.jpeg", width: 460, height: 460 },
};
