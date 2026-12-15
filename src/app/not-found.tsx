import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"

export const metadata: Metadata = { title: "404 - Page not found" }

export default function NotFound() {
  return (
    <div className="design-not-found flex flex-col items-center px-8 py-16 text-center">
      <Image src="/images/pets/dog-curled.webp" alt="" width={160} height={180} />
      <p className="page-eyebrow">404</p>
      <h1 className="mt-4 text-xl font-bold text-kudlz-ink">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-kudlz-muted">
        The page you were looking for doesn&apos;t exist or has moved.
      </p>
      <Link
        href="/"
        className="design-primary mt-2 rounded-full bg-kudlz-primary px-6 py-3.5 text-[16px] font-semibold text-white transition-colors hover:bg-kudlz-dark"
      >
        Back to Home
      </Link>
    </div>
  )
}
