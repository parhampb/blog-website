import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { feedFilter } from "@sage/utils/postFilter";
import { getPostUrl } from "@sage/utils/getPostPaths";
import { getAllSeries } from "@sage/utils/getSeries";
import sageConfig from "@sage/config";
import { projects } from "../data/projects";
import { profile } from "../seo/data";
import { seriesDescription } from "../seo/page";

/**
 * /llms.txt (https://llmstxt.org): who writes the site, then every published
 * post (series first, in reading order, then standalone posts, newest first),
 * projects and pages.
 */
export const GET: APIRoute = async ({ site }) => {
  // The theme's RSS rule: no drafts, no posts scheduled for later.
  const posts = (await getCollection("posts"))
    .filter(feedFilter)
    .sort((a, b) => b.data.pubDatetime.getTime() - a.data.pubDatetime.getTime());

  const url = (path: string) => new URL(path, site).href;
  const day = (d: Date) => d.toISOString().slice(0, 10);
  const { title, description, author } = sageConfig.site;

  const postLine = ({ id, filePath, data }: (typeof posts)[number]) =>
    `- [${data.title}](${url(getPostUrl(id, filePath))}) (${day(data.pubDatetime)}): ${data.description}`;

  const series = getAllSeries(posts);
  const standalone = posts.filter(p => !p.data.series);

  const lines = [
    `# ${title}`,
    "",
    `> ${description}`,
    "",
    `${author} is ${profile.jobTitle} at ${profile.worksFor.name}. This blog collects long-form notes on designing systems that hold up at scale, growing engineers from junior to VP, and what agentic AI changes for both. Posts are first-person and licensed CC BY 4.0.`,
    "",
    ...series.flatMap(s => [
      `## Series: ${s.name}`,
      "",
      `${seriesDescription(s.slug, s.name, s.posts.length)} Index: ${url(`/series/${s.slug}/`)}`,
      "",
      ...s.posts.map(postLine),
      "",
    ]),
    "## Posts",
    "",
    ...(standalone.length
      ? standalone.map(postLine)
      : [posts.length ? "- Every post so far is part of a series above." : "- No posts yet."]),
    "",
    "## Projects",
    "",
    ...projects.map(
      p =>
        `- [${p.name}](${p.url}): ${p.summary}` +
        (p.writeup ? ` Write-up: [${p.writeup.label}](${url(p.writeup.url)}).` : "")
    ),
    "",
    "## Pages",
    "",
    `- [About](${url("/about/")}): ${author}'s background and what the blog covers.`,
    `- [Projects](${url("/projects/")}): what ${author} is building.`,
    "",
    "## Optional",
    "",
    `- [RSS feed with full post content](${url("/rss.xml")})`,
    `- [Sitemap](${url("/sitemap-index.xml")})`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
