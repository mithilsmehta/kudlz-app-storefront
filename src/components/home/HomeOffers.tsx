"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowRight, Check, Copy, Truck } from "lucide-react"
import { getCoupons, getDeliverySummary, type Coupon, type DeliverySummary } from "@/lib/api"
import { formatCurrency } from "@/lib/currency"
import { useCart } from "@/context/CartContext"
import { useActivePet } from "@/context/ActivePetContext"

export default function HomeOffers() {
  const { cart } = useCart()
  const { activePet, petView } = useActivePet()
  const pet = petView ?? (activePet?.type === "cat" ? "cats" : "dogs")
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [delivery, setDelivery] = useState<DeliverySummary | null>(null)
  const [copied, setCopied] = useState("")
  useEffect(() => { let live = true; void getCoupons().then(result => { if (live) setCoupons(result) }); return () => { live = false } }, [])
  useEffect(() => {
    let live = true
    if (!cart?.id) { setDelivery(null); return }
    void getDeliverySummary(cart.id).then(result => { if (live) setDelivery(result) })
    return () => { live = false }
  }, [cart?.id, cart?.total])
  const threshold = delivery?.applies ? delivery.free_delivery_threshold : undefined
  const amount = delivery?.cart_value_incl_gst ?? 0
  const left = delivery?.amount_to_free_delivery ?? 0
  const progress = threshold ? Math.max(0, Math.min(100, amount / threshold * 100)) : 0
  return <section id="offers" className="offers" aria-labelledby="offers-heading"><div className="wrap"><div className="offers-panel sq">
    <div className="offers-copy"><h2 id="offers-heading" className="h-lg">{coupons.length >= 2 ? "Four ways to pay less." : "More ways to pay less."}</h2><p className="lede">Copy a code, or tap a deal and we open the right shelf for you.</p><div className="meter sq"><div className="meter-top"><Truck className="ico" aria-hidden="true" /><b>{threshold ? left > 0 ? `Add ${formatCurrency(left)} for free delivery` : "Free delivery unlocked" : "Your everyday essentials, together."}</b></div>{threshold ? <><div className="meter-track" role="progressbar" aria-label="Progress to free delivery" aria-valuemin={0} aria-valuemax={threshold} aria-valuenow={Math.min(amount, threshold)}><i style={{ width: `${progress}%` }} /></div><small>Your bag is {formatCurrency(amount)}. Delivery is free from {formatCurrency(threshold)}.</small></> : <small><Link href="/cart">View your bag and delivery options.</Link></small>}</div></div>
    <ul className="tickets" aria-label="Offers">{coupons.slice(0, 1).map(coupon => <li className="ticket sq in" key={coupon.code}><span className="tk-pct" aria-hidden="true">{coupon.target_type === "shipping_methods" ? <Truck className="ico" /> : /\d+(?:\.\d+)?%/.exec(`${coupon.title} ${coupon.description}`)?.[0] || <Copy className="ico" />}</span><div className="tk-body"><b>{coupon.title}</b><small>{coupon.description}</small></div><div className="tk-act"><button type="button" className={`tk-code${copied === coupon.code ? " done" : ""}`} aria-label={`Copy code ${coupon.code}`} onClick={async () => { try { await navigator.clipboard.writeText(coupon.code); setCopied(coupon.code) } catch { setCopied("") } }}><code translate="no">{coupon.code}</code><span>{copied === coupon.code ? <Check className="ico" /> : <Copy className="ico" />}{copied === coupon.code ? "Copied" : "Copy"}</span></button></div></li>)}
      {!coupons.length && <li className="ticket sq in"><span className="tk-pct" aria-hidden="true"><Copy className="ico" /></span><div className="tk-body"><b>Find your next favourite.</b><small>Explore the latest collections and available offers.</small></div><div className="tk-act"><Link href="/offers" className="btn navy sm">Explore offers<ArrowRight className="ico" /></Link></div></li>}
      <li className="ticket sq in"><span className="tk-pct" aria-hidden="true">♡</span><div className="tk-body"><b>A little extra for good behaviour.</b><small>Find their favourite treats and chews.</small></div><div className="tk-act"><Link className="btn navy sm" href={`/products?pet=${pet}&cat=treats`}>Shop treats<ArrowRight className="ico" /></Link></div></li>
      <li className="ticket sq in"><span className="tk-pct" aria-hidden="true">↻</span><div className="tk-body"><b>The usual, without the search.</b><small>Find your past orders and everyday favourites.</small></div><div className="tk-act"><a href="#morning" className="btn navy sm">Order again<ArrowRight className="ico" /></a></div></li>
      <li className="ticket sq in"><span className="tk-pct" aria-hidden="true"><Truck className="ico" /></span><div className="tk-body"><b>{threshold ? `Free delivery from ${formatCurrency(threshold)}` : "Delivery, made simple."}</b><small>{threshold ? "Your bag shows how close you are." : "Check delivery options for your order."}</small></div><div className="tk-act">{threshold ? <span className={`tk-state${left > 0 ? "" : " done"}`}>{left > 0 ? `${formatCurrency(left)} to go` : <><Check className="ico" />Unlocked</>}</span> : <Link href="/cart" className="btn navy sm">View your bag<ArrowRight className="ico" /></Link>}</div></li>
    </ul><span className="sr-only" role="status">{copied ? `${copied} copied to clipboard` : ""}</span>
  </div></div></section>
}
