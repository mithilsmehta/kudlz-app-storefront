"use client"

import type { ReactNode } from "react"
import { usePathname } from "next/navigation"
import { pageTemplate } from "@/lib/page-design"
import "./page-design.css"

export default function PageDesignFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  // The home and pet/account departments already own the supplied reference layout.
  if (pathname === "/") return children
  return <div className="site-page" data-page-template={pageTemplate(pathname)}>{children}</div>
}
