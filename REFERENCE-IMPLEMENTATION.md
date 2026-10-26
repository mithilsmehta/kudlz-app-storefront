
## Drop 3: Morning to evening

Compared the 26 October ZIP with Drop 2 before editing. The changed reference
files are Site, Chapters and globals.css, plus the new ShopByPet component and
Kudlz & Care route. The asset addition is the 48-frame dog tug sequence. Other
reference routes, commerce code and header files are unchanged.

The homepage now uses layered dog-tug/cat-yarn loops, the five-stop day timeline,
scroll-driven breakfast bowl, live food/wet-food rails, real-order breakfast picks,
care guide cards, evening collage/gallery and searchable/topic-filtered help.
Existing hero, catalogue controls, wishlist/cart/quick view, coupons, dusk/night,
Karma submission and Charwaha are preserved. The existing care hub remains the
destination for guide links. FAQ/article data use their existing CMS-first
sources; HTML answers are sanitized on the server. Demo discounts, order history
and provider claims from the reference were not substituted for live data.

Animation frames load with limited decoding concurrency near the viewport;
loops pause offscreen and when the document is hidden, with still frames for
reduced motion and decode failure. The photo wall also pauses offscreen.

Validation: TypeScript, changed-component ESLint and the 65-route heading check
passed. The home route returns 200 with one h1 and one of every day/care/Karma/
Charwaha anchor. Three displayed care guide URLs return 200. All 184 required
frames exist (48 dog, 96 layered cat, 40 bowl); each sequence sample returns 200.
Computer Use ended because it could not verify the current browser URL; visual
and interactive browser verification is therefore incomplete.

## Drop 3 homepage: direct design copy

The homepage now follows the supplied Site composition directly: pet cards,
storefront, offer tickets, day line, morning, lunch, sunset, dusk, night (with
Charwaha inside it), and help. The extra hero and mobile greeting were removed
from this route to match the ZIP. Other routes retain their existing headers
and components. Reference selectors and responsive rules were copied into
ZipHome.module.css and scoped beneath a local page wrapper. The source grain,
SVG ecosystem artwork, all twelve gallery photos, pet panels, bento positions,
product rails and scroll-driven sky colours are now used.

The product card has an opt-in reference variant, retaining the shared live
price, wishlist, quick add, quantity, product-link and quick-view actions. The
main catalogue retains pet, aisle, stage, brand, price, search, sort and paging
handlers. Promotions and the free-delivery meter read the live APIs; prototype
prices, discounts and account facts are not presented as live store data.

Checks passed: TypeScript, changed-file ESLint, the 65-route heading check,
reference section-order checks, one homepage h1, homepage HTTP 200, and HTTP 200
for Products, Dogs, Cats and Profile. Reference CSS selectors were checked for
home-only scope, and sampled copied image URLs return 200. Visual comparison
in a browser remains unverified.

## Homepage layout correction after visual review

Chrome review exposed a festive image escaping its containing block because
reference child selectors (including festive-art and festive-copy) were omitted.
The scoped reference stylesheet now retains full selector families. All fill
images have their required containing blocks. The page sections now consistently
use the reference wrap instead of inheriting an additional 56px of shared-shell
padding. Forced heading breaks were removed; rail and help-row headings use the
reference h-md size. Section links align inline with their arrows. The offers
panel now has four cards, using the live delivery rule for the fourth position.

The image overlap was observed resolved in Chrome, and the updated desktop
composition was reviewed. Automated checks pass: TypeScript, changed-file
ESLint, HTTP homepage response and scripts/check-home-layout.mjs (image
containment and consistent gutters). No mobile browser verification was made.
# Full-page SVG alignment (26 October 2026)

The supplied 1447 x 15397 SVG includes a welcome hero absent from the Drop 3 Site composition. Added WelcomeHero above Shop by pet: reference headline, garden scene, existing reactive dog/cat assets with static fallbacks, pet-name preference saved locally, existing species context, shopping/offers links, and an opt-in detailed shared TrustStrip. Responsive styles keep the form and artwork stacked on small screens. Chapter backgrounds are now local to each section, matching the SVG's white, cream, peach and navy bands without recolouring unrelated sections on scroll.

TypeScript, changed-file ESLint, layout containment/gutter checks and local HTTP/asset checks passed. The native browser returned inconsistent window state during visual review; final browser and mobile visual verification remain outstanding. No deployment performed.

