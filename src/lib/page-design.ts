/** Templates shared by the remaining storefront routes. Data and actions stay in each page. */
export type PageTemplate = "catalog" | "product" | "commerce" | "auth" | "editorial" | "policy" | "care" | "onboarding"

const POLICY_ROUTES = new Set([
  "/privacy-policy", "/terms-and-conditions", "/cookie-policy", "/shipping-policy",
  "/return-exchange", "/disclaimer", "/grievance-redressal",
])
const AUTH_ROUTES = new Set(["/login", "/register", "/forgot-password", "/reset-password", "/verify-email", "/delete-account"])

export function pageTemplate(pathname: string): PageTemplate {
  if (POLICY_ROUTES.has(pathname)) return "policy"
  if (AUTH_ROUTES.has(pathname)) return "auth"
  if (pathname === "/cart" || pathname === "/checkout") return "commerce"
  if (pathname.startsWith("/product/")) return "product"
  if (pathname === "/onboarding") return "onboarding"
  if (["/products", "/search", "/shop-by-brand", "/shop-by-need", "/category", "/offers/"].some(route => pathname === route || pathname.startsWith(route.endsWith("/") ? route : route + "/"))) return "catalog"
  if (["/kudlz-care", "/blog", "/services", "/nutrition-supplements", "/chatbot"].some(route => pathname === route || pathname.startsWith(route + "/"))) return "care"
  return "editorial"
}
