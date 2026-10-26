"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./ui";

export const thumb = (f: File) => new Promise<string>((res, rej) => {
  const img = new Image(), u = URL.createObjectURL(f);
  img.onload = () => {
    const s = 360, c = document.createElement("canvas"), m = Math.min(img.width, img.height);
    c.width = c.height = s;
    c.getContext("2d")!.drawImage(img, (img.width - m) / 2, (img.height - m) * 0.3, m, m, 0, 0, s, s);
    URL.revokeObjectURL(u);
    res(c.toDataURL("image/jpeg", 0.82));
  };
  img.onerror = () => { URL.revokeObjectURL(u); rej(new Error("not an image")); };
  img.src = u;
});

export function Inline({ value, label, placeholder, onSave, inputMode, max = 24, clean, className = "", children }: { value: string; label: string; placeholder: string; onSave: (v: string) => void; inputMode?: "decimal" | "text"; max?: number; clean?: (v: string) => string; className?: string; children?: ReactNode }) {
  const [on, setOn] = useState(false);
  const [v, setV] = useState(value);
  const done = useRef(false);
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => { if (on) box.current?.select(); }, [on]);
  const commit = () => { if (done.current) return; done.current = true; setOn(false); const n = v.trim(); if (n !== value) onSave(n); };
  if (on) {
    return <input ref={box} autoFocus className={"inl-in " + className} value={v} maxLength={max} inputMode={inputMode} aria-label={label} placeholder={placeholder}
      onChange={(e) => setV(clean ? clean(e.target.value) : e.target.value)} onBlur={commit}
      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } else if (e.key === "Escape") { done.current = true; setOn(false); } }} />;
  }
  return <button type="button" className={"inl " + className} aria-label={`Edit ${label}${value ? ": " + value : ""}`} onClick={() => { setV(value); done.current = false; setOn(true); }}>{children ?? (value || <em>{placeholder}</em>)}<Icon name="pen" /></button>;
}
