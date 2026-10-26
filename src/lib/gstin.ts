/**
 * GSTIN validation.
 *
 * A GSTIN is 15 characters and its shape is fixed by the GST Network:
 *
 *   24        ACFFS9201G       1      Z        A
 *   state     PAN of the       entity "Z",     checksum
 *   code      registered       serial fixed    over the
 *   (01-38)   taxpayer         number by rule  first 14
 *
 * All four rules are checked, not just the length, because a customer who
 * mistypes a character gets an invoice they cannot claim input tax credit
 * against — and they will only find out weeks later when their accountant
 * files. Catching it in the field costs them three seconds; catching it after
 * despatch costs a credit note and a reissue.
 *
 * The checksum is the part worth having. Shape alone accepts a single mistyped
 * letter roughly always; the check digit rejects it ~97% of the time.
 */

/** 0-9 then A-Z: the code-point alphabet the checksum is computed over. */
const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"

const SHAPE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/

/**
 * State codes actually issued: 01 (Jammu & Kashmir) to 38 (Ladakh), plus 97
 * for "other territory" and 99 for a UN body. A "00" or a "45" is a typo.
 */
const isKnownStateCode = (code: string): boolean => {
  const n = Number(code)
  return (n >= 1 && n <= 38) || n === 97 || n === 99
}

/**
 * The GSTN check digit: each of the first 14 characters is converted to its
 * index in ALPHABET, multiplied by 1 or 2 alternating, the product's quotient
 * and remainder over 36 are added, and the total is subtracted from the next
 * multiple of 36. That index is the 15th character.
 */
const checksumChar = (first14: string): string => {
  let sum = 0
  for (let i = 0; i < 14; i++) {
    const value = ALPHABET.indexOf(first14[i])
    const product = value * (i % 2 === 0 ? 1 : 2)
    sum += Math.floor(product / 36) + (product % 36)
  }
  return ALPHABET[(36 - (sum % 36)) % 36]
}

export type GstinCheck = { valid: true } | { valid: false; reason: string }

export function checkGstin(raw: string): GstinCheck {
  const gstin = raw.trim().toUpperCase()

  if (gstin.length !== 15) {
    return { valid: false, reason: "A GSTIN is exactly 15 characters." }
  }
  if (!SHAPE.test(gstin)) {
    return {
      valid: false,
      reason: "That does not look like a GSTIN; check it against your GST certificate.",
    }
  }
  if (!isKnownStateCode(gstin.slice(0, 2))) {
    return { valid: false, reason: "The first two digits are not a valid state code." }
  }
  if (checksumChar(gstin.slice(0, 14)) !== gstin[14]) {
    return {
      valid: false,
      reason: "The check digit does not match; one character is likely mistyped.",
    }
  }
  return { valid: true }
}

/** The two-letter state code a GSTIN was issued in, or null. Used to warn when
 *  the GSTIN's state and the delivery state disagree. */
export const gstinStateCode = (gstin: string): string | null =>
  /^[0-9]{2}/.test(gstin.trim()) ? gstin.trim().slice(0, 2) : null
