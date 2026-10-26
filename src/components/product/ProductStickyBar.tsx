"use client"

import { useEffect, useState, type ReactNode } from "react"
import styles from "./ProductDetail.module.css"

export default function ProductStickyBar({ title, price, children }: { title: string; price: string; children: ReactNode }) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const target = document.getElementById("product-purchase-actions")
    if (!target) return
    const observer = new IntersectionObserver(([entry]) => setVisible(!entry.isIntersecting && entry.boundingClientRect.bottom < 0))
    observer.observe(target)
    return () => observer.disconnect()
  }, [])
  if (!visible) return null
  return <div className={styles.stickyBar}><span><small>{title}</small><b>{price}</b></span><div>{children}</div></div>
}
