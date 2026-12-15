import type { Metadata } from "next"
import Link from "next/link"
import { Stethoscope } from "lucide-react"

export const metadata: Metadata = {
  title: "Consult Now",
  description: "Vet consultations on KUDLZ are coming soon.",
  alternates: { canonical: "/consult-now" },
}

/**
 * Where "Vets" in the Charwaha ecosystem and the Wellness Book's Consult Now button lead until vet
 * consultations launch. The consultation screens (preview, no API yet) wait in
 * components/consult/ConsultNow.tsx; at launch this page renders that instead.
 */
export default function ConsultNowPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-8 py-16 text-center">
      <span className="grid h-20 w-20 place-items-center rounded-full bg-[#FDEBD8]">
        <Stethoscope className="h-9 w-9 text-kudlz-primary" aria-hidden="true" />
      </span>
      <p className="page-eyebrow mt-6">Consult Now</p>
      <h1
        className="kudlz-heading mt-3 font-bold"
        // Inline to beat page-design.css, whose 22ch cap on page headings broke this onto two lines.
        // One line from tablet width up; it wraps only on phones.
        style={{ fontSize: "clamp(28px, 3.4vw, 46px)", lineHeight: 1.15, maxWidth: "none" }}
      >
        Because every paw deserves expert care!
      </h1>
      <p className="mt-3 max-w-md text-[16px] text-kudlz-muted">Vet consultations are coming soon on KUDLZ.</p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-kudlz-primary px-6 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-kudlz-dark"
      >
        Back to Home
      </Link>
    </div>
  )
}
