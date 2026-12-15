"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"

/**
 * Decorations attach to the homepage's existing markup without editing it:
 * each <Anchor> finds an element by selector, appends ONE host node marked
 * [data-kz-festive], and portals into it. Hosts are absolutely positioned
 * overlays (pointer-events: none), so the element's layout never changes.
 *
 * Sections mount late (products, coupons), so a single MutationObserver bumps a
 * version and every anchor re-queries. Unmounting the festive layer — leaving
 * the homepage, or the campaign switching off — removes every host and restores
 * any style an anchor set.
 */
const DomVersion = createContext(0)

const isOurs = (node: Node) => node instanceof Element && (node.hasAttribute("data-kz-festive") || !!node.closest("[data-kz-festive]"))

export function DomWatch({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0)
  useEffect(() => {
    let raf = 0
    const observer = new MutationObserver((records) => {
      const foreign = records.some((r) => !isOurs(r.target) && [...r.addedNodes, ...r.removedNodes].some((n) => n.nodeType === 1 && !isOurs(n)))
      if (foreign && !raf) raf = requestAnimationFrame(() => { raf = 0; setVersion((v) => v + 1) })
    })
    observer.observe(document.body, { childList: true, subtree: true })
    return () => { observer.disconnect(); cancelAnimationFrame(raf) }
  }, [])
  return <DomVersion.Provider value={version}>{children}</DomVersion.Provider>
}

type Find = string | (() => Element | null)
const find = (target: Find) => (typeof target === "string" ? document.querySelector(target) : target())

interface HostOptions {
  className?: string
  /** Applied to the TARGET only while decorated, and only where its computed value is "static"/"visible"/"auto". Restored on cleanup. */
  targetStyle?: Partial<Record<"position" | "isolation" | "overflow", string>>
  /** Readable text inside (greetings) — otherwise the host is aria-hidden. */
  readable?: boolean
  pauseOffscreen?: boolean
  prepend?: boolean
}

function useHost(el: Element | null, { className, targetStyle, readable, pauseOffscreen = true, prepend }: HostOptions) {
  const [host, setHost] = useState<HTMLElement | null>(null)
  useEffect(() => {
    if (!el || !(el instanceof HTMLElement)) { setHost(null); return }
    const node = document.createElement("span")
    node.dataset.kzFestive = ""
    if (!readable) node.setAttribute("aria-hidden", "true")
    if (className) node.className = className
    if (prepend) el.prepend(node)
    else el.append(node)

    const restore: [string, string][] = []
    if (targetStyle) {
      const computed = getComputedStyle(el)
      for (const [prop, value] of Object.entries(targetStyle)) {
        const current = computed.getPropertyValue(prop)
        if (["static", "auto", "visible", ""].includes(current) && value) {
          restore.push([prop, el.style.getPropertyValue(prop)])
          el.style.setProperty(prop, value)
        }
      }
    }
    let io: IntersectionObserver | undefined
    if (pauseOffscreen) {
      io = new IntersectionObserver(([entry]) => node.toggleAttribute("data-paused", !entry.isIntersecting), { rootMargin: "120px" })
      io.observe(el)
    }
    setHost(node)
    return () => {
      io?.disconnect()
      node.remove()
      for (const [prop, value] of restore) value ? el.style.setProperty(prop, value) : el.style.removeProperty(prop)
      setHost(null)
    }
    // targetStyle/className are static per call site
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [el])
  return host
}

export function Anchor({ target, children, ...options }: HostOptions & { target: Find; children: ReactNode }) {
  const version = useContext(DomVersion)
  const [el, setEl] = useState<Element | null>(null)
  useEffect(() => {
    const found = find(target)
    setEl((prev) => (prev === found ? prev : found))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version])
  const host = useHost(el, options)
  return host ? createPortal(children, host) : null
}

function AnchorOn({ el, children, ...options }: HostOptions & { el: Element; children: ReactNode }) {
  const host = useHost(el, options)
  return host ? createPortal(children, host) : null
}

/** One host per match, e.g. every coupon ticket. */
export function AnchorAll({ target, render, ...options }: HostOptions & { target: string; render: (el: Element, index: number) => ReactNode }) {
  const version = useContext(DomVersion)
  const [els, setEls] = useState<Element[]>([])
  useEffect(() => {
    const found = [...document.querySelectorAll(target)]
    setEls((prev) => (prev.length === found.length && prev.every((e, i) => e === found[i]) ? prev : found))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version])
  return <>{els.map((el, i) => <AnchorOn key={i + ":" + (el.id || el.className)} el={el} {...options}>{render(el, i)}</AnchorOn>)}</>
}

/** Matches the site's md breakpoint (TopNav is desktop-only from 768px). */
export function useMedia(query: string) {
  const [match, setMatch] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const sync = () => setMatch(mq.matches)
    sync()
    mq.addEventListener("change", sync)
    return () => mq.removeEventListener("change", sync)
  }, [query])
  return match
}
export const useMobile = () => useMedia("(max-width: 767px)")
export const useReducedMotion = () => useMedia("(prefers-reduced-motion: reduce)")
