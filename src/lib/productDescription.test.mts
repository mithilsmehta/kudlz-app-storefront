/**
 * Self-check for lifting "Key Features" out of a catalogue description.
 * The storefront has no test runner; Node runs this directly:
 *
 *   node --experimental-strip-types src/lib/productDescription.test.mts
 */
import assert from "node:assert/strict"

import { splitFeatures } from "./productDescription.ts"

// The feature block is lifted out; prose before and after it stays, in order.
assert.deepEqual(
  splitFeatures("Intro line.\nKey Features:\n• Cured gravy\n- Digestible\nClosing line.\n• Unrelated bullet"),
  { prose: ["Intro line.", "Closing line.", "• Unrelated bullet"], features: ["Cured gravy", "Digestible"] },
)

// Only the named headings count; any other list stays in the prose.
assert.deepEqual(splitFeatures("Ingredients:\n• Chicken"), { prose: ["Ingredients:", "• Chicken"], features: [] })

// No description at all.
assert.deepEqual(splitFeatures(""), { prose: [], features: [] })

console.log("productDescription: ok")
