import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { site } from "../src/data.mjs";
import {
  homePage,
  downloadPage,
  docsPage,
  roadmapPage,
  faqPage,
  privacyPage,
  termsPage,
  notFoundPage,
} from "../src/pages.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");

const pages = {
  "index.html": homePage(),
  "download.html": downloadPage(),
  "docs.html": docsPage(),
  "roadmap.html": roadmapPage(),
  "faq.html": faqPage(),
  "privacy.html": privacyPage(),
  "terms.html": termsPage(),
  "404.html": notFoundPage(),
};

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

for (const [file, html] of Object.entries(pages)) {
  writeFileSync(join(dist, file), html, "utf8");
}

cpSync(join(root, "assets"), join(dist, "assets"), { recursive: true });
writeFileSync(join(dist, ".nojekyll"), "", "utf8");

writeFileSync(
  join(dist, "robots.txt"),
  `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`,
  "utf8",
);

const priorities = {
  "index.html": "1.0",
  "download.html": "0.9",
  "docs.html": "0.8",
  "roadmap.html": "0.6",
  "faq.html": "0.6",
  "privacy.html": "0.2",
  "terms.html": "0.2",
};
const today = new Date().toISOString().slice(0, 10);
const urls = Object.keys(priorities)
  .map(
    (file) => `  <url>
    <loc>${site.url}/${file}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${priorities[file]}</priority>
  </url>`,
  )
  .join("\n");
writeFileSync(
  join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`,
  "utf8",
);

const assets = readdirSync(join(dist, "assets")).sort().join(", ");
console.log(`Built ${Object.keys(pages).length} pages into dist/ (assets: ${assets})`);
