/**
 * What a mobile-number box keeps: the bare 10-digit Indian number, never more.
 *
 * The "+91" is shown beside the box, so a country code or trunk "0" that
 * arrives with a paste or browser autofill ("+91 91662 82927", "09166282927")
 * is dropped rather than eating into the 10 digits. Only stripped when there
 * are more than 10 digits, so a number that itself starts with 91 is kept.
 */
export const toMobileDigits = (value: string): string => {
  let digits = value.replace(/\D/g, "")
  if (digits.length > 10 && digits.startsWith("91")) digits = digits.slice(2)
  if (digits.length > 10 && digits.startsWith("0")) digits = digits.replace(/^0+/, "")
  return digits.slice(0, 10)
}
