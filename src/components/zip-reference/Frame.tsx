"use client"
import { useEffect } from "react"
import Header from "./Header"
import { Footer, Toast, CookieNote } from "./Shell"
import { Teddy } from "./Teddy"
import { SiteProvider, useSite } from "./lib/store"
import { installDefs } from "./lib/art"
import "./reference.css"

function Content({ children }: { children: React.ReactNode }) {
  const { vision } = useSite()
  useEffect(() => {
    installDefs()
    document.documentElement.classList.remove("is-loading")
    document.documentElement.classList.add("ready")
  }, [])
  return <div className="full-zip ready" data-vision={vision} style={{ "--font-outfit": "var(--font-body)" } as React.CSSProperties}>
    <Header />{children}<Footer /><Toast /><CookieNote /><Teddy />
  </div>
}

export default function Frame({ children }: { children: React.ReactNode }) {
  return <SiteProvider><Content>{children}</Content></SiteProvider>
}
