import Link from "next/link"
import { ChevronRight } from "@/components/icons"

export interface Crumb {
  label: string
  href?: string
}

export default function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="
        mb-4
        flex
        items-center
        gap-1.5
        overflow-x-auto

        text-[10px]
        font-medium

        text-[#8a8bb3]

        no-scrollbar
      "
    >
      {items.map((item, i) => (
        <span
          key={item.label}
          className="
            flex
            shrink-0
            items-center
            gap-1.5
          "
        >
          {i > 0 && (
            <ChevronRight
              className="
                h-3
                w-3

                text-[#b7b8d0]
              "
              aria-hidden="true"
            />
          )}

          {item.href ? (
            <Link
              href={item.href}
              className="
                inline-flex
                min-h-6
                items-center

                transition-colors

                hover:text-kudlz-primary
              "
            >
              {item.label}
            </Link>
          ) : (
            <span
              aria-current="page"
              className="
                font-semibold
                text-[#454787]
              "
            >
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  )
}
