import { writeFileSync } from "node:fs";
import { calculators, categories } from "../src/data/calculators.js";
import { blogCategories, getPublishedPosts } from "../src/data/blogs.js";

const siteUrl = (process.env.VITE_SITE_URL || "https://www.calciocalc.com").replace(/\/+$/, "");

const xmlEscape = (value) => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&apos;");

// Sitemaps should only claim a last modification date when the content data has
// an exact date. A month-only value is not converted into an invented day.
const exactDate = (value) => {
  const match = /^(\d{4}-\d{2}-\d{2})$/.exec(String(value || "").trim());
  if (!match) return null;
  const date = new Date(`${match[1]}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== match[1] ? null : match[1];
};

const STATIC_ROUTES = [
  "/",
  "/blog",
  "/about",
  "/contact",
  "/privacy-policy",
  "/terms",
  "/cookie-policy",
  "/disclaimer",
  "/editorial-policy"
];

const routes = STATIC_ROUTES.map((path) => ({ path }));

for (const category of categories) {
  routes.push({ path: `/calculators/${category.id}` });
}

for (const calculator of calculators) {
  routes.push({
    path: `/calculator/${calculator.slug}`,
    lastmod: exactDate(calculator.lastUpdated)
  });
}

for (const blogCategory of blogCategories) {
  routes.push({ path: `/blog/category/${blogCategory.id}` });
}

for (const post of getPublishedPosts()) {
  routes.push({
    path: `/blog/${post.slug}`,
    lastmod: exactDate(post.updatedDate) || exactDate(post.publishedDate) || exactDate(post.date)
  });
}

const seen = new Set();
const unique = routes.filter((route) => {
  if (seen.has(route.path)) return false;
  seen.add(route.path);
  return true;
});

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${unique.map((route) => `  <url><loc>${xmlEscape(`${siteUrl}${route.path}`)}</loc>${route.lastmod ? `<lastmod>${route.lastmod}</lastmod>` : ""}</url>`).join("\n")}
</urlset>
`;

writeFileSync("dist/sitemap.xml", xml);

const withLastmod = unique.filter((route) => route.lastmod).length;
console.log(`Sitemap written (base: ${siteUrl}): ${unique.length} canonical URLs; ${withLastmod} with exact lastmod dates.`);

