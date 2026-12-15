/**
 * Indian states and union territories, for the address form's State field.
 *
 * This list is not cosmetic — it is what makes GST come out right. The backend's
 * tax provider compares the shipping address's state against the warehouse's to
 * decide between CGST + SGST (same state) and IGST (any other state), and it can
 * only do that if the storefront sends a state it recognizes. A free-text field
 * here produced `province: null` on every cart and therefore IGST on every order,
 * Maharashtra customers included: the totals were right, the split on the invoice
 * was not.
 *
 * So the form sends a CODE, picked from a list, rather than whatever the customer
 * types. "Gujrat" and "gujarat " are both things people write, and neither is
 * something a tax provider should have to guess at.
 *
 * Deliberately kept as its own file rather than imported from the backend: the
 * storefront is a separate deployment with no dependency on the backend's source,
 * and duplicating 36 stable rows is cheaper than coupling the two. The backend's
 * copy (apps/backend/src/modules/india-gst/state-codes.ts) also accepts full
 * names and common misspellings, so it will still resolve these codes if this
 * list ever drifts.
 */

export type IndiaState = {
  /** ISO 3166-2:IN subdivision code, sent to Medusa as `province`. */
  code: string
  name: string
}

/** The 28 states, alphabetically. */
export const INDIA_STATES: IndiaState[] = [
  { code: "AP", name: "Andhra Pradesh" },
  { code: "AR", name: "Arunachal Pradesh" },
  { code: "AS", name: "Assam" },
  { code: "BR", name: "Bihar" },
  { code: "CG", name: "Chhattisgarh" },
  { code: "GA", name: "Goa" },
  { code: "GJ", name: "Gujarat" },
  { code: "HR", name: "Haryana" },
  { code: "HP", name: "Himachal Pradesh" },
  { code: "JH", name: "Jharkhand" },
  { code: "KA", name: "Karnataka" },
  { code: "KL", name: "Kerala" },
  { code: "MP", name: "Madhya Pradesh" },
  { code: "MH", name: "Maharashtra" },
  { code: "MN", name: "Manipur" },
  { code: "ML", name: "Meghalaya" },
  { code: "MZ", name: "Mizoram" },
  { code: "NL", name: "Nagaland" },
  { code: "OD", name: "Odisha" },
  { code: "PB", name: "Punjab" },
  { code: "RJ", name: "Rajasthan" },
  { code: "SK", name: "Sikkim" },
  { code: "TN", name: "Tamil Nadu" },
  { code: "TS", name: "Telangana" },
  { code: "TR", name: "Tripura" },
  { code: "UP", name: "Uttar Pradesh" },
  { code: "UK", name: "Uttarakhand" },
  { code: "WB", name: "West Bengal" },
]

/** The 8 union territories. Grouped separately only so the dropdown reads clearly. */
export const INDIA_UNION_TERRITORIES: IndiaState[] = [
  { code: "AN", name: "Andaman & Nicobar Islands" },
  { code: "CH", name: "Chandigarh" },
  { code: "DH", name: "Dadra & Nagar Haveli and Daman & Diu" },
  { code: "DL", name: "Delhi" },
  { code: "JK", name: "Jammu & Kashmir" },
  { code: "LA", name: "Ladakh" },
  { code: "LD", name: "Lakshadweep" },
  { code: "PY", name: "Puducherry" },
]
