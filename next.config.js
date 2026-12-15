/**
 * Product images come from whatever Medusa serves — the local backend in dev,
 * an S3/CDN host in production. Remote patterns are declared from env so the
 * same config works in both without listing hostnames here.
 */
const remotePatterns = [
  {
    protocol: "https",
    hostname: "cdn.kudlz.com",
  },
  {
    protocol: "https",
    hostname: "**.b-cdn.net",
  },
  {
    protocol: "https",
    hostname: "sg.storage.bunnycdn.com",
  },
  // keep whatever other patterns were already here...
];
/** Public origin of the backend — what a browser would use, and the image host. */
const backendUrl = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL

/*
 * Where THIS server reaches the backend. Inside the compose network that is
 * http://backend:9000, a request that never leaves the host — so server-rendered
 * pages and the /api/medusa proxy below do not hairpin out through the public
 * address and back in. Falls back to the public URL outside containers.
 *
 * Read at BUILD time here, not at runtime: Next evaluates rewrites() during the
 * build and bakes the destination into the routes manifest. It must therefore be
 * passed as a Docker build arg — see apps/storefront/Dockerfile.
 */
const internalBackendUrl =
  process.env.MEDUSA_BACKEND_INTERNAL_URL || backendUrl

if (backendUrl) {
  try {
    const { protocol, hostname, port } = new URL(backendUrl)
    remotePatterns.push({
      protocol: protocol.replace(":", ""),
      hostname,
      port: port || "",
      pathname: "/**",
    })
  } catch {
    // A malformed URL shouldn't break the build; images just fall back to <img>.
  }
}

/*
 * Hosts that serve uploaded product images. next/image refuses any host that is
 * not listed here, so an image uploaded through Medusa Admin renders as a broken
 * placeholder until its host is allowed — which looks identical to a storage
 * misconfiguration.
 *
 * Comma-separated so a bucket host and a CDN/custom domain in front of it can
 * both be allowed, e.g.
 *   MEDUSA_IMAGE_HOSTNAME=kudl-media.s3.ap-south-1.amazonaws.com,cdn.kudlz.com
 */
for (const raw of (process.env.MEDUSA_IMAGE_HOSTNAME || "").split(",")) {
  const hostname = raw.trim()
  if (!hostname) continue
  remotePatterns.push({ protocol: "https", hostname, pathname: "/**" })
}

/*
 * The Strapi host. Media uploaded in the CMS is served from there, and
 * lib/strapi.ts turns a relative upload path into an absolute URL against this
 * origin — so without it listed here every CMS image (hero slides, blog covers,
 * team photos) renders as a broken placeholder while the text around it works
 * perfectly. That failure looks like a Strapi problem and is not one.
 */
const strapiUrl = process.env.NEXT_PUBLIC_STRAPI_URL

if (strapiUrl) {
  try {
    const { protocol, hostname, port } = new URL(strapiUrl)
    remotePatterns.push({
      protocol: protocol.replace(":", ""),
      hostname,
      port: port || "",
      pathname: "/**",
    })
  } catch {
    // Same as the backend URL above: a malformed value must not fail the build.
  }
}

/*
 * Hosts the Medusa seed points product thumbnails at. Without these, next/image
 * refuses the URL and every product renders as a placeholder — so this list has
 * to track whatever the backend seed actually uses.
 */
for (const hostname of [
  "images.unsplash.com",
  "placehold.co",
  "charwaha.com",
]) {
  remotePatterns.push({ protocol: "https", hostname, pathname: "/**" })
}

const path = require("path")

/*
 * Same-origin proxy for the Medusa Store API.
 *
 * The browser calls /api/medusa/... on this origin and Next forwards it to the
 * backend server-side. That is deliberate and load-bearing: calling the backend
 * host directly from the browser made the site depend on every visitor's own DNS
 * resolving that host, and a resolver that refuses it — some mobile hotspots,
 * corporate DNS, captive-portal Wi-Fi, ad-blocking resolvers, a few ISPs —
 * produced a page that loaded perfectly and then showed zero products, because
 * only the API calls failed. That looks like a broken deployment rather than a
 * network problem, and is miserable to diagnose.
 *
 * Through this origin, the only hostname a visitor resolves is the one that
 * already served them the page. It also removes the cross-origin request
 * entirely, so CORS and third-party-cookie policy stop being able to break the
 * site.
 *
 * lib/api.ts sends browser traffic to /api/medusa and keeps the absolute URL
 * for server-side calls, where a relative path cannot be fetched.
 */
/*
 * /contact-us is the route named in the KUDLZ Contact Us document, but a
 * fully-built /contact page (Strapi-driven, with a working enquiry form)
 * already exists at that URL. Rather than fork a second contact page, this
 * redirects the documented URL to the real one so both work.
 */
const redirects = async () => [
  // Shop by Need lives at /shop-by-need; the old /shop-by-breed URLs (bookmarks,
  // CMS-authored links) redirect to it.
  { source: "/shop-by-breed", destination: "/shop-by-need", permanent: true },
  { source: "/shop-by-breed/:slug", destination: "/shop-by-need/:slug", permanent: true },
  // The pet root categories are the department pages under another URL (QA KQA-12).
  { source: "/category/dogs", destination: "/dog", permanent: true },
  { source: "/category/cats", destination: "/cat", permanent: true },
  // The Return & Exchange page moved from /returns-refunds to match its name.
  { source: "/returns-refunds", destination: "/return-exchange", permanent: true },
  {
    source: "/contact-us",
    destination: "/contact",
    permanent: false,
  },
]

const rewrites = async () => {
  if (!internalBackendUrl) {
    // No backend configured (a bare `next build` in CI, say). Returning no
    // rewrite is better than one pointing at undefined.
    return []
  }
  return [
    {
      source: "/api/medusa/:path*",
      destination: `${internalBackendUrl.replace(/\/+$/, "")}/:path*`,
    },
  ]
}

/*
 * Cache headers.
 *
 * Next already fingerprints everything under /_next/static and serves it
 * immutable, so that is not repeated here. What is NOT covered by default is
 * /public: those files are served with no cache directive at all, so a
 * returning visitor re-downloads every image on every navigation. They are
 * given a long TTL with stale-while-revalidate rather than `immutable`, because
 * a file in /public keeps its name when its contents change — `immutable` would
 * pin a replaced image in browser caches with no way to bust it short of
 * renaming the file.
 *
 * HTML is deliberately left alone. The storefront's pages are dynamic (Strapi
 * is fetched with `cache: "no-store"` so CMS edits appear immediately) and
 * caching the documents would undo exactly that.
 */
/*
 * Security headers, applied to every route.
 *
 * The storefront takes card and UPI payments, so the browser-side hardening a
 * payment site is expected to carry belongs here. Next sets none of these by
 * default. Each one below is chosen to be inert for this app's actual
 * behaviour — the two features that constrain the list are called out.
 *
 * ── WHAT IS DELIBERATELY ABSENT: Content-Security-Policy ───────────────────
 *
 * A CSP is the most valuable header here and the only one that cannot be added
 * blind. This page pulls Razorpay Checkout from checkout.razorpay.com and lets
 * it open its own iframe and workers, loads product images from the Medusa
 * host, R2/Bunny and Strapi, and serves Google Fonts — so a policy written
 * from reading the code rather than from observation would, on its first
 * mistake, silently block the payment modal. That failure looks like "the pay
 * button does nothing".
 *
 * The safe way in is Content-Security-Policy-Report-Only with a report
 * endpoint, left running for a few days across real checkouts, then promoted
 * to the enforcing header once the report stream is quiet. That is a
 * deliberate follow-up, not something to guess at.
 */
const securityHeaders = [
  /*
   * Stop the browser second-guessing a Content-Type. Without it, a file the
   * server labels text/plain can still be executed as script if it happens to
   * look like one — the basis of a whole class of upload-based XSS.
   */
  { key: "X-Content-Type-Options", value: "nosniff" },

  /*
   * Refuse to be framed by another origin, which is what makes a clickjacked
   * overlay over a real "Place order" button impossible.
   *
   * SAMEORIGIN is safe for Razorpay: Checkout renders ITS iframe inside OUR
   * page, and this header governs the opposite direction — who may frame us.
   */
  { key: "X-Frame-Options", value: "SAMEORIGIN" },

  /*
   * Narrow exception to the rule above: Strapi's admin Live Preview embeds
   * this site in an iframe from its own origin to show unpublished edits. A
   * full CSP is deliberately not attempted here (see the note above this
   * array), but `frame-ancestors` only governs who may frame this page — it
   * cannot block a script, image or the Razorpay iframe this page itself
   * loads, so it carries none of that risk. Modern browsers prefer this over
   * X-Frame-Options when both are present, so Strapi's origin gets in while
   * every other origin still gets SAMEORIGIN's protection from the header above.
   */
  {
    key: "Content-Security-Policy",
    value: `frame-ancestors 'self' ${process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337"}`,
  },

  /*
   * Send the full URL as a referrer only within this site; cross-origin
   * requests get the bare origin, and an HTTPS→HTTP downgrade gets nothing.
   * Order and account URLs carry ids that have no business appearing in a
   * third party's logs.
   */
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },

  /*
   * Drop powerful browser features this site never uses, so a compromised
   * third-party script cannot reach for them.
   *
   * geolocation=(self) is NOT an oversight: components/delivery/
   * DeliveryLocation.tsx calls navigator.geolocation.getCurrentPosition to
   * resolve a delivery pincode from GPS. Writing geolocation=() here would
   * break that silently — the prompt simply never appears — so it stays
   * allowed for this origin and is denied to everyone else.
   */
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), payment=(), usb=(), geolocation=(self)",
  },

  /*
   * Tell browsers to reach this site over HTTPS for a year, which closes the
   * plaintext first request an attacker on the network can hijack.
   *
   * No includeSubDomains and no preload, on purpose. Both are effectively
   * irreversible — a browser that has seen them honours them for the full
   * max-age regardless of what the server says later — so switching them on
   * while any subdomain still answers over plain HTTP takes that subdomain off
   * the air for up to a year with no server-side undo. Add them once every
   * subdomain is confirmed HTTPS-only, not before.
   *
   * Browsers ignore this header entirely over plain HTTP, so it is inert in
   * local development.
   */
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
]

const headers = async () => [
  {
    // Every route, including API routes and static assets.
    source: "/:path*",
    headers: securityHeaders,
  },
  {
    source: "/images/:path*",
    headers: [
      {
        key: "Cache-Control",
        value: "public, max-age=2592000, stale-while-revalidate=86400",
      },
    ],
  },
  {
    source: "/favicon.ico",
    headers: [{ key: "Cache-Control", value: "public, max-age=604800" }],
  },
]

/** @type {import('next').NextConfig} */
module.exports = {
  // Allows a production check alongside a running local preview without
  // overwriting the preview's generated files. Normal runs keep .next.
  distDir: process.env.KUDLZ_NEXT_DIST_DIR || ".next",
  reactStrictMode: true,
  poweredByHeader: false,
  /*
   * Emits .next/standalone: the server plus only the node_modules it actually
   * imports. The Docker image copies that instead of installing dependencies
   * again, which is what keeps the storefront image small.
   */
  output: "standalone",
  images: {
    remotePatterns,
    /*
     * AVIF first, WebP second. next/image negotiates on the browser's Accept
     * header, so a browser that supports neither still gets the original. AVIF
     * is roughly 20-30% smaller again than WebP on photographic content, at the
     * cost of a slower first encode — which happens once per size, server-side.
     */
    formats: ["image/avif", "image/webp"],
    /*
     * Next's default device widths minus 2048 and 3840. Nothing on the site is
     * shown wider than 1920 CSS px, so those two only added srcset candidates and
     * cache variants. imageSizes stays default: pimg() in lib/catalog.ts asks for
     * 64/128/256/384, and a width missing from both lists is rejected with a 400.
     */
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    // Cache an optimized variant for 30 days instead of the 60-second default,
    // which otherwise re-runs the encode for the same image many times a day.
    minimumCacheTTL: 2592000,
  },

  rewrites,
  /*
   * How long the /api/medusa rewrite waits for the backend. Next's default is
   * 30 s, shorter than POST /store/chatbot's worst case: the backend gives the
   * local model up to OLLAMA_TIMEOUT_MS (45 s) before its rule-based fallback
   * answers, so the proxy was cutting those requests off with a bodyless 500
   * ("Request failed with status 500") even though a reply was on its way.
   */
  experimental: {
    proxyTimeout: 60_000,
  },
  redirects,
  headers,
  // Pin the trace root to this repo. Without this, Next walks up past the
  // repo and picks a stray lockfile in the home directory as the workspace root.
  outputFileTracingRoot: path.join(__dirname),
}
