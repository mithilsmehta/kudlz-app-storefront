import type { Metadata } from "next"
import Link from "next/link"
import { ShoppingBag } from "@/components/icons"

export const metadata: Metadata = { title: "404 - Page not found" }

export default function NotFound() {
  return (
    <div className="flex flex-col items-center px-8 py-16 text-center">
      <ShoppingBag className="h-16 w-16 text-kudlz-hairline" aria-hidden="true" />
      <h1 className="mt-4 text-xl font-bold text-kudlz-ink">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-kudlz-muted">
        The page you were looking for doesn&apos;t exist or has moved.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-xl bg-kudlz-primary px-6 py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-kudlz-dark"
      >
        Back to Home
      </Link>
    </div>
  )
}
