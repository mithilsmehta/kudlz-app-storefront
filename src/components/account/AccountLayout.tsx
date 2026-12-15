"use client"

import type { ReactNode } from "react"
import ProfileSidebar from "@/components/profile-design/ProfileSidebar"

/** Every account page uses the overview's exact sidebar and column layout. */
export default function AccountLayout({ children }: {
  name?: string
  email?: string
  children: ReactNode
}) {
  return (
    <div className="pf ac wrap" data-account-layout>
      <ProfileSidebar />
      <div className="pf-main account-content" data-account-content>{children}</div>
    </div>
  )
}
