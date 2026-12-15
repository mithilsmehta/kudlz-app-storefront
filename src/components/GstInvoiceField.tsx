"use client"

/**
 * ============================================================
 * GST INVOICE
 * ============================================================
 *
 * Lets a business buying from the store put its own GSTIN and registered name
 * on the tax invoice, so it can claim the GST back as input tax credit. Without
 * the buyer's GSTIN on the document that credit cannot be claimed at all, which
 * is the whole reason this field exists — it is not a preference, it is the
 * difference between the GST on the order being recoverable and being a cost.
 *
 * ── WHERE THE VALUE GOES ────────────────────────────────────────────────────
 *
 * Onto the cart's metadata, which is carried to the order when the cart is
 * completed, and which the invoice generator then prints under "Billed to".
 * Nothing is written to the customer record: a GSTIN belongs to a company, and
 * one person may well order for their employer and then for themselves.
 *
 * It IS remembered in this browser's localStorage, so a repeat buyer does not
 * retype fifteen characters every order. That is why the collapsed state shows
 * the saved value with a Change button rather than an empty field.
 *
 * ── WHY THE STATE MISMATCH IS A WARNING AND NOT AN ERROR ────────────────────
 *
 * A GSTIN begins with the state it was issued in. When that differs from the
 * delivery state, the invoice is inter-state (IGST) while the goods may move
 * within one state, or the reverse — a real and common situation for a company
 * registered in one state and receiving at a site in another, and their
 * accountant's call to make rather than ours. So it is said out loud, not
 * blocked.
 */

import { useEffect, useState } from "react"

import { fieldClass } from "@/components/FormField"
import { checkGstin, gstinStateCode } from "@/lib/gstin"

export type GstInvoiceDetails = {
  gstin: string
  /** The name the GSTIN is registered to — what must appear on the invoice. */
  legal_name: string
}

const STORAGE_KEY = "@gst_invoice"

export const readStoredGstInvoice = (): GstInvoiceDetails | null => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as GstInvoiceDetails
    return parsed?.gstin && parsed?.legal_name ? parsed : null
  } catch {
    return null
  }
}

const storeGstInvoice = (details: GstInvoiceDetails | null) => {
  try {
    if (details) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(details))
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* Private browsing, or storage disabled. The order still carries the value. */
  }
}

/**
 * GSTIN numeric state prefix → the two-letter code Medusa stores as `province`.
 * Only used to decide whether to show the mismatch note, so an unknown prefix
 * shows nothing rather than guessing.
 */
const STATE_CODE_BY_NUMBER: Record<string, string> = {
  "01": "JK", "02": "HP", "03": "PB", "04": "CH", "05": "UK", "06": "HR",
  "07": "DL", "08": "RJ", "09": "UP", "10": "BR", "11": "SK", "12": "AR",
  "13": "NL", "14": "MN", "15": "MZ", "16": "TR", "17": "ML", "18": "AS",
  "19": "WB", "20": "JH", "21": "OR", "22": "CT", "23": "MP", "24": "GJ",
  "26": "DH", "27": "MH", "29": "KA", "30": "GA", "31": "LD", "32": "KL",
  "33": "TN", "34": "PY", "35": "AN", "36": "TG", "37": "AP", "38": "LA",
}

export default function GstInvoiceField({
  value,
  onChange,
  billingStateCode,
}: {
  /** The details currently on the cart, or null when GST invoicing is off. */
  value: GstInvoiceDetails | null
  /** Called with the new details, or null to take them off the cart. */
  onChange: (details: GstInvoiceDetails | null) => void
  /** Two-letter billing-address state, e.g. "GJ". Only used for the mismatch note. */
  billingStateCode?: string | null
}) {
  const [editing, setEditing] = useState(false)
  const [gstin, setGstin] = useState("")
  const [legalName, setLegalName] = useState("")
  const [error, setError] = useState<string | null>(null)

  /*
   * Read from storage in an effect rather than during render: on the server
   * there is no localStorage, and reading it while rendering would make the
   * first client paint disagree with the server's HTML.
   *
   * Deliberately does NOT tick the checkbox. Applying a company's GSTIN to an
   * order nobody asked to be a company order is how a personal purchase ends up
   * on a business's books.
   */
  const [remembered, setRemembered] = useState<GstInvoiceDetails | null>(null)
  useEffect(() => {
    setRemembered(readStoredGstInvoice())
  }, [])

  const active = value !== null
  const shown = value ?? remembered

  const openEditor = () => {
    setGstin(shown?.gstin ?? "")
    setLegalName(shown?.legal_name ?? "")
    setError(null)
    setEditing(true)
  }

  const toggle = (checked: boolean) => {
    if (!checked) {
      onChange(null)
      setEditing(false)
      return
    }
    /*
     * Ticking the box with a remembered GSTIN applies it straight away — the
     * repeat case, and the one the collapsed layout is built around. With
     * nothing remembered it opens the form instead.
     */
    if (remembered) onChange(remembered)
    else openEditor()
  }

  const save = () => {
    const cleaned = gstin.trim().toUpperCase()
    const name = legalName.trim()

    const check = checkGstin(cleaned)
    if (!check.valid) {
      setError(check.reason)
      return
    }
    if (!name) {
      setError("Enter the company name exactly as it is registered under this GSTIN.")
      return
    }

    const details = { gstin: cleaned, legal_name: name }
    storeGstInvoice(details)
    setRemembered(details)
    onChange(details)
    setEditing(false)
    setError(null)
  }

  const stateOfGstin = shown ? gstinStateCode(shown.gstin) : null
  const mismatch =
    active &&
    !editing &&
    stateOfGstin !== null &&
    billingStateCode != null &&
    STATE_CODE_BY_NUMBER[stateOfGstin] !== undefined &&
    STATE_CODE_BY_NUMBER[stateOfGstin] !== billingStateCode.toUpperCase()

  return (
    <div className="mb-3 rounded-[16px] border border-kudlz-border bg-white px-4 py-3.5 md:px-5">
      <div className="flex items-start justify-between gap-4">
        <label className="flex min-w-0 cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={active || editing}
            onChange={(e) => toggle(e.target.checked)}
            className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-kudlz-primary"
          />

          <span className="min-w-0">
            <span className="block text-[14.5px] font-bold text-kudlz-primary">
              Use GST Invoice
            </span>

            {/* The saved value is shown whether or not the box is ticked, so
                the shopper can see what ticking it would apply. */}
            {!editing &&
              (shown ? (
                <span className="mt-1 block truncate text-[13.5px] leading-[1.6] text-[#8283ae]">
                  {shown.gstin}
                  <br />
                  {shown.legal_name}
                </span>
              ) : (
                <span className="mt-1 block text-[13.5px] leading-[1.6] text-[#8283ae]">
                  Add your GSTIN to claim input tax credit on this order.
                </span>
              ))}
          </span>
        </label>

        {shown && !editing && (
          <button
            type="button"
            onClick={openEditor}
            className="shrink-0 text-[13.5px] font-bold text-[#7778a7] transition-opacity hover:opacity-75"
          >
            Change
          </button>
        )}
      </div>

      {mismatch && (
        <p className="mt-2.5 rounded-[10px] bg-kudlz-coral-light px-3 py-2 text-[12.5px] leading-4 text-[#5e6097]">
          This GSTIN is registered in a different state from the billing
          address. A business is normally billed at its registered address —
          check the GSTIN and billing address are what your accounts expect.
        </p>
      )}

      {editing && (
        <div className="mt-3.5 space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-semibold text-[#52538f]">
              GSTIN
            </span>
            <input
              className={fieldClass}
              value={gstin}
              /* Upper-cased as they type, because a GSTIN always is. Correcting
                 it silently on save makes the field look like it rejected what
                 they entered. */
              onChange={(e) => setGstin(e.target.value.toUpperCase())}
              maxLength={15}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              placeholder="24ACFFS9201G1ZA"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[11px] font-semibold text-[#52538f]">
              Company name
            </span>
            <input
              className={fieldClass}
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              autoComplete="organization"
              placeholder="Name as registered under this GSTIN"
            />
          </label>

          {error && (
            <p className="text-[13px] font-semibold text-[#b4482f]">{error}</p>
          )}

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={save}
              className="rounded-full bg-kudlz-primary px-5 py-2 text-[14px] font-semibold text-white transition-colors hover:bg-kudlz-dark"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false)
                setError(null)
                /* Cancelling with nothing applied leaves the box unticked, so
                   the UI never shows GST invoicing on with no GSTIN behind it. */
                if (!value) onChange(null)
              }}
              className="rounded-full border border-kudlz-border px-5 py-2 text-[14px] font-semibold text-[#5c5d96] transition-colors hover:bg-[#f2f3f8]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
