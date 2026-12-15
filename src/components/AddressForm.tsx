"use client"

/**
 * Shared address form.
 *
 * Existing functionality preserved:
 * - India-only address
 * - State/province selection
 * - GST-compatible province code
 * - 10-digit phone validation
 * - +91 prefix
 * - Submit validation
 * - Loading state
 */

import { useId, useState } from "react"

import { Address } from "@/lib/api"

import { fieldClass } from "@/components/FormField"

import { INDIA_STATES, INDIA_UNION_TERRITORIES } from "@/lib/india-states"

import Spinner from "@/components/Spinner"
import ErrorBanner from "@/components/ErrorBanner"

export type AddressFormValues = {
  first_name: string
  last_name: string
  address_1: string
  city: string
  province: string
  postal_code: string
  phone: string
  /**
   * What the customer calls this address — "Home", "Office", or anything they
   * typed under Other.
   *
   * Stored in Medusa's own `address_name` column, which already exists on
   * customer addresses and is accepted by the store API's create and update
   * validators. No backend change was needed for this, and nothing here is
   * stashed in metadata.
   *
   * Optional: empty means the customer did not label it, and the address is
   * saved and usable exactly as before.
   */
  address_name: string
}

export const emptyAddressForm: AddressFormValues = {
  first_name: "",
  last_name: "",
  address_1: "",
  city: "",
  province: "",
  postal_code: "",
  phone: "",
  address_name: "",
}

export const addressToForm = (addr: Address): AddressFormValues => ({
  first_name: addr.first_name,
  last_name: addr.last_name,
  address_1: addr.address_1,
  city: addr.city,
  province: addr.province ?? "",
  postal_code: addr.postal_code,

  phone: addr.phone.replace("+91", ""),
  address_name: addr.address_name ?? "",
})

/**
 * The two labels offered as one-tap choices. Anything else the customer types
 * under "Other" is stored verbatim — these are a shortcut, not a closed set, so
 * an address named "Mum's place" is as valid as one named "Home".
 */
const PRESET_LABELS = ["Home", "Office"] as const

export default function AddressForm({
  title,
  values,
  onChange,
  onSubmit,
  submitLabel,
  onCancel,
  isSaving = false,
}: {
  title: string
  values: AddressFormValues
  onChange: (values: AddressFormValues) => void
  onSubmit: () => Promise<void> | void
  submitLabel: string
  onCancel?: () => void
  isSaving?: boolean
}) {
  const [error, setError] = useState<string | null>(null)
  /** Per-field messages shown under each input (QA BUG-11). */
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof AddressFormValues, string>>>({})
  const errorId = useId()

  const a11y = (key: keyof AddressFormValues) => ({
    "aria-required": true,
    "aria-invalid": fieldErrors[key] ? true : undefined,
    "aria-describedby": fieldErrors[key] ? `${errorId}-${key}` : undefined,
  })

  const fieldError = (key: keyof AddressFormValues) =>
    fieldErrors[key] ? (
      <span id={`${errorId}-${key}`} className="mt-1 block text-[12px] text-[#b4482f]">
        {fieldErrors[key]}
      </span>
    ) : null

  /*
   * Whether the Other branch is open.
   *
   * Held as its own state rather than derived from `address_name` on every
   * render, because the two are not the same question. A customer who taps
   * Other and has not typed anything yet has an empty `address_name`, which is
   * indistinguishable from "no label chosen" — deriving it would snap the input
   * shut the moment they cleared the field to retype.
   *
   * Seeded from the value so editing a saved address called "Mum's place"
   * opens with Other already selected and the name in the box.
   */
  const [useCustomLabel, setUseCustomLabel] = useState(
    () =>
      Boolean(values.address_name) &&
      !PRESET_LABELS.includes(
        values.address_name as (typeof PRESET_LABELS)[number],
      ),
  )

  const set = (key: keyof AddressFormValues, value: string) => {
    if (fieldErrors[key]) setFieldErrors(({ [key]: _, ...rest }) => rest)
    onChange({
      ...values,
      [key]: value,
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const {
      first_name,
      last_name,
      address_1,
      city,
      province,
      postal_code,
      phone,
    } = values

    /*
     * Pincode length is its own message: Shiprocket rejects a malformed
     * pincode outright, days later, as an order that was never dispatched.
     */
    const errors: Partial<Record<keyof AddressFormValues, string>> = {}
    if (!first_name) errors.first_name = "Enter your first name."
    if (!last_name) errors.last_name = "Enter your last name."
    if (!address_1) errors.address_1 = "Enter your street address."
    if (!city) errors.city = "Enter your city."
    if (!postal_code) errors.postal_code = "Enter your pincode."
    else if (postal_code.length !== 6) errors.postal_code = "Pincode must be 6 digits."
    if (!province) errors.province = "Select your state."
    if (!phone) errors.phone = "Enter your phone number."
    else if (phone.length !== 10) errors.phone = "Phone number must be 10 digits."

    setFieldErrors(errors)
    if (Object.keys(errors).length) {
      setError("Please fix the highlighted fields.")
      const form = e.currentTarget as HTMLFormElement
      // After the re-render that marks the fields invalid.
      requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus())

      return
    }

    /*
     * The label itself is optional — an unlabelled address saves fine. But
     * choosing Other and leaving the box empty is the one combination that
     * cannot be honoured, so it is caught here rather than saved as a blank
     * name that looks like the choice was lost.
     */
    if (useCustomLabel && !values.address_name.trim()) {
      setError("Give this address a name, or choose Home or Office instead.")

      return
    }

    setError(null)

    await onSubmit()
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="
        rounded-[16px]

        border
        border-[#e0e0eb]

        bg-white

        p-5

        shadow-[0_5px_20px_rgba(26,28,107,0.04)]

        md:p-6
      "
    >
      {/* HEADER */}

      <div
        className="
          mb-5
        "
      >
        <p
          className="
            text-[10px]
            font-bold
            uppercase
            tracking-[0.12em]

            text-[#7778a7]
          "
        >
          Delivery details
        </p>

        <h2
          className="
            mt-1

            font-display
            text-[20px]
            font-semibold

            text-kudlz-primary
          "
        >
          {title}
        </h2>
      </div>

      {/* NAME */}

      <div
        className="
          grid
          grid-cols-1
          gap-3

          sm:grid-cols-2
        "
      >
        <label className="block">
          <span
            className="
              mb-1.5
              block

              text-[11px]
              font-semibold

              text-[#52538f]
            "
          >
            First Name
          </span>

          <input
            className={fieldClass}
            value={values.first_name}
            {...a11y("first_name")}
            onChange={(e) => set("first_name", e.target.value)}
            autoComplete="given-name"
            placeholder="First Name"
          />
          {fieldError("first_name")}
        </label>

        <label className="block">
          <span
            className="
              mb-1.5
              block

              text-[11px]
              font-semibold

              text-[#52538f]
            "
          >
            Last Name
          </span>

          <input
            className={fieldClass}
            value={values.last_name}
            {...a11y("last_name")}
            onChange={(e) => set("last_name", e.target.value)}
            autoComplete="family-name"
            placeholder="Last Name"
          />
          {fieldError("last_name")}
        </label>
      </div>

      {/* STREET */}

      <label
        className="
          mt-3
          block
        "
      >
        <span
          className="
            mb-1.5
            block

            text-[11px]
            font-semibold

            text-[#52538f]
          "
        >
          Street Address
        </span>

        <input
          className={fieldClass}
          value={values.address_1}
          {...a11y("address_1")}
          onChange={(e) => set("address_1", e.target.value)}
          autoComplete="street-address"
          placeholder="House no., street, area"
        />
        {fieldError("address_1")}
      </label>

      {/* CITY + PINCODE */}

      <div
        className="
          mt-3

          grid
          grid-cols-1
          gap-3

          sm:grid-cols-2
        "
      >
        <label className="block">
          <span
            className="
              mb-1.5
              block

              text-[11px]
              font-semibold

              text-[#52538f]
            "
          >
            City
          </span>

          <input
            className={fieldClass}
            value={values.city}
            {...a11y("city")}
            onChange={(e) => set("city", e.target.value)}
            autoComplete="address-level2"
            placeholder="City"
          />
          {fieldError("city")}
        </label>

        <label className="block">
          <span
            className="
              mb-1.5
              block

              text-[11px]
              font-semibold

              text-[#52538f]
            "
          >
            Pincode
          </span>

          <input
            className={fieldClass}
            value={values.postal_code}
            {...a11y("postal_code")}
            onChange={(e) =>
              set(
                "postal_code",
                e.target.value.replace(/[^0-9]/g, "").slice(0, 6),
              )
            }
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            placeholder="110001"
          />
          {fieldError("postal_code")}
        </label>
      </div>

      {/* STATE */}

      <label
        className="
          mt-3
          block
        "
      >
        <span
          className="
            mb-1.5
            block

            text-[11px]
            font-semibold

            text-[#52538f]
          "
        >
          State
        </span>

        <select
          className={fieldClass}
          value={values.province}
          {...a11y("province")}
          onChange={(e) => set("province", e.target.value)}
          autoComplete="address-level1"
        >
          <option value="">Select State</option>

          <optgroup label="States">
            {INDIA_STATES.map((state) => (
              <option key={state.code} value={state.code}>
                {state.name}
              </option>
            ))}
          </optgroup>

          <optgroup label="Union Territories">
            {INDIA_UNION_TERRITORIES.map((state) => (
              <option key={state.code} value={state.code}>
                {state.name}
              </option>
            ))}
          </optgroup>
        </select>
        {fieldError("province")}
      </label>

      {/* PHONE */}

      <label
        className="
          mt-3
          block
        "
      >
        <span
          className="
            mb-1.5
            block

            text-[11px]
            font-semibold

            text-[#52538f]
          "
        >
          Phone Number
        </span>

        <span
          className="
            flex
            gap-2
          "
        >
          <span
            className="
              flex
              h-[48px]
              shrink-0
              items-center

              rounded-[10px]

              border
              border-[#e3e4ed]

              bg-[#f2f3f8]

              px-3.5

              text-[13px]
              font-semibold

              text-[#52538f]
            "
          >
            +91
          </span>

          <input
            className={fieldClass}
            value={values.phone}
            {...a11y("phone")}
            onChange={(e) =>
              set("phone", e.target.value.replace(/[^0-9]/g, "").slice(0, 10))
            }
            inputMode="numeric"
            autoComplete="tel-national"
            maxLength={10}
            placeholder="98765 43210"
          />
        </span>
        {fieldError("phone")}
      </label>

      {/* ======================================================
          ADDRESS TYPE
         ======================================================

         Saved to Medusa's own `address_name` column, so it is a
         real property of the address rather than a note kept on
         the side — it comes back from the API on every read and
         shows on the address cards in the account area and at
         checkout.

         A fieldset of radios rather than styled buttons: this is
         a single choice from a short list, which is what radios
         are, and it gets arrow-key navigation and screen-reader
         grouping for free. The inputs are visually hidden and the
         labels carry the pill styling.
      */}

      <fieldset className="mt-5">
        <legend className="mb-1.5 block text-[11px] font-semibold text-[#52538f]">
          Save this address as{" "}
          <span className="font-normal text-[#8283ae]">(optional)</span>
        </legend>

        <div className="flex flex-wrap gap-2">
          {PRESET_LABELS.map((label) => {
            const selected = !useCustomLabel && values.address_name === label

            return (
              <label
                key={label}
                className={`cursor-pointer rounded-full border px-4 py-2 text-[13px] font-semibold transition-colors ${
                  selected
                    ? "border-kudlz-coral bg-kudlz-coral-light text-kudlz-coral-ink"
                    : "border-[#e3e4ed] bg-white text-[#52538f] hover:border-[#babbd2]"
                }`}
              >
                <input
                  type="radio"
                  name="address_name_choice"
                  className="sr-only"
                  checked={selected}
                  onChange={() => {
                    setUseCustomLabel(false)
                    set("address_name", label)
                  }}
                />
                {label}
              </label>
            )
          })}

          <label
            className={`cursor-pointer rounded-full border px-4 py-2 text-[13px] font-semibold transition-colors ${
              useCustomLabel
                ? "border-kudlz-coral bg-kudlz-coral-light text-kudlz-coral-ink"
                : "border-[#e3e4ed] bg-white text-[#52538f] hover:border-[#babbd2]"
            }`}
          >
            <input
              type="radio"
              name="address_name_choice"
              className="sr-only"
              checked={useCustomLabel}
              onChange={() => {
                setUseCustomLabel(true)
                /*
                  Cleared so the box opens empty rather than pre-filled with
                  "Home" for somebody who has just said it is not their home.
                */
                set("address_name", "")
              }}
            />
            Other
          </label>
        </div>

        {useCustomLabel && (
          <input
            className={`${fieldClass} mt-2.5`}
            value={values.address_name}
            onChange={(e) => set("address_name", e.target.value.slice(0, 40))}
            maxLength={40}
            placeholder="e.g. Mum's place, Warehouse, Clinic"
            aria-label="Name this address"
            autoFocus
          />
        )}
      </fieldset>

      <ErrorBanner message={error} />

      {/* SUBMIT */}

      <button
        type="submit"
        disabled={isSaving}
        className="
          mt-6

          flex
          h-[48px]
          w-full
          items-center
          justify-center
          gap-2

          rounded-[10px]

          bg-kudlz-primary

          text-[13px]
          font-semibold

          text-white

          shadow-[0_4px_12px_rgba(34,36,112,0.15)]

          transition-all

          hover:bg-kudlz-dark

          disabled:cursor-not-allowed
          disabled:opacity-70
        "
      >
        {isSaving ? (
          <Spinner
            className="
              h-4
              w-4

              text-white
            "
            label="Saving"
          />
        ) : (
          submitLabel
        )}
      </button>

      {/* CANCEL */}

      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          disabled={isSaving}
          className="
            mt-2.5

            h-[46px]
            w-full

            rounded-[10px]

            border
            border-[#e3e4ed]

            bg-white

            text-[12px]
            font-semibold

            text-[#575892]

            transition-colors

            hover:bg-[#f2f3f8]
            hover:text-kudlz-primary

            disabled:opacity-60
          "
        >
          Cancel
        </button>
      )}
    </form>
  )
}
