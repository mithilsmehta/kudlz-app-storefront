# Next.js storefront image.
#
# Build context is the REPO ROOT, not apps/storefront, because this is an npm-workspace
# monorepo: the lockfile and hoisted node_modules live at the root.
#   docker build -f apps/storefront/Dockerfile .

# ---------- Stage 1: install + build ----------
FROM node:22-alpine AS builder

WORKDIR /repo

# Manifests first, so dependency installation is cached and does not re-run on every
# source change. Every workspace package.json referenced by the lockfile must be
# present for `npm ci` to resolve the workspace graph.
COPY package.json package-lock.json .npmrc ./
COPY apps/backend/package.json apps/backend/
COPY apps/storefront/package.json apps/storefront/

RUN npm ci --include-workspace-root --workspace @dtc/storefront

COPY apps/storefront apps/storefront

# NEXT_PUBLIC_* values are INLINED INTO THE CLIENT BUNDLE AT BUILD TIME. They are not
# read from the environment when the container starts, so they have to arrive here as
# build args — setting them only in docker-compose's `environment:` would leave the
# browser calling http://localhost:9000 with no publishable key, and every product
# request would fail with a 401.
#
# This is also why changing either value needs a rebuild, not just a restart.
ARG NEXT_PUBLIC_MEDUSA_BACKEND_URL
ARG NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_RAZORPAY_KEY_ID
ARG MEDUSA_IMAGE_HOSTNAME

# Same reasoning as the Medusa vars above: lib/strapi.ts and next.config.js's
# remotePatterns both read these as NEXT_PUBLIC_*, so they are inlined at build
# time. Left unset, the build falls back to http://localhost:1337 and the
# "kudlz" store slug — every CMS-driven page (Learn, About, homepage banners)
# then quietly renders its hardcoded fallback copy in every deployed
# environment, which looks identical to Strapi being down.
ARG NEXT_PUBLIC_STRAPI_URL
ARG NEXT_PUBLIC_STRAPI_STORE_SLUG

# Also a build arg, despite not being NEXT_PUBLIC_, and this one is easy to get
# wrong: Next evaluates `rewrites()` at BUILD time and bakes the resulting
# destination into the routes manifest. It is NOT re-read when the container
# starts. Supply it only as a runtime environment variable and the proxy is baked
# as the public URL — inside the container that resolves to the container itself,
# and every /api/medusa request dies with ECONNREFUSED while the pages still
# render, which looks like the backend is down.
#
# lib/api.ts reads the same variable at runtime for server-side fetches, so
# docker-compose.yml passes it BOTH as a build arg and as an environment variable.
ARG MEDUSA_BACKEND_INTERNAL_URL

# Both of these are read in application code but were never passed in, so the
# image baked them as undefined:
#   NEXT_PUBLIC_BASE_URL          -> app/layout.tsx metadataBase. Unset, Next
#                                    emits relative OG/canonical URLs, so link
#                                    previews and canonicals are wrong.
#   NEXT_PUBLIC_PARTNER_PORTAL_URL -> lib/partnerportal.ts. Unset, it falls back
#                                    to http://localhost:8002, i.e. every public
#                                    "partner" link pointed at the visitor's own
#                                    machine.
ARG NEXT_PUBLIC_BASE_URL
ARG NEXT_PUBLIC_PARTNER_PORTAL_URL
# Google Tag Manager container id (components/cookie-consent/ConsentScripts.tsx).
# Optional: unset, the tag is left out of the bundle.
ARG NEXT_PUBLIC_GTM_ID

ENV NEXT_PUBLIC_MEDUSA_BACKEND_URL=$NEXT_PUBLIC_MEDUSA_BACKEND_URL \
    NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=$NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY \
    NEXT_PUBLIC_RAZORPAY_KEY_ID=$NEXT_PUBLIC_RAZORPAY_KEY_ID \
    MEDUSA_IMAGE_HOSTNAME=$MEDUSA_IMAGE_HOSTNAME \
    MEDUSA_BACKEND_INTERNAL_URL=$MEDUSA_BACKEND_INTERNAL_URL \
    NEXT_PUBLIC_STRAPI_URL=$NEXT_PUBLIC_STRAPI_URL \
    NEXT_PUBLIC_STRAPI_STORE_SLUG=$NEXT_PUBLIC_STRAPI_STORE_SLUG \
    NEXT_PUBLIC_BASE_URL=$NEXT_PUBLIC_BASE_URL \
    NEXT_PUBLIC_PARTNER_PORTAL_URL=$NEXT_PUBLIC_PARTNER_PORTAL_URL \
    NEXT_PUBLIC_GTM_ID=$NEXT_PUBLIC_GTM_ID \
    NEXT_TELEMETRY_DISABLED=1

WORKDIR /repo/apps/storefront

# `output: "standalone"` in next.config.js makes this emit .next/standalone — the
# server plus only the node_modules it actually imports.
RUN npm run build

# ---------- Stage 2: runtime ----------
FROM node:22-alpine AS runtime

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

WORKDIR /app

# Run as a non-root user. The image serves the public internet and never writes to
# its own filesystem, so there is no reason for it to have root.
RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001

# The standalone output mirrors the monorepo layout, so the server ends up at
# apps/storefront/server.js with node_modules hoisted alongside it. Copying the
# directory contents (note the trailing /.) preserves that shape.
COPY --from=builder --chown=nextjs:nodejs /repo/apps/storefront/.next/standalone/./ ./

# Static assets are deliberately NOT included in the standalone bundle; Next expects
# them to be placed back alongside it. Miss these two and the site renders as
# unstyled HTML with every image broken.
COPY --from=builder --chown=nextjs:nodejs /repo/apps/storefront/.next/static ./apps/storefront/.next/static
COPY --from=builder --chown=nextjs:nodejs /repo/apps/storefront/public ./apps/storefront/public

USER nextjs

EXPOSE 3000

# Liveness probe, consumed by `docker ps` and by the matching Traefik
# loadbalancer.healthcheck labels in docker-compose.yml.
#
# It probes /favicon.ico, NOT /. That is deliberate: favicon.ico is served
# straight off the filesystem from public/, so a 200 means exactly "this Next
# server is up and serving" and nothing more. Probing / would fetch Strapi and
# Medusa on every check, so a transient CMS or backend blip would mark the
# container unhealthy and pull the whole storefront out of the load balancer —
# turning a degraded page into a hard outage.
#
# busybox wget is used because node:*-alpine ships no curl.
#
# start-period covers Next's cold start; the container is not reported unhealthy
# during that window.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget --spider -q http://127.0.0.1:3000/favicon.ico || exit 1

CMD ["node", "apps/storefront/server.js"]