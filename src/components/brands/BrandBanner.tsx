import type { Product } from "@/lib/api"
import type { Brand } from "@/lib/brands"
import { ArrowRight, PawPrint } from "@/components/icons"
import BrandLogo, { wordmarkColours } from "@/components/brands/BrandLogo"
import ProductImage from "@/components/ProductImage"

/**
 * A banner for brands that never supplied one — built from what the store
 * actually has: the brand's logo, its own colours (sampled from that logo, see
 * logoColours in lib/brands.ts), and photographs of its products as listed in
 * Medusa. Nothing on it is invented copy; the count and pets are live.
 *
 * Fills the same slot, at about the same proportions, as a supplied banner, and
 * like one the whole thing jumps to the product grid below.
 */
export default function BrandBanner({
  brand,
  products,
  t,
}: {
  brand: Brand
  products: Product[]
  /** The page's text from Strapi (Page Text "Shop by brand"), passed down by the server page. */
  t: (key: string, fallback: string) => string
}) {
  const { ink: accent, ground: tint } = wordmarkColours(brand)
  const shots = products.filter((p) => p.thumbnail || p.images?.[0]?.url).slice(0, 3)
  const pets = brand.pets.map((p) => (p === "dog" ? t("shop-by-brand.dogs", "dogs") : t("shop-by-brand.cats", "cats"))).join(" & ")

  return (
    <a
      href="#brand-products"
      aria-label={t("shop-by-brand.shop-brand", "Shop {brand}").replace("{brand}", brand.name)}
      className="group relative block overflow-hidden rounded-[20px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary focus-visible:ring-offset-2"
      style={{ backgroundColor: tint }}
    >
      {/* Decorative: soft rings and paws in the brand colour. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div
          className="absolute -right-24 -top-32 h-[420px] w-[420px] rounded-full opacity-[0.12]"
          style={{ backgroundColor: accent }}
        />
        <div
          className="absolute -bottom-40 right-[30%] h-[300px] w-[300px] rounded-full border-[28px] opacity-[0.08]"
          style={{ borderColor: accent }}
        />
        <PawPrint className="absolute left-[46%] top-6 h-10 w-10 -rotate-12 opacity-[0.12]" style={{ color: accent }} />
        <PawPrint className="absolute bottom-6 left-[38%] h-7 w-7 rotate-12 opacity-[0.1]" style={{ color: accent }} />
      </div>

      <div className="relative mx-auto grid max-w-[1280px] items-center gap-6 px-5 py-7 md:min-h-[300px] md:grid-cols-[1.1fr_1fr] md:px-10 md:py-10 lg:min-h-[340px]">
        <div className="flex items-center gap-5 md:gap-7">
          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-[22px] bg-white shadow-[0_14px_30px_-16px_rgba(0,0,0,0.35)] md:h-36 md:w-36">
            <BrandLogo brand={brand} sizes="(min-width: 768px) 144px, 96px" className="p-3.5 md:p-5" />
          </div>

          <div className="min-w-0">
            <p className="text-[12px] font-bold uppercase tracking-[0.18em] opacity-80" style={{ color: accent }}>
              {t("shop-by-brand.now-at-kudlz", "Now at Kudlz")}
            </p>
            <p className="kudlz-heading mt-1 text-[30px] leading-[1.05] md:text-[44px]" style={{ color: accent }}>
              {brand.name}
            </p>
            {brand.tagline && (
              <p className="mt-1.5 text-[15px] font-medium text-[#33357b] md:text-[16px]">{brand.tagline}</p>
            )}
            <p className="mt-3 text-[14px] font-semibold text-[#33357b] md:text-[15px]">
              {pets ? t("shop-by-brand.for-pets", "For {pets}").replace("{pets}", pets) : null}
            </p>
            <span
              className="mt-4 inline-flex h-11 items-center gap-2 rounded-full px-5 text-[15px] font-semibold text-white transition-transform group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0"
              style={{ backgroundColor: accent }}
            >
              {t("shop-by-brand.shop-brand", "Shop {brand}").replace("{brand}", brand.name)}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
        </div>

        {/* The brand's own packshots, fanned — hidden on the narrowest phones
            where they would crowd the copy. */}
        {shots.length > 0 && (
          <div aria-hidden="true" className="relative hidden h-[220px] sm:block md:h-[260px]">
            {shots.map((product, i) => {
              const pos =
                shots.length === 1
                  ? "left-1/2 -translate-x-1/2"
                  : i === 0
                    ? "left-[8%] -rotate-6 group-hover:-rotate-[9deg]"
                    : i === 1
                      ? "left-1/2 z-10 -translate-x-1/2 group-hover:-translate-y-2"
                      : "right-[8%] rotate-6 group-hover:rotate-[9deg]"
              return (
                <div
                  key={product.id}
                  className={`absolute bottom-0 h-[190px] w-[150px] overflow-hidden rounded-t-full rounded-b-[18px] border border-white/70 bg-white shadow-[0_18px_34px_-18px_rgba(0,0,0,0.4)] transition-transform duration-500 md:h-[230px] md:w-[180px] ${pos}`}
                >
                  <ProductImage
                    src={product.thumbnail || product.images?.[0]?.url}
                    alt=""
                    sizes="180px"
                    iconClassName="h-6 w-6"
                    imageClassName="p-4"
                  />
                </div>
              )
            })}
          </div>
        )}
      </div>
    </a>
  )
}
