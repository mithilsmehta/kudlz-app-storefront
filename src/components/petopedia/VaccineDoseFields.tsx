"use client"

/**
 * The "add vaccines" rows: pick a vaccine (or type an "Other"), pick the date.
 * Shared by Kudlz & Care's wellness book (PetVaccinations) and onboarding's
 * Health & Vaccines step, so both record doses the same way. With `perPage`
 * (the book) the rows turn like pages, and adding one turns to its page.
 */

import { Plus, Trash2 } from "@/components/icons"
import { newDoseRow, OTHER_VACCINE, todayIso, type DoseRow, type VaccineDefinition } from "@/lib/vaccinations"
import { BookPage, useBookPages } from "./BookPages"

export const DOSE_FIELD =
  "h-11 w-full min-w-0 max-w-full rounded-[12px] border border-[#dddee9] bg-white px-3 text-[14px] text-kudlz-primary focus:border-kudlz-primary focus:outline-none"
export const DOSE_LABEL = "mb-1.5 block text-[12px] font-semibold uppercase tracking-[0.1em] text-[#7e7fab]"

export default function VaccineDoseFields({
  rows,
  onChange,
  options,
  perPage,
}: {
  rows: DoseRow[]
  onChange: (rows: DoseRow[]) => void
  options: VaccineDefinition[]
  perPage?: number
}) {
  const updateRow = (id: number, changes: Partial<DoseRow>) =>
    onChange(rows.map((r) => (r.id === id ? { ...r, ...changes } : r)))
  const pages = useBookPages(rows.length, perPage)

  const addRow = () => {
    onChange([...rows, newDoseRow()])
    if (perPage) pages.turnTo(Math.floor(rows.length / perPage))
  }

  const fields = pages.slice(rows).map((row) => {
    const i = rows.indexOf(row)
    const chosen = options.find((v) => v.key === row.vaccine)
    return (
      <div key={row.id} className="min-w-0 space-y-3 rounded-[16px] border border-[#f2f3f8] p-4">
        {rows.length > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-semibold text-kudlz-primary">Vaccine {i + 1}</p>
            <button
              type="button"
              onClick={() => onChange(rows.filter((r) => r.id !== row.id))}
              aria-label={`Remove vaccine ${i + 1}`}
              className="rounded-full p-1.5 text-[#9596bb] transition-colors hover:bg-[#f2f3f8] hover:text-kudlz-primary"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <label className="block min-w-0">
          <span className={DOSE_LABEL}>Vaccine</span>
          {/* Short option labels: a native menu is as wide as its
              longest option, and the descriptions ran off a phone. */}
          <select
            className={DOSE_FIELD}
            value={row.vaccine}
            onChange={(e) => updateRow(row.id, { vaccine: e.target.value })}
          >
            <option value="">Choose a vaccine</option>
            {options.map((v) => (
              <option key={v.key} value={v.key}>
                {v.name}
              </option>
            ))}
            <option value={OTHER_VACCINE}>Other</option>
          </select>
          {chosen && <span className="mt-1.5 block text-[12px] text-[#7e7fab]">{chosen.hint}</span>}
        </label>

        {row.vaccine === OTHER_VACCINE && (
          <label className="block min-w-0">
            <span className={DOSE_LABEL}>Vaccine name</span>
            <input
              className={DOSE_FIELD}
              value={row.otherName}
              onChange={(e) => updateRow(row.id, { otherName: e.target.value.slice(0, 60) })}
              placeholder="e.g. Lyme disease"
            />
          </label>
        )}

        <label className="block min-w-0">
          <span className={DOSE_LABEL}>Date given</span>
          <input
            type="date"
            className={DOSE_FIELD}
            value={row.date}
            max={todayIso()}
            onChange={(e) => updateRow(row.id, { date: e.target.value })}
          />
        </label>
      </div>
    )
  })

  return (
    <>
      {perPage ? (
        <BookPage pages={pages} className="space-y-3">
          {fields}
        </BookPage>
      ) : (
        fields
      )}

      <button
        type="button"
        onClick={addRow}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-dashed border-[#cbccdd] py-2.5 text-[13.5px] font-semibold text-kudlz-primary transition-colors hover:bg-[#f2f3f8]"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add another vaccine
      </button>
    </>
  )
}
