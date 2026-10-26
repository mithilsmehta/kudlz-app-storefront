/**
 * Self-check for the mobile-number box. Node runs this directly:
 *
 *   node --experimental-strip-types src/lib/mobileNumber.test.mts
 */
import assert from "node:assert/strict"

import { toMobileDigits } from "./mobileNumber.ts"

assert.equal(toMobileDigits("+919166282927"), "9166282927") // browser autofill
assert.equal(toMobileDigits("+91 91662 82927"), "9166282927")
assert.equal(toMobileDigits("09166282927"), "9166282927")
assert.equal(toMobileDigits("9198765432"), "9198765432") // starts with 91, already 10 digits
assert.equal(toMobileDigits("98765 4321099"), "9876543210") // an 11th digit is not accepted
assert.equal(toMobileDigits("98-765"), "98765") // partial input while typing
assert.equal(toMobileDigits(""), "")

console.log("mobileNumber: ok")
