"use client"

/**
 * ============================================================
 * KUDLZ & CARE — WELLNESS BOOK › HEALTH & WELLNESS SECTIONS
 * ============================================================
 *
 * The pages behind the Wellness Book's bookmark tabs (Phase 2 "Pet Health &
 * Wellness"): Overview, Vaccinations, Deworming, Booster Shots, Prescriptions,
 * Reminders, and Medical History & Documents.
 *
 * Everything comes from GET /store/pets/:id/passport, the same records My Pets
 * shows on /profile/pets/[id], and every change reloads that call. Sections and
 * next-due rules live in lib/wellness.ts; the passport's own lists and forms
 * (components/passport) are reused rather than copied.
 *
 * Next due dates are only ever the owner's (or their vet's): the dose form
 * starts empty and offers a schedule's date as a button the owner can press.
 */

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"

import {
  ArrowDownToLine,
  BadgeCheck,
  Bell,
  Check,
  Edit2,
  FileText,
  History,
  Pill,
  Plus,
  Shield,
  Stethoscope,
  Syringe,
  Trash2,
} from "@/components/icons"
import ConfirmDialog from "@/components/ConfirmDialog"
import ErrorBanner from "@/components/ErrorBanner"
import Spinner from "@/components/Spinner"
import { DOCUMENT_ACCEPT, Field, FILE_INPUT, FormShell, MAX_DOCUMENT_MB, RecordForm, ReminderForm } from "@/components/passport/PassportForms"
import {
  Chip,
  DocumentsSection,
  Empty,
  HISTORY_TEXT,
  Panel,
  RecordSection,
  ReminderSection,
  SmallButton,
  type Confirm,
  type Ctx,
  type FormState,
} from "@/components/passport/PassportSections"
import { DOSE_FIELD, DOSE_LABEL } from "@/components/petopedia/VaccineDoseFields"
import VaccineSticker from "@/components/petopedia/VaccineSticker"
import {
  actOnPetReminder,
  deletePetRecord,
  downloadPetDocument,
  getPetPassport,
  openPetDocument,
  updatePetRecord,
  updatePetReminder,
  type Pet,
  type PetPassport,
  type PetRecord,
  type PetReminder,
} from "@/lib/api"
import { CATEGORY_LABEL, formatDateTime, formatDay, KINDS, reminderState, STATE_CHIP, todayDay } from "@/lib/passport"
import { OTHER_VACCINE, VACCINE_SCHEDULE, type VaccineSpecies } from "@/lib/vaccinations"
import {
  dayFromDueAt,
  DOSE_REMINDER,
  doseNumber,
  doseSections,
  linkedReminder,
  previousDose,
  saveDose,
  suggestedNextDue,
  type DoseSection,
} from "@/lib/wellness"

// ---------------------------------------------------------------- sections

export type WellnessSection = "overview" | DoseSection | "prescriptions" | "reminders" | "history"

export const WELLNESS_SECTIONS: { id: WellnessSection; label: string; icon: ReactNode }[] = [
  { id: "overview", label: "Overview", icon: <Shield /> },
  { id: "vaccinations", label: "Vaccinations", icon: <Syringe /> },
  { id: "deworming", label: "Deworming", icon: <Pill /> },
  { id: "boosters", label: "Booster shots", icon: <BadgeCheck /> },
  { id: "prescriptions", label: "Prescriptions", icon: <FileText /> },
  { id: "reminders", label: "Reminders", icon: <Bell /> },
  { id: "history", label: "History & documents", icon: <History /> },
]

export const isWellnessSection = (v: string | null | undefined): v is WellnessSection =>
  Boolean(v && WELLNESS_SECTIONS.some((s) => s.id === v))

const DOSE_COPY: Record<DoseSection, { title: string; intro: string; add: string; empty: string; nameLabel: string }> = {
  vaccinations: {
    title: "Vaccination records",
    intro: "Each vaccine given, who gave it, and when the next one is due.",
    add: "Add vaccination",
    empty: "No vaccinations recorded yet. Add the doses from your pet's vaccination card.",
    nameLabel: "Vaccine",
  },
  deworming: {
    title: "Deworming schedule",
    intro: "The medicine, how much to give, and when the next dose is due.",
    add: "Add deworming",
    empty: "No deworming recorded yet.",
    nameLabel: "Medicine",
  },
  boosters: {
    title: "Booster shots",
    intro: "Boosters after the first course, with the previous and next due dates.",
    add: "Add booster",
    empty: "No booster shots recorded yet.",
    nameLabel: "Vaccine",
  },
}

// ---------------------------------------------------------------- state

type WellnessForm = FormState | { type: "dose"; section: DoseSection; record?: PetRecord }

/** One pet's passport, loaded once and reloaded after every change. */
export function useWellness(petId: string, onChanged?: () => void) {
  const [data, setData] = useState<PetPassport | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [form, setForm] = useState<WellnessForm | null>(null)
  const [confirm, setConfirm] = useState<Confirm | null>(null)

  const load = useCallback(async () => {
    try {
      setData(await getPetPassport(petId))
      setLoadError(null)
    } catch (e: any) {
      setLoadError(e?.message || "Could not load this pet's health records.")
    } finally {
      setLoading(false)
    }
  }, [petId])

  useEffect(() => {
    void load()
  }, [load])

  const act = async (run: () => Promise<unknown>, done?: string) => {
    setError(null)
    setNotice(null)
    try {
      await run()
      if (done) setNotice(done)
    } catch (e: any) {
      setError(e?.message || "That didn't work. Please try again.")
    }
    await load()
    onChanged?.()
  }

  const open = (f: WellnessForm) => {
    setError(null)
    setNotice(null)
    setForm(f)
  }

  const ctx: Ctx | null = data
    ? { petId, records: data.records, reminders: data.reminders, history: data.history, documents: data.documents, open, act, ask: setConfirm }
    : null

  return { data, loading, loadError, error, notice, form, setForm, confirm, setConfirm, act, open, ctx }
}

export type Wellness = ReturnType<typeof useWellness>

const speciesOf = (pet: Pet): VaccineSpecies | null => (pet.type === "dog" || pet.type === "cat" ? pet.type : null)

// ---------------------------------------------------------------- bookmark tabs

/**
 * The bookmark ribbons along the top of the open book. A dot marks a section
 * with something overdue, so it shows even while another page is open.
 */
export function Bookmarks({ w, section, onSection }: { w: Wellness; section: WellnessSection; onSection: (s: WellnessSection) => void }) {
  const overdue = useMemo(() => {
    const now = new Date()
    const late = (w.data?.reminders ?? []).filter((r) => r.status === "active" && new Date(r.due_at) < now)
    const by = new Set<WellnessSection>()
    if (late.length) by.add("overview").add("reminders")
    for (const r of late) {
      if (r.category === "vaccination") by.add("vaccinations")
      if (r.category === "booster") by.add("boosters")
      if (r.category === "deworming") by.add("deworming")
      if (r.category === "medication") by.add("prescriptions")
    }
    return by
  }, [w.data])

  return (
    <nav aria-label="Wellness Book sections" className="relative z-10 -mt-px flex gap-1.5 overflow-x-auto px-4 pb-1 sm:px-6">
      {WELLNESS_SECTIONS.map((s) => {
        const active = s.id === section
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onSection(s.id)}
            aria-current={active ? "page" : undefined}
            className={
              // A ribbon hanging from the book's top edge, notched at the bottom like a real bookmark.
              "relative inline-flex shrink-0 items-center gap-1.5 rounded-b-[6px] px-3.5 pb-4 pt-3 text-[13.5px] font-semibold transition-[background-color,padding] [clip-path:polygon(0_0,100%_0,100%_100%,50%_82%,0_100%)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-kudlz-primary [&>svg]:h-3.5 [&>svg]:w-3.5 " +
              (active ? "bg-[var(--kudlz-orange,#ff7b00)] pb-5 text-white" : "bg-white text-[#51528e] hover:bg-[#e6e7ef]")
            }
          >
            <span aria-hidden="true" className="contents">{s.icon}</span>
            {s.label}
            {overdue.has(s.id) && (
              <span className={"h-2 w-2 rounded-full " + (active ? "bg-white" : "bg-[#b4482f]")} aria-label="has overdue items" />
            )}
          </button>
        )
      })}
    </nav>
  )
}

// ---------------------------------------------------------------- shell

/** Loading, errors, the open form and the delete confirmation around a section page. */
export function SectionShell({ w, pet, children }: { w: Wellness; pet: Pet; children: ReactNode }) {
  const formRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (w.form) formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }, [w.form])

  if (w.loading) return <div className="flex justify-center py-12"><Spinner className="h-6 w-6 text-kudlz-primary" label="Loading health records" /></div>
  if (w.loadError || !w.ctx || !w.data) return <ErrorBanner message={w.loadError || "Could not load this pet's health records."} />

  const ctx = w.ctx
  const f = w.form
  const close = () => w.setForm(null)
  const saved = async (warning?: string, done = "Saved.") => {
    close()
    await w.act(async () => {
      if (warning) throw new Error(warning)
    }, done)
  }

  return (
    <div className="space-y-5">
      {w.error && <ErrorBanner message={w.error} />}
      {w.notice && <p role="status" className="rounded-2xl bg-[#e9f6ee] px-4 py-3 text-[14px] font-semibold text-[#1f7a46]">{w.notice}</p>}

      {/* Clears the sticky site header when a form scrolls into view. */}
      <div ref={formRef} className="scroll-mt-40">
        {f?.type === "dose" && (
          <DoseForm key={f.record?.id ?? "new-" + f.section} pet={pet} section={f.section} record={f.record} data={w.data} onCancel={close} onSaved={(warning) => saved(warning)} />
        )}
        {f?.type === "record" && (
          <RecordForm
            key={f.record?.id ?? f.kind + (f.prefill?.title ?? "")}
            petId={pet.id}
            kind={f.kind}
            record={f.record}
            prefill={f.prefill}
            title={f.title}
            attach={f.kind === "prescription" ? { kind: "prescription", label: "Prescription" } : undefined}
            onCancel={close}
            onSaved={async (rec, warning) => {
              // A change of dose: its reminders move to the new entry, then the old one ends today and stays in the history.
              if (f.replaces) {
                const replacedId = f.replaces.id
                const status = f.replaces.status
                close()
                await w.act(async () => {
                  for (const r of ctx.reminders.filter((x) => x.record_id === replacedId && x.status !== "completed")) {
                    await updatePetReminder(pet.id, r.id, { record_id: rec.id })
                  }
                  await updatePetRecord(pet.id, replacedId, { status, end_date: todayDay() })
                  if (warning) throw new Error(warning)
                }, "Saved.")
                return
              }
              await saved(warning)
            }}
          />
        )}
        {f?.type === "reminder" && (
          <ReminderForm key={f.reminder?.id ?? "new"} petId={pet.id} reminder={f.reminder} defaults={f.defaults} onCancel={close} onSaved={() => saved(undefined, "Reminder saved.")} />
        )}
      </div>

      {children}

      <ConfirmDialog
        open={Boolean(w.confirm)}
        title={w.confirm?.title ?? ""}
        message={w.confirm?.message ?? ""}
        confirmLabel={w.confirm?.label ?? "Delete"}
        destructive
        onConfirm={() => {
          const c = w.confirm
          w.setConfirm(null)
          if (c) void w.act(c.run, "Deleted.")
        }}
        onCancel={() => w.setConfirm(null)}
      />
    </div>
  )
}

/** The page behind every bookmark except Overview, which shares the spread with the ID page. */
export function SectionPage({ w, pet, section }: { w: Wellness; pet: Pet; section: Exclude<WellnessSection, "overview"> }) {
  return (
    <SectionShell w={w} pet={pet}>
      {w.ctx && w.data && (
        <>
          {(section === "vaccinations" || section === "deworming" || section === "boosters") && <DosePage w={w} pet={pet} section={section} />}
          {section === "prescriptions" && <PrescriptionsPage ctx={w.ctx} />}
          {section === "reminders" && (
            <ReminderSection ctx={w.ctx} title="All reminders" reminders={w.ctx.reminders} empty="No reminders yet. Add one for a vet appointment, a check-up or a medicine." showCategory />
          )}
          {section === "history" && (
            <>
              <HistoryTimeline w={w} pet={pet} />
              <DocumentsSection ctx={w.ctx} />
            </>
          )}
        </>
      )}
    </SectionShell>
  )
}

// ---------------------------------------------------------------- overview

/**
 * Health Overview: what is overdue, what is coming up, and what was done
 * recently. Sits on the right-hand page beside the pet's ID page.
 */
export function HealthOverview({ w, pet, onSection }: { w: Wellness; pet: Pet; onSection: (s: WellnessSection) => void }) {
  if (w.loading) return <div className="flex justify-center py-12"><Spinner className="h-6 w-6 text-kudlz-primary" label="Loading health records" /></div>
  if (w.loadError || !w.data) return <ErrorBanner message={w.loadError || "Could not load this pet's health records."} />

  const now = new Date()
  const live = w.data.reminders.filter((r) => r.status === "active")
  const overdue = live.filter((r) => new Date(r.due_at) < now)
  const upcoming = live.filter((r) => new Date(r.due_at) >= now)
  const yearAgo = new Date(now.getTime() - 365 * 24 * 3600 * 1000).toISOString()
  const reminderTitle = new Map(w.data.reminders.map((r) => [r.id, r.title]))
  const completed = [
    ...w.data.history
      .filter((h) => h.action === "completed" && h.created_at >= yearAgo)
      .map((h) => ({ key: h.id, at: h.created_at, text: `${reminderTitle.get(h.reminder_id) ?? "Reminder"} marked done`, day: false })),
    ...w.data.records
      .filter((r) => ["vaccination", "checkup", "consultation"].includes(r.kind) && r.date >= yearAgo)
      .map((r) => ({ key: r.id, at: r.date, text: `${recordLabel(r, pet, w.data!.records)}: ${r.title}`, day: true })),
  ].sort((a, b) => b.at.localeCompare(a.at))

  const counts: { label: string; value: number; tone: string; go: WellnessSection }[] = [
    { label: "Overdue", value: overdue.length, tone: overdue.length ? "text-[#b4482f]" : "text-kudlz-primary", go: "reminders" },
    { label: "Upcoming", value: upcoming.length, tone: "text-kudlz-primary", go: "reminders" },
    { label: "Done this year", value: completed.length, tone: "text-[#1f7a46]", go: "history" },
  ]

  return (
    <div className="space-y-5">
      {w.error && <ErrorBanner message={w.error} />}
      {w.notice && <p role="status" className="rounded-2xl bg-[#e9f6ee] px-4 py-3 text-[14px] font-semibold text-[#1f7a46]">{w.notice}</p>}
      <ul className="grid grid-cols-3 gap-2">
        {counts.map((c) => (
          <li key={c.label}>
            <button type="button" onClick={() => onSection(c.go)} className="h-full w-full rounded-2xl bg-white p-3 text-left ring-1 ring-kudlz-border transition-colors hover:ring-kudlz-primary">
              <span className={"block text-[24px] font-extrabold leading-none tabular-nums " + c.tone}>{c.value}</span>
              <span className="mt-1 block text-[12px] font-semibold uppercase tracking-[0.06em] text-[#7e7fab]">{c.label}</span>
            </button>
          </li>
        ))}
      </ul>

      <OverviewList w={w} title="Overdue" items={overdue} empty={null} />
      <OverviewList w={w} title="Coming up" items={upcoming.slice(0, 5)} empty="Nothing scheduled. Add a vaccination, deworming or booster with its next due date, or a reminder." />
      {upcoming.length > 5 && (
        <button type="button" onClick={() => onSection("reminders")} className="text-[14px] font-semibold text-kudlz-primary underline">
          See all {upcoming.length} upcoming
        </button>
      )}

      <div>
        <p className="mb-2 text-[12px] font-bold uppercase tracking-[0.14em] text-[#7e7fab]">Recently completed</p>
        {completed.length ? (
          <ul className="space-y-2">
            {completed.slice(0, 5).map((c) => (
              <li key={c.key} className="flex items-start gap-2.5 text-[14.5px]">
                <span className="mt-1 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[#1f7a46] text-white" aria-hidden="true"><Check className="h-2.5 w-2.5" /></span>
                <span className="min-w-0">
                  <span className="block font-semibold text-kudlz-primary">{c.text}</span>
                  <span className="block text-[13px] text-[#7e7fab]">{c.day ? formatDay(c.at) : formatDateTime(c.at)}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Doses and visits you record show here.</Empty>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {(["vaccinations", "deworming", "boosters"] as DoseSection[]).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              onSection(s)
              w.open({ type: "dose", section: s })
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#cbccdd] bg-white px-3.5 py-2 text-[14px] font-semibold text-kudlz-primary hover:bg-[#f8f8fb]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />{DOSE_COPY[s].add}
          </button>
        ))}
      </div>
    </div>
  )
}

function OverviewList({ w, title, items, empty }: { w: Wellness; title: string; items: PetReminder[]; empty: string | null }) {
  if (!items.length && !empty) return null
  return (
    <div>
      <p className="mb-2 text-[12px] font-bold uppercase tracking-[0.14em] text-[#7e7fab]">{title}</p>
      {items.length ? (
        <ul className="divide-y divide-[#e6e7ef] rounded-2xl bg-white px-4 ring-1 ring-kudlz-border">
          {items.map((r) => {
            const state = reminderState(r)
            return (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2 text-[15px] font-bold text-kudlz-primary">
                    {r.title}
                    <Chip className={STATE_CHIP[state].className}>{STATE_CHIP[state].label}</Chip>
                  </span>
                  <span className="block text-[13px] text-[#7e7fab]">{CATEGORY_LABEL[r.category]} · {formatDateTime(r.due_at)}</span>
                </span>
                <SmallButton tone="primary" onClick={() => w.act(() => actOnPetReminder(r.pet_id, r.id, { action: "complete" }), r.repeat === "none" ? "Marked done." : "Done — next one scheduled.")}>
                  <Check aria-hidden="true" />Done
                </SmallButton>
              </li>
            )
          })}
        </ul>
      ) : (
        <Empty>{empty}</Empty>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- vaccinations, deworming, boosters

function PageIntro({ title, intro, action }: { title: string; intro: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h3 className="kudlz-heading text-[24px] leading-tight">{title}</h3>
        <p className="mt-1 max-w-[60ch] text-[14.5px] text-[#5d5f96]">{intro}</p>
      </div>
      {action}
    </div>
  )
}

function DosePage({ w, pet, section }: { w: Wellness; pet: Pet; section: DoseSection }) {
  const ctx = w.ctx!
  const species = speciesOf(pet) ?? "dog"
  const doses = doseSections(ctx.records, species)[section]
  const linkedIds = new Set(doses.map((d) => d.id))
  // Reminders in this section that are not a dose's next due date (added from the Reminders page).
  const loose = ctx.reminders.filter((r) => r.category === DOSE_REMINDER[section] && (!r.record_id || !linkedIds.has(r.record_id)))
  const copy = DOSE_COPY[section]

  return (
    <>
      <PageIntro
        title={copy.title}
        intro={copy.intro}
        action={<SmallButton tone="primary" onClick={() => w.open({ type: "dose", section })}><Plus aria-hidden="true" />{copy.add}</SmallButton>}
      />
      <Panel title="History" icon={section === "deworming" ? <Pill /> : <Syringe />}>
        {doses.length ? (
          <ul className="divide-y divide-[#f0f0f6]">
            {doses.map((r) => <DoseRow key={r.id} w={w} section={section} record={r} />)}
          </ul>
        ) : (
          <Empty>{copy.empty}</Empty>
        )}
      </Panel>
      {loose.length > 0 && <ReminderSection ctx={ctx} title="Other reminders" reminders={loose} defaults={{ category: DOSE_REMINDER[section] }} empty="" />}
    </>
  )
}

function DoseRow({ w, section, record: r }: { w: Wellness; section: DoseSection; record: PetRecord }) {
  const ctx = w.ctx!
  const next = linkedReminder(r, ctx.reminders)
  const docs = ctx.documents.filter((d) => d.record_id === r.id)
  const prev = section === "boosters" ? previousDose(r, ctx.records) : undefined
  const state = next ? reminderState(next) : null
  const facts = [
    section === "deworming" ? r.details?.dosage : null,
    [r.vet_name, r.clinic].filter(Boolean).join(", ") || null,
  ].filter(Boolean)

  return (
    <li className="py-3.5 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[15.5px] font-bold text-kudlz-primary">{r.title}</p>
          <p className="text-[13px] text-[#7e7fab]">
            Given {formatDay(r.date)}
            {prev ? ` · previous dose ${formatDay(prev.date)}` : ""}
          </p>
          {facts.length > 0 && <p className="mt-1 text-[14px] text-[#414284]">{facts.join(" · ")}</p>}
          {r.notes && <p className="mt-1 whitespace-pre-line text-[14px] text-[#5d5f96]">{r.notes}</p>}
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[13.5px]">
            {next && state ? (
              <>
                <span className="font-semibold text-kudlz-primary">Next due {formatDay(dayFromDueAt(next.due_at))}</span>
                <Chip className={STATE_CHIP[state].className}>{STATE_CHIP[state].label}</Chip>
                <span className="text-[#7e7fab]">
                  {[next.notify_email && "email", next.notify_whatsapp && "WhatsApp"].filter(Boolean).join(" + ") || "in-app only"}
                </span>
              </>
            ) : (
              <span className="text-[#7e7fab]">No next due date set</span>
            )}
          </p>
          {docs.length > 0 && (
            <p className="mt-1 flex flex-wrap gap-3 text-[13px] text-[#5d5f96]">
              {docs.map((d) => (
                <span key={d.id} className="inline-flex items-center gap-2">
                  <button type="button" className="inline-flex items-center gap-1 underline" onClick={() => w.act(() => openPetDocument(ctx.petId, d.id))}>
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />{d.title}
                  </button>
                  <button type="button" aria-label={`Download ${d.title}`} title="Download" className="rounded p-0.5 hover:bg-[#f2f3f8]" onClick={() => w.act(() => downloadPetDocument(ctx.petId, d.id))}>
                    <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-start gap-3">
          {section !== "deworming" && <VaccineSticker record={r} onAdd={() => w.open({ type: "dose", section, record: r })} />}
          <div className="flex flex-wrap gap-1.5">
            <SmallButton label={`Edit ${r.title}`} onClick={() => w.open({ type: "dose", section, record: r })}><Edit2 aria-hidden="true" /></SmallButton>
            <SmallButton
              tone="danger"
              label={`Delete ${r.title}`}
              onClick={() =>
                ctx.ask({
                  title: `Delete ${r.title} (${formatDay(r.date)})?`,
                  message: next ? "This dose and its next due date will be deleted. Attached certificates are kept under Documents." : "This dose will be deleted. This can't be undone.",
                  label: "Delete",
                  run: () => deletePetRecord(ctx.petId, r.id),
                })
              }
            >
              <Trash2 aria-hidden="true" />
            </SmallButton>
          </div>
        </div>
      </div>
    </li>
  )
}

/**
 * Add or edit a vaccination, deworming dose or booster, with its next due date
 * (a reminder) and certificate. The next due date starts empty; a common
 * schedule's date is only offered as a button.
 */
function DoseForm({ pet, section, record, data, onCancel, onSaved }: {
  pet: Pet
  section: DoseSection
  record?: PetRecord
  data: PetPassport
  onCancel: () => void
  onSaved: (warning?: string) => void | Promise<void>
}) {
  const species = speciesOf(pet)
  const options = species ? VACCINE_SCHEDULE[species].filter((v) => v.key !== "deworming") : []
  const existing = record ? linkedReminder(record, data.reminders) : undefined
  const startVaccine = section === "deworming" ? "deworming" : record?.details?.vaccine ?? (options.length ? "" : OTHER_VACCINE)
  const [vaccine, setVaccine] = useState<string>(startVaccine)
  const [name, setName] = useState(
    section === "deworming" || startVaccine === OTHER_VACCINE || !options.some((o) => o.key === startVaccine) ? record?.title ?? "" : ""
  )
  const [date, setDate] = useState(record ? record.date.slice(0, 10) : todayDay())
  const [doseType, setDoseType] = useState<"primary" | "booster">(record?.details?.dose_type ?? (section === "boosters" ? "booster" : "primary"))
  const [dosage, setDosage] = useState<string>(record?.details?.dosage ?? "")
  const [batch, setBatch] = useState<string>(record?.details?.batch ?? "")
  const [brand, setBrand] = useState<string>(record?.details?.brand ?? "")
  const [mfgMonth, setMfgMonth] = useState<string>(record?.details?.mfg_month ?? "")
  const [expiryMonth, setExpiryMonth] = useState<string>(record?.details?.expiry_month ?? "")
  const [vet, setVet] = useState(record?.vet_name ?? "")
  const [clinic, setClinic] = useState(record?.clinic ?? "")
  const [notes, setNotes] = useState(record?.notes ?? "")
  const [nextDue, setNextDue] = useState(existing ? dayFromDueAt(existing.due_at) : "")
  const [email, setEmail] = useState(existing?.notify_email ?? false)
  const [whatsapp, setWhatsapp] = useState(existing?.notify_whatsapp ?? false)
  const [file, setFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isOther = section !== "deworming" && (vaccine === OTHER_VACCINE || !options.length)
  const title = section === "deworming" || isOther ? name.trim() : options.find((o) => o.key === vaccine)?.name ?? ""
  const suggestion =
    species && vaccine && vaccine !== OTHER_VACCINE && date
      ? suggestedNextDue({ vaccine, date, species, doseNo: doseNumber(vaccine, title, date, data.records, record?.id) })
      : null
  const copy = DOSE_COPY[section]

  const submit = async () => {
    setError(null)
    if (section !== "deworming" && !isOther && !vaccine) return setError("Choose the vaccine.")
    if (!title) return setError(`${copy.nameLabel} is required.`)
    if (!date) return setError("Pick the date it was given.")
    if (nextDue && nextDue <= date) return setError("The next due date must be after the date it was given.")
    if (section !== "deworming") {
      const given = date.slice(0, 7)
      if (mfgMonth && mfgMonth > given) return setError("The manufacture month can't be after the date it was given. Check the sticker.")
      if (expiryMonth && mfgMonth && expiryMonth < mfgMonth) return setError("The expiry month can't be before the manufacture month. Check the sticker.")
      if (expiryMonth && expiryMonth < given) return setError("The expiry month is before the date it was given. Check the sticker.")
    }
    if (file && file.size > MAX_DOCUMENT_MB * 1024 * 1024) return setError(`Files must be ${MAX_DOCUMENT_MB}MB or smaller.`)
    const details: Record<string, unknown> = {
      vaccine: section === "deworming" ? "deworming" : isOther ? OTHER_VACCINE : vaccine,
      ...(section === "deworming" ? { category: "deworming", ...(dosage.trim() ? { dosage: dosage.trim() } : {}) } : { dose_type: doseType }),
      ...(section !== "deworming" && record?.details?.category ? { category: record.details.category } : {}),
      ...(section !== "deworming" && batch.trim() ? { batch: batch.trim() } : {}),
      ...(section !== "deworming" && brand.trim() ? { brand: brand.trim() } : {}),
      ...(section !== "deworming" && mfgMonth ? { mfg_month: mfgMonth } : {}),
      ...(section !== "deworming" && expiryMonth ? { expiry_month: expiryMonth } : {}),
    }
    setSaving(true)
    try {
      const result = await saveDose({
        petId: pet.id,
        section: section === "deworming" ? "deworming" : doseType === "booster" ? "boosters" : "vaccinations",
        record,
        input: { title, date, vet_name: vet.trim() || null, clinic: clinic.trim() || null, notes: notes.trim() || null, details },
        nextDue,
        notify: { email: Boolean(nextDue) && email, whatsapp: Boolean(nextDue) && whatsapp },
        reminders: data.reminders,
        certificate: file,
      })
      await onSaved(result.warnings.length ? `Saved, but ${result.warnings.join(" and ")}.` : undefined)
    } catch (e) {
      setError((e as Error)?.message || "Could not save this.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormShell
      title={record ? `Edit ${record.title}` : copy.add}
      error={error}
      saving={saving}
      onCancel={onCancel}
      onSubmit={submit}
      submitLabel={record ? "Save changes" : "Save"}
    >
      {section === "deworming" ? (
        <>
          <Field label="Medicine">
            <input className={DOSE_FIELD} value={name} maxLength={120} required onChange={(e) => setName(e.target.value)} placeholder="e.g. Drontal Plus" />
          </Field>
          <Field label="Dosage instructions">
            <input className={DOSE_FIELD} value={dosage} maxLength={160} onChange={(e) => setDosage(e.target.value)} placeholder="e.g. 1 tablet per 10 kg, after food" />
          </Field>
        </>
      ) : (
        <>
          {options.length > 0 && (
            <Field label="Vaccine">
              <select className={DOSE_FIELD} value={vaccine} required onChange={(e) => setVaccine(e.target.value)}>
                <option value="">Choose…</option>
                {options.map((o) => <option key={o.key} value={o.key}>{o.name}</option>)}
                <option value={OTHER_VACCINE}>Other</option>
              </select>
            </Field>
          )}
          {isOther && (
            <Field label="Vaccine name">
              <input className={DOSE_FIELD} value={name} maxLength={120} required onChange={(e) => setName(e.target.value)} placeholder="As written on the vaccination card" />
            </Field>
          )}
          <Field label="Dose">
            <select className={DOSE_FIELD} value={doseType} onChange={(e) => setDoseType(e.target.value as "primary" | "booster")}>
              <option value="primary">Primary dose</option>
              <option value="booster">Booster</option>
            </select>
          </Field>
        </>
      )}
      <Field label="Date given">
        <input type="date" className={DOSE_FIELD} value={date} required max={todayDay()} onChange={(e) => setDate(e.target.value)} />
      </Field>
      <Field label="Vet"><input className={DOSE_FIELD} value={vet} maxLength={120} onChange={(e) => setVet(e.target.value)} placeholder="e.g. Dr Rao" /></Field>
      <Field label="Clinic"><input className={DOSE_FIELD} value={clinic} maxLength={120} onChange={(e) => setClinic(e.target.value)} /></Field>
      {section !== "deworming" && (
        <fieldset className="rounded-[16px] border border-[#e6e7ef] p-4 sm:col-span-2">
          <legend className="px-1 text-[15px] font-semibold text-kudlz-primary">Vaccine sticker</legend>
          <p className="mb-3 text-[13px] text-[#7e7fab]">Copy these from the sticker on the vial or the vaccination card. All optional; the sticker on this dose shows what you fill in.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Brand"><input className={DOSE_FIELD} value={brand} maxLength={80} onChange={(e) => setBrand(e.target.value)} placeholder="e.g. Nobivac DHPPi" /></Field>
            <Field label="Batch / lot no."><input className={DOSE_FIELD} value={batch} maxLength={60} onChange={(e) => setBatch(e.target.value)} /></Field>
            <MonthField label="Manufactured (MFG)" value={mfgMonth} onChange={setMfgMonth} />
            <MonthField label="Expiry (EXP)" value={expiryMonth} onChange={setExpiryMonth} />
          </div>
        </fieldset>
      )}
      <Field label="Notes" wide>
        <textarea className={DOSE_FIELD + " !h-20 py-2"} value={notes} maxLength={2000} onChange={(e) => setNotes(e.target.value)} />
      </Field>

      <fieldset className="rounded-[16px] border border-[#e6e7ef] p-4 sm:col-span-2">
        <legend className="px-1 text-[15px] font-semibold text-kudlz-primary">Next due date</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Date (from your vet)">
            <input type="date" className={DOSE_FIELD} value={nextDue} min={date || undefined} onChange={(e) => setNextDue(e.target.value)} />
          </Field>
          <div className="flex flex-col justify-end gap-2">
            {suggestion && suggestion !== nextDue && (
              <button type="button" onClick={() => setNextDue(suggestion)} className="self-start rounded-full border border-dashed border-[#cbccdd] px-3.5 py-2 text-[14px] font-semibold text-kudlz-primary hover:bg-[#f2f3f8]">
                Use suggested date: {formatDay(`${suggestion}T00:00:00Z`)}
              </button>
            )}
            {nextDue && (
              <button type="button" onClick={() => setNextDue("")} className="self-start text-[13.5px] font-semibold text-[#5d5f96] underline">
                Clear next due date
              </button>
            )}
          </div>
        </div>
        <p className="mt-2 text-[13px] text-[#7e7fab]">
          {suggestion ? "The suggestion follows a common schedule. Use the date your vet gave you." : "Leave it empty if you don't know it yet."}
        </p>
        {nextDue && (
          <div className="mt-3">
            <p className="text-[13px] text-[#7e7fab]">It shows in this book. Also remind me by:</p>
            <div className="mt-1.5 flex flex-wrap gap-4 text-[15px] text-kudlz-primary">
              <label className="inline-flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-kudlz-primary" checked={email} onChange={(e) => setEmail(e.target.checked)} />Email</label>
              <label className="inline-flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-kudlz-primary" checked={whatsapp} onChange={(e) => setWhatsapp(e.target.checked)} />WhatsApp</label>
            </div>
          </div>
        )}
      </fieldset>

      <Field label={`Certificate (PDF or photo, up to ${MAX_DOCUMENT_MB}MB, optional)`} wide>
        <input type="file" accept={DOCUMENT_ACCEPT} className={FILE_INPUT} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </Field>
    </FormShell>
  )
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

/**
 * A label's month and year ("YYYY-MM"). Two selects rather than
 * <input type="month">, which Safari and Firefox show as a plain text box.
 * Picking only one half keeps it in local state until the other is picked.
 */
function MonthField({ label, value, onChange }: { label: string; value: string; onChange: (month: string) => void }) {
  const [year, setYear] = useState(value.slice(0, 4))
  const [month, setMonth] = useState(value.slice(5, 7))
  const thisYear = new Date().getFullYear()
  const years = Array.from({ length: 14 }, (_, i) => String(thisYear + 5 - i))
  if (year && !years.includes(year)) years.push(year)
  const pick = (y: string, m: string) => {
    setYear(y)
    setMonth(m)
    onChange(y && m ? `${y}-${m}` : "")
  }
  return (
    <div role="group" aria-label={label} className="min-w-0">
      <span className={DOSE_LABEL}>{label}</span>
      <div className="grid grid-cols-2 gap-2">
        <select className={DOSE_FIELD} aria-label={`${label} month`} value={month} onChange={(e) => pick(year, e.target.value)}>
          <option value="">Month</option>
          {MONTHS.map((m, i) => <option key={m} value={String(i + 1).padStart(2, "0")}>{m}</option>)}
        </select>
        <select className={DOSE_FIELD} aria-label={`${label} year`} value={year} onChange={(e) => pick(e.target.value, month)}>
          <option value="">Year</option>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- prescriptions

function PrescriptionsPage({ ctx }: { ctx: Ctx }) {
  const all = ctx.records.filter((r) => r.kind === "prescription")
  return (
    <>
      <PageIntro
        title="Veterinary prescriptions"
        intro="Medicines your vet prescribed: the dose, how often, the treatment dates and the prescription itself."
        action={<SmallButton tone="primary" onClick={() => ctx.open({ type: "record", kind: "prescription" })}><Plus aria-hidden="true" />Add prescription</SmallButton>}
      />
      <RecordSection ctx={ctx} title="Active" icon={<Pill />} records={all.filter((r) => r.status === "active")} empty="No prescription being given right now." />
      <ReminderSection ctx={ctx} title="Dose reminders" reminders={ctx.reminders.filter((r) => r.category === "medication")} defaults={{ category: "medication" }} empty="No dose reminders. Use the bell on a prescription to add one." />
      <RecordSection ctx={ctx} title="Completed" icon={<Check />} records={all.filter((r) => r.status !== "active")} empty="Finished prescriptions move here." />
    </>
  )
}

// ---------------------------------------------------------------- medical history

type HistoryFilter = "all" | DoseSection | "prescriptions" | "visits" | "documents"

const HISTORY_FILTERS: [HistoryFilter, string][] = [
  ["all", "All"],
  ["vaccinations", "Vaccinations"],
  ["deworming", "Deworming"],
  ["boosters", "Boosters"],
  ["prescriptions", "Prescriptions"],
  ["visits", "Vet visits"],
  ["documents", "Documents"],
]

/** What a record is called in the history, using the Wellness Book's sections for doses. */
function recordLabel(r: PetRecord, pet: Pet, records: PetRecord[]): string {
  if (r.kind !== "vaccination") return KINDS[r.kind].label
  const s = doseSections(records, speciesOf(pet) ?? "dog")
  return s.deworming.some((x) => x.id === r.id) ? "Deworming" : s.boosters.some((x) => x.id === r.id) ? "Booster" : "Vaccination"
}

/** Every health activity in date order: doses, visits, prescriptions, completed and missed reminders, documents. */
function HistoryTimeline({ w, pet }: { w: Wellness; pet: Pet }) {
  const [filter, setFilter] = useState<HistoryFilter>("all")
  const data = w.data!
  const species = speciesOf(pet) ?? "dog"
  const sections = doseSections(data.records, species)
  const sectionOf = (r: PetRecord): HistoryFilter | null => {
    if (r.kind === "vaccination") return sections.deworming.includes(r) ? "deworming" : sections.boosters.includes(r) ? "boosters" : "vaccinations"
    if (r.kind === "prescription" || r.kind === "medication") return "prescriptions"
    if (r.kind === "checkup" || r.kind === "consultation") return "visits"
    return null
  }
  const reminderOf = new Map(data.reminders.map((r) => [r.id, r]))
  const categoryFilter: Partial<Record<string, HistoryFilter>> = { vaccination: "vaccinations", booster: "boosters", deworming: "deworming", medication: "prescriptions", checkup: "visits", vet_appointment: "visits" }

  type Entry = { key: string; at: string; day: boolean; icon: ReactNode; title: string; note?: string; group: HistoryFilter | null }
  const entries: Entry[] = [
    ...data.records.map((r) => ({
      key: r.id,
      at: r.date,
      day: true,
      icon: r.kind === "vaccination" ? <Syringe /> : r.kind === "checkup" || r.kind === "consultation" ? <Stethoscope /> : <Pill />,
      title: `${recordLabel(r, pet, data.records)}: ${r.title}`,
      note: [r.vet_name, r.clinic].filter(Boolean).join(", ") || undefined,
      group: sectionOf(r),
    })),
    ...data.history
      .filter((h) => h.action === "completed" || h.action === "missed")
      .map((h) => {
        const rem = reminderOf.get(h.reminder_id)
        return {
          key: h.id,
          at: h.action === "missed" ? h.due_at : h.created_at,
          day: false,
          icon: <Bell />,
          title: `${rem?.title ?? "Reminder"} — ${HISTORY_TEXT[h.action]}`,
          note: rem ? CATEGORY_LABEL[rem.category] : undefined,
          group: rem ? categoryFilter[rem.category] ?? null : null,
        }
      }),
    ...data.documents.map((d) => ({
      key: d.id,
      at: d.created_at,
      day: false,
      icon: <FileText />,
      title: `Document added: ${d.title}`,
      group: "documents" as HistoryFilter,
    })),
  ].sort((a, b) => b.at.localeCompare(a.at))

  const shown = filter === "all" ? entries : entries.filter((e) => e.group === filter)

  return (
    <>
      <PageIntro title="Medical history" intro="Everything recorded for this pet, newest first." />
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show">
        {HISTORY_FILTERS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
            className={"rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors " + (filter === id ? "bg-kudlz-primary text-white" : "bg-white text-[#51528e] ring-1 ring-kudlz-border hover:bg-[#f8f8fb]")}
          >
            {label}
          </button>
        ))}
      </div>
      <Panel title="Timeline" icon={<History />}>
        {shown.length ? (
          <ol className="relative ml-2 space-y-4 border-l-2 border-[#ececf4] pl-5">
            {shown.map((e) => (
              <li key={e.key} className="relative">
                <span className="absolute -left-[31px] top-0 grid h-5 w-5 place-items-center rounded-full bg-kudlz-primary text-white [&>svg]:h-3 [&>svg]:w-3" aria-hidden="true">{e.icon}</span>
                <p className="text-[15px] font-semibold text-kudlz-primary">{e.title}</p>
                <p className="text-[13px] text-[#7e7fab]">
                  {e.day ? formatDay(e.at) : formatDateTime(e.at)}
                  {e.note ? ` · ${e.note}` : ""}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <Empty>{filter === "all" ? "Doses, visits, prescriptions and documents you add build this history." : "Nothing here yet."}</Empty>
        )}
      </Panel>
    </>
  )
}
