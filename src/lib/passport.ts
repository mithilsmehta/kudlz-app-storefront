/**
 * Pet Passport: what each record kind and reminder category looks like in the
 * UI. One field list per kind drives the single RecordForm, so adding a field
 * is a line here plus the matching line in the backend's care-validation.ts.
 */

import type { PetRecord, PetRecordKind, PetReminder, ReminderCategory, ReminderRepeat } from "@/lib/api"

export type DetailField =
  | { key: string; label: string; type: "text"; placeholder?: string; max: number }
  | { key: string; label: string; type: "number"; min: number; max: number; step: number; required?: boolean; suffix?: string }
  | { key: string; label: string; type: "select"; options: [string, string][]; required?: boolean }
  | { key: string; label: string; type: "checkbox" }
  | { key: string; label: string; type: "times" }

export type KindConfig = {
  label: string
  titleLabel: string
  titlePlaceholder: string
  dateLabel: string
  /** Runs over time: has an end date and a status. */
  ongoing?: boolean
  /** Records something already done, so the date cannot be in the future. */
  pastOnly?: boolean
  /** Shows vet and clinic. */
  vet?: boolean
  details: DetailField[]
  /** Reminder category offered with "Remind me" on this kind. */
  reminder?: ReminderCategory
}

const DOSE: DetailField[] = [
  { key: "dosage", label: "Dosage", type: "text", placeholder: "e.g. 1 tablet, 5 ml", max: 60 },
  { key: "frequency", label: "How often", type: "text", placeholder: "e.g. Twice a day with food", max: 60 },
  { key: "purpose", label: "Purpose", type: "text", placeholder: "e.g. Joint support", max: 160 },
  { key: "vet_recommended", label: "Recommended by a vet", type: "checkbox" },
]
const VISIT: DetailField[] = [
  { key: "reason", label: "Reason for visit", type: "text", max: 200 },
  { key: "diagnosis", label: "Findings / diagnosis", type: "text", max: 500 },
]
const SEVERITY: DetailField = {
  key: "severity",
  label: "Severity",
  type: "select",
  options: [["mild", "Mild"], ["moderate", "Moderate"], ["severe", "Severe"]],
}

export const GROOMING_TYPES: [string, string][] = [
  ["bath", "Bath"],
  ["haircut", "Haircut / trim"],
  ["nail_trim", "Nail trim"],
  ["ear_cleaning", "Ear cleaning"],
  ["dental", "Dental cleaning"],
  ["tick_flea", "Tick & flea prevention"],
  ["brushing", "Brushing"],
  ["other", "Other"],
]

export const KINDS: Record<PetRecordKind, KindConfig> = {
  vaccination: {
    label: "Vaccination",
    titleLabel: "Vaccine",
    titlePlaceholder: "e.g. Rabies",
    dateLabel: "Date given",
    pastOnly: true,
    vet: true,
    reminder: "vaccination",
    details: [
      { key: "category", label: "Type", type: "select", options: [["core", "Core"], ["non_core", "Non-core / lifestyle"], ["deworming", "Deworming"], ["other", "Other"]] },
      { key: "dose_type", label: "Dose", type: "select", options: [["primary", "Primary dose"], ["booster", "Booster"]] },
      { key: "batch", label: "Batch / lot no.", type: "text", max: 60 },
      { key: "dosage", label: "Dosage instructions", type: "text", placeholder: "e.g. 1 tablet per 10 kg, after food", max: 160 },
    ],
  },
  checkup: { label: "Check-up", titleLabel: "Check-up", titlePlaceholder: "e.g. Annual check-up", dateLabel: "Date", pastOnly: true, vet: true, reminder: "checkup", details: VISIT },
  consultation: { label: "Vet visit", titleLabel: "Visit", titlePlaceholder: "e.g. Limping on left leg", dateLabel: "Date", pastOnly: true, vet: true, reminder: "checkup", details: VISIT },
  condition: { label: "Medical condition", titleLabel: "Condition", titlePlaceholder: "e.g. Hip dysplasia", dateLabel: "Diagnosed on", ongoing: true, vet: true, details: [SEVERITY] },
  allergy: {
    label: "Allergy",
    titleLabel: "Allergic to",
    titlePlaceholder: "e.g. Chicken",
    dateLabel: "Noticed on",
    ongoing: true,
    details: [SEVERITY, { key: "reaction", label: "Reaction", type: "text", placeholder: "e.g. Itchy skin", max: 200 }],
  },
  prescription: { label: "Prescription", titleLabel: "Medicine", titlePlaceholder: "e.g. Carprofen", dateLabel: "Prescribed on", ongoing: true, vet: true, reminder: "medication", details: DOSE },
  medication: { label: "Medication", titleLabel: "Medicine", titlePlaceholder: "e.g. Ear drops", dateLabel: "Started", ongoing: true, vet: true, reminder: "medication", details: DOSE },
  supplement: { label: "Supplement", titleLabel: "Supplement", titlePlaceholder: "e.g. Fish oil", dateLabel: "Started", ongoing: true, vet: true, reminder: "supplement", details: DOSE },
  weight: {
    label: "Weight",
    titleLabel: "Label",
    titlePlaceholder: "Weight",
    dateLabel: "Weighed on",
    pastOnly: true,
    details: [{ key: "weight_kg", label: "Weight", type: "number", min: 0.01, max: 250, step: 0.01, required: true, suffix: "kg" }],
  },
  diet: {
    label: "Food",
    titleLabel: "Food",
    titlePlaceholder: "e.g. Adult dry food",
    dateLabel: "Started",
    ongoing: true,
    reminder: "food_refill",
    details: [
      { key: "brand", label: "Brand", type: "text", max: 80 },
      { key: "product", label: "Product", type: "text", max: 160 },
      { key: "daily_quantity", label: "Daily quantity", type: "text", placeholder: "e.g. 350 g a day", max: 60 },
      { key: "meals_per_day", label: "Meals a day", type: "number", min: 1, max: 12, step: 1 },
      { key: "feeding_times", label: "Feeding times", type: "times" },
      { key: "preferences", label: "Preferences", type: "text", placeholder: "e.g. Prefers wet food at night", max: 300 },
      { key: "restrictions", label: "Restrictions / sensitivities", type: "text", placeholder: "e.g. No grains", max: 300 },
      { key: "transition_from", label: "Switching from", type: "text", placeholder: "Previous food, if changing", max: 160 },
    ],
  },
  grooming: {
    label: "Grooming",
    titleLabel: "What was done",
    titlePlaceholder: "e.g. Full groom at salon",
    dateLabel: "Date",
    pastOnly: true,
    reminder: "grooming",
    details: [{ key: "type", label: "Type", type: "select", options: GROOMING_TYPES, required: true }],
  },
}

export const CATEGORY_LABEL: Record<ReminderCategory, string> = {
  vaccination: "Vaccination",
  booster: "Booster shot",
  deworming: "Deworming",
  checkup: "Check-up",
  vet_appointment: "Vet appointment",
  medication: "Medication",
  supplement: "Supplement",
  food_refill: "Food refill",
  grooming: "Grooming",
  dental: "Dental care",
  tick_flea: "Tick & flea",
  other: "Other",
}

export const REPEAT_LABEL: Record<ReminderRepeat, string> = {
  none: "Does not repeat",
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  yearly: "Yearly",
}

const UNIT: Record<Exclude<ReminderRepeat, "none">, string> = { daily: "day", weekly: "week", monthly: "month", yearly: "year" }

export const repeatText = (r: Pick<PetReminder, "repeat" | "repeat_every">) =>
  r.repeat === "none" ? "Once" : r.repeat_every > 1 ? `Every ${r.repeat_every} ${UNIT[r.repeat]}s` : REPEAT_LABEL[r.repeat]

/** Records store calendar days as midnight UTC; show them as that day everywhere. */
export const formatDay = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true })

/** Today as YYYY-MM-DD in the viewer's calendar. */
export const todayDay = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

/** ISO -> the value a <input type="datetime-local"> wants, in local time. */
export const toLocalInput = (iso: string) => {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export type ReminderState = "overdue" | "due-today" | "upcoming" | "paused" | "done"

export const reminderState = (r: PetReminder, now = new Date()): ReminderState => {
  if (r.status === "completed") return "done"
  if (r.status === "paused") return "paused"
  const due = new Date(r.due_at)
  if (due < now) return "overdue"
  return due.toDateString() === now.toDateString() ? "due-today" : "upcoming"
}

export const STATE_CHIP: Record<ReminderState, { label: string; className: string }> = {
  overdue: { label: "Overdue", className: "bg-[#fff1e6] text-[#b4482f]" },
  "due-today": { label: "Due today", className: "bg-[#fff6e0] text-[#8a5a00]" },
  upcoming: { label: "Upcoming", className: "bg-[#f2f3f8] text-[#51528e]" },
  paused: { label: "Paused", className: "bg-[#f2f3f8] text-[#8283ae]" },
  done: { label: "Completed", className: "bg-[#e9f6ee] text-[#1f7a46]" },
}

/** One-line summary of a record's details, for list rows. */
export const recordSummary = (r: PetRecord): string => {
  const d = r.details ?? {}
  const cfg = KINDS[r.kind]
  const parts: string[] = []
  for (const f of cfg.details) {
    const v = d[f.key]
    if (v === undefined || v === null || v === "" || f.key === "transition_from") continue
    if (f.type === "select") parts.push(f.options.find(([k]) => k === v)?.[1] ?? String(v))
    else if (f.type === "checkbox") { if (v) parts.push(f.label) }
    else if (f.type === "times") parts.push((v as string[]).join(", "))
    else if (f.type === "number") parts.push(`${v}${f.suffix ? " " + f.suffix : ""}${f.key === "meals_per_day" ? " meals/day" : ""}`)
    else parts.push(String(v))
  }
  if (r.vet_name || r.clinic) parts.push([r.vet_name, r.clinic].filter(Boolean).join(", "))
  return parts.join(" · ")
}
