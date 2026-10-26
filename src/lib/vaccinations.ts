export type VaccineStatus = "up-to-date" | "due-soon" | "overdue" | "upcoming"

export type VaccineRecord = {
  name: string
  status: VaccineStatus
  detail: string
}

export type PetWellness = {
  petName: string
  breed: string
  age: string
  weight: string
  weightNote: string
  vaccines: VaccineRecord[]
  breedTip: string
}

export const petWellness: PetWellness[] = [
  {
    petName: "Bruno",
    breed: "Golden Retriever",
    age: "3 yrs",
    weight: "32 kg",
    weightNote: "Healthy range for breed",
    vaccines: [
      { name: "Rabies booster", status: "overdue", detail: "Overdue - 6 days" },
      { name: "Leptospirosis booster", status: "due-soon", detail: "Due in 14 days" },
      { name: "DHPPi booster", status: "up-to-date", detail: "Up to date" },
      { name: "Deworming", status: "upcoming", detail: "Next in 3 months" },
    ],
    breedTip:
      "Recommended for Golden Retrievers: annual hip & joint screening from age 2, plus regular coat checks in humid months.",
  },
  {
    petName: "Milo",
    breed: "Indoor Tabby Cat",
    age: "1.5 yrs",
    weight: "4.2 kg",
    weightNote: "Healthy range for breed",
    vaccines: [
      { name: "FVRCP booster", status: "due-soon", detail: "Due in 18 days" },
      { name: "Rabies booster", status: "up-to-date", detail: "Up to date" },
      { name: "Deworming", status: "upcoming", detail: "Next in 2 months" },
    ],
    breedTip:
      "Recommended for indoor cats: annual dental check and hairball-prevention diet review, especially for longer-haired breeds.",
  },
]

/* ============================================================
   VACCINATION SCHEDULE — for a real pet's log (Kudlz & Care › Wellness)
   ============================================================

   What the owner can pick for a dog or a cat, and the common spacing between
   doses used to SUGGEST when the next one falls. These are typical intervals
   for India (a puppy/kitten primary course, then yearly boosters), not a
   prescription: the UI always says so, and the owner's vet decides.

   `primaryDoses` doses `primaryIntervalDays` apart make up the first course;
   after that every dose is a booster `boosterIntervalDays` after the last.
   Vaccines differ by species, not by breed, so a pet's breed only decides
   which of the two lists applies. */

export const OTHER_VACCINE = "other"

export type VaccineDefinition = {
  key: string
  name: string
  hint: string
  primaryDoses: number
  primaryIntervalDays: number
  boosterIntervalDays: number
}

export type VaccineSpecies = "dog" | "cat"

export const VACCINE_SCHEDULE: Record<VaccineSpecies, VaccineDefinition[]> = {
  dog: [
    { key: "dhppi", name: "DHPPi", hint: "Distemper, Hepatitis, Parvovirus, Parainfluenza", primaryDoses: 3, primaryIntervalDays: 21, boosterIntervalDays: 365 },
    { key: "rabies", name: "Anti-rabies", hint: "First dose from 12 weeks", primaryDoses: 1, primaryIntervalDays: 0, boosterIntervalDays: 365 },
    { key: "leptospirosis", name: "Leptospirosis", hint: "Two doses, then yearly", primaryDoses: 2, primaryIntervalDays: 28, boosterIntervalDays: 365 },
    { key: "coronavirus", name: "Canine coronavirus", hint: "Two doses, then yearly", primaryDoses: 2, primaryIntervalDays: 21, boosterIntervalDays: 365 },
    { key: "kennel_cough", name: "Kennel cough (Bordetella)", hint: "Yearly", primaryDoses: 1, primaryIntervalDays: 0, boosterIntervalDays: 365 },
    { key: "deworming", name: "Deworming", hint: "Every 3 months for adults", primaryDoses: 1, primaryIntervalDays: 0, boosterIntervalDays: 90 },
  ],
  cat: [
    { key: "fvrcp", name: "FVRCP (Tricat)", hint: "Rhinotracheitis, Calicivirus, Panleukopenia", primaryDoses: 3, primaryIntervalDays: 21, boosterIntervalDays: 365 },
    { key: "rabies", name: "Anti-rabies", hint: "First dose from 12 weeks", primaryDoses: 1, primaryIntervalDays: 0, boosterIntervalDays: 365 },
    { key: "felv", name: "Feline leukaemia (FeLV)", hint: "Two doses, then yearly", primaryDoses: 2, primaryIntervalDays: 21, boosterIntervalDays: 365 },
    { key: "deworming", name: "Deworming", hint: "Every 3 months for adults", primaryDoses: 1, primaryIntervalDays: 0, boosterIntervalDays: 90 },
  ],
}

const DAY_MS = 24 * 3600 * 1000
/** "Due" this many days before the suggested date. */
const DUE_SOON_DAYS = 30

export type VaccineProgress = {
  key: string
  name: string
  doses: { date: string }[]
  lastDate: string
  /** Null for an "other" vaccine, which has no known schedule. */
  next: { date: string; label: string } | null
  status: VaccineStatus
}

// Calendar-day maths in UTC throughout, so a local time zone never shifts a date by one.
const addDays = (isoDate: string, days: number) =>
  new Date(new Date(`${isoDate}T00:00:00Z`).getTime() + days * DAY_MS).toISOString().slice(0, 10)

export const todayIso = () => {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

export const formatVaccineDate = (isoDate: string) =>
  new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })

/**
 * Groups a pet's log by vaccine and suggests each one's next dose: the next
 * dose of the primary course while it is incomplete, otherwise a booster.
 */
export function vaccineProgress(
  log: { vaccine: string; name: string; date: string }[],
  species: VaccineSpecies,
  today = todayIso()
): VaccineProgress[] {
  const groups = new Map<string, { name: string; dates: string[] }>()
  for (const entry of log) {
    // "Other" entries are grouped by what the owner typed.
    const key = entry.vaccine === OTHER_VACCINE ? `other:${entry.name.toLowerCase()}` : entry.vaccine
    const group = groups.get(key) ?? { name: entry.name, dates: [] }
    group.dates.push(entry.date)
    groups.set(key, group)
  }

  return Array.from(groups, ([key, group]) => {
    const dates = [...group.dates].sort()
    const lastDate = dates[dates.length - 1]
    const def = VACCINE_SCHEDULE[species].find((v) => v.key === key)

    let next: VaccineProgress["next"] = null
    if (def) {
      const given = dates.length
      next =
        given < def.primaryDoses
          ? { date: addDays(lastDate, def.primaryIntervalDays), label: `Dose ${given + 1} of ${def.primaryDoses}` }
          : { date: addDays(lastDate, def.boosterIntervalDays), label: def.key === "deworming" ? "Next deworming" : "Booster" }
    }

    let status: VaccineStatus = "up-to-date"
    if (next) {
      const daysLeft = Math.round((new Date(next.date).getTime() - new Date(today).getTime()) / DAY_MS)
      status = daysLeft < 0 ? "overdue" : daysLeft <= DUE_SOON_DAYS ? "due-soon" : "up-to-date"
    }

    return { key, name: def?.name ?? group.name, doses: dates.map((date) => ({ date })), lastDate, next, status }
  }).sort((a, b) => (a.next?.date ?? "9999").localeCompare(b.next?.date ?? "9999"))
}

/**
 * Every recorded dose as its own entry, oldest first: the Wellness Book's pages.
 * Each knows its number within its vaccine, and the latest dose of a vaccine
 * carries that vaccine's suggested next dose and status.
 */
export type DoseEntry<T> = {
  entry: T
  name: string
  doseNo: number
  next: VaccineProgress["next"]
  status: VaccineStatus
}

export function doseLog<T extends { vaccine: string; name: string; date: string }>(
  log: T[],
  progress: VaccineProgress[],
): DoseEntry<T>[] {
  const byKey = new Map(progress.map((p) => [p.key, p]))
  const seen = new Map<string, number>()
  return [...log]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((entry) => {
      const key = entry.vaccine === OTHER_VACCINE ? `other:${entry.name.toLowerCase()}` : entry.vaccine
      const doseNo = (seen.get(key) ?? 0) + 1
      seen.set(key, doseNo)
      const p = byKey.get(key)
      const latest = !p || doseNo === p.doses.length
      return {
        entry,
        name: p?.name ?? entry.name,
        doseNo,
        next: latest ? (p?.next ?? null) : null,
        status: p?.status ?? "up-to-date",
      }
    })
}

/* ─── Dose entry rows (VaccineDoseFields, onboarding step 4) ─── */

export type DoseRow = { id: number; vaccine: string; otherName: string; date: string }

let nextRowId = 0
export const newDoseRow = (): DoseRow => ({ id: nextRowId++, vaccine: "", otherName: "", date: "" })

/** A row the owner never touched; onboarding skips these instead of nagging. */
export const isBlankDose = (row: DoseRow) => !row.vaccine && !row.date

/** Rows → doses to save, or the first problem phrased for the owner. */
export function rowsToDoses(
  rows: DoseRow[],
  options: VaccineDefinition[],
  skipBlank = false,
): { doses: { vaccine: string; name: string; date: string }[]; error?: string } {
  const doses: { vaccine: string; name: string; date: string }[] = []
  for (const [i, row] of rows.entries()) {
    if (skipBlank && isBlankDose(row)) continue
    const label = rows.length > 1 ? `Vaccine ${i + 1}: ` : ""
    const isOther = row.vaccine === OTHER_VACCINE
    const name = isOther ? row.otherName.trim() : options.find((v) => v.key === row.vaccine)?.name
    if (!row.vaccine || !name) return { doses, error: label + (isOther ? "type the vaccine's name." : "choose a vaccine.") }
    if (!row.date) return { doses, error: label + "pick the date it was given." }
    doses.push({ vaccine: row.vaccine, name, date: row.date })
  }
  return { doses }
}
