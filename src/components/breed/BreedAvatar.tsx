/**
 * A breed's picture, with an honest fallback.
 *
 * public/images/breeds holds photographs for eight of the fifteen breeds in
 * the registry, and Strapi may supply more. The rest render a tinted tile with
 * the breed's initials and a paw mark rather than borrowing another breed's
 * photo — a Pug page illustrated with a Labrador is worse than no photo, and
 * the fallback the homepage used to ship did exactly that.
 */

import Image from "next/image"

import { PawPrint } from "@/components/icons"
import type { BreedProfile } from "@/lib/breeds"

const initialsOf = (name: string): string =>
  name
    .replace(/[^A-Za-z ]/g, "")
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

export default function BreedAvatar({
  breed,
  sizes = "120px",
  rounded = "rounded-full",
  className = "",
}: {
  breed: BreedProfile
  sizes?: string
  rounded?: string
  className?: string
}) {
  if (!breed.imageUrl) {
    return (
      <div
        className={`flex items-center justify-center overflow-hidden bg-[var(--breed-tint-strong,#e4e4ed)] ${rounded} ${className}`}
        aria-hidden="true"
      >
        <div className="flex flex-col items-center gap-0.5 text-[var(--breed-green,#00025a)]">
          <PawPrint className="h-[30%] w-[30%] min-h-[14px] min-w-[14px] opacity-70" />
          <span className="text-[12px] font-bold tracking-tight md:text-[14px]">
            {initialsOf(breed.name)}
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className={`relative overflow-hidden ${rounded} ${className}`}>
      <Image
        src={breed.imageUrl}
        alt={`${breed.name} ${breed.species}`}
        fill
        sizes={sizes}
        className="object-cover"
        unoptimized={breed.imageUrl.startsWith("http")}
      />
    </div>
  )
}
