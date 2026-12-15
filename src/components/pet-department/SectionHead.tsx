import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowRight } from "@/components/icons"
import styles from "./Department.module.css"

export default function SectionHead({ eyebrow, title, intro, action, id, tone = "light" }: {
  eyebrow: string
  title: ReactNode
  intro?: string
  action?: { label: string; href: string }
  id?: string
  tone?: "light" | "dark"
}) {
  return (
    <div className={styles.sectionHead} data-tone={tone}>
      <div>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h2 id={id}>{title}</h2>
        {intro && <p>{intro}</p>}
      </div>
      {action && <Link href={action.href} className={styles.textLink}>{action.label}<ArrowRight aria-hidden="true" /></Link>}
    </div>
  )
}
