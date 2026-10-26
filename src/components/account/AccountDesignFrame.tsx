"use client"

import { useEffect, type ReactNode } from "react"
import { usePathname } from "next/navigation"
import { isAccountDesignRoute } from "@/lib/account-routes"
import Header from "@/components/profile-design/Header"
import { Toast, CookieNote } from "@/components/profile-design/Shell"
import { Teddy } from "@/components/profile-design/Teddy"
import { SiteProvider } from "@/components/profile-design/lib/store"
import { installDefs } from "@/components/profile-design/lib/art"
import AccountLayout from "./AccountLayout"
import FullReferenceFrame from "@/components/zip-reference/Frame"
import { isFullReferenceRoute } from "@/lib/full-reference-routes"
import "@/components/profile-design/reference.css"
import "./account-design.css"
import "@/components/profile-design/profile-sections.css"

export default function AccountDesignFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const useDesign = isAccountDesignRoute(pathname)
  const needsAccountLayout = pathname.startsWith("/order/") || ["/change-phone", "/change-email"].includes(pathname)

  useEffect(() => {
    if (!useDesign) return
    installDefs()
    document.documentElement.classList.remove("is-loading")
    document.documentElement.classList.add("ready")
  }, [useDesign])

  if (isFullReferenceRoute(pathname)) return <FullReferenceFrame>{children}</FullReferenceFrame>
  if (!useDesign) return children

  return (
    <div className="zip-profile account-design ready">
      <SiteProvider>
        <Header />
        {needsAccountLayout ? <AccountLayout>{children}</AccountLayout> : children}
        {/* The site-wide footer renders after <main> in the root layout. */}
        <Toast />
        <CookieNote />
        <Teddy />
      </SiteProvider>
    </div>
  )
}
