"use client"
import { useEffect } from "react"
import { Footer, Toast, CookieNote } from "@/components/Shell"
// import { Teddy } from "@/components/Teddy" // chatbot hidden for now
import { SiteProvider, useSite } from "@/lib/store"
import { installDefs } from "@/lib/art"
import "@/components/reference.css"

function Content({ children }: { children: React.ReactNode }) {
  const { vision } = useSite()
  useEffect(() => {
    installDefs()
    document.documentElement.classList.remove("is-loading")
    document.documentElement.classList.add("ready")
  }, [])
  return <div className="full-zip ready" data-vision={vision} style={{ "--font-outfit": "var(--font-body)" } as React.CSSProperties}>
    {children}<Footer /><Toast /><CookieNote />{/* <Teddy /> chatbot hidden for now */}
  </div>
}

export default function Frame({ children }: { children: React.ReactNode }) {
  return <SiteProvider><Content>{children}</Content></SiteProvider>
}
