"use client"
import { usePathname } from "next/navigation"
import { isFullReferenceRoute } from "@/lib/full-reference-routes"

export default function NativeFooter({ children }: { children: React.ReactNode }) {
  return isFullReferenceRoute(usePathname()) ? null : <>{children}</>
}
