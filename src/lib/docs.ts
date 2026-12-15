// Every page the footer and the guide cards point at: the KUDLZ info pages, the legal pages and the full
// KUDLZ Care guides. Facts come only from what the site already says (delivery, returns, contacts, the
// operator) so nothing here promises more than KUDLZ does. Rendered by components/DocPage.tsx.

// Article images: realistic photos (Figma AI, Kudl Brand Kit file), one per slot, chosen for its text. phoneShop, vet and sleep are still the painted ones.
export const PHOTO = {
  home: ["/profile-design/guides/home.webp", "A woman relaxing on the sofa with her beagle resting on her lap"],
  streetWalk: ["/profile-design/guides/walk.webp", "A woman walking her dog on a lead down a leafy street at golden hour"],
  goodies: ["/profile-design/guides/delivery.webp", "A beagle sniffing a delivery box that just arrived at the door"],
  pupAdult: ["/profile-design/guides/pupAdult.webp", "A puppy, an adult Indie and a senior dog sitting in a row"],
  indie: ["/profile-design/guides/indie.webp", "A lean Indian Indie dog standing tall"],
  aisle: ["/profile-design/guides/aisle.webp", "A dalmatian looking up at shelves of pet food in a store"],
  happyBowl: ["/profile-design/guides/happyBowl.webp", "A happy dog sitting beside a full steel bowl of kibble"],
  catBowl: ["/profile-design/guides/catBowl.webp", "A grey tabby cat eating from its bowl"],
  kittenPlay: ["/profile-design/guides/kittenPlay.webp", "A grey tabby leaping at a feather toy"],
  feeding: ["/profile-design/guides/feeding.webp", "A spotted dog waiting while kibble is poured into its bowl"],
  kibbleBowl: ["/profile-design/guides/kibbleBowl.webp", "A bowl of dry kibble topped with a spoon of wet food"],
  petShop: ["/profile-design/guides/petShop.webp", "A beagle sniffing a sealed paper bag of pet food on a shop counter"],
  kibbleClose: ["/profile-design/guides/kibbleClose.webp", "Even, same-size pieces of dry kibble"],
  phoneShop: ["/profile-design/guides/phoneShop.webp", "A man ordering pet food on his phone with his hound beside him"],
  parkWalk: ["/profile-design/guides/walk.webp", "A woman walking her dog on a lead down a leafy street at golden hour"],
  vetPaw: ["/profile-design/guides/vet.webp", "A vet listening to a calm hound with a stethoscope"],
  blanket: ["/profile-design/guides/sleep.webp", "A hound curled up asleep in its bed"],
} as const satisfies Record<string, readonly [string, string] | readonly [string, string, string]>;
export type Art = keyof typeof PHOTO;
export type Block =
  | { h: string }
  | { p: string }
  | { ul: string[] }
  | { ol: string[] }
  | { tip: string }
  | { warn: string }
  | { fig: Art; cap: string }
  | { shop: { pet: "dog" | "cat"; need: "food" | "treats" | "grooming"; cap: string } }
  | { contact: true }
  | { action: "clear-data" | "track" };

export type Doc = {
  slug: string;
  kind: "info" | "legal" | "guide";
  title: string;
  kicker: string;
  intro: string;
  updated?: string;
  hero?: Art;
  tag?: string;
  min?: number;
  pet?: "dog" | "cat";
  blocks: Block[];
};

const OP = "BNK NANOTECH (GSTIN 27ABEFB4077F1ZI)";
const UPDATED = "23 October 2026";

// ---------------------------------------------------------------- info pages
export const INFO: Doc[] = [
  {
    slug: "about", kind: "info", title: "A little about KUDLZ", kicker: "About us", hero: "home",
    intro: "KUDLZ is dog and cat care from the Charwaha family. All Heart. All Paws. All Yours.",
    blocks: [
      { h: "What we do" },
      { p: "We bring food, treats, grooming and everyday care for dogs and cats to your door, anywhere in India. Every pack we sell is sealed and genuine, and every order is packed with the same care you give your pet at home." },
      { p: "We also run KUDLZ Care: verified vets, walkers and groomers you can book from the same place you buy food. Vet consultations start at ₹499 and dog walking at ₹299." },
      { fig: "streetWalk", cap: "The evening walk, the bit of the day every dog waits for." },
      { h: "Part of the Charwaha family" },
      { p: "KUDLZ is one of the animal care brands of Charwaha. Charwaha looks after fish farmers, poultry farmers and dairy farmers, runs community welfare work for strays and shelters, and shares vet knowledge across all of it. KUDLZ is the part that looks after the dogs and cats." },
      { h: "Who is behind KUDLZ" },
      { p: "KUDLZ is built by the Charwaha team, guided by vets. You can read how Charwaha started, and the people behind it, on the Charwaha website: charwaha.com/our-story." },
      { h: "KUDLZ Karma" },
      { p: "For everyone who feeds, fosters, rescues or adopts the street and community animals around them. Karma members get community prices on food, so every bowl you fill for a stray costs a little less." },
      { tip: "Questions or a partnership idea? Write to support@kudlz.pet." },
    ],
  },
  {
    slug: "contact", kind: "info", title: "Say hello", kicker: "Customer care",
    intro: "A real person replies within a working day. Pick whatever is easiest for you.",
    blocks: [
      { contact: true },
      { h: "Before you write" },
      { ul: ["Keep your order number handy. It is in your order SMS and email.", "For a damaged, wrong or expired item, add a photo. Report it within 24 hours of delivery.", "We will never ask for your OTP, password or card number. If someone does, it is not us."] },
      { h: "Registered operator" },
      { p: `KUDLZ is operated by ${OP}.` },
    ],
  },
  {
    slug: "shipping", kind: "info", title: "Shipping", kicker: "Customer care", hero: "goodies",
    intro: "Where we deliver, how long it takes and what it costs.",
    blocks: [
      { h: "Delivery time" },
      { p: "Orders arrive in 5 to 7 days after they ship. We send you a WhatsApp and SMS with the tracking link the moment your parcel leaves us." },
      { h: "Delivery charges" },
      { p: "Delivery is free on orders above ₹699. Below that, a small delivery fee is shown in your bag before you pay." },
      { h: "Where we deliver" },
      { p: "We deliver across India. Enter your pincode at the top of the site to see if we reach you and the expected date." },
      { h: "Packing" },
      { ul: ["Every pack is sealed by the brand and checked before dispatch.", "Wet food and jars travel in padded boxes.", "Expiry dates are checked at packing, so food reaches you with plenty of life left."] },
      { tip: "Same food every month? Subscribe & save up to 10%, and it ships on its own." },
    ],
  },
  {
    slug: "returns", kind: "info", title: "Returns & exchange", kicker: "Customer care",
    intro: "Damaged, wrong or expired? Let's put it right.",
    blocks: [
      { h: "What you can return" },
      { ul: ["Items that arrive damaged.", "The wrong item.", "Expired items.", "The item must be unopened, apart from the damage itself."] },
      { h: "How to report it" },
      { ol: ["Within 24 hours of delivery, write to support@kudlz.pet or WhatsApp +91-8010038309.", "Share your order number and a clear photo of the item and the packaging.", "We reply within a working day and arrange a pickup if needed."] },
      { h: "What you get back" },
      { p: "An exchange for the same item, or Kudlz Wallet credit you can use on your next order. Returns are not refunded as cash." },
      { warn: "Opened food can't be returned unless it arrived damaged or expired. Every pack stays sealed." },
    ],
  },
  {
    slug: "track-order", kind: "info", title: "Track your order", kicker: "Customer care",
    intro: "We'll send your tracking link by WhatsApp and SMS as soon as your parcel ships.",
    blocks: [
      { action: "track" },
      { h: "Where is my order?" },
      { p: "Orders ship and then reach you in 5 to 7 days. If it has been longer, or the tracking has not moved for two days, tell us and we will chase the courier for you." },
    ],
  },
];

// ---------------------------------------------------------------- legal pages
export const LEGAL: Doc[] = [
  {
    slug: "privacy", kind: "legal", title: "Privacy Policy", kicker: "Legal", updated: UPDATED,
    intro: "What we collect, why we need it and the choices you have, in plain English.",
    blocks: [
      { h: "Who we are" },
      { p: `This website, KUDLZ, is operated by ${OP}. In this policy, "we" means KUDLZ and its operator. We handle your personal data under India's Digital Personal Data Protection Act, 2023 and the Information Technology Act, 2000.` },
      { h: "What we collect" },
      { ul: ["Details you give us: your name, mobile number, email, delivery address and your pet's name, type, breed, age and weight.", "Order details: what you bought, when, and how you paid. We do not store your full card number; payments are handled by our payment partners.", "Messages you send us by email, phone or WhatsApp.", "Basic technical data: device and browser type, and pages visited, used to keep the site working and secure."] },
      { h: "Why we use it" },
      { ul: ["To take, pack, deliver and support your orders.", "To show you food and care that fits your pet.", "To send order updates, and reminders you ask for (vaccines, deworming, food running out).", "To prevent fraud and keep the site safe.", "To meet our legal duties, such as keeping tax invoices."] },
      { h: "Who we share it with" },
      { p: "Only with the people who help us do the job: couriers (your name, phone and address, to deliver), payment partners (to process payment), and vets, walkers or groomers you book through KUDLZ Care (only what they need for your booking). We do not sell your personal data." },
      { h: "Stored on your device" },
      { p: "The site keeps your bag, wishlist, saved pets and a few display choices in your own browser, so they are still there when you come back. You can see and clear these on the Cookie Settings page." },
      { h: "How long we keep it" },
      { p: "Order and invoice records are kept as long as tax law requires. Other data is kept while your account is active, and deleted or anonymised when it is no longer needed." },
      { h: "Your rights" },
      { ul: ["Ask what personal data we hold about you.", "Ask us to correct or update it.", "Ask us to delete it, where we are not required by law to keep it.", "Withdraw consent for reminders or marketing at any time.", "Raise a grievance (see Grievance Redressal)."] },
      { p: "Write to support@kudlz.pet for any of these. We reply within a working day and act within the time the law sets." },
      { h: "Children" },
      { p: "KUDLZ is meant for adults. We do not knowingly collect data from anyone under 18." },
      { h: "Changes" },
      { p: "If we change this policy we will update the date at the top, and tell you by email or on the site if the change is significant." },
    ],
  },
  {
    slug: "terms", kind: "legal", title: "Terms & Conditions", kicker: "Legal", updated: UPDATED,
    intro: "The rules for using KUDLZ and buying from us, in plain words.",
    blocks: [
      { h: "About these terms" },
      { p: `These terms apply when you use this website or buy from KUDLZ, operated by ${OP}. By placing an order you agree to them.` },
      { h: "Your account" },
      { p: "Keep your login details to yourself. You are responsible for orders placed from your account. Tell us straight away if you think someone else is using it." },
      { h: "Products and prices" },
      { ul: ["Prices are in Indian rupees and include GST unless shown otherwise.", "We try hard to show every product, pack size and price correctly. If we make a mistake, we will tell you before dispatch and you can cancel for a full refund.", "Product photos are for guidance; packaging can change with the brand."] },
      { h: "Orders" },
      { p: "Your order is confirmed once payment goes through, or once we confirm a cash on delivery order. We may cancel an order if an item is out of stock, the address cannot be served, or we suspect fraud. If you have already paid, you get a full refund." },
      { h: "Delivery" },
      { p: "Delivery times and charges are on the Shipping page. Delivery dates are estimates; we will keep you updated if a parcel is delayed." },
      { h: "Returns" },
      { p: "Our Returns & Exchange page explains what can be returned and how. Nothing in these terms takes away your rights under the Consumer Protection Act, 2019." },
      { h: "KUDLZ Care services" },
      { p: "Vets, walkers and groomers booked through KUDLZ are independent professionals. Advice given in a consultation is theirs. In an emergency, go to the nearest vet clinic straight away." },
      { h: "Using the site" },
      { p: "Please do not misuse the site: no scraping, no attempts to break in, and no fake orders or reviews. The KUDLZ name, logo, illustrations and content belong to us and may not be copied without permission." },
      { h: "Liability" },
      { p: "We are responsible for the products and services we sell you, as the law requires. We are not responsible for losses we could not reasonably foresee, or for delays caused by events outside our control." },
      { h: "Law and disputes" },
      { p: "These terms are governed by the laws of India. Please raise any problem with us first (see Grievance Redressal); most things are sorted in a message or two." },
    ],
  },
  {
    slug: "cookies", kind: "legal", title: "Cookie Settings", kicker: "Legal", updated: UPDATED,
    intro: "What KUDLZ keeps in your browser, and a button to clear it.",
    blocks: [
      { h: "What we store" },
      { ul: ["Your bag, so it is still there when you come back.", "Your wishlist (the hearts you tap).", "Your saved pets and the pet you are shopping for.", "Small display choices: whether you have seen the opening animation, and the \"see it like a pet\" view."] },
      { p: "These stay on your device only. They are not used for advertising and are not shared with anyone." },
      { h: "Third parties" },
      { p: "Icons and fonts load from Google Fonts, and product photos load from our media server. These requests share your IP address with those servers, as any website visit does." },
      { h: "Clear what we stored" },
      { action: "clear-data" },
    ],
  },
  {
    slug: "disclaimer", kind: "legal", title: "Disclaimer", kicker: "Legal", updated: UPDATED,
    intro: "Our guides help you make good choices. They do not replace your vet.",
    blocks: [
      { h: "Not veterinary advice" },
      { p: "The guides, answers and tips on KUDLZ are general information for pet parents. Every pet is different. For anything about your pet's health, diet changes for a medical condition, or medicines, please talk to a vet." },
      { warn: "Trouble breathing, collapse, seizure, heavy bleeding or poisoning? Go to a vet clinic now." },
      { h: "Product information" },
      { p: "Product details, ingredients and feeding guides come from the brands. We check them, but packaging is the final word. Always read the label before feeding." },
      { h: "Illustrations" },
      { p: "The drawings on KUDLZ are illustrations, not photos of products or real pets." },
      { h: "Links" },
      { p: "Some links go to other sites, such as Charwaha. We are not responsible for their content." },
    ],
  },
  {
    slug: "grievance", kind: "legal", title: "Grievance Redressal", kicker: "Legal", updated: UPDATED,
    intro: "If something has gone wrong and normal support has not fixed it, this is how to escalate.",
    blocks: [
      { h: "Start here" },
      { p: "Most problems are fixed fastest by our support team: support@kudlz.pet, +91-9036971277 or WhatsApp +91-8010038309." },
      { h: "Grievance Officer" },
      { p: `Grievance Officer, KUDLZ (${OP}). Email support@kudlz.pet with the subject "Grievance", or call +91-9036971277.` },
      { h: "What to include" },
      { ul: ["Your name and mobile number.", "Your order number, if it is about an order.", "What happened, and what you would like us to do.", "Photos or screenshots, if you have them."] },
      { h: "What happens next" },
      { ol: ["We acknowledge your grievance within 48 hours.", "We look into it and keep you updated.", "We resolve it within one month of receiving it, as the Consumer Protection (E-Commerce) Rules, 2020 require."] },
      { p: "If you are not happy with the outcome, you can approach the National Consumer Helpline (1915) or your consumer commission." },
    ],
  },
];

// ---------------------------------------------------------------- guides
export const GUIDE_DOCS: Doc[] = [
  {
    slug: "choose-dog-food-age-breed-size", kind: "guide", pet: "dog", tag: "Dog Nutrition", min: 12, hero: "pupAdult",
    title: "How to Choose the Right Dog Food Based on Your Dog's Age, Breed & Size",
    kicker: "Dog Nutrition", intro: "A puppy, a Labrador and a senior Indie all need different bowls. Here is how to match food to your dog, step by step.",
    blocks: [
      { p: "Walk down any pet food aisle and every pack promises the same thing: a healthy, happy dog. The truth is simpler. The right food depends on three things about your dog: how old they are, how big they will get, and how they live. Get those three right and most of the choice makes itself." },
      { h: "1. Start with age" },
      { p: "Dogs need different food as they move through life. Packs usually say which stage they are made for: puppy (or junior), adult, or senior." },
      { ul: ["Puppies grow fast and need more calories, more protein and the right balance of calcium and phosphorus for bones. Most small and medium breeds eat puppy food until about 12 months. Large and giant breeds grow for longer and usually stay on puppy food until 15 to 24 months.", "Adults need food that keeps them at a healthy weight. This is the longest stage of life, and the easiest to get wrong by overfeeding.", "Seniors (often from about 7 years, earlier for giant breeds) move less and can gain weight easily. Senior foods are usually a little lower in calories and may add joint support."] },
      { tip: "Not sure of your dog's life stage? Ask your vet at the next check-up, especially for Indies." },
      { h: "2. Then size and breed" },
      { p: "A Pomeranian and a German Shepherd do not eat the same way. Size changes how much energy a dog burns for its weight, and even the kibble that is comfortable to chew." },
      { ul: ["Small breeds burn energy fast for their size. They do well on energy-dense food in small kibble, fed in two or three meals.", "Medium breeds and most Indies do well on a good all-round adult food.", "Large and giant breed puppies need food made for them. Growing too fast stresses their joints, so large-breed puppy food controls calories and calcium.", "Large adults benefit from food that supports joints and keeps weight in check, since extra kilos are hard on hips and elbows."] },
      { fig: "indie", cap: "Indies are hardy, active dogs. Most do well on a good adult food, fed by their body shape rather than the pack's chart." },
      { h: "3. Look at how your dog lives" },
      { p: "Two dogs of the same age and breed can need very different amounts. A working farm dog or a dog that runs every morning needs more energy than an apartment dog who sleeps through the afternoon." },
      { ul: ["Very active dogs: higher protein and fat, or simply a bigger portion.", "Couch dogs: a lighter food, or a smaller portion, and fewer treats.", "Neutered and spayed dogs often need around 10 to 20 percent fewer calories."] },
      { h: "4. Read the label like a pro" },
      { p: "You do not need a nutrition degree. Check four things on the back of the pack." },
      { ol: ["A named protein near the top of the ingredient list, such as chicken, lamb or fish.", "A statement that the food is complete and balanced for your dog's life stage. Without it, the food is a treat or a topper, not a meal.", "A feeding guide by weight. Use it as a starting point, not a rule.", "The manufacturing and expiry dates, the MRP and the maker's or importer's details."] },
      { h: "Dry or wet?" },
      { p: "Both can be complete and balanced. Dry food is easy to store, good value and helps you measure portions. Wet food is tasty, very filling for the calories and adds water, which helps in Indian summers and for dogs that do not drink much. Many parents mix the two: dry as the base, a spoon of wet on top." },
      { shop: { pet: "dog", need: "food", cap: "Complete foods on the KUDLZ shelf, for every stage." } },
      { h: "How much to feed" },
      { p: "Start with the pack's guide for your dog's weight, then watch the dog, not the chart. Run your hands along their side: you should feel the ribs easily under a thin layer, and see a waist from above. If you cannot, cut the portion by about 10 percent. If the ribs stick out, add a little." },
      { tip: "Treats count: keep them under 10% of the day's food, and trim meals on treat-heavy days." },
      { h: "Switching foods without an upset tummy" },
      { p: "Change food slowly over about a week, so the gut can adjust." },
      { ol: ["Days 1 and 2: three parts old food, one part new.", "Days 3 and 4: half and half.", "Days 5 and 6: one part old, three parts new.", "Day 7: all new."] },
      { p: "Loose stools for a day are common. If your dog vomits, stops eating, or has diarrhoea for more than a day or two, slow down and call your vet." },
      { h: "When to ask your vet first" },
      { p: "Talk to a vet before choosing food if your dog has a skin problem, a sensitive stomach, kidney or liver trouble, diabetes, or is pregnant or nursing. These dogs often need a specific diet, and the right one makes a real difference." },
    ],
  },
  {
    slug: "pet-food-buying-guide-india", kind: "guide", tag: "Buying Guides", min: 9, hero: "aisle",
    title: "Pet Food Buying Guide: 15 Things Every Indian Pet Parent Should Know",
    kicker: "Buying Guides", intro: "Fifteen simple checks to help make your next pet-food shop safer and better value.",
    blocks: [
      { p: "You don't need a nutrition degree to shop wisely. Just know what to look for, and keep this checklist close for your next order." },
      { h: "On the label" },
      { ol: [
        "Complete and balanced. A main food must say it is complete for your pet's life stage. Everything else is a treat or a topper.",
        "A named protein first. Chicken, lamb, fish or egg near the top of the list is a good sign. Vague words like \"meat derivatives\" tell you less.",
        "Right for the species. Dog food is not cat food. Cats need taurine and more protein, and dog food does not give them enough.",
        "Right for the stage. Puppy and kitten food is richer than adult food; senior food is lighter.",
        "Dates. Check the manufacturing and expiry dates. For dry food, more than a few months of life left is ideal.",
        "The legal details. A packaged product in India must show MRP, net quantity, the maker's or importer's name and address, and a customer care contact.",
      ] },
      { h: "When you buy" },
      { ol: [
        "Buy from an authorized seller. Fakes and old stock are most common with very low prices and unknown sellers.",
        "Look at the seal. The pack should be sealed by the brand, with clean printing and no re-sticking.",
        "Price per kg, not per pack. Bigger packs are often cheaper per kg, but only buy what your pet finishes before the food goes stale.",
        "Check the return policy. A good seller replaces damaged, wrong or expired items.",
      ] },
      { fig: "happyBowl", cap: "The right food is one your pet enjoys, digests comfortably and thrives on, while keeping a healthy weight." },
      { h: "At home" },
      { ol: [
        "Store it right. Keep dry food in its own bag, inside an airtight box, away from heat and damp. Indian monsoons make kibble go soft and mouldy fast.",
        "Use wet food quickly. Once opened, cover and refrigerate it, and use it within a day or two.",
        "Change slowly. Switch to a new food over about a week to avoid an upset stomach.",
        "Measure meals. Use a cup or a kitchen scale. Eyeballing is the most common cause of weight gain.",
        "Watch your pet. A shiny coat, firm stools, good energy and a steady weight mean the food is working.",
      ] },
      { tip: "Same food every month? Subscribe and skip the Sunday-night empty-bag surprise." },
      { shop: { pet: "dog", need: "food", cap: "Sealed, genuine packs, checked for expiry before they ship." } },
      { h: "One last thing" },
      { p: "If your pet has a health condition, ask your vet which food to buy. A medical diet chosen by a vet beats any list." },
    ],
  },
  {
    slug: "best-cat-food-indoor-cats-india", kind: "guide", pet: "cat", tag: "Cat Nutrition", min: 5, hero: "catBowl",
    title: "Best Cat Food in India for Indoor Cats",
    kicker: "Cat Nutrition", intro: "Indoor cats may be safer at home, but they often move and drink less. Their food needs to account for both.",
    blocks: [
      { p: "Most cats in Indian cities live indoors, and that is good for them: no traffic, fewer fights and fewer infections. But an indoor life changes what a cat needs from the bowl." },
      { h: "Cats are meat eaters" },
      { p: "Cats are obligate carnivores. They need nutrients that come from animal protein, like taurine, which they cannot make enough of on their own. Always feed a complete cat food, never dog food or a home-cooked vegetarian diet." },
      { h: "What indoor cats need" },
      { ul: ["Fewer calories. An indoor cat burns less energy, so foods for indoor cats are usually a little lighter. Portion control matters more than the label.", "High protein. Protein keeps muscle on a cat that does not hunt or climb much.", "More water. Cats have a low thirst drive. Wet food is mostly water, which supports the kidneys and bladder, a common weak spot in cats.", "Fibre for hairballs. Indoor cats groom a lot. A little added fibre helps hair pass through."] },
      { fig: "kittenPlay", cap: "A healthy indoor cat: a visible waist, a smooth coat and plenty of interest in play." },
      { h: "Wet, dry or both?" },
      { p: "Many vets suggest a mix: wet food once or twice a day for water and taste, and a measured amount of dry food for convenience. If your cat eats only dry food, make water easy to find and fresh, with a few bowls around the home or a fountain." },
      { shop: { pet: "cat", need: "food", cap: "Wet and dry cat food on the KUDLZ shelf." } },
      { h: "Feeding tips" },
      { ul: ["Feed measured meals rather than leaving a full bowl out all day.", "Use a puzzle feeder or scatter a few kibbles to make dinner a hunt.", "Keep treats under about 10 percent of the day's food.", "Change foods slowly, over a week or more. Cats can be fussy and some refuse sudden changes."] },
      { warn: "Not eating for a day, or straining in the litter box with no urine? See a vet the same day." },
    ],
  },
  {
    slug: "best-dog-food-india", kind: "guide", pet: "dog", tag: "Dog Nutrition", min: 10, hero: "feeding",
    title: "Best Dog Food in India",
    kicker: "Dog Nutrition", intro: "There's no one-size-fits-all best dog food. There's the right food for your dog. Let's find it.",
    blocks: [
      { p: "Search for the best dog food in India and you'll find a hundred lists with a hundred winners. That's because the best bowl depends on who's eating it. A growing Labrador puppy, a slower senior Pug and a street-smart Indie all have different needs." },
      { h: "What every good dog food has" },
      { ul: ["It is complete and balanced for your dog's life stage.", "It names its main protein, such as chicken, lamb or fish.", "It comes from a brand that shows full maker or importer details, batch numbers and dates.", "Your dog eats it happily, keeps a healthy weight on it, and has firm stools and a shiny coat."] },
      { h: "The main types" },
      { p: "Dry food (kibble) is a go-to in many Indian homes. It's easy to store, good value and simple to measure." },
      { p: "Wet food (gravy and chunks in pouches or cans) is tasty and full of water, which helps in summer. It costs more per meal, so many parents use it as a topper." },
      { p: "Vegetarian dog food exists and some dogs do well on it, but dogs do best with animal protein. If your family prefers vegetarian food, choose a complete vegetarian formula and talk to your vet." },
      { fig: "kibbleBowl", cap: "Dry as the base, a spoon of wet on top: a simple mix most dogs love." },
      { h: "Matching food to your dog" },
      { ol: ["Puppy, adult or senior: pick the right stage.", "Small, medium or large: large-breed puppies especially need their own food.", "Active or relaxed: adjust the portion, not just the brand.", "Any health issues: ask your vet first."] },
      { shop: { pet: "dog", need: "food", cap: "Dog food on the KUDLZ shelf, sealed and in date." } },
      { h: "Treats and chews" },
      { p: "Treats are for training and love, not for filling up. Keep them under about 10 percent of the day's food. Dental chews can help with plaque, and soft treats are easy to break into small training rewards." },
      { shop: { pet: "dog", need: "treats", cap: "Treats and chews, for training and good behavior." } },
      { h: "Foods to never feed your dog" },
      { ul: ["Chocolate, grapes and raisins, onion and garlic, and anything with xylitol (a sweetener in some gums and sweets).", "Cooked bones, which can splinter.", "Very spicy, salty or oily leftovers."] },
      { tip: "Your dog is the real test: give a new food 4 to 6 weeks, watching coat, energy and stools." },
    ],
  },
  {
    slug: "genuine-pet-food-india", kind: "guide", tag: "Buying Guides", min: 11, hero: "petShop",
    title: "How to Identify Genuine & Authentic Pet Food in India",
    kicker: "Buying Guides", intro: "Counterfeit and expired pet food exists. A few quick checks can help keep the wrong stuff out of your pet's bowl.",
    blocks: [
      { p: "Popular pet food brands are sometimes copied, refilled or sold after expiry, especially online at prices that look too good to be true. The good news: most fakes give themselves away if you know where to look." },
      { h: "Check the seller" },
      { ul: ["Buy from the brand's own store or an authorized retailer.", "Be careful with prices far below everywhere else. Big discounts on a premium brand can mean old stock or fakes.", "A real seller gives you a proper GST invoice and a clear return policy."] },
      { h: "Check the pack" },
      { ol: ["The seal. It should be the brand's own factory seal, with no tears, glue marks or re-sticking.", "The print. Logos, colours and text should be sharp. Blurry print, spelling mistakes and off colours are warning signs.", "The details. Look for MRP, net weight, batch or lot number, manufacturing and expiry dates, and the maker's or importer's name and address. These are required on packaged goods in India.", "The dates. Dates should be printed cleanly, not stickered over. Make sure they make sense: the expiry should be well ahead.", "Codes. Many brands print a QR code or helpline. Use it to check the product if you are unsure."] },
      { fig: "kibbleClose", cap: "Buy sealed packs from the brand or an authorized seller: real kibble is even in size, shape and colour, with a fresh smell." },
      { h: "Check the food" },
      { ul: ["Smell: fresh, not sour, rancid or musty.", "Look: even size and colour, no dust, clumps or mould.", "Feel: dry kibble should be dry and crisp, not soft or oily."] },
      { warn: "Food smells off or looks mouldy? Stop feeding it. Vomiting or diarrhoea after? Call a vet." },
      { h: "How KUDLZ keeps it genuine" },
      { p: "Every pack we sell is sealed and genuine, sourced from the brands and their authorized distributors. We check expiry dates when we pack, and anything that reaches you damaged, wrong or expired can be returned within 24 hours." },
      { shop: { pet: "dog", need: "food", cap: "Sealed packs, checked before they ship." } },
    ],
  },
  {
    slug: "buy-pet-food-online-india", kind: "guide", tag: "Buying Guides", min: 11, hero: "phoneShop",
    title: "Where to Buy Pet Food Online in India: What to Look For Before Ordering",
    kicker: "Buying Guides", intro: "Online shopping can keep the bowl topped up without the heavy lifting. Here's how to find a seller you can trust.",
    blocks: [
      { p: "Ordering pet food online saves you heavy bags and last-minute runs to the shop. But not every online seller is equal. Before you order, check these things." },
      { h: "1. Genuine, in-date stock" },
      { p: "The seller should source from brands or authorized distributors and check expiry dates. Ask how much shelf life food usually has when it arrives." },
      { h: "2. Delivery you can plan around" },
      { p: "Know how long delivery takes to your pincode before you run low. A clear delivery estimate and a tracking link matter more than a promise of speed." },
      { h: "3. A fair return policy" },
      { p: "Damaged, wrong or expired items should be replaced or credited without a fight. Read the policy before your first order." },
      { fig: "parkWalk", cap: "Less time carrying bags home, more time on walks." },
      { h: "4. Safe payment" },
      { ul: ["Pay only on the seller's own checkout, with UPI, cards or wallets you trust.", "Cash on delivery is useful for a first order.", "Nobody genuine will ask for your OTP or card PIN over a call or chat."] },
      { h: "5. Real support" },
      { p: "Look for a phone number, an email and WhatsApp, and a promise of a reply time. Try asking a question before you buy and see how fast they answer." },
      { h: "6. Subscriptions" },
      { p: "If your pet eats the same food every month, a subscription saves money and means you never run out." },
      { h: "Shopping with KUDLZ" },
      { ul: ["Sealed, genuine packs, checked for expiry before dispatch.", "Delivery in 5 to 7 days after shipping, free above ₹699.", "Damaged, wrong or expired items replaced or credited if reported within 24 hours.", "UPI, cards and wallets.", "Support by email, phone and WhatsApp, with a reply within a working day."] },
      { shop: { pet: "cat", need: "food", cap: "From the KUDLZ shelf, delivered across India." } },
    ],
  },
  {
    slug: "common-dog-diseases-india", kind: "guide", pet: "dog", tag: "Health & Wellness", min: 7, hero: "vetPaw",
    title: "Common Dog Diseases in India: Symptoms, Causes & Treatment Guide",
    kicker: "Health & Wellness", intro: "The illnesses Indian vets see most, the signs to watch for, and how to prevent them.",
    blocks: [
      { warn: "This guide doesn't replace a vet. Collapse, seizures or bloody diarrhoea need urgent care." },
      { h: "Tick fever" },
      { p: "Ticks are everywhere in India and they spread infections such as ehrlichiosis and babesiosis, often called tick fever." },
      { ul: ["Signs: fever, tiredness, not eating, pale gums, bruising or nose bleeds, dark urine.", "Prevention: a vet-recommended tick preventive all year round, and checking ears, toes and neck after walks.", "Treatment: blood tests and medicine from your vet. Caught early, most dogs recover well."] },
      { h: "Parvovirus" },
      { p: "Parvo is a serious virus that mostly hits puppies and unvaccinated dogs. It spreads through infected stool and survives in the environment for a long time." },
      { ul: ["Signs: sudden vomiting, severe and often bloody diarrhoea, weakness, no appetite.", "Prevention: puppy vaccinations on schedule, and keeping puppies away from unknown dogs and public ground until fully vaccinated.", "Treatment: urgent hospital care. Do not wait."] },
      { h: "Canine distemper" },
      { ul: ["Signs: fever, discharge from the eyes and nose, cough, then sometimes twitching or fits.", "Prevention: vaccination.", "Treatment: supportive care from your vet; there is no cure for the virus itself, so prevention matters."] },
      { fig: "blanket", cap: "A dog who sleeps more than usual, or stops greeting you, is telling you something." },
      { h: "Rabies" },
      { p: "Rabies is fatal and can pass to people. Vaccination is essential for every dog, and boosters keep protection up." },
      { ul: ["If your dog is bitten by another animal, wash the wound with soap and running water for 15 minutes and see a vet the same day.", "If a person is bitten, they should wash the wound and see a doctor straight away."] },
      { h: "Leptospirosis" },
      { p: "Spread through water and soil contaminated by rat urine, so cases rise in the monsoon." },
      { ul: ["Signs: fever, vomiting, tiredness, yellow eyes or gums, changes in thirst and urine.", "Prevention: vaccination, and keeping dogs out of floodwater and puddles.", "Treatment: antibiotics and care from your vet."] },
      { h: "Skin problems" },
      { p: "Itching, hair loss, hot spots and fungal infections are very common in humid weather. Causes include fleas and ticks, mites (mange), allergies and food." },
      { ul: ["Keep your dog dry after baths and rain, especially between toes and in skin folds.", "Use a vet-approved flea and tick preventive.", "See a vet for red, broken, smelly or spreading skin."] },
      { h: "Heat stroke" },
      { ul: ["Signs: heavy panting, drooling, bright red gums, wobbling, collapse.", "Prevention: walk early and late, carry water, and never leave a dog in a parked car.", "First aid: move to shade, cool with room-temperature (not ice-cold) water, and go to a vet."] },
      { h: "Worms" },
      { p: "Roundworms, hookworms and tapeworms are common, especially in puppies. Regular deworming, on the schedule your vet sets, keeps them in check." },
      { h: "The prevention checklist" },
      { ul: ["Vaccines on schedule, with boosters.", "Year-round tick and flea prevention.", "Deworming as your vet advises.", "A yearly check-up, twice a year for seniors.", "Good food, fresh water and a healthy weight."] },
      { tip: "Set vaccine and deworming reminders in My Pet, and book a vet from ₹499 in KUDLZ Care." },
    ],
  },
];

// The guide cards on the home page carry these titles; link each card to its page.
// Guide pages live on KUDLZ Care (/kudlz-care/[slug]); a few slugs there differ from the ones above.
const CARE_SLUG: Record<string, string> = {
  "choose-dog-food-age-breed-size": "how-to-choose-right-dog-food-age-breed-size",
  "best-cat-food-indoor-cats-india": "best-cat-food-india-indoor-cats",
  "best-dog-food-india": "best-dog-food-in-india",
  "genuine-pet-food-india": "identify-genuine-authentic-pet-food-india",
  "buy-pet-food-online-india": "where-to-buy-pet-food-online-india",
};
export const careGuideHref = (slug: string) => `/kudlz-care/${CARE_SLUG[slug] ?? slug}`;
export const guideSlug = (title: string) => GUIDE_DOCS.find((g) => g.title === title)?.slug;
export const photoPos = (k: Art) => (PHOTO[k] as readonly string[])[2] ?? "50% 45%";
export const guidePhoto = (title: string) => { const h = GUIDE_DOCS.find((g) => g.title === title)?.hero; return h ? { src: PHOTO[h][0], pos: photoPos(h) } : undefined; };
export const ALL_DOCS = [...INFO, ...LEGAL];
export const docBySlug = (s: string) => ALL_DOCS.find((d) => d.slug === s);
export const guideBySlug = (s: string) => GUIDE_DOCS.find((d) => d.slug === s);
