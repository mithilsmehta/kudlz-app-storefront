"use client"

/**
 * One collapsible filter group, shared by FilterSidebar and FilterDrawer.
 * The heading toggles it; the content only exists while it is open.
 */

import { useState } from "react"

import { ChevronDown } from "@/components/icons"

export default function FilterGroup({
  title,
  defaultOpen = true,
  children,
}: {
  title: string
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <section className="border-b border-[#ececf3] py-4 first:pt-1 last:border-b-0 last:pb-0">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        className="group flex w-full items-center justify-between gap-3 rounded-[7px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#aaaac8]"
      >
        <span className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#535490]">{title}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[#a0a1c1] opacity-0 transition duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open && <div className="mt-3">{children}</div>}
    </section>
  )
}
