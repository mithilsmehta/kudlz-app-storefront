"use client"

/**
 * Step 3 — coat type and colour, for grooming and hygiene picks. Both optional
 * and single-choice; tapping the chosen answer again clears it, so this step
 * never blocks Continue.
 *
 * `CoatChips` is the profile page's edit-sheet version of the same two
 * questions, as chips rather than rows so it sits with the other chip groups.
 */

import { COAT_COLOURS, COAT_TYPES } from "@/lib/pets"
import { Chip, FieldLabel, OptionRow } from "./fields"
import { PetForm } from "./petForm"

type StepProps = {
  form: PetForm
  patch: (changes: Partial<PetForm>) => void
}

function ColourChips({ form, patch }: StepProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {COAT_COLOURS.map(({ value, label }) => (
        <Chip
          key={value}
          selected={form.coatColour === value}
          onClick={() => patch({ coatColour: form.coatColour === value ? null : value })}
        >
          {label}
        </Chip>
      ))}
    </div>
  )
}

export default function StepCoat({ form, patch }: StepProps) {
  const name = form.name.trim()

  return (
    <div className="space-y-7">
      <div>
        <h3 className="kudlz-heading text-[19px] leading-tight sm:text-[21px]">
          What&apos;s {name ? `${name}'s` : "their"} coat like?
        </h3>
        <p className="mt-1.5 text-[14px] leading-snug text-[#5e5f97]">
          This picks the right brushes, detanglers, shampoos and wipes.
        </p>
      </div>

      <div className="space-y-2">
        {COAT_TYPES.map(({ value, label, detail }) => (
          <OptionRow
            key={value}
            selected={form.coatType === value}
            onClick={() => patch({ coatType: form.coatType === value ? null : value })}
            label={label}
            detail={detail}
          />
        ))}
      </div>

      <div>
        <FieldLabel optional>Coat colour</FieldLabel>
        <ColourChips form={form} patch={patch} />
      </div>
    </div>
  )
}

export function CoatChips({ form, patch }: StepProps) {
  return (
    <div className="space-y-7">
      <div>
        <FieldLabel optional hint="Helps us suggest the right brushes, detanglers and shampoos.">
          Coat type
        </FieldLabel>
        <div className="flex flex-wrap gap-2">
          {COAT_TYPES.map(({ value, label }) => (
            <Chip
              key={value}
              selected={form.coatType === value}
              onClick={() => patch({ coatType: form.coatType === value ? null : value })}
            >
              {label}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <FieldLabel optional>Coat colour</FieldLabel>
        <ColourChips form={form} patch={patch} />
      </div>
    </div>
  )
}
