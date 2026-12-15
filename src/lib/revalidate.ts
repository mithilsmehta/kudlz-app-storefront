/**
 * Cache tags and the request checks for POST /api/revalidate. No Node or Next
 * imports: lib/api.ts (also bundled for the browser) imports the tag names, and
 * Node tests the checks directly (see revalidate.test.mts).
 *
 * Callers:
 *   - the Medusa backend (src/lib/storefront-revalidate.ts) sends { tags: ["medusa:catalog"] }
 *   - Strapi's webhook sends its own body ({ event, model, entry, ... }); any
 *     Strapi event refreshes everything tagged "strapi"
 *
 * Only these tags can be invalidated, so a caller holding the secret still
 * cannot pick arbitrary cache entries or paths.
 */
export const STRAPI_TAG = "strapi"
export const MEDUSA_CATALOG_TAG = "medusa:catalog"
const ALLOWED_TAGS = new Set([STRAPI_TAG, MEDUSA_CATALOG_TAG])

export type RevalidateDecision =
  | { status: 200; tags: string[] }
  | { status: 400 | 401 | 503; error: string }

/** Constant-time for equal lengths; the length itself is not secret. */
function secretMatches(given: string | null, expected: string): boolean {
  if (!given || given.length !== expected.length) return false
  let diff = 0
  for (let i = 0; i < expected.length; i++) diff |= given.charCodeAt(i) ^ expected.charCodeAt(i)
  return diff === 0
}

export function decideRevalidation(
  givenSecret: string | null,
  body: unknown,
  expectedSecret: string | undefined,
): RevalidateDecision {
  if (!expectedSecret) return { status: 503, error: "Revalidation is not configured." }
  if (!secretMatches(givenSecret, expectedSecret)) return { status: 401, error: "Unauthorized." }
  if (!body || typeof body !== "object" || Array.isArray(body)) return { status: 400, error: "Expected a JSON object." }

  const b = body as { tags?: unknown; model?: unknown }
  if (typeof b.model === "string") return { status: 200, tags: [STRAPI_TAG] }

  if (!Array.isArray(b.tags) || b.tags.length === 0) return { status: 400, error: "Expected a non-empty tags array." }
  const unknown = b.tags.filter((t) => typeof t !== "string" || !ALLOWED_TAGS.has(t))
  if (unknown.length) return { status: 400, error: "Unknown tag." }
  return { status: 200, tags: [...new Set(b.tags as string[])] }
}
