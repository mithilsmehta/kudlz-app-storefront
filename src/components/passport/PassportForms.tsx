"use client"

/**
 * The two Pet Passport forms. RecordForm serves every record kind from the
 * field list in lib/passport.ts; ReminderForm adds or edits a reminder. Both
 * render inline (no modal), the same way My Pets edits a pet.
 */

import { useState, type ReactNode } from "react"

import { Check, Loader2, Plus, X } from "@/components/icons"
import ErrorBanner from "@/components/ErrorBanner"
import { DOSE_FIELD, DOSE_LABEL } from "@/components/petopedia/VaccineDoseFields"
import {
  createPetRecord,
  createPetReminder,
  updatePetRecord,
  updatePetReminder,
  uploadPetDocument,
  type PetDocument,
  type PetRecord,
  type PetRecordKind,
  type PetReminder,
  type PetReminderInput,
  type ReminderCategory,
  type ReminderRepeat,
} from "@/lib/api"
import { CATEGORY_LABEL, KINDS, REPEAT_LABEL, todayDay, toLocalInput, type DetailField } from "@/lib/passport"

export function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <label className={"block min-w-0" + (wide ? " sm:col-span-2" : "")}>
      <span className={DOSE_LABEL}>{label}</span>
      {children}
    </label>
  )
}

export function FormShell({ title, error, saving, onCancel, onSubmit, submitLabel, children }: {
  title: string
  error: string | null
  saving: boolean
  onCancel: () => void
  onSubmit: () => void
  submitLabel: string
  children: ReactNode
}) {
  return (
    <form
      className="rounded-2xl border-2 border-kudlz-primary bg-white p-4 sm:p-5"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-[16px] font-bold text-kudlz-primary">{title}</p>
        <button type="button" onClick={onCancel} aria-label="Close form" className="rounded-lg p-1.5 text-[#8283ae] transition-colors hover:bg-[#f2f3f8] hover:text-kudlz-primary">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      {error && <div className="mb-4"><ErrorBanner message={error} /></div>}
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
      <div className="mt-6 flex gap-2.5 border-t border-kudlz-divider pt-5">
        <button type="button" onClick={onCancel} className="h-12 flex-1 rounded-2xl border-2 border-kudlz-border bg-white text-[16px] font-bold text-[#414284] transition-colors hover:border-[#e3e4ed]">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-kudlz-primary text-[16px] font-bold text-white transition-colors hover:bg-kudlz-dark disabled:cursor-not-allowed disabled:bg-[#e3e4ed]">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Check className="h-4 w-4" aria-hidden="true" />}
          {saving ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  )
}

const errorText = (e: unknown, fallback: string) => (e as Error)?.message || fallback

// ---------------------------------------------------------------- reminder fields

type ReminderDraft = {
  category: ReminderCategory
  title: string
  due: string // datetime-local
  repeat: ReminderRepeat
  every: string
  email: boolean
  whatsapp: boolean
}

const toReminderInput = (d: ReminderDraft): PetReminderInput => ({
  category: d.category,
  title: d.title.trim(),
  due_at: new Date(d.due).toISOString(),
  repeat: d.repeat,
  repeat_every: d.repeat === "none" ? 1 : Math.max(1, Math.min(365, Math.round(Number(d.every) || 1))),
  notify_email: d.email,
  notify_whatsapp: d.whatsapp,
})

function ReminderFields({ draft, patch, showCategory, showTitle }: {
  draft: ReminderDraft
  patch: (p: Partial<ReminderDraft>) => void
  showCategory: boolean
  showTitle: boolean
}) {
  return (
    <>
      {showCategory && (
        <Field label="Category">
          <select className={DOSE_FIELD} value={draft.category} onChange={(e) => patch({ category: e.target.value as ReminderCategory })}>
            {Object.entries(CATEGORY_LABEL).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </Field>
      )}
      {showTitle && (
        <Field label="Remind me about">
          <input className={DOSE_FIELD} value={draft.title} maxLength={80} required onChange={(e) => patch({ title: e.target.value })} placeholder="e.g. Deworming tablet" />
        </Field>
      )}
      <Field label="Date and time">
        <input type="datetime-local" className={DOSE_FIELD} value={draft.due} required onChange={(e) => patch({ due: e.target.value })} />
      </Field>
      <Field label="Repeats">
        <div className="flex min-w-0 gap-2">
          <select className={DOSE_FIELD} value={draft.repeat} onChange={(e) => patch({ repeat: e.target.value as ReminderRepeat })}>
            {Object.entries(REPEAT_LABEL).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </select>
          {draft.repeat !== "none" && (
            <input
              type="number"
              min={1}
              max={365}
              aria-label="Repeat every how many"
              title="Every how many"
              className={DOSE_FIELD + " !w-20 shrink-0"}
              value={draft.every}
              onChange={(e) => patch({ every: e.target.value })}
            />
          )}
        </div>
      </Field>
      <fieldset className="sm:col-span-2">
        <legend className={DOSE_LABEL}>Also notify me by</legend>
        <p className="mb-2 text-[13px] text-[#7e7fab]">Reminders always show here. Messages are only sent if you tick a channel.</p>
        <div className="flex flex-wrap gap-4 text-[15px] text-kudlz-primary">
          <label className="inline-flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-kudlz-primary" checked={draft.email} onChange={(e) => patch({ email: e.target.checked })} />Email</label>
          <label className="inline-flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-kudlz-primary" checked={draft.whatsapp} onChange={(e) => patch({ whatsapp: e.target.checked })} />WhatsApp</label>
        </div>
      </fieldset>
    </>
  )
}

const defaultDue = () => {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  d.setHours(9, 0, 0, 0)
  return toLocalInput(d.toISOString())
}

// ---------------------------------------------------------------- RecordForm

export type RecordFormProps = {
  petId: string
  kind: PetRecordKind
  /** Editing an existing record. */
  record?: PetRecord
  /** Starting values for a new record (change dosage, switch food). */
  prefill?: Partial<PetRecord>
  title?: string
  /** Offers a file to attach to the record (a prescription, a report) as this kind of document. */
  attach?: { kind: PetDocument["kind"]; label: string }
  onCancel: () => void
  /** `warning` when the record saved but its reminder or attachment did not. */
  onSaved: (record: PetRecord, warning?: string) => void | Promise<void>
}

/** Same limit and types as the backend's document upload. */
export const MAX_DOCUMENT_MB = 5
export const DOCUMENT_ACCEPT = "application/pdf,image/jpeg,image/png,image/webp"
export const FILE_INPUT =
  "block w-full text-[14px] text-kudlz-primary file:mr-3 file:rounded-full file:border-0 file:bg-kudlz-surface file:px-4 file:py-2 file:font-semibold file:text-kudlz-primary"

export function RecordForm({ petId, kind, record, prefill, title, attach, onCancel, onSaved }: RecordFormProps) {
  const cfg = KINDS[kind]
  const start = record ?? prefill
  const [form, setForm] = useState({
    title: start?.title ?? (kind === "weight" ? "Weight" : ""),
    date: record ? record.date.slice(0, 10) : todayDay(),
    end_date: record?.end_date?.slice(0, 10) ?? "",
    vet_name: start?.vet_name ?? "",
    clinic: start?.clinic ?? "",
    notes: start?.notes ?? "",
  })
  const [details, setDetails] = useState<Record<string, any>>({ ...(start?.details ?? {}) })
  const [remind, setRemind] = useState(false)
  const [reminder, setReminder] = useState<ReminderDraft>({
    category: cfg.reminder ?? "other",
    title: "",
    due: defaultDue(),
    repeat: kind === "vaccination" ? "yearly" : kind === "supplement" || kind === "medication" || kind === "prescription" ? "daily" : "none",
    every: "1",
    email: false,
    whatsapp: false,
  })
  const [file, setFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = (p: Partial<typeof form>) => setForm((f) => ({ ...f, ...p }))
  const setDetail = (key: string, value: unknown) => setDetails((d) => ({ ...d, [key]: value }))

  const submit = async () => {
    setError(null)
    if (!form.title.trim()) return setError(`${cfg.titleLabel} is required.`)
    for (const f of cfg.details) {
      if ("required" in f && f.required && (details[f.key] === undefined || details[f.key] === "")) return setError(`${f.label} is required.`)
    }
    // Fields this form does not show but the record already had (a vaccination's schedule key) are kept:
    // the backend replaces `details` whole, so dropping them here would erase them.
    const cleanDetails = Object.fromEntries(
      Object.entries(details).filter(
        ([k, v]) =>
          (cfg.details.some((f) => f.key === k) || (start?.details && k in start.details)) &&
          v !== "" && v !== undefined && v !== null && !(Array.isArray(v) && !v.length)
      )
    )
    const input = {
      title: form.title,
      date: form.date,
      ...(cfg.ongoing ? { end_date: form.end_date || null } : {}),
      ...(cfg.vet ? { vet_name: form.vet_name || null, clinic: form.clinic || null } : {}),
      notes: form.notes || null,
      details: Object.keys(cleanDetails).length ? cleanDetails : null,
    }
    if (file && file.size > MAX_DOCUMENT_MB * 1024 * 1024) return setError(`Files must be ${MAX_DOCUMENT_MB}MB or smaller.`)
    setSaving(true)
    try {
      const saved = record
        ? await updatePetRecord(petId, record.id, input)
        : await createPetRecord(petId, { kind, ...input })
      // The record is saved; anything after it that fails is reported, not lost.
      const missed: string[] = []
      if (!record && remind) {
        try {
          await createPetReminder(petId, { ...toReminderInput({ ...reminder, title: reminder.title.trim() || form.title }), record_id: saved.id })
        } catch (e) {
          missed.push(`the reminder was not added (${errorText(e, "unknown error")})`)
        }
      }
      if (file && attach) {
        try {
          await uploadPetDocument(petId, file, { title: `${saved.title} ${attach.label.toLowerCase()}`.slice(0, 120), kind: attach.kind, record_id: saved.id })
        } catch (e) {
          missed.push(`the file was not uploaded (${errorText(e, "unknown error")})`)
        }
      }
      await onSaved(saved, missed.length ? `Saved, but ${missed.join(" and ")}.` : undefined)
    } catch (e) {
      setError(errorText(e, "Could not save this."))
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormShell
      title={title ?? (record ? `Edit ${cfg.label.toLowerCase()}` : `Add ${cfg.label.toLowerCase()}`)}
      error={error}
      saving={saving}
      onCancel={onCancel}
      onSubmit={submit}
      submitLabel={record ? "Save changes" : "Save"}
    >
      <Field label={cfg.titleLabel}>
        <input className={DOSE_FIELD} value={form.title} maxLength={120} required onChange={(e) => set({ title: e.target.value })} placeholder={cfg.titlePlaceholder} />
      </Field>
      <Field label={cfg.dateLabel}>
        <input type="date" className={DOSE_FIELD} value={form.date} required max={cfg.pastOnly ? todayDay() : undefined} onChange={(e) => set({ date: e.target.value })} />
      </Field>
      {cfg.ongoing && (
        <Field label="Ended on (leave blank if ongoing)">
          <input type="date" className={DOSE_FIELD} value={form.end_date} min={form.date} onChange={(e) => set({ end_date: e.target.value })} />
        </Field>
      )}
      {cfg.details.map((f) => <DetailInput key={f.key} field={f} value={details[f.key]} onChange={(v) => setDetail(f.key, v)} />)}
      {cfg.vet && (
        <>
          <Field label="Vet"><input className={DOSE_FIELD} value={form.vet_name} maxLength={120} onChange={(e) => set({ vet_name: e.target.value })} placeholder="e.g. Dr Rao" /></Field>
          <Field label="Clinic"><input className={DOSE_FIELD} value={form.clinic} maxLength={120} onChange={(e) => set({ clinic: e.target.value })} /></Field>
        </>
      )}
      <Field label="Notes" wide>
        <textarea className={DOSE_FIELD + " !h-24 py-2"} value={form.notes} maxLength={2000} onChange={(e) => set({ notes: e.target.value })} />
      </Field>

      {attach && (
        <Field label={`${attach.label} (PDF or photo, up to ${MAX_DOCUMENT_MB}MB, optional)`} wide>
          <input type="file" accept={DOCUMENT_ACCEPT} className={FILE_INPUT} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </Field>
      )}

      {!record && cfg.reminder && (
        <div className="sm:col-span-2 rounded-[16px] border border-[#f2f3f8] p-4">
          <label className="inline-flex items-center gap-2 text-[15px] font-semibold text-kudlz-primary">
            <input type="checkbox" className="h-4 w-4 accent-kudlz-primary" checked={remind} onChange={(e) => setRemind(e.target.checked)} />
            {kind === "vaccination" ? "Remind me when the next dose is due" : kind === "diet" ? "Remind me to restock" : "Set a reminder"}
          </label>
          {remind && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <ReminderFields draft={reminder} patch={(p) => setReminder((r) => ({ ...r, ...p }))} showCategory={false} showTitle={false} />
            </div>
          )}
        </div>
      )}
    </FormShell>
  )
}

function DetailInput({ field, value, onChange }: { field: DetailField; value: any; onChange: (v: unknown) => void }) {
  if (field.type === "checkbox") {
    return (
      <label className="inline-flex items-center gap-2 self-end pb-3 text-[15px] text-kudlz-primary">
        <input type="checkbox" className="h-4 w-4 accent-kudlz-primary" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
        {field.label}
      </label>
    )
  }
  if (field.type === "select") {
    return (
      <Field label={field.label}>
        <select className={DOSE_FIELD} value={value ?? ""} required={field.required} onChange={(e) => onChange(e.target.value)}>
          <option value="">{field.required ? "Choose…" : "Not specified"}</option>
          {field.options.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </select>
      </Field>
    )
  }
  if (field.type === "number") {
    return (
      <Field label={field.suffix ? `${field.label} (${field.suffix})` : field.label}>
        <input
          type="number"
          inputMode="decimal"
          className={DOSE_FIELD}
          min={field.min}
          max={field.max}
          step={field.step}
          required={field.required}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
        />
      </Field>
    )
  }
  if (field.type === "times") {
    const times: string[] = Array.isArray(value) ? value : []
    return (
      // A fieldset, not a <label>: a label around several controls would name (and click) only the first.
      <fieldset className="min-w-0 sm:col-span-2">
        <legend className={DOSE_LABEL}>{field.label}</legend>
        <div className="flex flex-wrap items-center gap-2">
          {times.map((t, i) => (
            <span key={i} className="inline-flex items-center gap-1">
              <input type="time" className={DOSE_FIELD + " !w-32"} value={t} aria-label={`Feeding time ${i + 1}`} onChange={(e) => onChange(times.map((x, j) => (j === i ? e.target.value : x)))} />
              <button type="button" aria-label={`Remove feeding time ${i + 1}`} onClick={() => onChange(times.filter((_, j) => j !== i))} className="rounded-full p-1.5 text-[#9596bb] hover:bg-[#f2f3f8] hover:text-kudlz-primary">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
          ))}
          {times.length < 12 && (
            <button type="button" onClick={() => onChange([...times, "08:00"])} className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#cbccdd] px-3 py-2 text-[14px] font-semibold text-kudlz-primary hover:bg-[#f2f3f8]">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />Add time
            </button>
          )}
        </div>
      </fieldset>
    )
  }
  return (
    <Field label={field.label}>
      <input className={DOSE_FIELD} value={value ?? ""} maxLength={field.max} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />
    </Field>
  )
}

// ---------------------------------------------------------------- ReminderForm

export function ReminderForm({ petId, reminder, defaults, onCancel, onSaved }: {
  petId: string
  reminder?: PetReminder
  defaults?: { category?: ReminderCategory; title?: string; record_id?: string }
  onCancel: () => void
  onSaved: (reminder: PetReminder) => void | Promise<void>
}) {
  const [draft, setDraft] = useState<ReminderDraft>({
    category: reminder?.category ?? defaults?.category ?? "other",
    title: reminder?.title ?? defaults?.title ?? "",
    due: reminder ? toLocalInput(reminder.due_at) : defaultDue(),
    repeat: reminder?.repeat ?? "none",
    every: String(reminder?.repeat_every ?? 1),
    email: reminder?.notify_email ?? false,
    whatsapp: reminder?.notify_whatsapp ?? false,
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    setError(null)
    if (!draft.title.trim()) return setError("Say what the reminder is for.")
    if (!draft.due) return setError("Choose a date and time.")
    setSaving(true)
    try {
      const input = toReminderInput(draft)
      const saved = reminder
        ? await updatePetReminder(petId, reminder.id, input)
        : await createPetReminder(petId, { ...input, ...(defaults?.record_id ? { record_id: defaults.record_id } : {}) })
      await onSaved(saved)
    } catch (e) {
      setError(errorText(e, "Could not save this reminder."))
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormShell title={reminder ? "Edit reminder" : "New reminder"} error={error} saving={saving} onCancel={onCancel} onSubmit={submit} submitLabel={reminder ? "Save changes" : "Add reminder"}>
      <ReminderFields draft={draft} patch={(p) => setDraft((d) => ({ ...d, ...p }))} showCategory showTitle />
    </FormShell>
  )
}
