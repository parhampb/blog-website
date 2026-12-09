// Post cover images: src/assets/og-backgrounds/<post-slug>.<jpeg|jpg|png|webp>.
// When one exists, the post shows it as a header image (PostCover.astro) and
// its social card becomes the split layout (cards.ts). No frontmatter needed.
import type { ImageMetadata } from "astro";

const covers = import.meta.glob<{ default: ImageMetadata }>(
  "../assets/og-backgrounds/*.{jpeg,jpg,png,webp}",
  { eager: true }
);

/** The last segment of a post id, which is also its URL slug. */
export const postSlug = (id: string) => id.split("/").at(-1) ?? id;

/** The cover for a post, matched by slug, or undefined. */
export function getCover(postId: string) {
  const slug = postSlug(postId);
  const entry = Object.entries(covers).find(
    ([path]) => path.split("/").at(-1)?.replace(/\.\w+$/, "") === slug
  );
  return entry && { image: entry[1].default, path: entry[0] };
}
