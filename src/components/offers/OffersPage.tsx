"use client";
// The offers page (/offers), after staging.kudlz.pet/offers: the sale at a glance, every way to save,
// the Buy 2 Get 1 shelf (it counts what is already in the bag), the codes for checkout and the biggest markdowns.
import { useEffect, useMemo, useState } from "react";
import { type PetKey } from "@/lib/content";
import { inr } from "@/lib/catalog";
import { fromLive } from "@/components/profile-design/lib/catalog";
import { useCart } from "@/context/CartContext";
import { getCoupons, getDeliverySummary, getSubscriptionPlans, type Coupon, type DeliverySummary, type Product } from "@/lib/api";
import { BUY_2_GET_1_TAG } from "@/lib/productTags";
import type { StrapiOffersPage } from "@/lib/strapi";
import "./offers.css";

import { observeReveals } from "@/lib/motion";
import { useSite } from "@/lib/store";
import { Icon, ProductCard, Rail } from "@/components/ui";

import { PageFrame } from "@/components/DocPage";
import { Crumbs, useInner } from "@/components/ShopPages"
import { usePageCopy, usePageImage } from "@/lib/useSiteContent";

type Props = { products: Product[]; page: StrapiOffersPage | null };
const off = (p: { m: number; p: number }) => p.m > p.p ? Math.round((1 - p.p / p.m) * 100) : 0;

export default function OffersPage(props: Props) {
  return <PageFrame><Offers {...props} /></PageFrame>;
}

function Offers({ products, page }: Props) {
  const t = usePageCopy("offers")
  const img = usePageImage("offers")
  useInner();
  const { me, toast } = useSite();
  const { cart } = useCart();
  const [selection, setPet] = useState<PetKey | null>(null);
  const wanted = selection ?? me.species;
  const [copied, setCopied] = useState<string | null>(null);
  const [coupons, setCoupons] = useState<Coupon[] | null>(null);
  const [delivery, setDelivery] = useState<DeliverySummary | null>(null);
  const [refillDiscount, setRefillDiscount] = useState(0);
  useEffect(() => {
    let active = true;
    getCoupons(cart?.id).then(data => { if (active) setCoupons(data); });
    if (cart?.id) getDeliverySummary(cart.id).then(data => { if (active) setDelivery(data); });
    else setDelivery(null);
    return () => { active = false; };
  }, [cart]);
  useEffect(() => {
    let active = true;
    getSubscriptionPlans().then(plans => { if (active) setRefillDiscount(Math.max(0, ...plans.map(p => p.discount_percent))); });
    return () => { active = false; };
  }, []);
  useEffect(() => { observeReveals(); }, [wanted, coupons, products]);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), 2200);
    return () => window.clearTimeout(timer);
  }, [copied]);
  const freeOver = delivery?.applies ? delivery.free_delivery_threshold : undefined;
  const total = delivery?.cart_value_incl_gst ?? cart?.item_total ?? 0;
  const left = freeOver == null ? null : Math.max(0, freeOver - total);
  const pct = freeOver == null ? 0 : freeOver > 0 ? Math.min(100, Math.round((total / freeOver) * 100)) : 100;
  const live = useMemo(() => products.flatMap(p => { const card = fromLive(p); return card ? [card] : []; }), [products]);
  // The same tag is targeted by the checkout promotion.
  const eligible = useMemo(() => products.filter(p => p.tags?.some(t => t.value === BUY_2_GET_1_TAG)), [products]);
  const petsWithOffer = useMemo(() => (["dog", "cat"] as const).filter(k => eligible.some(p => fromLive(p)?.pet.includes(k))), [eligible]);
  // A pet with no eligible treats falls back to the other one instead of showing an empty shelf.
  const pet: PetKey = petsWithOffer.includes(wanted) || !petsWithOffer.length ? wanted : petsWithOffer[0];
  const shelf = useMemo(() => eligible.flatMap(p => { const card = fromLive(p); return card?.pet.includes(pet) ? [card] : []; }), [eligible, pet]);
  // An offer with nothing to buy is not shown at all, rather than as an empty section.
  const hasB2g1 = petsWithOffer.length > 0;
  const eligibleIds = new Set(eligible.flatMap(p => [p.id, p.handle]).filter((id): id is string => !!id));
  const inBag = (cart?.items ?? []).reduce((sum, item) => sum + (eligibleIds.has(item.product_id ?? "") || eligibleIds.has(item.product_handle ?? "") ? item.quantity : 0), 0);
  const free = Math.floor(inBag / 3), need = 3 - (inBag % 3);
  const marked = useMemo(() => live.filter(p => p.m > p.p).sort((a, b) => off(b) - off(a)).slice(0, 15), [live]);
  const best = marked.length ? off(marked[0]) : 0;
  const first = coupons?.[0];
  // Text editable in Strapi (Offers page); the built-in text is the fallback.
  const text = {
    kicker: page?.pageKicker || "Offers this week",
    headline: page?.pageHeadline || "Pay less for the things they love.",
    lede: page?.pageLede || "Coupon codes and markdowns on selected treats.",
    primaryCta: page?.primaryCtaLabel || "Shop the sale",
    secondaryCta: page?.secondaryCtaLabel || "See the codes",
    ways: page?.waysTitle || "Four ways to save",
    buyTwo: page?.buyTwoTitle || "Buy 2, get 1 free",
    buyTwoLine: page?.buyTwoSubtitle || "Any three eligible treats or chews, dog or cat. The cheapest one comes off at checkout.",
    codes: page?.codesTitle || "Codes you can use at checkout",
    codesIntro: page?.codesIntro || "These are the codes running right now. If a code is not here, it has ended.",
    flash: page?.flashTitle || "Flash deals",
  };
  const headWords = text.headline.trim().split(" ");
  const headLast = headWords.length > 1 ? headWords.pop() : "";
  const OFFERS_ALL = [
    { badge: first?.title.match(/\d+%/)?.[0] || '%', title: first?.title || t("offers.way-codes-title", "Codes for checkout"), note: first?.description || t("offers.way-codes-note", "See the latest codes and their conditions."), act: 'codes' },
    { badge: refillDiscount ? refillDiscount + '%' : t("offers.badge-refill", "Refill"), title: refillDiscount ? t("offers.way-refill-save", "Subscribe and save up to {n}%").replace("{n}", String(refillDiscount)) : t("offers.way-refill-title", "Set up a regular refill"), note: t("offers.way-refill-note", "On the food you buy again and again."), act: 'reorder' },
    { badge: 'B2G1', title: t("offers.way-b2g1-title", "Buy 2, get 1 free"), note: t("offers.way-b2g1-note", "On selected treats and chews. The cheapest one is free."), act: 'treats' },
    { badge: '\u20b90', title: freeOver == null ? t("offers.way-delivery-title", "Delivery savings") : t("offers.way-delivery-free-from", "Free delivery from {amount}").replace("{amount}", inr(freeOver)), note: freeOver == null ? t("offers.way-delivery-note", "Your bag shows delivery charges and available savings.") : t("offers.way-delivery-note-close", "Your bag shows how close you are."), act: 'delivery' },
  ];
  const OFFERS = OFFERS_ALL.filter(o => o.act !== 'treats' || hasB2g1);
  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      toast(t("offers.code-copied", "Code {code} copied. Paste it at checkout.").replace("{code}", code));
    } catch { toast(t("offers.code-copy-failed", "Select and copy the code, then paste it at checkout.")); }
  };
  return (
    <div className="doc ps of">
      <header className="wrap of-hero-wrap">
        <div className="ps-top"><Crumbs items={[["Home", "/"], [t("offers.crumb", "Offers")]]} /></div>
        <div className="of-hero sq">
          <div className="of-copy">
            <p className="of-kick">{text.kicker}</p>
            <h1>{headLast ? <>{headWords.join(" ")} <em>{headLast}</em></> : text.headline}</h1>
            <p className="of-lede">{text.lede}</p>
            <div className="ps-btns">
              <a className="btn navy lg" href={hasB2g1 ? "#b2g1" : "#deals"}>{text.primaryCta} <Icon name="arrow" /></a>
              <a className="btn white lg" href="#codes"><Icon name="percent" />{text.secondaryCta}</a>
            </div>
          </div>
          <div className="of-side">
            <img className="of-pet" src={img("offers.img-dog-happy", "/profile-design/pets/dog-happy.webp")} width={369} height={574} alt={t("offers.the-kudlz-dog-happy-about-the", "The KUDLZ dog, happy about the sale")} />
            <div className="meter of-meter sq">
              <div className="meter-top"><Icon name="truck" /><b>{left == null ? t("offers.meter-title", "Delivery savings in your bag") : left > 0 ? t("offers.meter-add", "Add {amount} for free delivery").replace("{amount}", inr(left)) : t("offers.meter-unlocked", "Free delivery unlocked")}</b></div>
              <div className="meter-track" role="progressbar" aria-label={t("offers.progress-to-free-delivery", "Progress to free delivery")} aria-valuemin={0} aria-valuemax={freeOver ?? 100} aria-valuenow={freeOver == null ? 0 : Math.min(total, freeOver)}><i style={{ width: pct + "%" }} /></div>
              <small>{t("offers.meter-bag-is", "Your bag is {amount}.").replace("{amount}", inr(total))} {freeOver == null ? t("offers.meter-checkout", "View delivery details at checkout.") : t("offers.meter-free-from", "Delivery is free from {amount}.").replace("{amount}", inr(freeOver))}</small>
            </div>
          </div>
        </div>
      </header>

      <div className="wrap">
        <section className="ps-sec" id="deals" aria-labelledby="h-deals">
          <div className="ps-head" data-reveal><div><h2 id="h-deals">{text.ways}</h2></div></div>
          <ul className="of-tickets" data-reveal-stagger aria-label={t("offers.crumb", "Offers")}>
            {OFFERS.map((o) => (
              <li className="ticket sq" data-reveal key={o.act}>
                <span className="tk-pct" aria-hidden="true">{o.badge}</span>
                <div className="tk-body"><b>{o.title}</b><small>{o.note}</small></div>
                <div className="tk-act">
                  {o.act === "codes" ? <a className="btn navy sm" href="#codes">{t("offers.get-the-code", "Get the code")} <Icon name="arrow" /></a>
                    : o.act === "treats" ? <a className="btn navy sm" href="#b2g1">{t("offers.pick-3-treats", "Pick 3 treats")} <Icon name="arrow" /></a>
                    : o.act === "reorder" ? <a className="btn navy sm" href="/profile/subscriptions">{t("offers.set-up-a-refill", "Set up a refill")} <Icon name="arrow" /></a>
                    : <span className={"tk-state" + (left === 0 ? " done" : "")}>{left == null ? <a href="/cart">{t("offers.view-bag", "View bag")} <Icon name="arrow" /></a> : left > 0 ? <>{t("offers.amount-to-go", "{amount} to go").replace("{amount}", inr(left))}</> : <><Icon name="check" />{t("offers.unlocked", "Unlocked")}</>}</span>}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {hasB2g1 && <><span id="buy-2-get-1" className="of-anchor" aria-hidden="true" />
        <section className="ps-sec" id="b2g1" aria-labelledby="h-b2g1">
          <div className="ps-head" data-reveal>
            <div><h2 id="h-b2g1">{text.buyTwo}</h2><p className="ps-line">{text.buyTwoLine}</p></div>
            {petsWithOffer.length > 1 && <nav className="ps-switch" aria-label={t("offers.whose-treats", "Whose treats")}>
              {petsWithOffer.map((k) => <button key={k} type="button" aria-pressed={pet === k} onClick={() => setPet(k)}><i className={`pet-mono ${k}`} aria-hidden="true" />{k === "dog" ? t("offers.dogs", "Dogs") : t("offers.cats", "Cats")}</button>)}
            </nav>}
          </div>
          <div className="of-count sq" data-reveal aria-live="polite">
            <span className="of-dots" aria-hidden="true">{[0, 1, 2].map((i) => <i key={i} className={i < inBag % 3 ? "on" : ""} />)}</span>
            <p>{free ? <><b>{(free === 1 ? t("offers.free-treat", "{n} free treat in your bag.") : t("offers.free-treats", "{n} free treats in your bag.")).replace("{n}", String(free))}</b> {inBag % 3 ? t("offers.add-n-more-another", "Add {n} more for another.").replace("{n}", String(need)) : t("offers.add-3-more-another", "Add 3 more for another.")}</>
              : <><b>{inBag ? t("offers.n-of-3-in-bag", "{n} of 3 treats in your bag.").replace("{n}", String(inBag)) : t("offers.add-3-treats", "Add 3 treats to your bag.")}</b> {inBag ? t("offers.n-more-one-free", "{n} more and one is free.").replace("{n}", String(need)) : t("offers.third-on-us", "The third one is on us.")}</>}</p>
          </div>
          {shelf.length ? <div className="grid-cards ps-grid">{shelf.slice(0, 10).map((p) => <ProductCard key={p.id} p={p} />)}</div>
            : <div className="ps-empty sq"><p>{t("offers.no-treats-in-this-offer-right", "No treats in this offer right now.")}</p></div>}
          {shelf.length > 10 ? <div className="ps-more"><a href={`/products?tags=${encodeURIComponent(BUY_2_GET_1_TAG)}&pet=${pet}s`} className="btn ghost">{t("offers.see-all-treats", "See all {n} treats").replace("{n}", String(shelf.length))} <Icon name="arrow" /></a></div> : null}
        </section></>}

        {page?.offerCampaigns.filter(c => c.slug !== 'buy-2-get-1').map(campaign => {
          const picks = live.filter(card => {
            const product = products.find(p => p.handle === card.id);
            if (campaign.productTag) return product?.tags?.some(t => t.value === campaign.productTag);
            if (campaign.productHandles.length) return campaign.productHandles.includes(card.id);
            return card.t.toLowerCase().includes((campaign.productSearchQuery || campaign.name).toLowerCase());
          }).slice(0, 10);
          if (!picks.length) return null;
          return <section className="ps-sec" id={campaign.slug} key={campaign.slug}>
            <div className="ps-head"><div><h2>{campaign.name}</h2><p className="ps-line">{campaign.discountLabel}</p></div><a className="link" href={campaign.viewAllHref || '/products?q=' + encodeURIComponent(campaign.productSearchQuery || campaign.name)}>{t("offers.view-all", "View all")} <Icon name="arrow" /></a></div>
            <Rail>{picks.map(p => <ProductCard key={p.id} p={p} />)}</Rail>
          </section>;
        })}

        <section className="ps-sec" id="codes" aria-labelledby="h-codes">
          <div className="of-codes sq" data-reveal>
            <div>
              <h2 id="h-codes">{text.codes}</h2>
              <p>{text.codesIntro}</p>
            </div>
            <div className="of-code-list" aria-live="polite">
              {coupons === null ? <p>{t("offers.loading-current-codes", "Loading current codes...")}</p> : coupons.length === 0 ? <p>{t("offers.no-coupon-codes-are-running-right", "No coupon codes are running right now. Check back soon.")}</p> : coupons.map(coupon => (
                <div className="of-code sq" key={coupon.code}>
                  <span className="tk-pct" aria-hidden="true">{coupon.title.match(/\d+%/)?.[0] || <Icon name="percent" />}</span>
                  <div className="tk-body"><b>{coupon.title}</b><small>{coupon.description}</small>
                    {coupon.min_subtotal > 0 && <small>{t("offers.on-orders-from", "On orders from {amount}.").replace("{amount}", inr(coupon.min_subtotal))}</small>}
                    {coupon.min_items > 0 && <small>{t("offers.requires-items", "Requires {n} eligible items.").replace("{n}", String(coupon.min_items))}</small>}
                  </div>
                  <button type="button" className={"tk-code" + (copied === coupon.code ? " done" : "")} aria-label={t("offers.copy-code", "Copy code {code}").replace("{code}", coupon.code)} onClick={() => void copy(coupon.code)}>
                    <code translate="no">{coupon.code}</code><span><Icon name={copied === coupon.code ? "check" : "copy"} />{copied === coupon.code ? t("offers.copied", "Copied") : t("offers.copy", "Copy")}</span>
                  </button>
                </div>
              ))}
            </div>
            <ol className="of-steps">
              <li><b>1</b>{t("offers.copy-the-code", "Copy the code")}</li>
              <li><b>2</b>{t("offers.fill-your-bag", "Fill your bag")}</li>
              <li><b>3</b>{t("offers.paste-it-at-checkout", "Paste it at checkout")}</li>
            </ol>
          </div>
        </section>

        {marked.length > 0 && <section className="ps-sec" id="flash" aria-labelledby="h-flash">
          <div className="ps-head" data-reveal>
            <div><h2 id="h-flash">{text.flash}</h2>{marked.length ? <p className="ps-line">{t("offers.flash-line", "Up to {pct}% below the printed price, biggest savings first.").replace("{pct}", String(best))}</p> : null}</div>
          </div>
          <Rail>{marked.map((p) => <ProductCard key={p.id} p={p} />)}</Rail>
        </section>}


        <a className="ps-other sq" href="/dog" data-reveal>
          <span><small>{t("offers.done-saving", "Done saving?")}</small><b>{t("offers.browse-pet-store", "Browse the pet store")}</b><span className="link">{t("offers.everything-else-aisle-by-aisle", "Everything else, aisle by aisle")} <Icon name="arrow" /></span></span>
          <img src={me.species === "cat" ? img("offers.img-cat-wave", "/profile-design/pets/cat-wave.webp") : img("offers.img-dog-wave", "/profile-design/pets/dog-wave.webp")} width={me.species === "cat" ? 735 : 804} height={me.species === "cat" ? 1199 : 1211} alt="" loading="lazy" />
        </a>
      </div>
    </div>
  );
}
