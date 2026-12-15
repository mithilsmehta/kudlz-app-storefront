"use client"

/**
 * The Pet Passport dashboard (/profile/pets/[id]): one pet's health and care
 * record — vaccinations, vet visits, conditions, medicines and supplements,
 * food, grooming, weight, documents — and the reminders that go with them.
 *
 * Everything shown comes from GET /store/pets/:id/passport; nothing is
 * suggested or invented. Every change reloads that one call, so the summary,
 * the tabs and the reminder list can never disagree.
 */

import Link from "next/link"
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"

import {
  Activity,
  BadgeCheck,
  Bell,
  CalendarDays,
  ChevronLeft,
  Check,
  Clock,
  HeartPulse,
  Pill,
  Plus,
  Scale,
  Scissors,
  Shield,
  Utensils,
} from "@/components/icons"
import ConfirmDialog from "@/components/ConfirmDialog"
import ErrorBanner from "@/components/ErrorBanner"
import Spinner from "@/components/Spinner"
import PetPhoto from "@/components/account/PetPhoto"
import { COVERS, passportNo } from "@/components/onboarding/PetPassport"
import { getPetPassport, updatePetRecord, updatePetReminder, type PetPassport, type PetRecordKind, type ReminderCategory } from "@/lib/api"
import { ageSummary, petTypeLabel } from "@/lib/pets"
import { formatDateTime, formatDay, KINDS, todayDay } from "@/lib/passport"
import { RecordForm, ReminderForm } from "./PassportForms"
import {
  DocumentsSection,
  Empty,
  GROOMING_CATEGORIES,
  HISTORY_TEXT,
  MEDICINE_KINDS,
  Panel,
  RecordSection,
  ReminderSection,
  WeightSection,
  type Confirm,
  type Ctx,
  type FormState,
} from "./PassportSections"

type Tab = "overview" | "health" | "vaccinations" | "medicines" | "food" | "grooming" | "reminders" | "documents"

const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "health", label: "Health" },
  { id: "vaccinations", label: "Vaccinations" },
  { id: "medicines", label: "Medicines & supplements" },
  { id: "food", label: "Food" },
  { id: "grooming", label: "Grooming" },
  { id: "reminders", label: "Reminders" },
  { id: "documents", label: "Documents" },
]

export default function PetPassportDashboard({ petId }: { petId: string }) {
  const [data, setData] = useState<PetPassport | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>("overview")
  const [form, setForm] = useState<FormState | null>(null)
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const formRef = useRef<HTMLDivElement>(null)

  const load = useCallback(async () => {
    try {
      setData(await getPetPassport(petId))
      setLoadError(null)
    } catch (e: any) {
      setLoadError(e?.status === 404 ? "We couldn't find this pet on your account." : e?.message || "Could not load the passport.")
    } finally {
      setLoading(false)
    }
  }, [petId])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (form) formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }, [form])

  /** Runs a change, reloads, and reports failure without losing the page. */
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
  }

  const open = (f: FormState) => {
    setError(null)
    setNotice(null)
    setForm(f)
  }

  if (loading) return <div className="flex justify-center rounded-2xl border border-kudlz-border bg-white py-12"><Spinner className="h-6 w-6 text-kudlz-primary" label="Loading passport" /></div>
  if (loadError || !data) {
    return (
      <div className="space-y-4">
        <ErrorBanner message={loadError || "Could not load the passport."} />
        <Link href="/profile/pets" className="inline-flex items-center gap-1 text-[15px] font-semibold text-kudlz-primary"><ChevronLeft className="h-4 w-4" aria-hidden="true" />Back to my pets</Link>
      </div>
    )
  }

  const { pet, records, reminders, history, documents } = data
  const byKind = (...kinds: PetRecordKind[]) => records.filter((r) => kinds.includes(r.kind))
  const remindersIn = (...cats: ReminderCategory[]) => reminders.filter((r) => cats.includes(r.category))

  const ctx: Ctx = {
    petId,
    records,
    reminders,
    history,
    documents,
    open,
    act,
    ask: setConfirm,
  }

  return (
    <div className="space-y-5">
      <Link href="/profile/pets" className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#5d5f96] hover:text-kudlz-primary">
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />All pets
      </Link>

      <PetHeader data={data} />
      <SummaryTiles data={data} onOpen={setTab} />

      <div role="tablist" aria-label="Passport sections" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={
              "shrink-0 rounded-full px-4 py-2 text-[14px] font-semibold transition-colors " +
              (tab === t.id ? "bg-kudlz-primary text-white" : "bg-white text-[#51528e] ring-1 ring-kudlz-border hover:bg-[#f2f3f8]")
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <ErrorBanner message={error} />}
      {notice && <p role="status" className="rounded-2xl bg-[#e9f6ee] px-4 py-3 text-[14px] font-semibold text-[#1f7a46]">{notice}</p>}

      {/* Clears the sticky site header when a form scrolls into view. */}
      <div ref={formRef} className="scroll-mt-40">
        {form?.type === "record" && (
          <RecordForm
            key={form.record?.id ?? form.kind + (form.prefill?.title ?? "")}
            petId={petId}
            kind={form.kind}
            record={form.record}
            prefill={form.prefill}
            title={form.title}
            onCancel={() => setForm(null)}
            onSaved={async (saved, warning) => {
              setForm(null)
              await act(async () => {
                // A change of treatment or food: its reminders move to the new entry, then the old
                // entry ends today and stays in the history (ending it pauses anything still on it).
                if (form.replaces) {
                  const replacedId = form.replaces.id
                  for (const r of reminders.filter((x) => x.record_id === replacedId && x.status !== "completed")) {
                    await updatePetReminder(petId, r.id, { record_id: saved.id })
                  }
                  await updatePetRecord(petId, replacedId, { status: form.replaces.status, end_date: todayDay() })
                }
                if (warning) throw new Error(warning)
              }, "Saved.")
            }}
          />
        )}
        {form?.type === "reminder" && (
          <ReminderForm
            key={form.reminder?.id ?? "new"}
            petId={petId}
            reminder={form.reminder}
            defaults={form.defaults}
            onCancel={() => setForm(null)}
            onSaved={async () => {
              setForm(null)
              await act(async () => {}, "Reminder saved.")
            }}
          />
        )}
      </div>

      <div role="tabpanel" className="space-y-5">
        {tab === "overview" && <Overview ctx={ctx} onTab={setTab} />}

        {tab === "health" && (
          <>
            <RecordSection ctx={ctx} title="Check-ups & vet visits" icon={<HeartPulse />} records={byKind("checkup", "consultation")} addKinds={["checkup", "consultation"]} empty="No check-ups or vet visits recorded yet." />
            <RecordSection ctx={ctx} title="Conditions & allergies" icon={<Shield />} records={byKind("condition", "allergy")} addKinds={["condition", "allergy"]} empty="No conditions or allergies recorded." />
            <WeightSection ctx={ctx} records={byKind("weight")} />
          </>
        )}

        {tab === "vaccinations" && (
          <>
            <ReminderSection ctx={ctx} title="Due & upcoming" reminders={remindersIn("vaccination")} defaults={{ category: "vaccination" }} empty="No vaccination reminders. Add one when you know the next due date." />
            <RecordSection ctx={ctx} title="Vaccination history" icon={<BadgeCheck />} records={byKind("vaccination")} addKinds={["vaccination"]} empty="No doses recorded yet." completedChip />
          </>
        )}

        {tab === "medicines" && (
          <>
            <RecordSection ctx={ctx} title="Current" icon={<Pill />} records={byKind(...MEDICINE_KINDS).filter((r) => r.status === "active")} addKinds={MEDICINE_KINDS} empty="Nothing being given right now." />
            <ReminderSection ctx={ctx} title="Dose & refill reminders" reminders={remindersIn("medication", "supplement")} defaults={{ category: "supplement" }} empty="No reminders for medicines or supplements." />
            <RecordSection ctx={ctx} title="Past" icon={<Clock />} records={byKind(...MEDICINE_KINDS).filter((r) => r.status !== "active")} empty="Nothing finished or stopped yet." />
          </>
        )}

        {tab === "food" && (
          <>
            <RecordSection ctx={ctx} title="Current food" icon={<Utensils />} records={byKind("diet").filter((r) => r.status === "active")} addKinds={["diet"]} empty="Add what your pet eats now — brand, quantity and feeding times." />
            <ReminderSection ctx={ctx} title="Refill reminders" reminders={remindersIn("food_refill")} defaults={{ category: "food_refill", title: "Food refill" }} empty="No refill reminders." />
            <RecordSection ctx={ctx} title="Food history" icon={<Clock />} records={byKind("diet").filter((r) => r.status !== "active")} empty="Previous foods appear here when you switch." />
          </>
        )}

        {tab === "grooming" && (
          <>
            <ReminderSection ctx={ctx} title="Grooming schedule" reminders={remindersIn(...GROOMING_CATEGORIES)} defaults={{ category: "grooming" }} empty="No grooming reminders. Add baths, nail trims, dental care or tick & flea prevention." />
            <RecordSection ctx={ctx} title="Grooming history" icon={<Scissors />} records={byKind("grooming")} addKinds={["grooming"]} empty="No grooming recorded yet." />
          </>
        )}

        {tab === "reminders" && <ReminderSection ctx={ctx} title="All reminders" reminders={reminders} empty="No reminders yet." showCategory />}

        {tab === "documents" && <DocumentsSection ctx={ctx} />}
      </div>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.title ?? ""}
        message={confirm?.message ?? ""}
        confirmLabel={confirm?.label ?? "Delete"}
        destructive
        onConfirm={() => {
          const c = confirm
          setConfirm(null)
          if (c) void act(c.run, "Deleted.")
        }}
        onCancel={() => setConfirm(null)}
      />
    </div>
  )
}

// ---------------------------------------------------------------- header + summary

function PetHeader({ data }: { data: PetPassport }) {
  const { pet } = data
  const fallback = pet.type === "dog" ? "/profile-design/photos/indie-dog-orange.webp" : pet.type === "cat" ? "/profile-design/photos/tabby-cat-navy.webp" : undefined
  const allergies = data.records.filter((r) => r.kind === "allergy" && r.status === "active").map((r) => r.title)
  const conditions = data.records.filter((r) => r.kind === "condition" && r.status === "active").map((r) => r.title)
  return (
    <section className="rounded-[24px] p-5 sm:p-6" style={COVERS[pet.type === "cat" ? "cat" : "dog"]} aria-label={`${pet.name}'s passport`}>
      <div className="flex items-center gap-4">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full ring-4 ring-white sm:h-24 sm:w-24">
          <PetPhoto src={pet.avatar_url || fallback} alt={pet.name} className="h-full w-full object-cover" fallback={<span className="flex h-full w-full items-center justify-center bg-white/60 text-2xl font-bold">{pet.name[0]}</span>} />
        </div>
        <div className="min-w-0">
          <p className="text-[12px] font-bold uppercase tracking-[0.16em] opacity-70">Pet passport · {passportNo(pet.name, pet.type)}</p>
          <h2 className="truncate text-[28px] font-extrabold leading-tight sm:text-[34px]">{pet.name}</h2>
          <p className="text-[15px] opacity-80">{[pet.breed || petTypeLabel(pet.type), ageSummary(pet)].filter(Boolean).join(" · ")}</p>
        </div>
      </div>
      {(allergies.length > 0 || conditions.length > 0) && (
        <ul className="mt-4 flex flex-wrap gap-2 text-[13px] font-semibold">
          {allergies.map((a) => <li key={"a" + a} className="rounded-full bg-white/70 px-3 py-1 text-[#b4482f]">Allergic: {a}</li>)}
          {conditions.map((c) => <li key={"c" + c} className="rounded-full bg-white/70 px-3 py-1">{c}</li>)}
        </ul>
      )}
    </section>
  )
}

function SummaryTiles({ data, onOpen }: { data: PetPassport; onOpen: (t: Tab) => void }) {
  const now = new Date()
  const live = data.reminders.filter((r) => r.status === "active")
  const overdue = live.filter((r) => new Date(r.due_at) < now)
  const next = live.find((r) => new Date(r.due_at) >= now)
  const vaxDue = live.filter((r) => r.category === "vaccination")
  const vaxOverdue = vaxDue.filter((r) => new Date(r.due_at) < now).length
  const doses = data.records.filter((r) => r.kind === "vaccination").length
  const meds = data.records.filter((r) => MEDICINE_KINDS.includes(r.kind) && r.status === "active").length
  const food = data.records.find((r) => r.kind === "diet" && r.status === "active")
  const weights = data.records.filter((r) => r.kind === "weight")
  const lastGroom = data.records.find((r) => r.kind === "grooming")

  const tiles: { tab: Tab; icon: ReactNode; label: string; value: string; note: string; alert?: boolean }[] = [
    {
      tab: "reminders",
      icon: <Bell />,
      label: "Reminders",
      value: overdue.length ? `${overdue.length} overdue` : next ? formatDateTime(next.due_at) : "None due",
      note: overdue.length ? overdue[0].title : next ? next.title : "Add one from any section",
      alert: overdue.length > 0,
    },
    {
      tab: "vaccinations",
      icon: <BadgeCheck />,
      label: "Vaccinations",
      value: vaxOverdue ? `${vaxOverdue} overdue` : `${doses} dose${doses === 1 ? "" : "s"} recorded`,
      note: vaxDue[0] ? `Next: ${vaxDue[0].title}, ${formatDay(vaxDue[0].due_at)}` : "No upcoming dose set",
      alert: vaxOverdue > 0,
    },
    { tab: "medicines", icon: <Pill />, label: "Medicines & supplements", value: meds ? `${meds} active` : "None active", note: "Doses, purpose and history" },
    { tab: "food", icon: <Utensils />, label: "Food", value: food ? food.title : "Not set", note: food?.details?.daily_quantity || (food ? "Current diet" : "Add current food") },
    {
      tab: "health",
      icon: <Scale />,
      label: "Weight",
      value: weights[0] ? `${weights[0].details?.weight_kg} kg` : "Not recorded",
      note: weights[0] ? `on ${formatDay(weights[0].date)}` : "Track it over time",
    },
    { tab: "grooming", icon: <Scissors />, label: "Grooming", value: lastGroom ? formatDay(lastGroom.date) : "Not recorded", note: lastGroom ? `Last: ${lastGroom.title}` : "Baths, nails, ears, teeth" },
  ]

  return (
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {tiles.map((t) => (
        <li key={t.label}>
          <button type="button" onClick={() => onOpen(t.tab)} className={"h-full w-full rounded-2xl border bg-white p-4 text-left transition-colors hover:border-kudlz-primary " + (t.alert ? "border-[#f3c4ae]" : "border-kudlz-border")}>
            <span className={"mb-2 inline-flex h-8 w-8 items-center justify-center rounded-full [&>svg]:h-4 [&>svg]:w-4 " + (t.alert ? "bg-[#fff1e6] text-[#b4482f]" : "bg-kudlz-surface text-kudlz-primary")} aria-hidden="true">{t.icon}</span>
            <span className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#7e7fab]">{t.label}</span>
            <span className={"mt-0.5 block truncate text-[16px] font-bold " + (t.alert ? "text-[#b4482f]" : "text-kudlz-primary")}>{t.value}</span>
            <span className="mt-0.5 block truncate text-[13px] text-[#7e7fab]">{t.note}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

// ---------------------------------------------------------------- overview

function Overview({ ctx, onTab }: { ctx: Ctx; onTab: (t: Tab) => void }) {
  const upcoming = ctx.reminders.filter((r) => r.status === "active").slice(0, 5)
  const titleOf = (id: string) => ctx.reminders.find((r) => r.id === id)?.title ?? "Reminder"
  const activity = [
    ...ctx.records.map((r) => ({
      key: r.id,
      at: r.date,
      icon: <Activity />,
      text: r.kind === "weight" ? `Weight: ${r.details?.weight_kg} kg` : `${KINDS[r.kind].label}: ${r.title}`,
      day: true,
    })),
    ...ctx.history
      .filter((h) => h.action !== "notified")
      .map((h) => ({ key: h.id, at: h.created_at, icon: <Check />, text: `${titleOf(h.reminder_id)} — ${HISTORY_TEXT[h.action]}`, day: false })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 10)

  return (
    <>
      <ReminderSection ctx={ctx} title="Coming up" reminders={upcoming} empty="Nothing scheduled. Add reminders for vaccines, medicines, food or grooming." footer={ctx.reminders.length > upcoming.length ? <button type="button" onClick={() => onTab("reminders")} className="text-[14px] font-semibold text-kudlz-primary underline">See all reminders</button> : null} />
      <Panel title="Recent activity" icon={<CalendarDays />}>
        {activity.length ? (
          <ol className="relative ml-2 space-y-4 border-l-2 border-[#ececf4] pl-5">
            {activity.map((a) => (
              <li key={a.key} className="relative">
                <span className="absolute -left-[29px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-kudlz-primary text-white [&>svg]:h-2.5 [&>svg]:w-2.5" aria-hidden="true">{a.icon}</span>
                <p className="text-[15px] font-semibold text-kudlz-primary">{a.text}</p>
                <p className="text-[13px] text-[#7e7fab]">{a.day ? formatDay(a.at) : formatDateTime(a.at)}</p>
              </li>
            ))}
          </ol>
        ) : (
          <Empty>Records you add — vet visits, doses, weights, grooming — build this timeline.</Empty>
        )}
      </Panel>
      <div className="flex flex-wrap gap-2">
        {(["vaccination", "checkup", "weight", "supplement", "diet", "grooming"] as PetRecordKind[]).map((k) => (
          <button key={k} type="button" onClick={() => ctx.open({ type: "record", kind: k })} className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#cbccdd] bg-white px-3.5 py-2 text-[14px] font-semibold text-kudlz-primary hover:bg-[#f2f3f8]">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />{KINDS[k].label}
          </button>
        ))}
      </div>
    </>
  )
}

