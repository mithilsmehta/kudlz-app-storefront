// Shop by Need breeds and Shop by Brand taglines, taken from dev.kudlz.pet (the client's own copy, 23 Oct 2026).
// Rendered by components/ShopPages.tsx.
export type Breed = { slug: string; pet: "dog" | "cat"; name: string; size: string; line: string; shelf: string; head: string; intro: string;
  glance: { size: string; weight: string; coat: string; energy: string }; watch: { t: string; d: string }[] };
export const BREEDS: Breed[] = [
  {
    "slug": "golden-retriever",
    "pet": "dog",
    "name": "Golden Retriever",
    "size": "LARGE",
    "line": "Gentle, active, heavy shedder",
    "shelf": "Food · Treats · Supplements",
    "head": "Built for the Golden Retriever's big appetite and bigger coat",
    "intro": "Goldens are large, food-motivated and famously heavy shedders. That combination puts three things at the center of their shopping list: a large-breed formula with controlled calories, joint support through the years they stay boisterous, and a coat routine that keeps the double coat from taking over your home.",
    "glance": {
      "size": "Large breed",
      "weight": "25-34 kg",
      "coat": "Double coat",
      "energy": "High energy"
    },
    "watch": [
      {
        "t": "Hips and elbows",
        "d": "Large, fast-growing breeds carry a higher risk of hip and elbow dysplasia. Controlled growth in the first year and steady joint support later are what vets usually focus on."
      },
      {
        "t": "Weight gain",
        "d": "Goldens will happily eat past satisfaction. Measured portions and calorie-aware food matter more for this breed than for most."
      },
      {
        "t": "Coat and skin",
        "d": "A dense double coat sheds year-round and blows out seasonally. Regular brushing and omega-rich nutrition keep shedding and skin irritation manageable."
      }
    ]
  },
  {
    "slug": "labrador",
    "pet": "dog",
    "name": "Labrador",
    "size": "LARGE",
    "line": "India's favorite family dog",
    "shelf": "Food · Treats · Supplements",
    "head": "Everything for the Labrador's appetite, joints and energy",
    "intro": "The Labrador is the most-owned dog in urban India, and the breed most likely to be overweight. A Labrador's shelf is built around portion-controlled large-breed nutrition, joint care that starts early, and chews sturdy enough to survive a Lab's jaw.",
    "glance": {
      "size": "Large breed",
      "weight": "25-36 kg",
      "coat": "Short dense coat",
      "energy": "High energy"
    },
    "watch": [
      {
        "t": "Weight management",
        "d": "Labradors are genetically predisposed to a bigger appetite than they need. Weight is the single biggest lever on a Lab's long-term joint health."
      },
      {
        "t": "Joint health",
        "d": "Hip and elbow dysplasia are common in the breed. Large-breed puppy formulas control growth rate for exactly this reason."
      },
      {
        "t": "Ears",
        "d": "Drop ears plus a love of water make routine ear checks and drying after swims part of normal Labrador care."
      }
    ]
  },
  {
    "slug": "german-shepherd",
    "pet": "dog",
    "name": "German Shepherd",
    "size": "LARGE",
    "line": "Working breed, sensitive stomach",
    "shelf": "Food · Treats · Supplements",
    "head": "Nutrition and care for a working dog's build",
    "intro": "German Shepherds pair serious working-dog energy with a famously sensitive digestive system and a back end that needs looking after. Highly digestible protein, joint support, and enrichment that actually occupies a thinking breed are the three things worth getting right.",
    "glance": {
      "size": "Large breed",
      "weight": "22-40 kg",
      "coat": "Double coat",
      "energy": "Very high energy"
    },
    "watch": [
      {
        "t": "Digestive sensitivity",
        "d": "The breed is prone to a delicate gut. Highly digestible formulas and a slow transition between foods make a visible difference."
      },
      {
        "t": "Hips and spine",
        "d": "Hip dysplasia and degenerative myelopathy are documented in the breed. Keeping weight down and joints supported is preventive care, not treatment."
      },
      {
        "t": "Mental work",
        "d": "An under-occupied Shepherd invents its own job. Puzzle feeders and problem-solving toys are as much a health need as a toy."
      }
    ]
  },
  {
    "slug": "beagle",
    "pet": "dog",
    "name": "Beagle",
    "size": "MEDIUM",
    "line": "Nose-led, food-driven, needs enrichment",
    "shelf": "Food · Treats · Supplements",
    "head": "For a nose that never switches off",
    "intro": "A Beagle's nose is basically the boss. Add a serious love of snacks and weight can creep up, so scent games, measured treats and sensible portions are your best friends.",
    "glance": {
      "size": "Medium breed",
      "weight": "9-11 kg",
      "coat": "Short coat",
      "energy": "High energy"
    },
    "watch": [
      {
        "t": "Weight gain",
        "d": "Beagles are among the breeds most prone to obesity, largely because they will never turn food down. Training treats should come out of the daily ration, not on top of it."
      },
      {
        "t": "Ears",
        "d": "Long drop ears hold moisture and warmth. Routine checks and cleaning prevent most ear infections in the breed."
      },
      {
        "t": "Enrichment",
        "d": "A bored Beagle bays and escapes. Snuffle mats and scent work tire this breed faster than a walk does."
      }
    ]
  },
  {
    "slug": "shih-tzu",
    "pet": "dog",
    "name": "Shih Tzu",
    "size": "SMALL",
    "line": "Long coat, daily grooming, small portions",
    "shelf": "Food · Treats · Grooming",
    "head": "A coat that needs a routine, not a rescue",
    "intro": "The Shih Tzu's long double coat is the whole job. Daily brushing, eye cleaning and a small-breed diet keep the coat mat-free and the face comfortable, and make the difference between a manageable grooming routine and an emergency shave-down.",
    "glance": {
      "size": "Small breed",
      "weight": "4-7 kg",
      "coat": "Long double coat",
      "energy": "Low-moderate energy"
    },
    "watch": [
      {
        "t": "Coat maintenance",
        "d": "A long double coat mats quickly, especially behind the ears and under the legs. Daily brushing beats weekly detangling."
      },
      {
        "t": "Eyes",
        "d": "Large, prominent eyes sit close to the coat and are prone to irritation. Keep the face trimmed and the eye area clean and dry."
      },
      {
        "t": "Breathing",
        "d": "The Shih Tzu is a mildly brachycephalic breed: the same heat and exertion cautions apply, in gentler form."
      }
    ]
  },
  {
    "slug": "rottweiler",
    "pet": "dog",
    "name": "Rottweiler",
    "size": "LARGE",
    "line": "Powerful build, heavy chewer",
    "shelf": "Food · Treats · Supplements",
    "head": "For a giant frame and a serious jaw",
    "intro": "Rottweilers carry a lot of weight on their joints and destroy anything less than a genuinely tough chew. Controlled-growth puppy nutrition, sustained joint support and chew-proof gear are the categories that earn their place.",
    "glance": {
      "size": "Large breed",
      "weight": "35-60 kg",
      "coat": "Short coat",
      "energy": "Moderate-high energy"
    },
    "watch": [
      {
        "t": "Controlled growth",
        "d": "Giant-breed puppies fed for maximum growth develop joint problems. Large-breed puppy formulas are formulated to slow that down deliberately."
      },
      {
        "t": "Joints",
        "d": "Hip and elbow dysplasia risk is high in the breed, and every extra kilo compounds it."
      },
      {
        "t": "Heart",
        "d": "The breed has a documented predisposition to certain cardiac conditions: worth raising at annual vet checks."
      }
    ]
  },
  {
    "slug": "boxer",
    "pet": "dog",
    "name": "Boxer",
    "size": "LARGE",
    "line": "Athletic, playful, heat-sensitive",
    "shelf": "Food · Treats · Supplements",
    "head": "Fuel for an athlete that never sits down",
    "intro": "Boxers stay puppyish for years and burn through energy accordingly. High-quality protein, durable toys that survive a boxer's play style, and heat-aware gear for Indian weather are what this breed's list is built on.",
    "glance": {
      "size": "Large breed",
      "weight": "25-32 kg",
      "coat": "Short coat",
      "energy": "Very high energy"
    },
    "watch": [
      {
        "t": "Heat tolerance",
        "d": "A short muzzle and a short coat make Boxers poor at handling heat. Exercise early and late, never in the afternoon."
      },
      {
        "t": "Heart",
        "d": "Boxer cardiomyopathy is well documented in the breed. Annual cardiac checks are standard advice from vets."
      },
      {
        "t": "Skin",
        "d": "A thin, short coat offers little protection: skin lumps, allergies and sunburn on pale patches are worth watching."
      }
    ]
  },
  {
    "slug": "indie",
    "pet": "dog",
    "name": "Indie / Desi",
    "size": "MEDIUM",
    "line": "Hardy, adaptable, India's own",
    "shelf": "Food · Treats · Supplements",
    "head": "Built for this climate already",
    "intro": "Indian street-origin dogs are among the hardiest you can adopt: naturally adapted to the climate, generally free of the inherited conditions that follow pedigree breeds, and thriving on straightforward, balanced nutrition rather than anything specialized.",
    "glance": {
      "size": "Medium breed",
      "weight": "15-25 kg",
      "coat": "Short coat",
      "energy": "Moderate-high energy"
    },
    "watch": [
      {
        "t": "Preventive basics",
        "d": "Fewer inherited problems than pedigree breeds, so routine care (deworming, tick and flea control, vaccination) is where the attention goes."
      },
      {
        "t": "Ticks and fleas",
        "d": "Outdoor-adapted dogs pick up more parasites. A year-round prevention routine matters more than any supplement."
      },
      {
        "t": "Balanced nutrition",
        "d": "No breed-specific formula needed: a complete, balanced adult food suits most Indies well."
      }
    ]
  },
  {
    "slug": "persian",
    "pet": "cat",
    "name": "Persian Cat",
    "size": "MEDIUM",
    "line": "Long coat, flat face, indoor cat",
    "shelf": "Food · Treats · Grooming",
    "head": "Daily coat care and a bowl a flat face can use",
    "intro": "Persians need more day-to-day maintenance than any other popular cat. A long coat mats without daily brushing, a flat face struggles with standard kibble shapes and deep bowls, and tear staining is a routine part of the grooming kit.",
    "glance": {
      "size": "Medium",
      "weight": "3-5.5 kg",
      "coat": "Long coat",
      "energy": "Low energy"
    },
    "watch": [
      {
        "t": "Coat matting",
        "d": "A long, dense coat mats fast: daily brushing is the breed's single biggest care requirement, and hairball control follows from it."
      },
      {
        "t": "Flat face",
        "d": "Brachycephalic cats pick up food differently. Kibble shape and shallow, wide bowls genuinely help."
      },
      {
        "t": "Eyes",
        "d": "Tear overflow and staining are common. Gentle daily cleaning of the eye area keeps the skin underneath healthy."
      }
    ]
  },
  {
    "slug": "british-shorthair",
    "pet": "cat",
    "name": "British Shorthair",
    "size": "MEDIUM",
    "line": "Stocky, calm, weight-watch",
    "shelf": "Food · Treats · Grooming",
    "head": "For a calm cat that gains weight quietly",
    "intro": "British Shorthairs are placid, dense-coated and notably prone to putting on weight, a combination that makes portion-aware food and play that actually gets them moving the two things worth investing in.",
    "glance": {
      "size": "Medium",
      "weight": "4-8 kg",
      "coat": "Dense short coat",
      "energy": "Low energy"
    },
    "watch": [
      {
        "t": "Weight",
        "d": "A famously laid-back cat with a solid build gains weight easily. Measured portions and interactive play matter."
      },
      {
        "t": "Coat density",
        "d": "The plush coat is short but very dense: weekly brushing keeps shedding and hairballs down."
      },
      {
        "t": "Heart",
        "d": "The breed has a documented predisposition to hypertrophic cardiomyopathy; worth mentioning at annual checks."
      }
    ]
  },
  {
    "slug": "maine-coon",
    "pet": "cat",
    "name": "Maine Coon",
    "size": "LARGE",
    "line": "Largest domestic cat, big appetite",
    "shelf": "Food · Treats · Grooming",
    "head": "Everything scaled up for the biggest cat in the room",
    "intro": "Maine Coons grow for up to four years and reach twice the size of an average cat, which changes the practical things: larger litter trays, sturdier scratching posts, more food, and a semi-long coat that needs regular attention.",
    "glance": {
      "size": "Large",
      "weight": "5-11 kg",
      "coat": "Semi-long coat",
      "energy": "Moderate energy"
    },
    "watch": [
      {
        "t": "Joints and size",
        "d": "A big frame with a long growth period means joint health and a steady growth rate are worth attention."
      },
      {
        "t": "Coat",
        "d": "A semi-long, water-resistant coat needs brushing two or three times a week to prevent mats and hairballs."
      },
      {
        "t": "Heart",
        "d": "Hypertrophic cardiomyopathy is documented in the breed: a known screening item for Maine Coon owners."
      }
    ]
  },
  {
    "slug": "bengal",
    "pet": "cat",
    "name": "Bengal",
    "size": "MEDIUM",
    "line": "Athletic, vocal, needs climbing",
    "shelf": "Food · Treats · Toys",
    "head": "Built for a cat that behaves like a small leopard",
    "intro": "Bengals are the most active cat most owners will ever live with: high protein needs, a real requirement for vertical space, and enough intelligence that puzzle feeders count as necessary equipment rather than a nice extra.",
    "glance": {
      "size": "Medium",
      "weight": "4-7 kg",
      "coat": "Short spotted coat",
      "energy": "Very high energy"
    },
    "watch": [
      {
        "t": "Protein and energy",
        "d": "A highly active, muscular cat does best on high-protein nutrition rather than a standard maintenance diet."
      },
      {
        "t": "Enrichment",
        "d": "Without climbing space and puzzle work, a Bengal's energy goes into your furniture. Vertical territory is not optional."
      },
      {
        "t": "Grooming",
        "d": "The short coat is genuinely low maintenance: a weekly brush is usually enough."
      }
    ]
  },
  {
    "slug": "indie-cat",
    "pet": "cat",
    "name": "Indie Cat",
    "size": "MEDIUM",
    "line": "Adaptable, curious, India's own",
    "shelf": "Food · Treats · Grooming",
    "head": "India's own cat, for every kind of home",
    "intro": "Indie Cats, also called Desi Billi or Indian Domestic Cats, are naturally occurring domestic cats with a wide range of coats, sizes and personalities. They need the same complete, balanced nutrition and preventive care as any other cat, and they settle well into apartments and independent homes alike.",
    "glance": {
      "size": "Medium",
      "weight": "Varies",
      "coat": "Short coat",
      "energy": "Moderate energy"
    },
    "watch": [
      {
        "t": "Complete nutrition",
        "d": "Like every cat, an Indie needs animal-based protein and taurine. A complete, balanced food suited to its age works well; wet food adds useful moisture."
      },
      {
        "t": "Preventive care",
        "d": "Vaccination, deworming, flea and tick control and sterilisation matter most, especially for rescued cats with an unknown history."
      },
      {
        "t": "Play and enrichment",
        "d": "Curious and clever, Indies enjoy wand toys, puzzle feeders, scratching posts and window perches that keep an indoor life interesting."
      }
    ]
  }
];
export const breedBySlug = (s: string) => BREEDS.find((b) => b.slug === s);
export const BRAND_TAG: Record<string, string> = {
  "jerhigh": "Feed me with love",
  "gnawlers": "Treats for dogs & cats",
  "bellotta": "Cat food",
  "first-bark": "Dog treats",
  "kudlz-combo": "Treat bundles by Kudlz",
  "moe-puppy": "For dogs & cats",
  "munchos": "Dog treats",
  "first-meow": "Healthy applause for the adorable paws",
  "orijen": "Nourish as nature intended"
};
