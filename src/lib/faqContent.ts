/**
 * The FAQ page's built-in content (Kudlz_FAQ.pdf). It shows only when Strapi's
 * FAQ Page is empty or unreachable; once an editor fills in FAQ Page in Strapi,
 * that wins. Answers accept Markdown, so [text](/orders) renders as a link.
 */

export interface FaqCategory {
  /** The value of the Category field on a FAQ in Strapi. */
  key: string
  title: string
  faqs: { question: string; answer: string }[]
}

export const FAQ_INTRO =
  "Answers to the questions pet parents ask us most. Can't find yours? Write to us and we'll help."

export const FAQ_CATEGORIES: FaqCategory[] = [
  {
    key: "about_kudlz",
    title: "About Kudlz",
    faqs: [
      {
        question: "What is Kudlz?",
        answer:
          "Kudlz is a dog & cat care platform bringing food, nutrition, grooming, accessories, toys and trusted pet-care services together in one place.",
      },
      {
        question: "Who is Kudlz for?",
        answer:
          "Kudlz is built for dog and cat parents, whether you are bringing home a new pet, managing everyday care or looking for better products and guidance.",
      },
      {
        question: "How is Kudlz connected to Charwaha?",
        answer: "Kudlz is the dog & cat care brand within the wider Charwaha animal-care ecosystem.",
      },
      {
        question: "What can I buy on Kudlz?",
        answer:
          "You can shop food, treats, nutrition, grooming, accessories, toys and other everyday essentials for dogs and cats, along with selected care services.",
      },
    ],
  },
  {
    key: "shopping_products",
    title: "Shopping & Products",
    faqs: [
      {
        question: "Are the products on Kudlz curated?",
        answer:
          "Kudlz positions its range around curated and trusted products for dogs and cats, including everyday essentials and veterinary-formula diets.",
      },
      {
        question: "Which pet brands are available?",
        answer:
          "Kudlz features brands such as Royal Canin, Farmina, Pedigree, Drools and others. The available range may change over time. Browse them all on [Shop by Brand](/shop-by-brand).",
      },
      {
        question: "Can I shop specifically for my dog or cat?",
        answer:
          "Yes. Kudlz provides separate shopping journeys for [Dogs](/products?pet=dogs) and [Cats](/products?pet=cats) so you can browse products relevant to your pet.",
      },
      {
        question: "How do I find the right product for my pet?",
        answer:
          "Start with your pet type, then use [Shop by Need](/shop-by-need) or [Shop by Brand](/shop-by-brand). For health or therapeutic needs, follow your veterinarian's advice.",
      },
    ],
  },
  {
    key: "care_nutrition",
    title: "Care, Nutrition & Guidance",
    faqs: [
      {
        question: "Does Kudlz offer veterinary-formula diets?",
        answer:
          "Yes. Kudlz currently highlights veterinary-formula diets alongside everyday dog and cat essentials.",
      },
      {
        question: "Can I get help choosing food or nutrition?",
        answer:
          "Kudlz highlights vet and expert guidance as part of its care proposition; see our [KUDLZ Care guides](/kudlz-care) and [Blog](/blog). For medical conditions or prescription diets, use guidance from your veterinarian.",
      },
      {
        question: "Can I search by brand?",
        answer:
          "Yes. The site includes a [Shop by Brand](/shop-by-brand) journey so pet parents can browse familiar brands in one place.",
      },
      {
        question: "What if I cannot find the product I need?",
        answer:
          "Use the [search](/search) and category navigation first. If you still cannot find it, [contact Kudlz customer care](/contact) with the product name or requirement.",
      },
    ],
  },
  {
    key: "orders_delivery",
    title: "Orders & Delivery",
    faqs: [
      {
        question: "Where does Kudlz deliver?",
        answer:
          "Kudlz uses location detection to check delivery timelines. Enter or allow your location on the site to see the delivery information applicable to your address.",
      },
      {
        question: "How long will my order take to arrive?",
        answer:
          "Delivery timelines can vary by location, product and order. Kudlz displays location-based delivery information so you can check the expected timeline. See the [Shipping Policy](/shipping-policy) for details.",
      },
      {
        question: "Can I track my order?",
        answer: "Yes. Kudlz provides a Track Order journey under Customer Care and [My Orders](/orders). Next step: [track your order](/orders).",
      },
      {
        question: "Can I change or cancel my order after placing it?",
        answer:
          "It depends on the order status and Kudlz's current order policy. [Contact customer care](/contact) as soon as possible if you need to make a change, or open [My Orders](/orders) to check its current status.",
      },
    ],
  },
  {
    key: "payments_returns",
    title: "Payments, Returns & Refunds",
    faqs: [
      {
        question: "Are payments on Kudlz secure?",
        answer:
          "Kudlz lists secure payments as part of the shopping experience. Use only the payment options presented through the official checkout. Read our [Privacy Policy](/privacy-policy) and [Terms & Conditions](/terms-and-conditions).",
      },
      {
        question: "What if I receive a damaged product?",
        answer:
          "[Contact Kudlz customer care](/contact) or [raise a support ticket](/support) promptly with your order details and photographs, if requested. The case will be handled according to the applicable [return and refund policy](/return-exchange).",
      },
      {
        question: "What if I receive the wrong product?",
        answer:
          "[Contact customer care](/contact) with your order number and details of the item received so the team can guide you through the applicable resolution.",
      },
      {
        question: "How do returns and refunds work?",
        answer:
          "Returns and refunds are governed by Kudlz's current policy and product eligibility. Read the [Returns & Refunds policy](/return-exchange) or [contact customer care](/contact) before sending an item back. If a case is not resolved, use the [Grievance Redressal](/grievance-redressal) form.",
      },
    ],
  },
  {
    key: "offers_rewards",
    title: "Offers, Subscriptions & Rewards",
    faqs: [
      {
        question: "Does Kudlz offer first-order savings?",
        answer:
          "Yes. Kudlz offers first-order savings; the exact offer can change over time. See the current [offers](/offers).",
      },
      {
        question: "Are there bundle deals?",
        answer: "Yes. Kudlz offers bundle deals for selected products and essentials. See the current [offers](/offers).",
      },
      {
        question: "Can I save on repeat purchases?",
        answer:
          "Kudlz offers repeat-order discounts and free delivery on selected essentials. Availability and eligibility may vary. See current [offers](/offers) or set up a [subscription](/profile/subscriptions).",
      },
      {
        question: "Does Kudlz offer subscriptions?",
        answer:
          "A [Subscriptions](/profile/subscriptions) section is available in the account area. The exact products, frequency and terms are shown on the subscription journey.",
      },
    ],
  },
  {
    key: "my_pets",
    title: "My Pets, Wishlist & Rewards",
    faqs: [
      {
        question: "What is My Pets on Kudlz?",
        answer:
          "[My Pets](/profile/pets) is an account feature designed to keep your pets connected to your Kudlz experience and make ongoing care and shopping more convenient.",
      },
      {
        question: "Can I maintain more than one pet profile?",
        answer:
          "The My Pets feature is intended to support pet-focused account management. The exact number and fields follow the current product experience. Add a pet from [My Pets](/profile/pets) or the [pet onboarding](/onboarding).",
      },
      {
        question: "What are Rewards on Kudlz?",
        answer:
          "[Rewards](/profile/points) is an account feature through which Kudlz can provide benefits or incentives. The applicable earning and redemption rules are shown in the Rewards area. You can also check your [Kudlz Wallet](/profile/wallet) or [refer a friend](/referrals).",
      },
      {
        question: "Can I save products for later?",
        answer:
          "Yes. Kudlz provides a [Wishlist](/wishlist) feature so you can save products you may want to revisit.",
      },
    ],
  },
  {
    key: "community_care",
    title: "Community & Care",
    faqs: [
      {
        question: "Is Kudlz only an online pet store?",
        answer:
          "Kudlz is positioned as a dog & cat care platform, not just a product catalogue. It brings shopping, care, guidance and services together for pet parents.",
      },
      {
        question: "Can I get expert or vet guidance through Kudlz?",
        answer:
          "Kudlz highlights Vet & Expert Guidance as part of its proposition. Specific availability, consultation formats and fees are stated on the relevant service page.",
      },
      {
        question: "Does Kudlz support pet-parent communities?",
        answer:
          "Kudlz is designed around pet parents, and also describes future community welfare and knowledge initiatives.",
      },
      {
        question: "Can I share feedback or a pet-care story?",
        answer:
          "Yes. Your story may be featured on the Kudlz website, and Kudlz also uses customer feedback and pet-parent stories to improve the experience.",
      },
    ],
  },
]
