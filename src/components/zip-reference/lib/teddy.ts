// Teddy: the KUDLZ helper. It runs in the browser with no AI service behind it (no cost per chat): it answers from
// the site's own FAQs, finds products in the catalogue, points to tracking, returns and vets, and hands anything it
// cannot answer to a human on WhatsApp. Open it from anywhere with openTeddy().
import { PRODUCTS, type P } from "./products";
import { FAQS, FOOTER, OFFERS, SERVICES, type PetKey } from "./content";
import { short } from "./catalog";

export const openTeddy = (q?: string) => dispatchEvent(new CustomEvent("kz:teddy", { detail: q }));

export type Reply = { text: string; links?: { label: string; href: string }[]; products?: P[]; chips?: string[] };

const STOP = new Set("a an the i me my we our you your is are was do does did can could should would will to of for in on at it its and or with how what when where why which who much many any some this that there be have has get got please hi hello hey dog dogs cat cats pet pets".split(" "));
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9₹ ]/g, " ").split(/\s+/).filter((w) => w && !STOP.has(w));
const stem = (w: string) => w.replace(/(ies)$/, "y").replace(/(es|s)$/, "");
const wa = `https://wa.me/${FOOTER.contact.whatsapp.replace(/\D/g, "")}`;

export const START: string[] = ["Food for my puppy", "Where is my order?", "Treats on offer", "Talk to a vet"];

export function greet(pet: PetKey, name: string): Reply {
  const who = name.trim() || (pet === "dog" ? "your dog" : "your cat");
  return { text: `Hi, I'm Teddy. I can find food and treats for ${who}, track an order, or help with returns and vet visits. What do you need?`, chips: START };
}

export function answer(input: string, pet: PetKey): Reply {
  const q = input.toLowerCase();
  const asked: PetKey = /\b(cat|cats|kitten|kittens)\b/.test(q) ? "cat" : /\b(dog|dogs|puppy|puppies|pup)\b/.test(q) ? "dog" : pet;

  // urgent health first
  if (/(breath|collaps|seizure|fit\b|poison|ate something|bleed|blood|vomit|diarrh|not eating|won'?t eat|emergency|urgent)/.test(q))
    return { text: "That can be serious. If it is sudden or severe (trouble breathing, collapse, seizures, poisoning, bleeding, repeated vomiting or bloody diarrhoea), go to the nearest vet clinic now. For anything less urgent, a KUDLZ vet can talk to you from ₹499.", links: [{ label: "Book a vet consult", href: "/#lunch" }, { label: "Common dog illnesses", href: "/zip-reference/guides/common-dog-diseases-india" }] };
  if (/\b(hi|hello|hey|namaste|yo)\b/.test(q) && q.length < 18) return { text: "Hello! What can I help you find today?", chips: START };
  if (/(track|where.*order|order status|shipped|when.*arrive|delivery status)/.test(q))
    return { text: "You can track any order with your order number and phone. Orders reach you in 5 to 7 days after they ship.", links: [{ label: "Track my order", href: "/track-order" }] };
  if (/(return|refund|exchange|damaged|broken|wrong item|expired)/.test(q))
    return { text: "If something arrives damaged, wrong or expired, tell us within 24 hours with your order number and a photo. We exchange it or credit your Kudlz Wallet. Opened food can't be returned unless it arrived damaged or expired.", links: [{ label: "Returns & exchange", href: "/returns" }] };
  if (/(offer|coupon|code|discount|deal|sale|cheap)/.test(q))
    return { text: "Here's what's on right now:\n" + OFFERS.map((o) => `• ${o.title}${o.code ? ` (code ${o.code})` : ""}`).join("\n"), links: [{ label: "See all offers", href: "/#offers" }] };
  if (/(vet|doctor|consult|groom|walker|walking|train|sitting|boarding|service)/.test(q)) {
    const s = SERVICES.filter((x) => x.name.toLowerCase().split(" ").some((w) => w.length > 3 && q.includes(w.slice(0, 5))));
    const list = (s.length ? s : SERVICES.slice(0, 3)).map((x) => `• ${x.name}: from ₹${x.price}, ${x.time}`).join("\n");
    return { text: `Kudlz & Care services:\n${list}`, links: [{ label: "Book a service", href: "/kudlz-care" }] };
  }
  if (/(human|person|agent|call|phone|whatsapp|email|contact|talk to (you|someone))/.test(q))
    return { text: `A person replies within a working day. WhatsApp ${FOOTER.contact.whatsapp}, call ${FOOTER.contact.phone}, or email ${FOOTER.contact.email}.`, links: [{ label: "WhatsApp us", href: wa }, { label: "Contact page", href: "/contact" }] };
  if (/(otp|password|card number|scam)/.test(q))
    return { text: "We will never ask for your OTP, password or card number. If someone does, don't share it and tell us on WhatsApp.", links: [{ label: "WhatsApp us", href: wa }] };

  // products
  const ws = words(q).map(stem);
  const wantsProduct = /(food|treat|snack|chew|biscuit|stick|kibble|wet|dry|gravy|pouch|tin|shampoo|groom|wipe|tick|flea|toy|kurta|dress|shirt|wear|buy|show|need|recommend|best|puppy|kitten|senior)/.test(q);
  if (wantsProduct && ws.length) {
    const score = (p: P) => {
      const hay = (p.t + " " + p.c.join(" ") + " " + p.b).toLowerCase();
      let s = 0;
      for (const w of ws) if (w.length > 2 && hay.includes(w)) s += 2;
      if (/puppy|kitten/.test(q) && /puppy|kitten|starter/i.test(hay)) s += 3;
      if (/treat|snack|chew|stick|biscuit/.test(q) && /treat/i.test(p.c.join(" "))) s += 3;
      if (/food|kibble|meal|wet|dry/.test(q) && /food/i.test(p.c.join(" "))) s += 2;
      return s;
    };
    const found = PRODUCTS.filter((p) => p.pet.includes(asked)).map((p) => [p, score(p)] as const).filter(([, s]) => s >= 2).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([p]) => p);
    if (found.length) return { text: `Here are a few picks for your ${asked}:`, products: found, links: [{ label: "Browse all products", href: "/#shop" }], chips: ["Any offers?", "Talk to a vet"] };
  }

  // FAQs
  let best: (typeof FAQS)[number] | null = null, bs = 0;
  for (const f of FAQS) {
    if (f.pet && f.pet !== asked) continue;
    const qh = words(f.q).map(stem), ah = words(f.a).map(stem);
    const s = ws.filter((w) => w.length > 2).reduce((n, w) => n + (qh.includes(w) ? 2 : ah.includes(w) ? 1 : 0), 0); // the question counts double
    if (s > bs) { bs = s; best = f; }
  }
  if (best && bs >= 2) return { text: best.a };

  return { text: "I'm not sure about that one yet. A person from our team can help you on WhatsApp, usually within a working day.", links: [{ label: "WhatsApp us", href: wa }], chips: START };
}

