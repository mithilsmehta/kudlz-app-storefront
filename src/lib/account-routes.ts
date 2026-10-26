/** Account routes share the ZIP design's header, footer, and visual language. */
export function isAccountDesignRoute(pathname: string) {
  return pathname === "/profile" || pathname.startsWith("/profile/") ||
    pathname.startsWith("/order/") || [
      "/orders", "/wishlist", "/addresses", "/account-settings",
      "/support", "/privacy-security", "/change-password", "/change-phone", "/change-email",
    ].includes(pathname)
}
