import localFont from "next/font/local"

// Packaged locally so storefront builds do not depend on Google Fonts uptime.
// Outfit is the one KUDLZ family (brand guidelines): Bold/ExtraBold headings,
// Medium labels and buttons, Regular reading text. Both variables point at it
// so existing font-display / font-sans classes keep working.
// next/font options must be object literals (no spread), so they are repeated.
export const displayFont = localFont({
  src: "../app/fonts/outfit-latin-wght.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-display",
})

export const bodyFont = localFont({
  src: "../app/fonts/outfit-latin-wght.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-body",
})
