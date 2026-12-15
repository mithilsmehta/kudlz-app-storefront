// Everything the real KUDLZ store tells people (dev.kudlz.pet), arranged for the story site.
// Nav and mega menu.
export type PetKey = "dog" | "cat";

type Column = { title: string; items: string[]; match?: string[]; alias?: Record<string, string[]> };
type Mega = {
  eyebrow: string;
  title: string;
  img: string;
  columns: Column[];
  stages: { key: "young" | "adult" | "senior"; label: string; range: string }[];
  brands: string[];
  breeds: { name: string; img: string }[];
  season: { title: string; img: string };
  offer: string;
};

export const ANNOUNCE = {
  text: "KUDLZ is part of Charwaha, a family of animal care brands.",
  link: "Know more about Charwaha",
  href: "https://charwaha.com/our-story/",
};

// crop=faces,entropy: Unsplash keeps the face (or the busiest part) in frame instead of cutting round the center
const u = (id: string, w = 900, h = 900) => `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&crop=faces,entropy&auto=format&q=70`;

export const NAV: {
  tabs: { label: string; mega?: PetKey; href?: string; hot?: boolean }[];
  mega: Record<PetKey, Mega>;
} = {
  tabs: [
    { label: "Dogs", mega: "dog", href: "/dogs" },
    { label: "Cats", mega: "cat", href: "/cats" },
    { label: "Shop by Need", href: "/shop-by-need" },
    { label: "Shop by Brand", href: "/shop-by-brand" },
    { label: "KUDLZ Care", href: "/kudlz-care" },
    { label: "Offers", href: "#offers", hot: true },
    { label: "Order again", href: "#morning" },
    { label: "FAQs", href: "#care" },
  ],
  mega: {
    dog: {
      eyebrow: "The dog store",
      title: "Everything for dogs",
      img: "/profile-design/brand/dalmatian-orange.webp",
      columns: [
        { title: "Dog Food", items: ["Wet Food", "Dry Food", "Puppy Food"], alias: { "Puppy Food": ["Puppy & Starter"] } },
        {
          title: "Dog Treats & Chews",
          items: ["Training Treats", "Biscuits & Cookies", "Jerky Treats"],
          match: ["Dog Treats", "Jerky", "Chews"],
          alias: { "Jerky Treats": ["Jerky & Meaty"] },
        },
        { title: "Dogs Fashion", items: ["Kurtas", "Lehengas", "Bandanas", "T-Shirts", "Shirts", "Frocks", "Dungarees"], alias: { "T-Shirts": ["Tshirts"] } },
        { title: "Grooming & Hygiene", items: ["Shampoos & Conditioners", "Towels & Wipes", "Paw & Nail care", "Tick & Flea Solutions"] },
        { title: "Dog Treats", items: ["Sticks", "Biscuits", "Dehydrated Chews"], match: ["Sticks", "Biscuits", "Dehydrated"] },
      ],
      stages: [
        { key: "young", label: "Puppy", range: "0 – 12 months" },
        { key: "adult", label: "Adult", range: "1 – 7 years" },
        { key: "senior", label: "Senior", range: "7 years +" },
      ],
      brands: ["jerhigh", "gnawlers", "first-bark", "moe-puppy", "munchos", "orijen"],
      breeds: [
        { name: "Golden Retriever", img: "https://images.dog.ceo/breeds/retriever-golden/n02099601_2358.jpg" },
        { name: "Labrador", img: "https://images.dog.ceo/breeds/labrador/n02099712_7406.jpg" },
        { name: "German Shepherd", img: "https://images.dog.ceo/breeds/german-shepherd/n02106662_13178.jpg" },
        { name: "Beagle", img: "https://images.dog.ceo/breeds/beagle/homer.jpg" },
        { name: "Shih Tzu", img: "https://images.dog.ceo/breeds/shihtzu/n02086240_6032.jpg" },
        { name: "Rottweiler", img: "https://images.dog.ceo/breeds/rottweiler/n02106550_10222.jpg" },
        { name: "Boxer", img: "https://images.dog.ceo/breeds/boxer/n02108089_2796.jpg" },
        { name: "Indie / Desi", img: "https://images.dog.ceo/breeds/pariah-indian/the_indian_pariah_dog.jpg" },
      ],
      season: { title: "Dressed for the celebrations", img: "/profile-design/brand/puffy.webp" },
      offer: "FIRST2: 2% off your first order",
    },
    cat: {
      eyebrow: "The cat store",
      title: "Everything for cats",
      img: "/profile-design/brand/ginger.webp",
      columns: [
        { title: "Cat Food", items: ["Wet Food", "Kitten Food"], alias: { "Kitten Food": ["Kitten"] } },
        { title: "Cat Treats", items: ["Creamy Treats", "Jerky Treats"], alias: { "Creamy Treats": ["Creamy"] } },
        { title: "Cat Grooming", items: ["Shampoos & Conditioners", "Towels & Wipes", "Paw & Nail Care", "Anti tick & flea"] },
        { title: "Cats Fashion", items: ["T-Shirts", "Kurtas", "Dresses & Frocks"], alias: { "T-Shirts": ["Tshirts"], "Dresses & Frocks": ["Dresses"] } },
      ],
      stages: [
        { key: "young", label: "Kitten", range: "0 – 12 months" },
        { key: "adult", label: "Adult", range: "1 – 10 years" },
        { key: "senior", label: "Senior", range: "10 years +" },
      ],
      brands: ["bellotta", "first-meow"],
      breeds: [
        { name: "Persian", img: "https://cdn2.thecatapi.com/images/1hh.jpg" },
        { name: "Maine Coon", img: "https://cdn2.thecatapi.com/images/5n6.jpg" },
        { name: "British Shorthair", img: "https://cdn2.thecatapi.com/images/alg.jpg" },
        { name: "Bengal", img: "https://cdn2.thecatapi.com/images/RIRLq-8sp.jpg" },
      ],
      season: { title: "Festive kurtas for cats", img: "/profile-design/brand/bluecat.webp" },
      offer: "FIRST2: 2% off your first order",
    },
  },
};

export const FAQ_TOPICS = [
  { key: "all", label: "All" },
  { key: "pet", label: "Pet care" },
  { key: "orders", label: "Orders & returns" },
  { key: "help", label: "Help" },
];

// Short versions of the dev.kudlz.pet answers. Legal details (GSTIN, grievance address) live in the footer links.
export const FAQS: { q: string; a: string; topic: string; pet?: PetKey }[] = [
  { topic: "pet", q: "How do I choose the right food?", a: "Go by age, size and how active they are. Puppies need growth food, seniors a lighter one. Switch foods slowly, over about a week." },
  { topic: "pet", q: "How much should I feed?", a: "Start with the chart on the pack, then adjust. If you can feel the ribs but not see them, the portion is about right." },
  { topic: "pet", pet: "cat", q: "What should an indoor cat eat?", a: "A complete food with fewer calories. Wet food helps them drink more water." },
  { topic: "pet", pet: "dog", q: "When should my dog start a joint supplement?", a: "Big breeds from 1 to 2 years. Others from about 5, or when they start slowing down on walks." },
  { topic: "pet", q: "How often should my pet see a vet?", a: "Once a year for a healthy adult. More often for puppies, kittens and seniors." },
  { topic: "pet", q: "How do I know the food is genuine?", a: "Check the seal, batch number and best-before date. Everything we sell comes from authorized sellers." },
  { topic: "orders", q: "How long does delivery take?", a: "5 to 7 days after your order ships. Free on orders above ₹699." },
  { topic: "orders", q: "My order arrived damaged. What now?", a: "Tell us within 24 hours with your order number and a photo. We'll replace it or give you wallet credit." },
  { topic: "orders", q: "Can I return something?", a: "Yes, if it's damaged, wrong or expired and still unopened. Report it within 24 hours. You get an exchange or wallet credit, not cash." },
  { topic: "help", q: "How do I reach you?", a: "Email support@kudlz.pet, call +91-9036971277 or WhatsApp +91-8010038309. We reply within a working day." },
  { topic: "help", q: "Will you ever ask for my OTP?", a: "Never. Don't share passwords, OTPs or card numbers with anyone." },
];

export type Offer = { badge: string; title: string; note: string; code?: string; act?: "treats" | "reorder" | "delivery" };
export const OFFERS: Offer[] = [
  { badge: "2%", title: "2% off your first order", note: "Type the code at checkout. One use per customer.", code: "FIRST2" },
  { badge: "10%", title: "Subscribe and save up to 10%", note: "On the food you buy again and again.", act: "reorder" },
  { badge: "B2G1", title: "Buy 2, get 1 free", note: "On treats and chews. The cheapest one is free.", act: "treats" },
  { badge: "₹0", title: "Free delivery over ₹699", note: "Anywhere in India. Your bag shows how close you are.", act: "delivery" },
];

export const SERVICES = [
  { name: "Vet Consultation", price: 499, time: "30 min", note: "Talk to a qualified vet about health, diet or a worry you can't shake.", badge: "Popular" },
  { name: "Dog Walking", price: 299, time: "30–60 min", note: "Verified walkers, flexible slots and an update when the walk is done." },
  { name: "Pet Grooming", price: 599, time: "60–90 min", note: "Bath, coat and hygiene care from groomers used to nervous animals." },
  { name: "Dog Training", price: 799, time: "45–60 min", note: "Behavior and basic skills, with a plan built around your dog." },
  { name: "Pet Sitting", price: 699, time: "Flexible", note: "In-home care that keeps your pet's routine intact while you travel." },
  { name: "Pet Boarding", price: 899, time: "Per night", note: "Overnight stays with vetted hosts, and photo updates every day.", badge: "New" },
];

export const GUIDES = [
  { t: "How to Choose the Right Dog Food Based on Your Dog's Age, Breed & Size", tag: "Dog Nutrition", min: 12, pet: "dog" },
  { t: "Pet Food Buying Guide: 15 Things Every Indian Pet Parent Should Know", tag: "Buying Guides", min: 9 },
  { t: "Best Cat Food in India for Indoor Cats", tag: "Cat Nutrition", min: 5, pet: "cat" },
  { t: "Best Dog Food in India", tag: "Dog Nutrition", min: 10, pet: "dog" },
  { t: "How to Identify Genuine & Authentic Pet Food in India", tag: "Buying Guides", min: 11 },
  { t: "Where to Buy Pet Food Online in India: What to Look For Before Ordering", tag: "Buying Guides", min: 11 },
  { t: "Common Dog Diseases in India: Symptoms, Causes & Treatment Guide", tag: "Health & Wellness", min: 7, pet: "dog" },
];

export const ECO = {
  title: "The Charwaha Ecosystem",
  body: "One animal care family, guided by vets. KUDLZ looks after the dogs and cats.",
  href: "https://charwaha.com",
  // each tile opens its part of charwaha.com (checked live 23 Oct 2026; there is no welfare page yet, so Our Story)
  items: [
    { name: "KUDLZ", note: "Dogs and cats", you: true, href: "https://charwaha.com/product-category/dog/" },
    { name: "Charwaha Aquatics", note: "Fish and aquariums", href: "https://charwaha.com/product-category/aquaculture/" },
    { name: "Charwaha Poultry", note: "Poultry farmers", href: "https://charwaha.com/product-category/poultry/" },
    { name: "Charwaha Cattle", note: "Dairy farmers", href: "https://charwaha.com/product-category/cattle/" },
    { name: "Community Welfare", note: "Strays and shelters", href: "https://charwaha.com/our-story/" },
    { name: "Knowledge & Vets", note: "Vet advice for all of it", href: "https://charwaha.com/blog/" },
  ],
};

export const WALL = [
  u("1517849845537-4d257902454a", 520, 420),
  u("1514888286974-6c03e2ca1dba", 520, 420),
  u("1543466835-00a7907e9de1", 520, 420),
  u("1574158622682-e40e69881006", 520, 420),
  u("1560807707-8cc77767d783", 520, 420),
  u("1545249390-6bdfa286032f", 520, 420),
  u("1558788353-f76d92427f16", 520, 420),
  u("1592194996308-7b43878e84a6", 520, 420),
  u("1596492784531-6e6eb5ea9993", 520, 420),
  u("1623387641168-d9803ddd3f35", 520, 420),
  u("1605568427561-40dd23c2acea", 520, 420),
  u("1583337130417-3346a1be7dee", 520, 420),
];

export const FOOTER = {
  tagline: "Dog and cat care from the Charwaha family. All Heart. All Paws. All Yours.",
  contact: { email: "support@kudlz.pet", phone: "+91-9036971277", whatsapp: "+91-8010038309" },
  socials: [
    { label: "Instagram", icon: "ig", href: "https://www.instagram.com/kudlzofficial/" },
    { label: "YouTube", icon: "yt", href: "https://www.youtube.com/@kudlzofficial" },
    { label: "Facebook", icon: "fb", href: "https://www.facebook.com/profile.php?id=61594620931735" },
  ],
  cols: [
    { title: "Shop", links: [["Dogs", "/dog"], ["Cats", "/cat"], ["Shop by Need", "/shop-by-need"], ["Shop by Brand", "/shop-by-brand"], ["Offers", "/offers"], ["KUDLZ Care", "/kudlz-care"], ["All Categories", "/products"]] as [string, string][] },
    { title: "Customer care", links: [["Contact Us", "/contact"], ["Shipping", "/shipping-policy"], ["Return & Exchange", "/return-exchange"], ["Track Order", "/orders"], ["FAQ", "/faq"]] as [string, string][] },
    { title: "My account", links: [["My Account", "/profile"], ["My Pets", "/profile/pets"], ["My Orders", "/orders"], /* Hidden for now: ["Subscriptions", "/profile/subscriptions"], */ ["Wishlist", "/wishlist"], ["Rewards", "/profile/points"], ["Addresses", "/addresses"]] as [string, string][] },
    { title: "About KUDLZ", links: [["About Us", "/about-us"], ["Our Founders", "/our-founders"], ["Blog", "/blog"], ["KUDLZ Karma", "/#karma"], ["Charwaha", "https://charwaha.com/"]] as [string, string][] },
  ],
  legalLine: "© 2026 KUDLZ. All rights reserved. Operated by BNK NANOTECH, GSTIN 27ABEFB4077F1ZI.",
  legal: [["Privacy Policy", "/privacy-policy"], ["Terms & Conditions", "/terms-and-conditions"], ["Cookie Settings", "/cookie-policy"], ["Disclaimer", "/disclaimer"], ["Grievance Redressal", "/grievance-redressal"]] as [string, string][],

};
