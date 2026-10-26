import type { ReactNode } from "react"

export default function ProfileHeading({ id, children }: { id: string; children: ReactNode }) {
  return <h1 id={id} className="h-lg">{children}<span className="o">.</span></h1>
}
