import assert from "node:assert/strict"
import { KARMA_ROLES, validateKarma } from "./karma.ts"

const base = { name: " Asha  Rao ", phone: "+91 98765-43210", email: "  Feeder@Example.com ", city: " Bengaluru " }
for (const role of KARMA_ROLES) {
  assert.deepEqual(validateKarma({ ...base, role }), {
    name: "Asha Rao", phone: "9876543210", email: "feeder@example.com", city: "Bengaluru", role,
  })
}
assert.equal((validateKarma({ ...base, phone: "09876543210", role: "Both" }) as { phone: string }).phone, "9876543210")
for (const value of [null, false, [], "application", {}, { email: 42 },
  { ...base, name: " ", role: "Both" },
  { ...base, name: "x".repeat(121), role: "Both" },
  { ...base, phone: "12345", role: "Both" },
  { ...base, phone: "5876543210", role: "Both" },
  { ...base, phone: "98765abc43210", role: "Both" },
  { ...base, email: "no-at-symbol", role: "Both" },
  { ...base, email: "a".repeat(250) + "@b.co", role: "Both" },
  { ...base, city: " ", role: "Both" },
  { ...base, city: "x".repeat(101), role: "Both" },
  { ...base, role: "unknown" },
]) assert.equal(typeof validateKarma(value), "string")

console.log("karma: valid roles, normalization, malformed payloads and field limits passed")
