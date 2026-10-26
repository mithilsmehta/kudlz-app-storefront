import { CheckCircle } from "@/components/icons"

/**
 * The success counterpart to ErrorBanner — same shape and spacing, green
 * instead of red. For confirming an action in place ("Your subscription is
 * paused") without a toast library.
 */
export default function SuccessBanner({ message }: { message?: string | null }) {
  if (!message) return null

  return (
    <div
      role="status"
      className="
        mt-3

        flex
        items-start
        gap-2.5

        rounded-[10px]

        border
        border-[#dedfea]

        bg-[#f2f3f8]

        px-3.5
        py-3
      "
    >
      <CheckCircle
        className="
          mt-px
          h-4
          w-4
          shrink-0

          text-[#3f8a55]
        "
        aria-hidden="true"
      />

      <p
        className="
          text-[11px]
          font-medium
          leading-5

          text-[#2f6b41]
        "
      >
        {message}
      </p>
    </div>
  )
}
