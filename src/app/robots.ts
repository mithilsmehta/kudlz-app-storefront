import type { MetadataRoute } from "next"

import { IS_NON_PRODUCTION_HOST, SITE_URL } from "@/lib/seo/siteUrl"

export default function robots(): MetadataRoute.Robots {
  if (IS_NON_PRODUCTION_HOST) return { rules: { userAgent: "*", disallow: "/" } }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/account-settings",
        "/addresses",
        "/cart",
        "/change-email",
        "/change-password",
        "/change-phone",
        "/checkout",
        "/delete-account",
        "/forgot-password",
        "/login",
        "/onboarding",
        "/order/",
        "/orders",
        "/privacy-security",
        "/profile",
        "/register",
        "/reset-password",
        "/search",
        "/verify-email",
        "/wishlist",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
