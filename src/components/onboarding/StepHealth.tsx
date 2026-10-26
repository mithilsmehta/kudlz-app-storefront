"use client"

/**
 * Step 4: vaccinations and deworming already given. Optional. Rows left
 * untouched are skipped, and the doses are saved with the pet on Save, so they
 * open its Wellness Book on Kudlz & Care.
 */

import { CalendarDays } from "@/components/icons"
import VaccineDoseFields from "@/components/petopedia/VaccineDoseFields"
import { VACCINE_SCHEDULE } from "@/lib/vaccinations"
import { FieldLabel } from "./fields"
import { PetForm } from "./petForm"

export default function StepHealth({
  form,
  patch,
}: {
  form: PetForm
  patch: (changes: Partial<PetForm>) => void
}) {
  const options = form.type === "dog" || form.type === "cat" ? VACCINE_SCHEDULE[form.type] : []
  const name = form.name.trim() || "your pet"

  return (
    <div className="space-y-3">
      <FieldLabel optional hint={`Add doses ${name} has already had, deworming included. We'll suggest when the next one is due.`}>
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="h-4 w-4 text-kudlz-primary" aria-hidden="true" />
          Vaccinations & deworming
        </span>
      </FieldLabel>

      <VaccineDoseFields rows={form.doses} onChange={(doses) => patch({ doses })} options={options} />

      <p className="pt-1 text-[12px] leading-5 text-[#7e7fab]">
        Next dates are suggestions from a common schedule. Always follow your vet&apos;s advice.
      </p>
    </div>
  )
}
