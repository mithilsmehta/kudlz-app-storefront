"use client"

/**
 * Square crop step for a pet photo: drag (or arrow keys) to move, slider to
 * zoom. Pet photos are shown as circles everywhere (passport, My Pets card),
 * so framing the face here is what keeps it from being cut off later.
 *
 * Outputs an 800×800 WebP, which also means large phone photos shrink well
 * under the upload limit.
 */

import { useEffect, useRef, useState } from "react"
import { Minus, Plus } from "@/components/icons"
import { useFocusTrap } from "@/lib/useFocusTrap"

const VIEW = 280
const OUT = 800

export default function PhotoCropper({
  file,
  onCancel,
  onDone,
}: {
  file: File
  onCancel: () => void
  onDone: (cropped: File) => void
}) {
  const [src, setSrc] = useState<string>()
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [zoom, setZoom] = useState(1)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number } | null>(null)
  const frame = useRef<HTMLDivElement>(null)
  const trapRef = useRef<HTMLDivElement>(null)
  useFocusTrap(trapRef, true)
  const onWheel = useRef<(e: WheelEvent) => void>(() => {})

  // Made and revoked in the same effect: a useState-made URL got revoked by
  // StrictMode's mount/unmount/mount, leaving the <img> on a dead URL.
  useEffect(() => {
    const url = URL.createObjectURL(file)
    setSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel()
    addEventListener("keydown", onKey)
    return () => removeEventListener("keydown", onKey)
  }, [onCancel])
  // Native, non-passive listener: React's onWheel is passive, so it can't stop
  // the page behind the dialog scrolling while the wheel zooms.
  useEffect(() => {
    const el = frame.current
    if (!el) return
    const handle = (e: WheelEvent) => {
      e.preventDefault()
      onWheel.current(e)
    }
    el.addEventListener("wheel", handle, { passive: false })
    return () => el.removeEventListener("wheel", handle)
  }, [])

  // Scale that makes the image just cover the frame, times the user's zoom.
  const scale = img ? Math.max(VIEW / img.naturalWidth, VIEW / img.naturalHeight) * zoom : 1
  const w = (img?.naturalWidth ?? 0) * scale
  const h = (img?.naturalHeight ?? 0) * scale
  // Keep the frame covered: offset can't move an edge inside it.
  const clampPos = (p: { x: number; y: number }) => ({
    x: Math.min(0, Math.max(VIEW - w, p.x)),
    y: Math.min(0, Math.max(VIEW - h, p.y)),
  })
  const at = clampPos(pos)

  const setZoomCentered = (z: number) => {
    if (!img) return
    const next = Math.min(3, Math.max(1, z))
    const k = next / zoom
    // Zoom around the frame center so the face stays put.
    setPos({ x: VIEW / 2 - (VIEW / 2 - at.x) * k, y: VIEW / 2 - (VIEW / 2 - at.y) * k })
    setZoom(next)
  }
  onWheel.current = (e) => setZoomCentered(zoom - e.deltaY * 0.002)

  const save = () => {
    if (!img) return
    const c = document.createElement("canvas")
    c.width = c.height = OUT
    const r = OUT / VIEW
    c.getContext("2d")!.drawImage(img, at.x * r, at.y * r, w * r, h * r)
    // Older Safari can't encode WebP and silently returns PNG, so trust the blob's own type.
    c.toBlob((b) => b && onDone(new File([b], "pet", { type: b.type })), "image/webp", 0.88)
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[rgba(20,22,103,.55)] p-4" onClick={onCancel}>
      <div ref={trapRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="crop-title"
        className="w-full max-w-[360px] rounded-[24px] bg-white p-5 shadow-[0_40px_100px_-30px_rgba(20,22,103,.6)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="crop-title" className="kudlz-heading text-[19px]">Adjust photo</h2>
        <p className="mt-1 text-[13.5px] text-[#7e7fab]">Drag to move, zoom to fit their face in the circle.</p>

        <div
          ref={frame}
          tabIndex={0}
          aria-label="Photo position. Use arrow keys to move."
          className="relative mx-auto mt-4 cursor-grab touch-none overflow-hidden rounded-[18px] bg-kudlz-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary active:cursor-grabbing"
          style={{ width: VIEW, height: VIEW }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            drag.current = { x: e.clientX - at.x, y: e.clientY - at.y }
          }}
          onPointerMove={(e) => drag.current && setPos(clampPos({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y }))}
          onPointerUp={() => (drag.current = null)}
          onKeyDown={(e) => {
            const d = { ArrowLeft: [10, 0], ArrowRight: [-10, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key]
            if (!d) return
            e.preventDefault()
            setPos(clampPos({ x: at.x + d[0], y: at.y + d[1] }))
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {src && <img
            src={src}
            alt=""
            draggable={false}
            onLoad={(e) => setImg(e.currentTarget)}
            className="absolute left-0 top-0 max-w-none select-none"
            style={img ? { width: w, height: h, transform: `translate(${at.x}px,${at.y}px)` } : { opacity: 0 }}
          />}
          {/* Circle guide: dims everything outside what the profile will show. */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_999px_rgba(255,255,255,.55)] ring-2 ring-white" />
        </div>

        <div className="mt-4 flex items-center gap-3">
          <button type="button" aria-label="Zoom out" onClick={() => setZoomCentered(zoom - 0.2)} className="rounded-full p-1.5 text-kudlz-primary hover:bg-[#f2f3f8]">
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <input
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            aria-label="Zoom"
            onChange={(e) => setZoomCentered(Number(e.target.value))}
            className="flex-1 accent-kudlz-primary"
          />
          <button type="button" aria-label="Zoom in" onClick={() => setZoomCentered(zoom + 0.2)} className="rounded-full p-1.5 text-kudlz-primary hover:bg-[#f2f3f8]">
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 flex gap-2.5">
          <button type="button" onClick={onCancel} className="h-11 flex-1 rounded-full border border-kudlz-border text-[15px] font-semibold text-[#5e5f97] hover:bg-[#f2f3f8]">
            Cancel
          </button>
          <button type="button" onClick={save} disabled={!img} className="h-11 flex-1 rounded-full bg-kudlz-primary text-[15px] font-semibold text-white hover:bg-kudlz-dark disabled:opacity-60">
            Use photo
          </button>
        </div>
      </div>
    </div>
  )
}
