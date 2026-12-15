"use client"

/** My Addresses — port of apps/mobile-ios/app/addresses.tsx. */

import { useEffect, useState } from "react"
import { MapPin, Plus, CheckCircle, Edit2, Trash2 } from "@/components/icons"
import {
  Address,
  createCustomerAddress,
  deleteCustomerAddress,
  getCustomerAddresses,
  updateCustomerAddress,
} from "@/lib/api"
import { useRequireAuth } from "@/lib/useRequireAuth"
import AddressForm, {
  AddressFormValues,
  addressToForm,
  emptyAddressForm,
} from "@/components/AddressForm"
import AccountSubPage from "@/components/account/AccountSubPage"
import Spinner from "@/components/Spinner"
import ConfirmDialog from "@/components/ConfirmDialog"
import ErrorBanner from "@/components/ErrorBanner"

export default function AddressesPage() {
  const { isReady } = useRequireAuth()

  const [addresses, setAddresses] = useState<Address[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<AddressFormValues>(emptyAddressForm)
  const [pendingDelete, setPendingDelete] = useState<Address | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadAddresses = async () => {
    setIsLoading(true)
    try {
      setAddresses(await getCustomerAddresses())
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (isReady) loadAddresses()
  }, [isReady])

  const resetForm = () => {
    setForm(emptyAddressForm)
    setEditingId(null)
    setShowForm(false)
    setError(null)
  }

  const handleSave = async () => {
    setIsSaving(true)
    setError(null)
    try {
      const payload = {
        first_name: form.first_name,
        last_name: form.last_name,
        address_1: form.address_1,
        city: form.city,
        // Medusa's `province`. Carried through because the backend's GST
        // provider reads it to choose CGST + SGST over IGST; dropping it here
        // would make every order placed against this address inter-state.
        province: form.province,
        postal_code: form.postal_code,
        phone: `+91${form.phone}`,
        /*
         * What the customer calls this address — "Home", "Office", or their own
         * name for it. Medusa's own column; trimmed, and sent as an empty
         * string when unlabelled so that clearing a label on an existing
         * address actually clears it rather than leaving the old one behind.
         */
        address_name: form.address_name.trim(),
      }
      const updated = editingId
        ? await updateCustomerAddress(editingId, payload)
        : await createCustomerAddress({
            ...payload,
            is_default_shipping: addresses.length === 0,
          })
      setAddresses(updated)
      resetForm()
    } catch (e: any) {
      setError(e?.message || "Failed to save address.")
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (addr: Address) => {
    setPendingDelete(null)
    setError(null)
    try {
      await deleteCustomerAddress(addr.id)
      await loadAddresses()
    } catch (e: any) {
      setError(e?.message || "Failed to delete address.")
    }
  }

  const handleSetDefault = async (addr: Address) => {
    setError(null)
    try {
      setAddresses(
        await updateCustomerAddress(addr.id, { is_default_shipping: true }),
      )
    } catch (e: any) {
      setError(e?.message || "Failed to set default address.")
    }
  }

  /*
   * The auth half of this guard moved into AccountSubPage, which holds every
   * account page's back bar, nav rail and sign-in redirect. What is left is this
   * page's own load.
   */
  if (!isReady || isLoading) {
    return (
      <AccountSubPage title="My Addresses">
        <div className="flex justify-center py-16">
          <Spinner
            className="h-8 w-8 text-kudlz-primary"
            label="Loading addresses"
          />
        </div>
      </AccountSubPage>
    )
  }

  return (
    <AccountSubPage title="My Addresses">
      <div className="mx-auto max-w-2xl">
        <ErrorBanner message={error} />

        {showForm ? (
          <AddressForm
            /*
              Keyed so switching which address is being edited remounts the
              form. AddressForm seeds its "Other" toggle from the value it is
              first given, via a useState initialiser that runs once — without
              this, going from an address named "Mum's place" to one named
              "Home" would keep the custom-name box open.
            */
            key={editingId ?? "new"}
            title={editingId ? "Edit Address" : "Add New Address"}
            values={form}
            onChange={setForm}
            onSubmit={handleSave}
            submitLabel={editingId ? "Save Changes" : "Save Address"}
            onCancel={addresses.length > 0 ? resetForm : undefined}
            isSaving={isSaving}
          />
        ) : (
          <>
            {addresses.length === 0 ? (
              <div className="flex flex-col items-center px-8 py-12 text-center">
                <MapPin
                  className="h-14 w-14 text-[#d3d3e3]"
                  aria-hidden="true"
                />
                <p className="mt-4 text-lg font-bold text-kudlz-primary">
                  No saved addresses
                </p>
                <p className="mt-1.5 text-sm text-[#4b4d70]">
                  Add an address to speed up checkout.
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {addresses.map((addr) => (
                  <li
                    key={addr.id}
                    className="rounded-[28px] border border-kudlz-border bg-white p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      {/*
                        The customer's own name for this address, when they gave
                        one. First in the row because it is what they scan for —
                        "the office one" is how somebody picks between two
                        addresses with the same name on them.
                      */}
                      {addr.address_name && (
                        <span className="rounded-full bg-kudlz-surface px-2.5 py-0.5 text-[12px] font-bold text-[#4b4d70]">
                          {addr.address_name}
                        </span>
                      )}

                      <p className="text-[16px] font-bold text-kudlz-primary">
                        {addr.first_name} {addr.last_name}
                      </p>
                      {addr.is_default_shipping && (
                        <span className="rounded bg-kudlz-coral-light px-1.5 py-0.5 text-[11px] font-extrabold text-kudlz-primary">
                          DEFAULT
                        </span>
                      )}
                    </div>
                    <address className="mt-1 space-y-0.5 text-[14px] not-italic text-[#4b4d70]">
                      <p>{addr.address_1}</p>
                      <p>
                        {addr.city} - {addr.postal_code}
                      </p>
                      <p>{addr.phone}</p>
                    </address>

                    <div className="mt-3 flex flex-wrap gap-4 border-t border-kudlz-divider pt-3">
                      {!addr.is_default_shipping && (
                        <button
                          type="button"
                          onClick={() => handleSetDefault(addr)}
                          className="flex items-center gap-1.5 text-[14px] font-semibold text-kudlz-primary"
                        >
                          <CheckCircle
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Set Default
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setForm(addressToForm(addr))
                          setEditingId(addr.id)
                          setShowForm(true)
                        }}
                        className="flex items-center gap-1.5 text-[14px] font-semibold text-[#4b4d70]"
                      >
                        <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(addr)}
                        className="flex items-center gap-1.5 text-[14px] font-semibold text-[#b4482f]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <button
              type="button"
              onClick={() => {
                setForm(emptyAddressForm)
                setEditingId(null)
                setShowForm(true)
              }}
              className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-kudlz-primary bg-white text-[16px] font-semibold text-kudlz-primary transition-colors hover:bg-kudlz-coral-light"
            >
              <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
              Add New Address
            </button>
          </>
        )}
      </div>

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete Address"
        message={
          pendingDelete
            ? `Remove "${pendingDelete.address_1}, ${pendingDelete.city}"?`
            : ""
        }
        confirmLabel="Delete"
        destructive
        onConfirm={() => pendingDelete && handleDelete(pendingDelete)}
        onCancel={() => setPendingDelete(null)}
      />
    </AccountSubPage>
  )
}
