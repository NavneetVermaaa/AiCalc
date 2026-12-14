import { SITE_URL } from "../config/site";
import { organization } from "../data/internalLinks";
const siteUrl = SITE_URL;

export const webSiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "CalcioCalc",
  url: siteUrl,
  description: "Free AI, SaaS, startup, marketing and finance calculators with transparent formulas and practical guides."
};

export const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  ...organization
};

export const webApplicationSchema = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Calcio",
  url: siteUrl,
  applicationCategory: "BusinessApplication",
  description: "Free business calculator platform for startups, marketers, founders and growth teams.",
  operatingSystem: "Web",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }
};

export const calculatorApplicationSchema = (calculator) => ({
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: calculator.title,
  url: `${siteUrl}/calculator/${calculator.slug}`,
  applicationCategory: "BusinessApplication",
  description: calculator.description,
  operatingSystem: "Web",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  featureList: [
    `Formula: ${calculator.formula}`,
    "Calculations run in the browser",
    "Inputs are not sent to a server"
  ]
});

export const faqSchema = (faqs = []) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: { "@type": "Answer", text: faq.answer }
  }))
});

export const breadcrumbSchema = (items) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    item: `${siteUrl}${item.path}`
  }))
});

const validIsoDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || "")) &&
  !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime()) &&
  new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

export const articleSchema = (post) => {
  const authorName = String(post.author || "").trim();
  const articleUrl = `${siteUrl}/blog/${post.slug}`;
  const schema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.metaTitle || post.title,
    description: post.description,
    mainEntityOfPage: { "@type": "WebPage", "@id": articleUrl },
    author: authorName && !/editorial\s+team/i.test(authorName)
      ? { "@type": "Person", name: authorName, url: `${siteUrl}/about` }
      : { "@type": "Organization", name: organization.name, url: organization.url },
    publisher: { "@type": "Organization", ...organization }
  };

  const publishedDate = post.publishedDate || post.date;
  const modifiedDate = post.updatedDate || post.publishedDate || post.date;
  if (validIsoDate(publishedDate)) schema.datePublished = publishedDate;
  if (validIsoDate(modifiedDate)) schema.dateModified = modifiedDate;
  return schema;
};

