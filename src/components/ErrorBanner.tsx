import { AlertCircle } from "@/components/icons"

/**
 * Existing error behaviour preserved.
 * KUDLZ styling only.
 */

export default function ErrorBanner({ message }: { message?: string | null }) {
  if (!message) return null

  return (
    <div
      role="alert"
      className="
        mt-3

        flex
        items-start
        gap-2.5

        rounded-[10px]

        border
        border-[#d9dae7]

        bg-[#f2f3f8]

        px-3.5
        py-3
      "
    >
      <AlertCircle
        className="
          mt-px
          h-4
          w-4
          shrink-0

          text-[#b55b55]
        "
        aria-hidden="true"
      />

      <p
        className="
          text-[11px]
          font-medium
          leading-5

          text-[#9d4f49]
        "
      >
        {message}
      </p>
    </div>
  )
}
