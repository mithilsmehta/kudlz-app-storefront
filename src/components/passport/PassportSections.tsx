"use client"

/**
 * The Pet Passport's building blocks: panels, record and reminder lists, and
 * documents. Shared by the passport page (/profile/pets/[id]) and the Wellness
 * Book on KUDLZ Care, so both show and change a pet's health records the same way.
 */

import { useMemo, useState, type ReactNode } from "react"

import { ArrowDownToLine, Bell, Check, Clock, Edit2, FileText, Plus, RotateCcw, Scale, Trash2, Upload } from "@/components/icons"
import { DOSE_FIELD } from "@/components/petopedia/VaccineDoseFields"
import {
  actOnPetReminder,
  deletePetDocument,
  deletePetRecord,
  deletePetReminder,
  downloadPetDocument,
  openPetDocument,
  updatePetRecord,
  updatePetReminder,
  uploadPetDocument,
  type PetDocument,
  type PetPassport,
  type PetRecord,
  type PetRecordKind,
  type PetReminder,
  type ReminderCategory,
} from "@/lib/api"
import { CATEGORY_LABEL, formatDateTime, formatDay, KINDS, recordSummary, reminderState, repeatText, STATE_CHIP, todayDay } from "@/lib/passport"
import { Field, FormShell } from "./PassportForms"

export type FormState =
  | { type: "record"; kind: PetRecordKind; record?: PetRecord; prefill?: Partial<PetRecord>; title?: string; replaces?: { id: string; status: "completed" | "discontinued" } }
  | { type: "reminder"; reminder?: PetReminder; defaults?: { category?: ReminderCategory; title?: string; record_id?: string } }

export type Confirm = { title: string; message: string; label: string; run: () => Promise<unknown> }

export const GROOMING_CATEGORIES: ReminderCategory[] = ["grooming", "dental", "tick_flea"]
export const MEDICINE_KINDS: PetRecordKind[] = ["prescription", "medication", "supplement"]

export type Ctx = {
  petId: string
  records: PetRecord[]
  reminders: PetReminder[]
  history: PetPassport["history"]
  documents: PetDocument[]
  open: (f: FormState) => void
  act: (run: () => Promise<unknown>, done?: string) => Promise<void>
  ask: (c: Confirm) => void
}

export const HISTORY_TEXT: Record<PetPassport["history"][number]["action"], string> = {
  completed: "marked done",
  missed: "missed",
  snoozed: "snoozed",
  rescheduled: "rescheduled",
  notified: "reminder sent",
}

// ---------------------------------------------------------------- building blocks

export function Panel({ title, icon, actions, children }: { title: string; icon?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-kudlz-border bg-white p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="inline-flex items-center gap-2 text-[17px] font-bold text-kudlz-primary">
          {icon && <span className="text-[#7e7fab] [&>svg]:h-[18px] [&>svg]:w-[18px]" aria-hidden="true">{icon}</span>}
          {title}
        </h3>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  )
}

export const Empty = ({ children }: { children: ReactNode }) => <p className="rounded-xl bg-[#f8f8fb] px-4 py-5 text-center text-[14px] text-[#7e7fab]">{children}</p>

export function SmallButton({ onClick, children, label, tone = "plain" }: { onClick: () => void; children: ReactNode; label?: string; tone?: "plain" | "primary" | "danger" }) {
  const tones = {
    plain: "border border-[#dddee9] text-kudlz-primary hover:bg-[#f2f3f8]",
    primary: "bg-kudlz-primary text-white hover:bg-kudlz-dark",
    danger: "text-[#9596bb] hover:bg-[#fff1e6] hover:text-[#b4482f]",
  }
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className={"inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-[13.5px] font-semibold transition-colors [&>svg]:h-3.5 [&>svg]:w-3.5 " + tones[tone]}>
      {children}
    </button>
  )
}

export const Chip = ({ className, children }: { className: string; children: ReactNode }) => <span className={"inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[12px] font-bold " + className}>{children}</span>

// ---------------------------------------------------------------- records

export function RecordSection({ ctx, title, icon, records, addKinds = [], empty, completedChip }: {
  ctx: Ctx
  title: string
  icon?: ReactNode
  records: PetRecord[]
  addKinds?: PetRecordKind[]
  empty: string
  completedChip?: boolean
}) {
  return (
    <Panel
      title={title}
      icon={icon}
      actions={addKinds.map((k) => (
        <SmallButton key={k} onClick={() => ctx.open({ type: "record", kind: k })}><Plus aria-hidden="true" />{KINDS[k].label}</SmallButton>
      ))}
    >
      {records.length ? <ul className="divide-y divide-[#f0f0f6]">{records.map((r) => <RecordRow key={r.id} ctx={ctx} record={r} completedChip={completedChip} />)}</ul> : <Empty>{empty}</Empty>}
    </Panel>
  )
}

const STATUS_CHIP = {
  active: { label: "Active", className: "bg-[#e9f6ee] text-[#1f7a46]" },
  completed: { label: "Completed", className: "bg-[#f2f3f8] text-[#51528e]" },
  discontinued: { label: "Stopped", className: "bg-[#f2f3f8] text-[#8283ae]" },
}

export function RecordRow({ ctx, record: r, completedChip }: { ctx: Ctx; record: PetRecord; completedChip?: boolean }) {
  const cfg = KINDS[r.kind]
  const summary = recordSummary(r)
  const docs = ctx.documents.filter((d) => d.record_id === r.id)
  const linked = ctx.reminders.filter((x) => x.record_id === r.id && x.status !== "completed")
  const isMedicine = MEDICINE_KINDS.includes(r.kind)
  const active = r.status === "active"

  return (
    <li className="py-3.5 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-[15.5px] font-bold text-kudlz-primary">
            {r.title}
            {r.status && <Chip className={STATUS_CHIP[r.status].className}>{STATUS_CHIP[r.status].label}</Chip>}
            {completedChip && <Chip className={STATE_CHIP.done.className}>Completed</Chip>}
            {!["vaccination", "weight", "diet", "grooming"].includes(r.kind) && <Chip className="bg-[#f8f8fb] text-[#7e7fab]">{cfg.label}</Chip>}
          </p>
          <p className="text-[13px] text-[#7e7fab]">
            {formatDay(r.date)}
            {r.end_date ? ` – ${formatDay(r.end_date)}` : cfg.ongoing && active ? " – ongoing" : ""}
          </p>
          {summary && <p className="mt-1 text-[14px] text-[#414284]">{summary}</p>}
          {r.details?.transition_from && <p className="mt-1 text-[13px] text-[#7e7fab]">Switched from {r.details.transition_from}</p>}
          {r.notes && <p className="mt-1 whitespace-pre-line text-[14px] text-[#5d5f96]">{r.notes}</p>}
          {(docs.length > 0 || linked.length > 0) && (
            <p className="mt-1 flex flex-wrap gap-3 text-[13px] text-[#5d5f96]">
              {docs.map((d) => (
                <button key={d.id} type="button" className="inline-flex items-center gap-1 underline" onClick={() => ctx.act(() => openPetDocument(ctx.petId, d.id))}>
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />{d.title}
                </button>
              ))}
              {linked.map((x) => <span key={x.id} className="inline-flex items-center gap-1"><Bell className="h-3.5 w-3.5" aria-hidden="true" />{repeatText(x)}, next {formatDateTime(x.due_at)}</span>)}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {active && isMedicine && (
            <SmallButton onClick={() => ctx.open({ type: "record", kind: r.kind, prefill: { ...r, notes: null }, title: `Change ${r.title}`, replaces: { id: r.id, status: "discontinued" } })}>Change dose</SmallButton>
          )}
          {active && r.kind === "diet" && (
            <SmallButton onClick={() => ctx.open({ type: "record", kind: "diet", prefill: { details: { transition_from: r.title } }, title: "Switch food", replaces: { id: r.id, status: "completed" } })}>Switch food</SmallButton>
          )}
          {active && cfg.ongoing && (
            // A prescription is a course the vet set, so it finishes ("completed"); other medicines are stopped.
            <SmallButton onClick={() => ctx.act(() => updatePetRecord(ctx.petId, r.id, { status: isMedicine && r.kind !== "prescription" ? "discontinued" : "completed", end_date: todayDay() }), "Updated.")}>
              {r.kind === "prescription" ? "Mark completed" : isMedicine ? "Stop" : r.kind === "diet" ? "End" : "Resolved"}
            </SmallButton>
          )}
          {cfg.reminder && (
            <SmallButton label="Add reminder" onClick={() => ctx.open({ type: "reminder", defaults: { category: cfg.reminder, title: r.title, record_id: r.id } })}><Bell aria-hidden="true" /></SmallButton>
          )}
          <SmallButton label={`Edit ${r.title}`} onClick={() => ctx.open({ type: "record", kind: r.kind, record: r })}><Edit2 aria-hidden="true" /></SmallButton>
          <SmallButton
            tone="danger"
            label={`Delete ${r.title}`}
            onClick={() =>
              ctx.ask({
                title: `Delete ${r.title}?`,
                message: linked.length ? "This record and its reminders will be deleted. Attached documents are kept." : "This record will be deleted. This can't be undone.",
                label: "Delete",
                run: () => deletePetRecord(ctx.petId, r.id),
              })
            }
          >
            <Trash2 aria-hidden="true" />
          </SmallButton>
        </div>
      </div>
    </li>
  )
}

export function WeightSection({ ctx, records }: { ctx: Ctx; records: PetRecord[] }) {
  // Oldest first for the chart.
  const points = records.map((r) => ({ at: r.date, kg: Number(r.details?.weight_kg) })).filter((p) => p.kg > 0).reverse()
  return (
    <Panel title="Weight" icon={<Scale />} actions={<SmallButton onClick={() => ctx.open({ type: "record", kind: "weight" })}><Plus aria-hidden="true" />Weight</SmallButton>}>
      {points.length >= 2 && <WeightChart points={points} />}
      {records.length ? (
        <ul className="divide-y divide-[#f0f0f6]">
          {records.map((r, i) => {
            const prev = records[i + 1]?.details?.weight_kg
            const delta = prev ? Number(r.details?.weight_kg) - Number(prev) : null
            return (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-[15px] font-bold text-kudlz-primary">{r.details?.weight_kg} kg</span>
                <span className="flex items-center gap-3 text-[13px] text-[#7e7fab]">
                  {delta !== null && delta !== 0 && <span className={delta > 0 ? "text-[#8a5a00]" : "text-[#1f7a46]"}>{delta > 0 ? "+" : ""}{delta.toFixed(2)} kg</span>}
                  {formatDay(r.date)}
                  <SmallButton label="Edit weight" onClick={() => ctx.open({ type: "record", kind: "weight", record: r })}><Edit2 aria-hidden="true" /></SmallButton>
                  <SmallButton tone="danger" label="Delete weight" onClick={() => ctx.ask({ title: "Delete this weight?", message: "This can't be undone.", label: "Delete", run: () => deletePetRecord(ctx.petId, r.id) })}><Trash2 aria-hidden="true" /></SmallButton>
                </span>
              </li>
            )
          })}
        </ul>
      ) : (
        <Empty>Record a weight after each weigh-in to see the trend.</Empty>
      )}
    </Panel>
  )
}

export function WeightChart({ points }: { points: { at: string; kg: number }[] }) {
  const W = 600
  const H = 140
  const pad = 16
  const t = points.map((p) => new Date(p.at).getTime())
  const minT = Math.min(...t)
  const spanT = Math.max(1, Math.max(...t) - minT)
  const kgs = points.map((p) => p.kg)
  const minK = Math.min(...kgs)
  const spanK = Math.max(0.1, Math.max(...kgs) - minK)
  const xy = points.map((p, i) => [pad + ((t[i] - minT) / spanT) * (W - 2 * pad), H - pad - ((p.kg - minK) / spanK) * (H - 2 * pad)])
  return (
    <figure className="mb-4">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Weight from ${points[0].kg} kg to ${points[points.length - 1].kg} kg`}>
        <polyline points={xy.map((p) => p.join(",")).join(" ")} fill="none" stroke="currentColor" strokeWidth="3" className="text-kudlz-primary" strokeLinejoin="round" strokeLinecap="round" />
        {xy.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" className="fill-[#ff7b00]" />)}
      </svg>
      <figcaption className="flex justify-between text-[12px] text-[#7e7fab]">
        <span>{formatDay(points[0].at)} · {points[0].kg} kg</span>
        <span>{formatDay(points[points.length - 1].at)} · {points[points.length - 1].kg} kg</span>
      </figcaption>
    </figure>
  )
}

// ---------------------------------------------------------------- reminders

export function ReminderSection({ ctx, title, reminders, defaults, empty, showCategory, footer }: {
  ctx: Ctx
  title: string
  reminders: PetReminder[]
  defaults?: { category?: ReminderCategory; title?: string }
  empty: string
  showCategory?: boolean
  footer?: ReactNode
}) {
  const [showDone, setShowDone] = useState(false)
  const done = reminders.filter((r) => r.status === "completed")
  const live = reminders.filter((r) => r.status !== "completed")
  return (
    <Panel title={title} icon={<Bell />} actions={<SmallButton onClick={() => ctx.open({ type: "reminder", defaults })}><Plus aria-hidden="true" />Reminder</SmallButton>}>
      {live.length ? <ul className="divide-y divide-[#f0f0f6]">{live.map((r) => <ReminderRow key={r.id} ctx={ctx} reminder={r} showCategory={showCategory} />)}</ul> : <Empty>{empty}</Empty>}
      {done.length > 0 && (
        <div className="mt-3">
          <button type="button" onClick={() => setShowDone((s) => !s)} className="text-[13.5px] font-semibold text-[#5d5f96] underline">
            {showDone ? "Hide" : "Show"} {done.length} completed
          </button>
          {showDone && <ul className="mt-2 divide-y divide-[#f0f0f6] opacity-80">{done.map((r) => <ReminderRow key={r.id} ctx={ctx} reminder={r} showCategory={showCategory} />)}</ul>}
        </div>
      )}
      {footer && <div className="mt-3">{footer}</div>}
    </Panel>
  )
}

export function ReminderRow({ ctx, reminder: r, showCategory }: { ctx: Ctx; reminder: PetReminder; showCategory?: boolean }) {
  const [snoozing, setSnoozing] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const state = reminderState(r)
  const events = ctx.history.filter((h) => h.reminder_id === r.id)
  const channels = [r.notify_email && "email", r.notify_whatsapp && "WhatsApp"].filter(Boolean).join(" + ")
  const live = r.status !== "completed"

  return (
    <li className="py-3.5 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-[15.5px] font-bold text-kudlz-primary">
            {r.title}
            <Chip className={STATE_CHIP[state].className}>{STATE_CHIP[state].label}</Chip>
            {showCategory && <Chip className="bg-[#f8f8fb] text-[#7e7fab]">{CATEGORY_LABEL[r.category]}</Chip>}
          </p>
          <p className="text-[13px] text-[#7e7fab]">
            {formatDateTime(r.due_at)} · {repeatText(r)} · {channels ? `notify by ${channels}` : "in-app only"}
            {r.notified_at && ` · sent ${formatDateTime(r.notified_at)}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {live && r.status === "active" && (
            <SmallButton tone="primary" onClick={() => ctx.act(() => actOnPetReminder(ctx.petId, r.id, { action: "complete" }), r.repeat === "none" ? "Marked done." : "Done — next one scheduled.")}>
              <Check aria-hidden="true" />Done
            </SmallButton>
          )}
          {live && r.status === "active" && <SmallButton onClick={() => setSnoozing((s) => !s)}><Clock aria-hidden="true" />Snooze</SmallButton>}
          {live && (
            <SmallButton onClick={() => ctx.act(() => updatePetReminder(ctx.petId, r.id, { status: r.status === "paused" ? "active" : "paused" }), r.status === "paused" ? "Resumed." : "Paused.")}>
              {r.status === "paused" ? <RotateCcw aria-hidden="true" /> : null}
              {r.status === "paused" ? "Resume" : "Pause"}
            </SmallButton>
          )}
          {live && <SmallButton label={`Edit or reschedule ${r.title}`} onClick={() => ctx.open({ type: "reminder", reminder: r })}><Edit2 aria-hidden="true" /></SmallButton>}
          <SmallButton tone="danger" label={`Delete ${r.title}`} onClick={() => ctx.ask({ title: `Delete "${r.title}"?`, message: "The reminder and its history will be deleted.", label: "Delete", run: () => deletePetReminder(ctx.petId, r.id) })}>
            <Trash2 aria-hidden="true" />
          </SmallButton>
        </div>
      </div>
      {snoozing && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5" role="group" aria-label="Snooze for">
          {[[1, "1 hour"], [3, "3 hours"], [24, "1 day"], [72, "3 days"], [168, "1 week"]].map(([h, label]) => (
            <SmallButton key={h} onClick={() => { setSnoozing(false); void ctx.act(() => actOnPetReminder(ctx.petId, r.id, { action: "snooze", hours: h as number }), `Snoozed for ${label}.`) }}>{label}</SmallButton>
          ))}
        </div>
      )}
      {events.length > 0 && (
        <div className="mt-1.5">
          <button type="button" onClick={() => setHistoryOpen((o) => !o)} className="text-[13px] font-semibold text-[#5d5f96] underline" aria-expanded={historyOpen}>
            History ({events.length})
          </button>
          {historyOpen && (
            <ul className="mt-1.5 space-y-1 text-[13px] text-[#5d5f96]">
              {events.map((h) => (
                <li key={h.id}>
                  {formatDateTime(h.created_at)} — {HISTORY_TEXT[h.action]}
                  {h.action === "notified" && h.channel ? ` by ${h.channel}` : ""}
                  {h.next_due_at && h.action !== "missed" ? `, next ${formatDateTime(h.next_due_at)}` : ""}
                  {h.action === "missed" ? ` (was due ${formatDateTime(h.due_at)})` : ""}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </li>
  )
}

// ---------------------------------------------------------------- documents

export const DOC_KINDS: [PetDocument["kind"], string][] = [
  ["report", "Lab / medical report"],
  ["prescription", "Prescription"],
  ["certificate", "Vaccination certificate"],
  ["invoice", "Vet invoice"],
  ["other", "Other"],
]
const MAX_MB = 5

export function DocumentsSection({ ctx }: { ctx: Ctx }) {
  const [adding, setAdding] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState("")
  const [kind, setKind] = useState<PetDocument["kind"]>("report")
  const [recordId, setRecordId] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const recordLabel = useMemo(() => new Map(ctx.records.map((r) => [r.id, `${KINDS[r.kind].label}: ${r.title} (${formatDay(r.date)})`])), [ctx.records])

  const reset = () => {
    setAdding(false)
    setFile(null)
    setTitle("")
    setRecordId("")
    setError(null)
  }

  const submit = async () => {
    setError(null)
    if (!file) return setError("Choose a file.")
    if (file.size > MAX_MB * 1024 * 1024) return setError(`Files must be ${MAX_MB}MB or smaller.`)
    if (!title.trim()) return setError("Give the document a name.")
    setSaving(true)
    try {
      await uploadPetDocument(ctx.petId, file, { title, kind, record_id: recordId || null })
      reset()
      await ctx.act(async () => {}, "Document uploaded.")
    } catch (e: any) {
      setError(e?.message || "Could not upload that file.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      {adding && (
        <FormShell title="Upload a document" error={error} saving={saving} onCancel={reset} onSubmit={submit} submitLabel="Upload">
          <Field label={`File (PDF, JPG, PNG or WebP, up to ${MAX_MB}MB)`} wide>
            <input
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp"
              className="block w-full text-[14px] text-kudlz-primary file:mr-3 file:rounded-full file:border-0 file:bg-kudlz-surface file:px-4 file:py-2 file:font-semibold file:text-kudlz-primary"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null
                setFile(f)
                if (f && !title) setTitle(f.name.replace(/\.[^.]+$/, "").slice(0, 120))
              }}
            />
          </Field>
          <Field label="Name"><input className={DOSE_FIELD} value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field label="Type">
            <select className={DOSE_FIELD} value={kind} onChange={(e) => setKind(e.target.value as PetDocument["kind"])}>
              {DOC_KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
          <Field label="Attach to a record (optional)" wide>
            <select className={DOSE_FIELD} value={recordId} onChange={(e) => setRecordId(e.target.value)}>
              <option value="">Not attached</option>
              {ctx.records.map((r) => <option key={r.id} value={r.id}>{recordLabel.get(r.id)}</option>)}
            </select>
          </Field>
        </FormShell>
      )}
      <Panel title="Documents" icon={<FileText />} actions={!adding && <SmallButton onClick={() => setAdding(true)}><Upload aria-hidden="true" />Upload</SmallButton>}>
        <p className="mb-3 text-[13px] text-[#7e7fab]">Private to your account. Only you can open these files.</p>
        {ctx.documents.length ? (
          <ul className="divide-y divide-[#f0f0f6]">
            {ctx.documents.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <button type="button" className="min-w-0 text-left" onClick={() => ctx.act(() => openPetDocument(ctx.petId, d.id))}>
                  <span className="flex items-center gap-2 text-[15px] font-bold text-kudlz-primary underline-offset-2 hover:underline">
                    <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />{d.title}
                  </span>
                  <span className="block text-[13px] text-[#7e7fab]">
                    {DOC_KINDS.find(([k]) => k === d.kind)?.[1]} · {(d.size_bytes / 1024 / 1024).toFixed(2)} MB · {formatDateTime(d.created_at)}
                    {d.record_id && recordLabel.get(d.record_id) ? ` · ${recordLabel.get(d.record_id)}` : ""}
                  </span>
                </button>
                <span className="flex gap-1.5">
                  <SmallButton label={`Download ${d.title}`} onClick={() => ctx.act(() => downloadPetDocument(ctx.petId, d.id))}>
                    <ArrowDownToLine aria-hidden="true" />Download
                  </SmallButton>
                  <SmallButton tone="danger" label={`Delete ${d.title}`} onClick={() => ctx.ask({ title: `Delete ${d.title}?`, message: "The file will be permanently deleted.", label: "Delete", run: () => deletePetDocument(ctx.petId, d.id) })}>
                    <Trash2 aria-hidden="true" />
                  </SmallButton>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Upload reports, prescriptions and vaccination certificates to keep them in one place.</Empty>
        )}
      </Panel>
    </>
  )
}
