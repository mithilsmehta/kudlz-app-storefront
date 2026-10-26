"use client"

/**
 * Step 1 — pet type, name, gender (all required) and an optional photo.
 *
 * The avatar uploads immediately on pick rather than on Finish. That way the
 * customer sees whether it worked while the picker is still fresh in mind, and
 * a failed upload never blocks the rest of the form — `avatarUrl` simply stays
 * null and the illustrated fallback is used.
 */

import { ChangeEvent, useRef, useState } from "react"
import { Camera, Loader2, PawPrint, Upload, X } from "@/components/icons"
import { uploadPetAvatar } from "@/lib/api"
import { GENDERS, PET_TYPES } from "@/lib/pets"
import { FieldLabel, OptionCard, PillButton, TextInput } from "./fields"
import PhotoCropper from "./PhotoCropper"
import { PetForm } from "./petForm"

/** Matches the backend's MAX_BYTES in src/api/store/pets/avatar/route.ts. */
const MAX_AVATAR_BYTES = 2 * 1024 * 1024
const MAX_PICK_BYTES = 20 * 1024 * 1024

export default function StepBasicInfo({
  form,
  patch,
}: {
  form: PetForm
  patch: (changes: Partial<PetForm>) => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const [cropping, setCropping] = useState<File | null>(null)

  const onPickFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    // Clear the input so picking the same file twice still fires a change event.
    e.target.value = ""
    if (!file) return
    // The cropper re-encodes to an 800px WebP, so big phone photos are fine here.
    if (file.size > MAX_PICK_BYTES) {
      setUploadError("That image is over 20MB. Try a smaller one.")
      return
    }
    setCropping(file)
  }

  const upload = async (file: File) => {
    setCropping(null)
    if (file.size > MAX_AVATAR_BYTES) {
      setUploadError("That image is over 2MB. Try a smaller one.")
      return
    }

    setUploadError(null)
    // Show the local file straight away; the network round trip is invisible.
    // The old preview is released, or every re-crop stays in memory.
    if (form.avatarPreview) URL.revokeObjectURL(form.avatarPreview)
    const preview = URL.createObjectURL(file)
    patch({ avatarPreview: preview })
    setUploading(true)
    try {
      const url = await uploadPetAvatar(file)
      patch({ avatarUrl: url })
    } catch (err: any) {
      URL.revokeObjectURL(preview)
      patch({ avatarPreview: null })
      setUploadError(err?.message || "Could not upload that photo.")
    } finally {
      setUploading(false)
    }
  }

  const shownImage = form.avatarPreview || form.avatarUrl

  return (
    <div className="space-y-8">
      <div>
        <FieldLabel hint="This shapes the food, toys and care we suggest.">
          What kind of pet do you have?
        </FieldLabel>
        {/* Two species today, so two wide cards read better than a third empty
            column; the grid still adapts if the list grows. */}
        <div
          className={`grid gap-3 ${
            PET_TYPES.length > 2 ? "grid-cols-3" : "grid-cols-2"
          }`}
        >
          {PET_TYPES.map(({ value, label, Icon, accent }) => (
            <OptionCard
              key={value}
              selected={form.type === value}
              // Changing species invalidates the breed, so clear it rather than
              // carrying "Persian" onto a dog.
              onClick={() =>
                patch(
                  form.type === value
                    ? { type: value }
                    : { type: value, breed: "", lifeStage: null }
                )
              }
              icon={<Icon className="h-6 w-6" aria-hidden="true" />}
              label={label}
              accent={accent}
            />
          ))}
        </div>
      </div>

      <div>
        <FieldLabel>What&apos;s their name?</FieldLabel>
        <TextInput
          id="pet-name"
          value={form.name}
          onChange={(name) => patch({ name })}
          placeholder="e.g. Charlie, Milo"
          maxLength={60}
        />
      </div>

      <div>
        <FieldLabel>Gender</FieldLabel>
        <div className="grid grid-cols-2 gap-3">
          {GENDERS.map(({ value, label }) => (
            <PillButton
              key={value}
              selected={form.gender === value}
              onClick={() => patch({ gender: value })}
            >
              {label}
            </PillButton>
          ))}
        </div>
      </div>

      <div>
        <FieldLabel optional>Add a photo</FieldLabel>
        <div className="flex items-center gap-4 rounded-[20px] border border-kudlz-divider bg-[#f2f3f8] p-4">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            aria-label={shownImage ? "Change pet photo" : "Upload a pet photo"}
            className="
              group relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-2
              border-dashed border-[#e3e4ed] bg-white transition-colors
              hover:border-kudlz-primary
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary
              focus-visible:ring-offset-2 focus-visible:ring-offset-[#f2f3f8]
            "
          >
            {shownImage ? (
              <>
                {/*
                 * A plain <img> on purpose: a blob: preview URL cannot go through
                 * next/image, and the uploaded URL's host varies by environment.
                 */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={shownImage}
                  alt="Your pet"
                  className="h-full w-full object-cover"
                />
                {/* Hover affordance: without it a filled avatar reads as a
                    picture rather than a button. */}
                <span className="absolute inset-0 flex items-center justify-center bg-kudlz-primary/50 opacity-0 transition-opacity group-hover:opacity-100 motion-reduce:transition-none">
                  <Camera className="h-5 w-5 text-white" aria-hidden="true" />
                </span>
              </>
            ) : (
              <span className="flex h-full w-full flex-col items-center justify-center gap-1 text-[#9d9ec0] transition-colors group-hover:text-kudlz-primary">
                <PawPrint className="h-6 w-6" aria-hidden="true" />
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            )}

            {uploading && (
              <span className="absolute inset-0 flex items-center justify-center bg-kudlz-primary/45">
                <Loader2
                  className="h-6 w-6 animate-spin text-white"
                  aria-hidden="true"
                />
              </span>
            )}
          </button>

          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-semibold text-[#414284]">
              {shownImage ? "Looking good!" : "A face makes the profile feel like theirs."}
            </p>
            <p className="mt-0.5 text-[12px] text-[#7e7fab]">
              JPEG, PNG or WebP. You can adjust it after picking.
            </p>

            <div className="mt-2.5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="
                  inline-flex items-center gap-1.5 rounded-full border border-kudlz-border
                  bg-white px-3 py-1.5 text-[12px] font-semibold text-kudlz-primary
                  transition-colors hover:border-[#4a4b8a] hover:bg-[#f2f3f8]
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary
                  focus-visible:ring-offset-2 focus-visible:ring-offset-[#f2f3f8]
                "
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {shownImage ? "Change photo" : "Choose photo"}
              </button>

              {shownImage && (
                <button
                  type="button"
                  onClick={() => {
                    if (form.avatarPreview) URL.revokeObjectURL(form.avatarPreview)
                    patch({ avatarUrl: null, avatarPreview: null })
                    setUploadError(null)
                  }}
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#b4482f] hover:underline"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  Remove
                </button>
              )}
            </div>

            {uploadError && (
              <p className="mt-2 text-[12px] font-semibold text-[#b4482f]">
                {uploadError}
              </p>
            )}
          </div>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={onPickFile}
          className="hidden"
        />
        {cropping && (
          <PhotoCropper file={cropping} onCancel={() => setCropping(null)} onDone={upload} />
        )}
      </div>
    </div>
  )
}
