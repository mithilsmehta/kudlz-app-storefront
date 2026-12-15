/**
 * Kudlz brand identity — the built-in values for the Strapi Store entry
 * (name, contact, socials). Strapi wins field by field; getStore() in
 * lib/strapi.ts fills only what the entry leaves empty, or everything when
 * Strapi cannot be reached.
 */

export const STORE_FALLBACK = {
  name: "KUDLZ",
  slug: "kudlz",
  contactEmail: "support@kudlz.pet",
  contactPhone: "+91-9036971277",
  whatsappNumber: "+91-8010038309",
  websiteUrl: "https://kudlz.pet",
  socialLinks: [
    { platform: "instagram", url: "https://www.instagram.com/kudlzofficial/" },
    { platform: "youtube", url: "https://www.youtube.com/@kudlzofficial" },
    { platform: "facebook", url: "https://www.facebook.com/profile.php?id=61594620931735" },
  ],
}
