"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowRight, Check, Copy, Truck } from "lucide-react"
import { getCoupons, getDeliverySummary, type Coupon, type DeliverySummary } from "@/lib/api"
import { formatCurrency } from "@/lib/currency"
import { useCart } from "@/context/CartContext"
import { useActivePet } from "@/context/ActivePetContext"
import { useHomepageField, useHomeCopy } from "@/lib/useSiteContent"
import { useSeason } from "@/components/seasonal/SeasonContext"

export default function HomeOffers() {
  const t = useHomeCopy()
  const { cart } = useCart()
  const titleOverride = useHomepageField("offersTitle", "")
  const subtitle = useHomepageField("offersSubtitle", "Copy a code, or tap a deal and we open the right shelf for you.")
  const { activePet, petView } = useActivePet()
  // Christmas campaign heading (lib/seasonal); null outside the campaign, so the original heading logic below is unchanged.
  const { christmas, features } = useSeason()
  const seasonalTitle = christmas && features.seasonalContent ? t("christmas.offers-title", "Unwrap Christmas Happiness.") : ""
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
    <div className="offers-copy"><h2 id="offers-heading" className="h-lg">{seasonalTitle || titleOverride || (coupons.length >= 2 ? t("offers.four-ways", "Four ways to pay less.") : t("offers.more-ways", "More ways to pay less."))}</h2><p className="lede">{subtitle}</p><div className="meter sq"><div className="meter-top"><Truck className="ico" aria-hidden="true" /><b>{threshold ? left > 0 ? t("offers.add-for-free-delivery", "Add {amount} for free delivery").replace("{amount}", formatCurrency(left)) : t("offers.free-delivery-unlocked", "Free delivery unlocked") : t("offers.everyday-essentials", "Your everyday essentials, together.")}</b></div>{threshold ? <><div className="meter-track" role="progressbar" aria-label={t("offers.progress-to-free-delivery", "Progress to free delivery")} aria-valuemin={0} aria-valuemax={threshold} aria-valuenow={Math.min(amount, threshold)}><i style={{ width: `${progress}%` }} /></div><small>Your bag is {formatCurrency(amount)}. Delivery is free from {formatCurrency(threshold)}.</small></> : <small><Link prefetch={false} href="/cart">{t("offers.view-your-bag-and-delivery-options", "View your bag and delivery options.")}</Link></small>}</div></div>
    <ul className="tickets" aria-label="Offers">{coupons.slice(0, 1).map(coupon => <li className="ticket sq in" key={coupon.code}><span className="tk-pct" aria-hidden="true">{coupon.target_type === "shipping_methods" ? <Truck className="ico" /> : /\d+(?:\.\d+)?%/.exec(`${coupon.title} ${coupon.description}`)?.[0] || <Copy className="ico" />}</span><div className="tk-body"><b>{coupon.title}</b><small>{coupon.description}</small></div><div className="tk-act"><button type="button" className={`tk-code${copied === coupon.code ? " done" : ""}`} aria-label={`Copy code ${coupon.code}`} onClick={async () => { try { await navigator.clipboard.writeText(coupon.code); setCopied(coupon.code) } catch { setCopied("") } }}><code translate="no">{coupon.code}</code><span>{copied === coupon.code ? <Check className="ico" /> : <Copy className="ico" />}{copied === coupon.code ? "Copied" : "Copy"}</span></button></div></li>)}
      {!coupons.length && <li className="ticket sq in"><span className="tk-pct" aria-hidden="true"><Copy className="ico" /></span><div className="tk-body"><b>{t("offers.find-your-next-favorite", "Find your next favorite.")}</b><small>{t("offers.explore-the-latest-collections-and-available", "Explore the latest collections and available offers.")}</small></div><div className="tk-act"><Link prefetch={false} href="/offers" className="btn navy sm">{t("offers.explore-offers", "Explore offers")}<ArrowRight className="ico" /></Link></div></li>}
      <li className="ticket sq in"><span className="tk-pct" aria-hidden="true">♡</span><div className="tk-body"><b>{t("offers.a-little-extra-for-good-behavior", "A little extra for good behavior.")}</b><small>{t("offers.find-their-favorite-treats-and-chews", "Find their favorite treats and chews.")}</small></div><div className="tk-act"><Link prefetch={false} className="btn navy sm" href={`/products?pet=${pet}&cat=treats`}>{t("offers.shop-treats", "Shop treats")}<ArrowRight className="ico" /></Link></div></li>
      <li className="ticket sq in"><span className="tk-pct" aria-hidden="true">↻</span><div className="tk-body"><b>{t("offers.the-usual-without-the-search", "The usual, without the search.")}</b><small>{t("offers.find-your-past-orders-and-everyday", "Find your past orders and everyday favorites.")}</small></div><div className="tk-act"><a href="#morning" className="btn navy sm">{t("offers.order-again", "Order again")}<ArrowRight className="ico" /></a></div></li>
      <li className="ticket sq in"><span className="tk-pct" aria-hidden="true"><Truck className="ico" /></span><div className="tk-body"><b>{threshold ? t("offers.free-delivery-from", "Free delivery from {amount}").replace("{amount}", formatCurrency(threshold)) : t("offers.delivery-made-simple", "Delivery, made simple.")}</b><small>{threshold ? t("offers.bag-shows-how-close", "Your bag shows how close you are.") : t("offers.check-delivery-options", "Check delivery options for your order.")}</small></div><div className="tk-act">{threshold ? <span className={`tk-state${left > 0 ? "" : " done"}`}>{left > 0 ? t("offers.amount-to-go", "{amount} to go").replace("{amount}", formatCurrency(left)) : <><Check className="ico" />{t("offers.unlocked", "Unlocked")}</>}</span> : <Link prefetch={false} href="/cart" className="btn navy sm">{t("offers.view-your-bag", "View your bag")}<ArrowRight className="ico" /></Link>}</div></li>
    </ul><span className="sr-only" role="status">{copied ? `${copied} copied to clipboard` : ""}</span>
  </div></div></section>
}
