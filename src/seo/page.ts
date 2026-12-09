// Per-page SEO, chosen by URL path: meta description fallback, noindex,
// extra <meta> tags and one JSON-LD @graph. Called from the theme's
// Layout.astro (see the site patch in patches/), so every page goes through it.
//
// Entities that repeat across pages (the Person, the WebSite) get a stable
// @id, so crawlers can tie every page back to the same person and site.

import { type CollectionEntry, getCollection } from "astro:content";
import sageConfig from "@sage/config";
import { postFilter } from "@sage/utils/postFilter";
import { getPostUrl } from "@sage/utils/getPostPaths";
import { getAllSeries } from "@sage/utils/getSeries";
import { getUniqueTags } from "@sage/utils/getUniqueTags";
import { slugifyStr } from "@sage/utils/slugify";
import { projects } from "../data/projects";
import {
  descriptions,
  profile,
  seriesDescriptions,
  tagIndexMinPosts,
  titles,
} from "./data";

type Json = Record<string, unknown>;
type Post = CollectionEntry<"posts">;

export type PageSeo = {
  /** <title>, overriding the page's own (home, about). */
  title?: string;
  /** Meta description, when the page itself doesn't pass one. */
  description?: string;
  noindex: boolean;
  /** Extra Open Graph meta (article:*). */
  meta: { property: string; content: string }[];
  jsonLd?: Json;
};

const { site, socials } = sageConfig;
const abs = (path: string) => new URL(path, site.url).href;

const HOME = abs("/");
const PROFILE = site.profile ?? abs("/about/");
const PERSON_ID = abs("/#person");
const WEBSITE_ID = abs("/#website");

const personRef = {
  "@type": "Person",
  "@id": PERSON_ID,
  name: site.author,
  url: PROFILE,
};
const websiteRef = { "@id": WEBSITE_ID };

const person: Json = {
  ...personRef,
  image: {
    "@type": "ImageObject",
    url: abs(profile.image.src),
    width: profile.image.width,
    height: profile.image.height,
  },
  jobTitle: profile.jobTitle,
  description: profile.description,
  worksFor: {
    "@type": "Organization",
    name: profile.worksFor.name,
    url: profile.worksFor.url,
  },
  alumniOf: {
    "@type": "CollegeOrUniversity",
    name: profile.alumniOf.name,
    url: profile.alumniOf.url,
    sameAs: profile.alumniOf.sameAs,
    address: {
      "@type": "PostalAddress",
      addressLocality: profile.alumniOf.locality,
      addressCountry: profile.alumniOf.country,
    },
  },
  knowsAbout: profile.knowsAbout,
  sameAs: socials.map(s => s.url).filter(u => /^https?:/.test(u)),
};

const website: Json = {
  "@type": "WebSite",
  "@id": WEBSITE_ID,
  url: HOME,
  name: site.title,
  description: site.description,
  inLanguage: site.lang,
  author: { "@id": PERSON_ID },
  publisher: { "@id": PERSON_ID },
};

function breadcrumbs(...items: [name: string, url: string][]): Json {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [["Home", HOME] as const, ...items].map(
      ([name, item], i) => ({
        "@type": "ListItem",
        position: i + 1,
        name,
        item,
      })
    ),
  };
}

function collectionPage(url: string, name: string, extra: Json = {}): Json {
  return {
    "@type": "CollectionPage",
    "@id": `${url}#webpage`,
    url,
    name,
    isPartOf: websiteRef,
    inLanguage: site.lang,
    ...extra,
  };
}

function itemList(items: { url: string; name: string }[]): Json {
  return {
    "@type": "ItemList",
    numberOfItems: items.length,
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: item.url,
      name: item.name,
    })),
  };
}

const postUrl = (post: Post) => abs(getPostUrl(post.id, post.filePath));
const postItems = (posts: Post[]) =>
  posts.map(p => ({ url: postUrl(p), name: p.data.title }));
const seriesUrl = (slug: string) => abs(`/series/${slug}/`);

function seriesEntity(name: string, slug: string): Json {
  return {
    "@type": "CreativeWorkSeries",
    "@id": `${seriesUrl(slug)}#series`,
    name,
    url: seriesUrl(slug),
    author: { "@id": PERSON_ID },
    ...(seriesDescriptions[slug] && {
      description: seriesDescriptions[slug],
    }),
  };
}

/** Same rule as the theme's post page: frontmatter image, else generated. */
function postImage(post: Post): Json | undefined {
  const own = post.data.ogImage;
  const src = typeof own === "string" ? own : own?.src;
  if (src) return { "@type": "ImageObject", url: abs(src) };
  if (!sageConfig.features.dynamicOgImage) return undefined;
  return {
    "@type": "ImageObject",
    url: `${postUrl(post)}index.png`,
    width: 1200,
    height: 630,
  };
}

/** Prose words only: fenced code blocks don't count. */
function wordCount(body = "") {
  return body
    .replace(/^(```|~~~)[\s\S]*?^\1/gm, "")
    .split(/\s+/)
    .filter(Boolean).length;
}

function postSeo(post: Post, published: Post[]): PageSeo {
  const { title, description, pubDatetime, modDatetime, tags, series } =
    post.data;
  const url = postUrl(post);
  const seriesSlug = series && slugifyStr(series);
  const part = series
    ? getAllSeries(published)
        .find(s => s.name === series)
        ?.posts.findIndex(p => p.id === post.id)
    : undefined;
  const section = series ?? tags[0];

  const article: Json = {
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: title,
    description,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    datePublished: pubDatetime.toISOString(),
    dateModified: (modDatetime ?? pubDatetime).toISOString(),
    author: personRef,
    publisher: personRef,
    image: postImage(post),
    keywords: tags,
    ...(section && { articleSection: section }),
    inLanguage: site.lang,
    wordCount: wordCount(post.body),
    isPartOf: [
      websiteRef,
      ...(series && seriesSlug ? [seriesEntity(series, seriesSlug)] : []),
    ],
    ...(part !== undefined && part >= 0 && { position: part + 1 }),
  };

  const crumbs = breadcrumbs(
    series && seriesSlug
      ? [series, seriesUrl(seriesSlug)]
      : ["Posts", abs("/posts/")],
    [title, url]
  );

  return {
    noindex: false,
    meta: [
      { property: "article:author", content: PROFILE },
      ...(section ? [{ property: "article:section", content: section }] : []),
      ...tags.map(tag => ({ property: "article:tag", content: tag })),
    ],
    jsonLd: graph(article, crumbs),
  };
}

function graph(...nodes: Json[]): Json {
  return { "@context": "https://schema.org", "@graph": nodes };
}

const NONE: PageSeo = { noindex: false, meta: [] };

export async function getPageSeo(pathname: string): Promise<PageSeo> {
  const path = `/${pathname.replace(/^\/+|\/+$/g, "")}/`.replace("//", "/");
  const url = abs(path);

  if (path === "/search/" || path === "/404/") return { ...NONE, noindex: true };

  if (path === "/")
    return { ...NONE, title: titles.home, jsonLd: graph(website, person) };

  if (path === "/about/") {
    const page: Json = {
      "@type": "ProfilePage",
      "@id": `${url}#webpage`,
      url,
      name: `About ${site.author}`,
      isPartOf: websiteRef,
      inLanguage: site.lang,
      mainEntity: { "@id": PERSON_ID },
    };
    return {
      ...NONE,
      title: titles.about,
      jsonLd: graph(page, person, website, breadcrumbs(["About", url])),
    };
  }

  if (path === "/projects/") {
    const code = projects.map(p => ({
      "@type": "SoftwareSourceCode",
      name: p.name,
      description: p.summary,
      url: p.url,
      codeRepository: p.url,
      ...(p.language && { programmingLanguage: p.language }),
      ...(p.license && { license: p.license }),
      ...(p.status && { creativeWorkStatus: p.status }),
      ...(p.writeup && { subjectOf: { "@type": "WebPage", url: abs(p.writeup.url) } }),
      author: { "@id": PERSON_ID },
    }));
    const page = collectionPage(url, "Projects", {
      description: descriptions.projects,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: code.length,
        itemListElement: code.map((item, i) => ({
          "@type": "ListItem",
          position: i + 1,
          item,
        })),
      },
    });
    return { ...NONE, jsonLd: graph(page, breadcrumbs(["Projects", url])) };
  }

  const all = await getCollection("posts");
  const published = all.filter(postFilter);

  const post = published.find(p => postUrl(p) === url);
  if (post) return postSeo(post, published);

  // /posts/ and its pagination (/posts/2/).
  if (/^\/posts\/(\d+\/)?$/.test(path)) {
    const newest = [...published].sort(
      (a, b) => b.data.pubDatetime.valueOf() - a.data.pubDatetime.valueOf()
    );
    const blog: Json = {
      "@type": "Blog",
      "@id": abs("/posts/#blog"),
      name: site.title,
      url: abs("/posts/"),
      author: { "@id": PERSON_ID },
      blogPost: newest.map(p => ({
        "@type": "BlogPosting",
        "@id": `${postUrl(p)}#article`,
        headline: p.data.title,
        url: postUrl(p),
        datePublished: p.data.pubDatetime.toISOString(),
      })),
    };
    return {
      ...NONE,
      description: descriptions.posts,
      jsonLd: graph(
        collectionPage(url, "Posts", {
          description: descriptions.posts,
          mainEntity: blog,
        }),
        breadcrumbs(["Posts", abs("/posts/")])
      ),
    };
  }

  if (path === "/series/") {
    const series = getAllSeries(published);
    return {
      ...NONE,
      description: descriptions.series,
      jsonLd: graph(
        collectionPage(url, "Series", {
          description: descriptions.series,
          mainEntity: itemList(
            series.map(s => ({ url: seriesUrl(s.slug), name: s.name }))
          ),
        }),
        breadcrumbs(["Series", url])
      ),
    };
  }

  const seriesMatch = path.match(/^\/series\/([^/]+)\/$/);
  if (seriesMatch) {
    const series = getAllSeries(published).find(s => s.slug === seriesMatch[1]);
    if (!series) return NONE;
    const description = seriesDescription(series.slug, series.name, series.posts.length);
    return {
      ...NONE,
      description,
      jsonLd: graph(
        collectionPage(url, series.name, {
          description,
          about: seriesEntity(series.name, series.slug),
          mainEntity: itemList(postItems(series.posts)),
        }),
        breadcrumbs(["Series", abs("/series/")], [series.name, url])
      ),
    };
  }

  if (path === "/tags/") {
    const tags = getUniqueTags(all);
    return {
      ...NONE,
      description: descriptions.tags,
      jsonLd: graph(
        collectionPage(url, "Tags", {
          description: descriptions.tags,
          mainEntity: itemList(
            tags.map(t => ({ url: abs(`/tags/${t.tag}/`), name: t.tagName }))
          ),
        }),
        breadcrumbs(["Tags", url])
      ),
    };
  }

  // /tags/<tag>/ and its pagination (/tags/<tag>/2/).
  const tagMatch = path.match(/^\/tags\/([^/]+)\/(\d+\/)?$/);
  if (tagMatch) {
    const tag = getUniqueTags(all).find(t => t.tag === tagMatch[1]);
    if (!tag) return NONE;
    const tagUrl = abs(`/tags/${tag.tag}/`);
    const posts = published
      .filter(p => p.data.tags.some(t => slugifyStr(t) === tag.tag))
      .sort((a, b) => b.data.pubDatetime.valueOf() - a.data.pubDatetime.valueOf());
    const description = `Posts by ${site.author} about ${tag.tagName}, newest first.`;
    return {
      ...NONE,
      description,
      noindex: tag.count < tagIndexMinPosts,
      jsonLd: graph(
        collectionPage(url, `Posts tagged ${tag.tagName}`, {
          description,
          mainEntity: itemList(postItems(posts)),
        }),
        breadcrumbs(["Tags", abs("/tags/")], [tag.tagName, tagUrl])
      ),
    };
  }

  return NONE;
}

/** Hand-written series description, else a generated one. */
export function seriesDescription(slug: string, name: string, parts: number) {
  return (
    seriesDescriptions[slug] ??
    `${name}: a ${parts}-part series by ${site.author}, in reading order.`
  );
}
