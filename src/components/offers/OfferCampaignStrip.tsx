import type { StrapiOfferCampaign } from "@/lib/strapi"

/**
 * The row of named-campaign chips near the top of /offers (e.g. "Mega Offer",
 * "Royal Canin Offer"). Each chip is an in-page anchor link down to that
 * campaign's own product section below — not a route, since every campaign
 * lives on this one page.
 */
export default function OfferCampaignStrip({
  campaigns,
}: {
  campaigns: StrapiOfferCampaign[]
}) {
  if (campaigns.length === 0) return null

  return (
    <div className="flex gap-3 overflow-x-auto px-4 pb-1 sm:px-8 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-16">
      {campaigns.map((campaign) => (
        <a
          key={campaign.slug}
          href={`#${campaign.slug}`}
          className="flex w-[150px] shrink-0 flex-col items-center gap-1 rounded-2xl border border-[#f2f3f8] bg-white px-4 py-3 text-center transition hover:-translate-y-0.5 hover:border-kudlz-primary hover:shadow-[0_14px_30px_-10px_rgba(24,26,105,0.18)] lg:w-auto"
        >
          <span className="text-[13px] font-semibold text-[#252672]">{campaign.name}</span>
          {campaign.discountLabel && (
            <span className="text-[11px] font-bold uppercase tracking-wide text-[var(--kudlz-orange)]">
              {campaign.discountLabel}
            </span>
          )}
        </a>
      ))}
    </div>
  )
}
