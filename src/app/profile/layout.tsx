import type { ReactNode } from "react"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "My Account",
  description: "Your pets, their wellness book, your orders and saved picks.",
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
