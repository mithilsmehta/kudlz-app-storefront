/**
 * Pet Health & Wellness (KUDLZ Care › Wellness Book): which section a record
 * belongs to, the suggested next date the owner may choose to use, and saving
 * a dose together with its next-due reminder and certificate.
 *
 * The iOS and Android Wellness Books follow the same rules, so a dose saved in
 * one shows up in the same section everywhere:
 *   - Deworming: a vaccination record with details.category or details.vaccine "deworming".
 *   - Booster: any other vaccination record with details.dose_type "booster"; older rows
 *     without dose_type count as a booster once the vaccine's primary course is complete.
 *   - Vaccinations: the rest.
 *   - A dose's next due date is its linked reminder (record_id), not a field on the record.
 *
 * Nothing here decides a schedule. The suggested date is only offered as a
 * button the owner presses; until then the next due date stays empty.
 */

import {
  actOnPetReminder,
  createPetRecord,
  createPetReminder,
  deletePetReminder,
  updatePetRecord,
  updatePetReminder,
  uploadPetDocument,
  type PetRecord,
  type PetReminder,
  type ReminderCategory,
} from "@/lib/api"
import { OTHER_VACCINE, VACCINE_SCHEDULE, type VaccineSpecies } from "@/lib/vaccinations"

export type DoseSection = "vaccinations" | "deworming" | "boosters"

export const DOSE_REMINDER: Record<DoseSection, ReminderCategory> = {
  vaccinations: "vaccination",
  boosters: "booster",
  deworming: "deworming",
}

const DAY_MS = 24 * 3600 * 1000

const isDeworming = (r: PetRecord) => r.details?.category === "deworming" || r.details?.vaccine === "deworming"

/** Groups doses of one vaccine: the schedule key, or the typed name for "other". */
const groupKey = (r: PetRecord) => {
  const v = r.details?.vaccine
  return !v || v === OTHER_VACCINE ? `other:${r.title.trim().toLowerCase()}` : v
}

/** Sorts every vaccination record into its section (see the header). */
export function doseSections(records: PetRecord[], species: VaccineSpecies) {
  const doses = records.filter((r) => r.kind === "vaccination")
  const out: Record<DoseSection, PetRecord[]> = { vaccinations: [], deworming: [], boosters: [] }
  const position = new Map<string, number>()
  const seen = new Map<string, number>()
  for (const r of [...doses].sort((a, b) => a.date.localeCompare(b.date) || a.created_at.localeCompare(b.created_at))) {
    const k = groupKey(r)
    const n = (seen.get(k) ?? 0) + 1
    seen.set(k, n)
    position.set(r.id, n)
  }
  for (const r of doses) {
    if (isDeworming(r)) out.deworming.push(r)
    else if (r.details?.dose_type === "booster") out.boosters.push(r)
    else if (r.details?.dose_type === "primary") out.vaccinations.push(r)
    else {
      const def = VACCINE_SCHEDULE[species].find((v) => v.key === r.details?.vaccine)
      if (def && (position.get(r.id) ?? 1) > def.primaryDoses) out.boosters.push(r)
      else out.vaccinations.push(r)
    }
  }
  return out
}

/** The dose before this one of the same vaccine, for "Previous dose" on a booster. */
export const previousDose = (record: PetRecord, records: PetRecord[]): PetRecord | undefined =>
  records
    .filter((r) => r.kind === "vaccination" && r.id !== record.id && groupKey(r) === groupKey(record) && r.date < record.date)
    .sort((a, b) => b.date.localeCompare(a.date))[0]

/** A dose's next-due reminder, if the owner set one. */
export const linkedReminder = (record: PetRecord, reminders: PetReminder[]): PetReminder | undefined =>
  reminders.find((r) => r.record_id === record.id && r.status !== "completed")

/**
 * The date a common schedule would put the next dose, for the "Use suggested
 * date" button only. `doseNo` is this dose's number in its vaccine's course.
 */
export function suggestedNextDue(input: { vaccine: string; date: string; doseNo: number; species: VaccineSpecies }): string | null {
  const def = VACCINE_SCHEDULE[input.species].find((v) => v.key === input.vaccine)
  if (!def || !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return null
  const days = input.doseNo < def.primaryDoses ? def.primaryIntervalDays : def.boosterIntervalDays
  if (!days) return null
  return new Date(new Date(`${input.date}T00:00:00Z`).getTime() + days * DAY_MS).toISOString().slice(0, 10)
}

/** How many doses of this vaccine there will be once a new one dated `date` is added (or this one kept). */
export const doseNumber = (vaccine: string, title: string, date: string, records: PetRecord[], editingId?: string) => {
  const probe = { title, details: { vaccine } } as unknown as PetRecord
  return (
    records.filter((r) => r.kind === "vaccination" && r.id !== editingId && groupKey(r) === groupKey(probe) && r.date.slice(0, 10) <= date).length + 1
  )
}

/** A next-due calendar day becomes a reminder at 9:00 am India time (03:30 UTC) that day. */
export const dueAtFromDay = (day: string) => `${day}T03:30:00.000Z`

/** The calendar day (India) a reminder is due, for the next-due date field. */
export const dayFromDueAt = (iso: string) =>
  new Date(new Date(iso).getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10)

export type DoseInput = {
  title: string
  date: string
  vet_name: string | null
  clinic: string | null
  notes: string | null
  details: Record<string, unknown>
}

export type DoseSaveResult = { record: PetRecord; warnings: string[] }

/**
 * Saves a dose, then its next-due reminder, then its certificate. The record is
 * the part that matters: if a later step fails the record stays saved and the
 * failure comes back as a warning to show the owner.
 */
export async function saveDose(opts: {
  petId: string
  section: DoseSection
  record?: PetRecord
  input: DoseInput
  nextDue: string
  notify: { email: boolean; whatsapp: boolean }
  reminders: PetReminder[]
  certificate: File | null
}): Promise<DoseSaveResult> {
  const { petId, section, record, input, nextDue, notify, reminders, certificate } = opts
  const warnings: string[] = []
  const saved = record ? await updatePetRecord(petId, record.id, input) : await createPetRecord(petId, { kind: "vaccination", ...input })

  const category = DOSE_REMINDER[section]
  const title = saved.title.trim()
  const existing = record ? linkedReminder(record, reminders) : undefined
  try {
    if (existing && !nextDue) {
      await deletePetReminder(petId, existing.id)
    } else if (existing) {
      await updatePetReminder(petId, existing.id, {
        category,
        title,
        due_at: dueAtFromDay(nextDue),
        notify_email: notify.email,
        notify_whatsapp: notify.whatsapp,
      })
    } else if (nextDue) {
      // The previous dose's reminder is this dose now given: finish it, which also frees its
      // title (one live reminder per pet, category and title).
      const same = (r: PetReminder) => r.category === category && r.status !== "completed" && r.title.trim().toLowerCase() === title.toLowerCase()
      for (const r of reminders.filter(same)) await actOnPetReminder(petId, r.id, { action: "complete" })
      await createPetReminder(petId, {
        category,
        title,
        due_at: dueAtFromDay(nextDue),
        repeat: "none",
        repeat_every: 1,
        notify_email: notify.email,
        notify_whatsapp: notify.whatsapp,
        record_id: saved.id,
      })
    }
  } catch (e) {
    warnings.push(`the next due date was not saved (${(e as Error)?.message || "unknown error"})`)
  }

  if (certificate) {
    try {
      await uploadPetDocument(petId, certificate, {
        title: `${title} certificate`.slice(0, 120),
        kind: "certificate",
        record_id: saved.id,
      })
    } catch (e) {
      warnings.push(`the certificate was not uploaded (${(e as Error)?.message || "unknown error"})`)
    }
  }
  return { record: saved, warnings }
}
