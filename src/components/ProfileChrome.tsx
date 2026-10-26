"use client"

import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { isAccountDesignRoute } from "@/lib/account-routes"
import { isFullReferenceRoute } from "@/lib/full-reference-routes"

/** The ZIP profile supplies its own complete header and footer. */
export default function ProfileChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  return isAccountDesignRoute(pathname) || isFullReferenceRoute(pathname) ? null : <>{children}</>
}
