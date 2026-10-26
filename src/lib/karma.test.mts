import assert from "node:assert/strict"
import { KARMA_ROLES, validateKarma } from "./karma.ts"

for (const role of KARMA_ROLES) {
  assert.deepEqual(validateKarma({ email: "  Feeder@Example.com ", city: " Bengaluru ", role }), {
    email: "feeder@example.com", city: "Bengaluru", role,
  })
}
for (const value of [null, false, [], "application", {}, { email: 42 },
  { email: "no-at-symbol", city: "Delhi", role: "Both" },
  { email: "a@b.co", city: " ", role: "Both" },
  { email: "a@b.co", city: "x".repeat(101), role: "Both" },
  { email: "a@b.co", city: "Delhi", role: "unknown" },
  { email: "a".repeat(250) + "@b.co", city: "Delhi", role: "Both" },
]) assert.equal(typeof validateKarma(value), "string")

console.log("karma: valid roles, normalization, malformed payloads and field limits passed")
