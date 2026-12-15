import { mkdirSync, writeFileSync } from "node:fs";
import { calculators, categories } from "../src/data/calculators.js";
import { calcProse as aiProse } from "../src/data/calcProse/ai.js";
import { calcProse as startupProse } from "../src/data/calcProse/startup.js";
import { calcProse as marketingProse } from "../src/data/calcProse/marketing.js";
import { calcProse as financeProse } from "../src/data/calcProse/finance.js";
import { blogCategories, getPublishedPosts } from "../src/data/blogs.js";

const siteUrl = (process.env.VITE_SITE_URL || "https://www.calciocalc.com").replace(/\/+$/, "");

const categoryOrder = ["ai", "startup", "marketing", "finance", "ecommerce", "real-estate"];
const proseByCategory = {
  ai: aiProse,
  startup: startupProse,
  marketing: marketingProse,
  finance: financeProse,
  ecommerce: {},
  "real-estate": {}
};
const orderedCategories = categoryOrder
  .map((id) => categories.find((category) => category.id === id))
  .filter(Boolean);
const orderedCalculators = [...calculators].sort(
  (a, b) =>
    categoryOrder.indexOf(a.category) - categoryOrder.indexOf(b.category) ||
    a.title.localeCompare(b.title)
);
const publishedPosts = getPublishedPosts().sort(
  (a, b) => String(b.publishedDate || b.date).localeCompare(String(a.publishedDate || a.date))
);
const link = (name, url, description) =>
  description ? `- [${name}](${url}): ${description}` : `- [${name}](${url})`;
const bullet = (lines, value) => { if (value) lines.push(`  ${value}`); };

// Short entry point: explain what the site does and point crawlers to its
// strongest category, calculator, and guide pages without repeating the full catalog.
const summary = [
  "# CalcioCalc — Free calculators with visible formulas",
  "",
  "> CalcioCalc provides free, no-signup calculators for AI API costs, SaaS and startup metrics, marketing performance, finance, e-commerce, and real estate. Results are calculated in the browser. Each tool shows its formula, assumptions, and practical guidance.",
  "",
  "## Calculator categories",
  ""
];
for (const category of orderedCategories) {
  summary.push(link(category.title, `${siteUrl}/calculators/${category.id}`, category.description));
}
summary.push("", "## Popular calculators", "");
const keySlugs = [
  "openai-cost-calculator", "claude-cost-calculator", "gemini-cost-calculator", "ai-roi-calculator",
  "mrr-calculator", "cac-calculator", "roas-calculator", "emi-calculator"
];
for (const slug of keySlugs) {
  const calculator = calculators.find((item) => item.slug === slug);
  if (calculator) summary.push(link(calculator.title, `${siteUrl}/calculator/${calculator.slug}`, calculator.description));
}
summary.push(
  "",
  "## Guides and discovery files",
  "",
  link("Blog index", `${siteUrl}/blog`),
  link("Full calculator and guide index", `${siteUrl}/llms-full.txt`),
  link("Guide index with direct answers", `${siteUrl}/blog/llms.txt`),
  link("XML sitemap", `${siteUrl}/sitemap.xml`),
  "",
  "## Trust and methodology",
  "",
  link("About CalcioCalc", `${siteUrl}/about`),
  link("Editorial policy", `${siteUrl}/editorial-policy`),
  link("Contact", `${siteUrl}/contact`),
  link("Disclaimer", `${siteUrl}/disclaimer`)
);

// Full catalog: include formula and calculator-specific explanatory text so a
// reader can understand the tool before opening its interactive page.
const full = [
  "# CalcioCalc — Full calculator and guide index",
  "",
  "> CalcioCalc is a free calculator library for AI, startup, marketing, finance, e-commerce, and real estate decisions. Inputs are processed in the browser. Results are estimates; review each tool's formula, assumptions, references, and limitations before using results in a critical decision.",
  "",
  `Short index: ${siteUrl}/llms.txt`,
  `Guide answer index: ${siteUrl}/blog/llms.txt`,
  `XML sitemap: ${siteUrl}/sitemap.xml`,
  "",
  "## Calculator categories",
  ""
];
for (const category of orderedCategories) {
  full.push(link(category.title, `${siteUrl}/calculators/${category.id}`, category.description));
}

full.push("", "## Calculators", "");
for (const calculator of orderedCalculators) {
  const prose = proseByCategory[calculator.category]?.[calculator.slug] || {};
  full.push(`### [${calculator.title}](${siteUrl}/calculator/${calculator.slug})`);
  full.push(calculator.description);
  bullet(full, `Formula: ${calculator.formula}`);
  bullet(full, prose.whatIsIt);
  bullet(full, prose.howItWorks ? `How it works: ${prose.howItWorks}` : "");
  bullet(full, `Category: ${categories.find((item) => item.id === calculator.category)?.title || calculator.category}`);
  if (prose.methodology?.source) bullet(full, `Methodology source: ${prose.methodology.source}`);
  if (Array.isArray(prose.references) && prose.references.length) {
    full.push("Official references:");
    for (const source of prose.references) {
      full.push(`- ${source.title || source.name}: ${source.url}`);
    }
  }
  if (Array.isArray(prose.faqs) && prose.faqs.length) {
    full.push("Common questions:");
    for (const faq of prose.faqs.slice(0, 4)) {
      full.push(`- Q: ${faq.question}`, `  A: ${faq.answer}`);
    }
  }
  full.push("");
}

full.push("## Guides", "");
for (const post of publishedPosts) {
  full.push(link(post.title, `${siteUrl}/blog/${post.slug}`, post.description));
}
full.push(
  "",
  "## About and policies",
  "",
  link("About", `${siteUrl}/about`),
  link("Editorial policy", `${siteUrl}/editorial-policy`),
  link("Contact", `${siteUrl}/contact`),
  link("Disclaimer", `${siteUrl}/disclaimer`)
);

// Blog index: give answer engines a topic-aware, question-and-answer entry point
// while preserving the article as the canonical source for full context.
const blogIndex = [
  "# CalcioCalc guides — questions and direct answers",
  "",
  "> These guides explain calculator formulas, assumptions, and business context. Use each linked article for its full explanation and cited sources.",
  "",
  "## Guide categories",
  ""
];
for (const category of blogCategories) {
  blogIndex.push(link(category.title, `${siteUrl}/blog/category/${category.id}`, category.description));
}
blogIndex.push("", "## Guides", "");
for (const post of publishedPosts) {
  blogIndex.push(`### [${post.title}](${siteUrl}/blog/${post.slug})`);
  blogIndex.push(post.description);
  for (const faq of (post.faq || []).slice(0, 4)) {
    blogIndex.push(`- Q: ${faq.question}`, `  A: ${faq.answer}`);
  }
  blogIndex.push("");
}

mkdirSync("dist/blog", { recursive: true });
writeFileSync("dist/llms.txt", `${summary.join("\n")}\n`);
writeFileSync("dist/llms-full.txt", `${full.join("\n")}\n`);
writeFileSync("dist/blog/llms.txt", `${blogIndex.join("\n")}\n`);

console.log(`LLM indexes written to dist/ (base: ${siteUrl})`);
console.log(`  categories: ${orderedCategories.length}`);
console.log(`  calculators: ${orderedCalculators.length}`);
console.log(`  guides: ${publishedPosts.length}`);

