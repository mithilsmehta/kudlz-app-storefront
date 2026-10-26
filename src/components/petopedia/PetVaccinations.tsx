"use client"

/**
 * A signed-in customer's own pet: its breed, its vaccination/deworming log and
 * the suggested next dose of each, on Kudlz & Care's wellness section.
 *
 * Everything is saved on the pet (POST /store/pets/:id), so it is the same data
 * My Pets holds. Breed is picked from the same list onboarding uses
 * (lib/pets.ts breedsFor); the vaccine list follows the species — vaccines
 * differ between dogs and cats, not between breeds. "Other" takes a typed name
 * for anything not listed. Next-due dates come from lib/vaccinations.ts's
 * common schedule and are always labelled as suggestions.
 */

import { useEffect, useMemo, useState } from "react"

import { CalendarDays, Plus, Trash2 } from "@/components/icons"
import ErrorBanner from "@/components/ErrorBanner"
import Spinner from "@/components/Spinner"
import { updatePet, type Pet, type PetVaccination } from "@/lib/api"
import { breedsFor } from "@/lib/pets"
import {
  formatVaccineDate,
  newDoseRow as newRow,
  OTHER_VACCINE,
  doseLog,
  rowsToDoses,
  VACCINE_SCHEDULE,
  vaccineProgress,
  type DoseRow,
  type VaccineSpecies,
  type VaccineStatus,
} from "@/lib/vaccinations"
import { BookPage, useBookPages } from "./BookPages"
import VaccineDoseFields, { DOSE_FIELD as FIELD, DOSE_LABEL as LABEL } from "./VaccineDoseFields"

const STATUS: Record<VaccineStatus, { label: string; className: string; dot: string }> = {
  overdue: { label: "Overdue", className: "bg-[#f2f3f8] text-[#4f508d]", dot: "bg-[#7f80ac]" },
  "due-soon": { label: "Due soon", className: "bg-[#f2f3f8] text-[#5d5f96]", dot: "bg-[#ff7b00]" },
  "up-to-date": { label: "Up to date", className: "bg-[#f2f3f8] text-[#393a7f]", dot: "bg-[#545691]" },
  upcoming: { label: "Upcoming", className: "bg-[#f2f3f8] text-[#51528e]", dot: "bg-[#acadc9]" },
}

export default function PetVaccinations({
  pet: savedPet,
  onSaved,
  showBreed = true,
  perPage,
}: {
  pet: Pet
  onSaved: (pet: Pet) => void
  /** Off in the Wellness Book, whose ID page already shows the breed. */
  showBreed?: boolean
  /** Wellness Book: vaccines per page, turned like a book's pages. Unset shows them all. */
  perPage?: number
}) {
  /* The latest saved copy: the parent's list refreshes in the background, and a
     second dose added before it lands must build on the first, not on the old list. */
  const [pet, setPet] = useState(savedPet)
  useEffect(() => setPet(savedPet), [savedPet])
  const species: VaccineSpecies | null = pet.type === "dog" || pet.type === "cat" ? pet.type : null
  const log = useMemo(() => pet.vaccinations ?? [], [pet.vaccinations])
  const progress = useMemo(() => (species ? vaccineProgress(log, species) : vaccineProgress(log, "dog")), [log, species])
  const options = species ? VACCINE_SCHEDULE[species] : []

  const breeds = useMemo(() => {
    const list = breedsFor(pet.type)
    return pet.breed && !list.includes(pet.breed) ? [pet.breed, ...list] : list
  }, [pet.type, pet.breed])

  const [adding, setAdding] = useState(log.length === 0)
  /* One row per vaccine being added; saved together. */
  const [rows, setRows] = useState<DoseRow[]>([newRow()])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // The book pages through single doses, so a 3rd dose of anything turns to page 2.
  const doses = useMemo(() => doseLog(log, progress), [log, progress])
  const pages = useBookPages(doses.length, perPage)
  const shownDoses = perPage ? pages.slice(doses) : []

  const save = async (changes: Partial<Pet>) => {
    setBusy(true)
    setError(null)
    try {
      const updated = await updatePet(pet.id, changes)
      setPet(updated)
      onSaved(updated)
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save. Please try again.")
      return false
    } finally {
      setBusy(false)
    }
  }

  const closeForm = () => {
    setRows([newRow()])
    setAdding(false)
    setError(null)
  }

  const addDoses = async (e: React.FormEvent) => {
    e.preventDefault()
    const { doses: entries, error: problem } = rowsToDoses(rows, options)
    if (problem) {
      setError(problem)
      return
    }
    const next = [...log, ...entries]
    if (!(await save({ vaccinations: next }))) return
    closeForm()
    // Turn to the page the first new dose landed on (pages run by date given).
    if (perPage) {
      const at = doseLog(next, []).findIndex((d) => d.entry === entries[0])
      if (at >= 0) pages.turnTo(Math.floor(at / perPage))
    }
  }

  /** Removes the most recent dose of one vaccine — for a dose entered by mistake. */
  const removeLatest = (key: string) => {
    const matches = (v: PetVaccination) =>
      key.startsWith("other:") ? v.vaccine === OTHER_VACCINE && `other:${v.name.toLowerCase()}` === key : v.vaccine === key
    const latest = log.filter(matches).sort((a, b) => a.date.localeCompare(b.date)).pop()
    if (!latest) return
    void save({ vaccinations: log.filter((v) => v !== latest) })
  }

  const counts = (["overdue", "due-soon", "up-to-date"] as const)
    .map((status) => ({ status, n: progress.filter((p) => p.status === status).length }))
    .filter((c) => c.n > 0)

  return (
    <div className="mt-6">
      {species && showBreed && (
        <label className="block">
          <span className={LABEL}>Breed</span>
          <select
            className={FIELD}
            value={pet.breed ?? ""}
            disabled={busy}
            onChange={(e) => void save({ breed: e.target.value || null })}
          >
            <option value="">Choose {pet.name}&apos;s breed</option>
            {breeds.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="mt-6 flex items-center justify-between gap-3 first:mt-0">
        <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#7e7fab]">Vaccinations</p>
        {!adding && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#f2f3f8] px-3 py-1.5 text-[12.5px] font-semibold text-kudlz-primary transition-colors hover:bg-[#e3e3ed]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add vaccination
          </button>
        )}
      </div>

      {counts.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {counts.map((c) => (
            <span key={c.status} className="rounded-full bg-[#f2f3f8] px-3 py-1 text-[12px] font-medium text-[#4f518d]">
              {c.n} {STATUS[c.status].label.toLowerCase()}
            </span>
          ))}
        </div>
      )}

      {progress.length > 0 ? (
        <div className="mt-3">
          <BookPage pages={pages}>
            <ul className="space-y-2.5">
              {perPage
                ? shownDoses.map((d) => {
                const status = STATUS[d.status]
                return (
                  <li key={`${d.entry.vaccine}:${d.name}:${d.entry.date}:${d.doseNo}`} className="rounded-[16px] bg-[#f2f3f8] px-4 py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex min-w-0 items-start gap-3">
                        <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#9596bb]" aria-hidden="true" />
                        <span className="min-w-0">
                          <span className="block truncate text-[14.5px] font-medium text-kudlz-primary">{d.name}</span>
                          <span className="block text-[12.5px] text-[#7e7fab]">
                            Dose {d.doseNo} · given {formatVaccineDate(d.entry.date)}
                          </span>
                          {d.next && (
                            <span className="mt-0.5 block text-[12.5px] font-medium text-[#4f518d]">
                              {d.next.label}: around {formatVaccineDate(d.next.date)}
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        {d.next && (
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${status.className}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} aria-hidden="true" />
                            {status.label}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => void save({ vaccinations: log.filter((v) => v !== d.entry) })}
                          disabled={busy}
                          aria-label={`Remove ${d.name} dose ${d.doseNo}`}
                          className="rounded-full p-1.5 text-[#9596bb] transition-colors hover:bg-[#f2f3f8] hover:text-kudlz-primary"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </span>
                    </div>
                  </li>
                )
              })
                : progress.map((p) => {
                const status = STATUS[p.status]
                return (
                  <li key={p.key} className="rounded-[16px] bg-[#f2f3f8] px-4 py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex min-w-0 items-start gap-3">
                        <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#9596bb]" aria-hidden="true" />
                        <span className="min-w-0">
                          <span className="block truncate text-[14.5px] font-medium text-kudlz-primary">{p.name}</span>
                          <span className="block text-[12.5px] text-[#7e7fab]">
                            {p.doses.length} {p.doses.length === 1 ? "dose" : "doses"} · last on {formatVaccineDate(p.lastDate)}
                          </span>
                          {p.next && (
                            <span className="mt-0.5 block text-[12.5px] font-medium text-[#4f518d]">
                              {p.next.label}: around {formatVaccineDate(p.next.date)}
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        {p.next && (
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${status.className}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} aria-hidden="true" />
                            {status.label}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeLatest(p.key)}
                          disabled={busy}
                          aria-label={`Remove the last ${p.name} dose`}
                          className="rounded-full p-1.5 text-[#9596bb] transition-colors hover:bg-[#f2f3f8] hover:text-kudlz-primary"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </span>
                    </div>
                  </li>
                )
              })}
            </ul>
          </BookPage>
        </div>
      ) : (
        !adding && (
          <p className="mt-3 text-[13px] text-[#7e7fab]">No vaccinations recorded for {pet.name} yet.</p>
        )
      )}

      {adding && (
        <form onSubmit={addDoses} className="mt-4 space-y-3">
          <VaccineDoseFields rows={rows} onChange={setRows} options={options} perPage={perPage} />

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-kudlz-primary px-5 text-[14px] font-semibold text-white disabled:opacity-70"
            >
              {busy ? (
                <Spinner className="h-4 w-4 text-white" label="Saving" />
              ) : rows.length > 1 ? (
                `Save ${rows.length} vaccines`
              ) : (
                "Save"
              )}
            </button>
            {log.length > 0 && (
              <button
                type="button"
                onClick={closeForm}
                className="h-11 rounded-full border border-[#dddee9] px-5 text-[14px] font-semibold text-kudlz-primary"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      <ErrorBanner message={error} />

      <p className="mt-4 text-[12px] leading-5 text-[#7e7fab]">
        Next dates are suggestions from a common schedule. Always follow your vet&apos;s advice for {pet.name}.
      </p>
    </div>
  )
}
