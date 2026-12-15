"use client";
import {useEffect} from "react";
import {Icon} from "./ui";
import { usePageCopy } from "@/lib/useSiteContent";
export function useInner() {
  useEffect(() => {
    document.documentElement.classList.remove("is-loading");
    document.documentElement.classList.add("ready");
    const go = (e: MouseEvent) => {
      const h = (e.target as Element).closest?.("a")?.getAttribute("href");
      if (!e.defaultPrevented && h?.startsWith("#") && h.length > 1 && !document.getElementById(h.slice(1))) { e.preventDefault(); location.href = "/" + h; }
    };
    addEventListener("click", go);
    return () => removeEventListener("click", go);
  }, []);
}
export const Crumbs = ({ items }: { items: [string, string?][] }) => {
  // the link home is named in Strapi (Page Text "Header & footer")
  const copy = usePageCopy("site");
  return <nav className="doc-crumbs" aria-label="Breadcrumb">{items.map(([label, h], i) => [h === "/" ? copy("site.home", label) : label, h] as [string, string?]).map(([t, h], i) => <span key={t} className="crumb">{i ? <Icon name="chev" /> : null}{h ? <a href={h}>{t}</a> : <span>{t}</span>}</span>)}</nav>;
};
