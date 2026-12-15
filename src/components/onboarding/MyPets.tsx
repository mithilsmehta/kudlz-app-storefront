"use client"

/**
 * The "My Pets" panel on the profile page: lists the customer's saved pets,
 * and edits or removes them in place.
 *
 * Editing reuses the onboarding step components rather than duplicating the
 * fields. That is the whole reason those steps take `{ form, patch }` instead
 * of owning their state — the same panels serve both the wizard and this
 * sheet, so a new field added to onboarding shows up here for free and the two
 * can never disagree about, say, which breeds a cat may have.
 *
 * Renders nothing for a signed-out visitor: every pet route is scoped to the
 * auth token, so there is nothing to show and no useful prompt to give beyond
 * the sign-in buttons the page already has.
 */

import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import { useEffect, useState } from "react"
import {
  Check,
  ChevronRight,
  Loader2,
  Plus,
  Salad,
  Trash2,
  X,
} from "@/components/icons"
import { deletePet, getPets, Pet, updatePet } from "@/lib/api"
import {
  ageSummary,
  allergyLabel,
  coatTags,
  genderLabel,
  personalityLabel,
  petTypeIcon,
  petTypeLabel,
  sizeLabel,
} from "@/lib/pets"
import ConfirmDialog from "@/components/ConfirmDialog"
import PetVaccinations from "@/components/petopedia/PetVaccinations"
import ErrorBanner from "@/components/ErrorBanner"
import Spinner from "@/components/Spinner"
import StepBasicInfo from "./StepBasicInfo"
import StepBreedAge from "./StepBreedAge"
import { CoatChips } from "./StepCoat"
import StepDietLifestyle from "./StepDietLifestyle"
import { formToDraft, PetForm, petToForm, stepIsValid } from "./petForm"
import PetPhoto from "@/components/account/PetPhoto"
import { COVERS, COVER_LOGO, mrzLine, passportNo } from "./PetPassport"
import { useActivePet } from "@/context/ActivePetContext"

function PetCard({ pet, onEdit, onVaccinations, onDelete }: {
  pet: Pet; onEdit: () => void; onVaccinations: () => void; onDelete: () => void
}) {
  const Icon = petTypeIcon(pet.type)
  const fallback = pet.type === "dog" ? "/profile-design/photos/indie-dog-orange.webp" : pet.type === "cat" ? "/profile-design/photos/tabby-cat-navy.webp" : undefined
  const facts = [["Age", ageSummary(pet) || "Add age"], ["Breed", pet.breed || petTypeLabel(pet.type)], ["Gender", genderLabel(pet.gender)]]
  const tags = [pet.spayed_neutered ? "Spayed / neutered" : null, ...coatTags(pet), ...(pet.personality ?? []).map(personalityLabel)].filter(Boolean)
  return (
    <li className="account-pet-card account-passport" style={COVERS[pet.type === "cat" ? "cat" : "dog"]} aria-label={`${pet.name}'s pet passport`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="account-pp-top"><img src={COVER_LOGO} alt="Kudlz" /><span>Pet passport</span><span className="account-pp-no">{passportNo(pet.name, pet.type)}</span></div>
      <div className="account-pet-top">
        <div className="account-pet-photo"><PetPhoto src={pet.avatar_url || fallback} alt={pet.name} className="h-full w-full object-cover" fallback={<Icon className="h-10 w-10" aria-hidden="true" />} /></div>
        <div className="account-pet-title"><span className="tag">{petTypeLabel(pet.type)}</span><h3>{pet.name}<span>.</span></h3><p>{pet.breed || "One of a kind"}{pet.size ? " \u00b7 " + sizeLabel(pet.size) : ""}</p></div>
        <button type="button" className="account-pet-remove" onClick={onDelete} aria-label={"Remove " + pet.name}><Trash2 aria-hidden="true" /></button>
      </div>
      <dl className="account-pet-facts">{facts.map(([label, value]) => <div key={label}><dd>{value}</dd><dt>{label}</dt></div>)}</dl>
      {tags.length > 0 && <ul className="account-pet-tags">{tags.map(tag => <li key={tag}>{tag}</li>)}</ul>}
      {!!pet.allergies?.length && <ul className="account-pet-tags">{pet.allergies.map(allergy => <li key={allergy}><Salad className="h-3.5 w-3.5" aria-hidden="true" />{allergyLabel(allergy)}</li>)}</ul>}
      <div className="account-pet-actions"><button type="button" onClick={onVaccinations}>Vaccinations</button><button type="button" onClick={onEdit}>Edit profile</button><Link href={`/profile/pets/${pet.id}`}>Open passport<ChevronRight aria-hidden="true" /></Link></div>
      <p className="account-pp-mrz" aria-hidden="true">{mrzLine(pet.name, pet.type)}</p>
    </li>
  )
}

/**
 * The vaccination sheet: breed, the dose log and suggested next doses — the
 * same panel as KUDLZ Care's wellness section, on the same pet record.
 */
function PetVaccinationSheet({
  pet,
  onClose,
  onSaved,
}: {
  pet: Pet
  onClose: () => void
  onSaved: (pet: Pet) => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.2 }}
      className="rounded-2xl border-2 border-kudlz-primary bg-white p-4 sm:p-5"
    >
      <div className="flex items-center justify-between">
        <p className="text-[16px] font-bold text-kudlz-primary">{pet.name}&apos;s vaccinations</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close vaccinations"
          className="rounded-lg p-1.5 text-[#8283ae] transition-colors hover:bg-[#f2f3f8] hover:text-kudlz-primary"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <PetVaccinations pet={pet} onSaved={onSaved} />

      <button
        type="button"
        onClick={onClose}
        className="mt-5 w-full rounded-full border border-[#dddee9] py-2.5 text-[15px] font-semibold text-kudlz-primary transition-colors hover:bg-[#f2f3f8]"
      >
        Done
      </button>
    </motion.div>
  )
}

/** The edit sheet: the onboarding panels stacked, coat as chips, saved in one go. */
function EditPet({
  pet,
  onCancel,
  onSaved,
}: {
  pet: Pet
  onCancel: () => void
  onSaved: (pet: Pet) => void
}) {
  const [form, setForm] = useState<PetForm>(() => petToForm(pet))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const patch = (changes: Partial<PetForm>) =>
    setForm((prev) => ({ ...prev, ...changes }))

  // Step 1's rules are the only hard requirement: the backend enforces
  // name/type/gender and nothing else, so an older pet saved without a breed
  // must remain saveable here.
  const canSave = stepIsValid(0, form)

  const save = async () => {
    setSaving(true)
    setError(null)
    try {
      const updated = await updatePet(pet.id, formToDraft(form))
      onSaved(updated)
    } catch (e: any) {
      setError(e?.message || "Could not save those changes.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.2 }}
      className="rounded-2xl border-2 border-kudlz-primary bg-white p-4 sm:p-5"
    >
      <div className="mb-5 flex items-center justify-between">
        <p className="text-[16px] font-bold text-kudlz-primary">
          Editing {pet.name}
        </p>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel editing"
          className="rounded-lg p-1.5 text-[#8283ae] transition-colors hover:bg-[#f2f3f8] hover:text-kudlz-primary"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} />
        </div>
      )}

      <div className="space-y-8">
        <StepBasicInfo form={form} patch={patch} />
        <div className="border-t border-kudlz-divider pt-7">
          <StepBreedAge form={form} patch={patch} />
        </div>
        <div className="border-t border-kudlz-divider pt-7">
          <StepDietLifestyle form={form} patch={patch} />
        </div>
        <div className="border-t border-kudlz-divider pt-7">
          <CoatChips form={form} patch={patch} />
        </div>
      </div>

      <div className="mt-6 flex gap-2.5 border-t border-kudlz-divider pt-5">
        <button
          type="button"
          onClick={onCancel}
          className="h-12 flex-1 rounded-2xl border-2 border-kudlz-border bg-white text-[16px] font-bold text-[#414284] transition-colors hover:border-[#e3e4ed]"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={save}
          disabled={saving || !canSave}
          className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-kudlz-primary text-[16px] font-bold text-white transition-colors hover:bg-kudlz-dark disabled:cursor-not-allowed disabled:bg-[#e3e4ed]"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Saving…
            </>
          ) : (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              Save changes
            </>
          )}
        </button>
      </div>
    </motion.div>
  )
}

export default function MyPets({ signedIn }: { signedIn: boolean }) {
  const { refreshPets } = useActivePet()
  const [pets, setPets] = useState<Pet[]>([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [vaccinatingId, setVaccinatingId] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Pet | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!signedIn) {
      setLoading(false)
      return
    }
    let cancelled = false
    getPets()
      .then((list) => {
        if (!cancelled) setPets(list)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [signedIn])

  if (!signedIn) return null

  const confirmDelete = async () => {
    if (!pendingDelete) return
    const target = pendingDelete
    setPendingDelete(null)
    // Optimistic: the row disappears immediately and comes back if the call
    // fails, which is the honest way round — a spinner on a delete makes the
    // list feel stuck.
    setPets((prev) => prev.filter((p) => p.id !== target.id))
    try {
      await deletePet(target.id)
      await refreshPets({ silent: true })
    } catch (e: any) {
      setPets((prev) =>
        [...prev, target].sort((a, b) =>
          (a.created_at ?? "").localeCompare(b.created_at ?? ""),
        ),
      )
      setError(e?.message || `Could not remove ${target.name}.`)
    }
  }

  const editing = pets.find((p) => p.id === editingId) ?? null
  const vaccinating = pets.find((p) => p.id === vaccinatingId) ?? null

  return (
    <section className="mb-4">
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="kudlz-heading text-[24px] md:text-[28px]">Your companions</h2>

        {!editing && !vaccinating && pets.length > 0 && (
          <a href="/onboarding" className="kudlz-button-accent shrink-0">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Pet
          </a>
        )}
      </div>

      {error && (
        <div className="mb-3">
          <ErrorBanner message={error} />
        </div>
      )}

      {loading ? (
        <div className="flex justify-center rounded-2xl border border-kudlz-border bg-white py-10">
          <Spinner className="h-6 w-6 text-kudlz-primary" label="Loading pets" />
        </div>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          {editing ? (
            <EditPet
              key={editing.id}
              pet={editing}
              onCancel={() => setEditingId(null)}
              onSaved={(updated) => {
                setPets((prev) =>
                  prev.map((p) => (p.id === updated.id ? updated : p)),
                )
                setEditingId(null)
                void refreshPets({ silent: true })
              }}
            />
          ) : vaccinating ? (
            <PetVaccinationSheet
              key={`vaccinations-${vaccinating.id}`}
              pet={vaccinating}
              onClose={() => setVaccinatingId(null)}
              onSaved={(updated) => {
                setPets((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
                void refreshPets({ silent: true })
              }}
            />
          ) : pets.length ? (
            /* Two across from tablet up, as the design lays them out. */
            <motion.ul
              key="list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={"grid gap-4 md:gap-5" + (pets.length > 1 ? " xl:grid-cols-2" : "")}
            >
              {pets.map((pet) => (
                <PetCard
                  key={pet.id}
                  pet={pet}
                  onEdit={() => setEditingId(pet.id)}
                  onVaccinations={() => setVaccinatingId(pet.id)}
                  onDelete={() => setPendingDelete(pet)}
                />
              ))}
            </motion.ul>
          ) : (
            <motion.a
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              href="/onboarding"
              className="flex items-center gap-3.5 rounded-2xl border-2 border-dashed border-[#e3e4ed] bg-white p-4 transition-colors hover:border-kudlz-primary"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-kudlz-surface">
                <Plus className="h-5 w-5 text-kudlz-primary" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-bold text-kudlz-primary">
                  Add your first pet
                </span>
                <span className="mt-0.5 block text-xs text-[#8283ae]">
                  Takes a minute, and we&apos;ll tailor food and care to them.
                </span>
              </span>
              <ChevronRight
                className="h-[18px] w-[18px] shrink-0 text-[#9d9ec0]"
                aria-hidden="true"
              />
            </motion.a>
          )}
        </AnimatePresence>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={`Remove ${pendingDelete?.name ?? "this pet"}?`}
        message="Their profile, passport records, reminders and documents will be deleted. This can't be undone."
        confirmLabel="Remove"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </section>
  )
}
