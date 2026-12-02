import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";

// Built from the site address, so a new domain needs no edit here
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/login", "/signup"],
      disallow: ["/dashboard", "/workspace"],
    },
    sitemap: `${brand.url}/sitemap.xml`,
  };
}
