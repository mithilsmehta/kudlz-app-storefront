/**
 * Self-check for the /api/revalidate request rules.
 * The storefront has no test runner; Node runs this directly:
 *
 *   node --experimental-strip-types src/lib/revalidate.test.mts
 */
import assert from "node:assert/strict"

import { MEDUSA_CATALOG_TAG, STRAPI_TAG, decideRevalidation } from "./revalidate.ts"

const SECRET = "a-long-random-secret"
const ok = (body: unknown) => decideRevalidation(SECRET, body, SECRET)

// Unconfigured: refuse everything rather than accept an empty secret.
assert.equal(decideRevalidation("", { tags: [STRAPI_TAG] }, undefined).status, 503)
assert.equal(decideRevalidation("", { tags: [STRAPI_TAG] }, "").status, 503)

// Wrong, missing, or different-length secrets.
assert.equal(decideRevalidation(null, { tags: [STRAPI_TAG] }, SECRET).status, 401)
assert.equal(decideRevalidation("wrong", { tags: [STRAPI_TAG] }, SECRET).status, 401)
assert.equal(decideRevalidation(SECRET + "x", { tags: [STRAPI_TAG] }, SECRET).status, 401)
assert.equal(decideRevalidation(SECRET.toUpperCase(), { tags: [STRAPI_TAG] }, SECRET).status, 401)

// Medusa's body: only known tags, deduplicated.
assert.deepEqual(ok({ tags: [MEDUSA_CATALOG_TAG] }), { status: 200, tags: [MEDUSA_CATALOG_TAG] })
assert.deepEqual(ok({ tags: [MEDUSA_CATALOG_TAG, MEDUSA_CATALOG_TAG, STRAPI_TAG] }), {
  status: 200,
  tags: [MEDUSA_CATALOG_TAG, STRAPI_TAG],
})

// Strapi's webhook body: any model refreshes the Strapi tag, whatever else it carries.
assert.deepEqual(ok({ event: "entry.publish", model: "home-page", entry: { id: 1 } }), { status: 200, tags: [STRAPI_TAG] })
assert.deepEqual(ok({ event: "media.update", model: "file", tags: ["anything"] }), { status: 200, tags: [STRAPI_TAG] })

// Malformed or arbitrary requests are refused, not partially applied.
for (const body of [null, "x", 42, [], {}, { tags: [] }, { tags: "strapi" }, { tags: ["strapi", 1] }, { tags: ["/"] }, { tags: ["medusa:orders"] }, { path: "/" }]) {
  assert.equal(ok(body).status, 400, JSON.stringify(body))
}

console.log("revalidate rules: all checks passed")
