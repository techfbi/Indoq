/*
  Single source of truth for all brand strings.
  Working name: Indoq
  When the final product name is chosen, we change this file only.
  Every title tag, OG tag, meta description, sitemap entry, and manifest entry pulls from here nothing else is hardcoded.
*/
/*
  The site's public address, used for canonical links, Open Graph, the
  sitemap and robots.txt. NEXT_PUBLIC_APP_URL wins when set. Otherwise
  Vercel's production domain, which Vercel provides to Next.js builds
  and which becomes the custom domain once one is added. Locally,
  localhost. No trailing slash.
*/
const vercelProductionHost = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;
const siteUrl = (
  process.env.NEXT_PUBLIC_APP_URL ||
  (vercelProductionHost ? `https://${vercelProductionHost}` : "http://localhost:3000")
).replace(/\/+$/, "");

export const brand = {
  name: "Indoq",
  tagline: "Your documents. Your knowledge. Yours alone.",
  description:
    "Indoq is a personal AI document workspace. Upload your documents, build a private knowledge base, and get grounded answers from your own sources.",
  url: siteUrl,
  twitter: "@indoqapp",
  og: {
    image: "/og-image.png",
  },
} as const;