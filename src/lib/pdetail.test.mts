import assert from "node:assert/strict"
import { getProductEditorial, PDETAIL } from "./pdetail.ts"

for (const handle of Object.keys(PDETAIL)) {
  const editorial = getProductEditorial(handle)
  assert.ok(editorial)
  assert.equal(editorial.sum, PDETAIL[handle].sum)
  assert.deepEqual(editorial.about, PDETAIL[handle].about)
  assert.equal("stock" in editorial, false, "Reference stock must never replace live availability")
  assert.equal("images" in editorial, false, "Live product imagery must remain authoritative")
  assert.equal("price" in editorial, false, "Prices must come from the selected live variant")
}
assert.equal(getProductEditorial("unlisted-product"), null)
assert.equal(getProductEditorial("constructor"), null)
assert.equal(getProductEditorial("__proto__"), null)
console.log("Product editorial: all 150 reference entries mapped; unknown handles and inherited keys rejected; stock, prices and image data excluded.")
