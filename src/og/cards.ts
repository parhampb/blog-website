// Social cards (1200×630 PNG), drawn by the theme's renderer (patched to take
// an avatar or a cover image). Routes: /og.png (home and the site default),
// /about/og.png, and /posts/<slug>/index.png.
import { resolve } from "node:path";
import type { CollectionEntry } from "astro:content";
import sharp from "sharp";
import { renderOgImage } from "@sage/utils/ogImage";
import sageConfig from "@sage/config";
import { getCover } from "./covers";
import { profile } from "../seo/data";

const { site } = sageConfig;
const host = new URL(site.url).hostname;

// Build runs from the project root; src/ paths resolve from there.
const fromSrc = (path: string) => resolve(process.cwd(), "src/og", path);

async function dataUrl(input: string, width: number, height: number) {
  const jpeg = await sharp(input)
    .resize(width, height, { fit: "cover", position: "centre" })
    .jpeg({ quality: 85 })
    .toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
}

// 2x the largest displayed size (320px), so the photo stays sharp.
const avatar = () => dataUrl(fromSrc("../assets/profile.jpeg"), 640, 640);

/** Home, and every page without a card of its own. */
export async function siteCard() {
  return renderOgImage({
    title: site.title,
    subtitle: site.description,
    footer: host,
    avatar: { src: await avatar(), side: "right", size: 280 },
  });
}

export async function aboutCard() {
  return renderOgImage({
    eyebrow: "About",
    title: site.author,
    subtitle: `${profile.jobTitle} at ${profile.worksFor.name}. Systems, engineering leadership and agentic AI.`,
    footer: `${host}/about`,
    avatar: { src: await avatar(), side: "left", size: 320 },
  });
}

/**
 * Posts with a cover (src/assets/og-backgrounds/<slug>.*) get the split
 * layout: text on the left, the cover's right-hand part (where the subject
 * is) on the right. Others keep the plain text card.
 */
export async function postCard(post: CollectionEntry<"posts">) {
  const { data } = post;
  const cover = getCover(post.id);
  const part = data.series ? await seriesPart(post) : undefined;
  const eyebrow = data.series
    ? `${data.series}${part ? ` · Part ${part}` : ""}`
    : site.title;

  if (!cover) {
    return renderOgImage({
      eyebrow,
      title: data.title,
      footer: `${data.author} · ${host}`,
    });
  }

  const file = fromSrc(cover.path);
  const { width = 0, height = 0 } = await sharp(file).metadata();
  // Keep the right ~68% at full height: drops the empty left sky, keeps the
  // subject and the scene. Then fit the 660×614 panel.
  const left = Math.round(width * 0.32);
  const panel = await sharp(file)
    .extract({ left, top: 0, width: width - left, height })
    .resize(660, 614, { fit: "cover", position: "centre" })
    .jpeg({ quality: 85 })
    .toBuffer();

  return renderOgImage({
    eyebrow,
    title: data.title,
    footer: host,
    image: `data:image/jpeg;base64,${panel.toString("base64")}`,
  });
}

/** 1-based position of a post in its series (reading order). */
async function seriesPart(post: CollectionEntry<"posts">) {
  const { getCollection } = await import("astro:content");
  const { postFilter } = await import("@sage/utils/postFilter");
  const { getSeriesPosts } = await import("@sage/utils/getSeries");
  const posts = getSeriesPosts(
    (await getCollection("posts")).filter(postFilter),
    post.data.series!
  );
  const i = posts.findIndex(p => p.id === post.id);
  return i >= 0 ? i + 1 : undefined;
}
