// Removes every page marked <meta name="robots" content="noindex..."> from
// dist/sitemap-*.xml, so the sitemap never lists a page that asks not to be
// indexed (search, 404, tag pages under the post threshold in src/seo/data.ts).
// Runs after `astro build` (see package.json).
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dist = "dist";

const noindex = new Set();
function walk(dir) {
  for (const entry of readdirSync(join(dist, dir), { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) {
      if (!entry.name.startsWith("_")) walk(path);
    } else if (entry.name === "index.html") {
      const html = readFileSync(join(dist, path), "utf8");
      if (/<meta name="robots" content="noindex/.test(html))
        noindex.add(path.replace(/index\.html$/, ""));
    }
  }
}
walk("");

let removed = 0;
for (const file of readdirSync(dist)) {
  if (!/^sitemap-\d+\.xml$/.test(file)) continue;
  const xml = readFileSync(join(dist, file), "utf8");
  const out = xml.replace(/<url><loc>([^<]+)<\/loc>.*?<\/url>/g, (url, loc) => {
    if (!noindex.has(new URL(loc).pathname)) return url;
    removed += 1;
    return "";
  });
  writeFileSync(join(dist, file), out);
}
console.log(`sitemap-drop-noindex: removed ${removed} of ${noindex.size} noindex pages`);
