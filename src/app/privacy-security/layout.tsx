import type { ReactNode } from "react"
import type { Metadata } from "next"

// Own title instead of the site default (QA BUG-017).
export const metadata: Metadata = { title: "Privacy & Security" }

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
