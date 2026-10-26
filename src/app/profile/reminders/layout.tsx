import type { Metadata } from "next"
import type { ReactNode } from "react"

export const metadata: Metadata = { title: "Reminders" }

export default function RemindersLayout({ children }: { children: ReactNode }) {
  return children
}
