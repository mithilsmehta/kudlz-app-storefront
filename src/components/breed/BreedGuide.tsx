import { marked } from "marked"
import sanitizeHtml from "sanitize-html"

import SectionHead from "@/components/pet-department/SectionHead"
import { getPageCopy } from "@/lib/strapi"
import { ChevronDown } from "@/components/icons"
import { markdownToSafeHtml, PROSE_CLASS } from "@/components/seo/SeoContent"

export interface GuideFaq {
  question: string
  answer: string
}

/**
 * A guide's Markdown, split for display: an optional leading `##` title, the
 * intro before the first `###`, then one entry per `###` section. Copy with
 * no `###` headings (e.g. a short CMS blurb) is all intro.
 */
function splitGuide(markdown: string) {
  let body = markdown.trim()
  let title: string | undefined

  const heading = body.match(/^##\s+(.+)\n/)
  if (heading) {
    title = heading[1].trim()
    body = body.slice(heading[0].length)
  }

  const [intro, ...rest] = body.split(/^###\s+/m)
  const sections = rest.map((part) => {
    const nl = part.indexOf("\n")
    return {
      title: (nl < 0 ? part : part.slice(0, nl)).trim(),
      body: nl < 0 ? "" : part.slice(nl + 1).trim(),
    }
  })

  return { title, intro: intro.trim(), sections }
}

const SUMMARY =
  "flex cursor-pointer list-none items-center gap-4 px-5 py-4 marker:content-none md:px-6 md:py-5 [&::-webkit-details-marker]:hidden"

function Chevron() {
  return (
    <span className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--dept-soft)] text-[var(--dept-ink)] transition-transform duration-200 group-open:rotate-180">
      <ChevronDown className="h-4 w-4" aria-hidden="true" />
    </span>
  )
}

/**
 * The breed guide and its FAQs, as two chapters of the page.
 *
 * Every section is a <details> — no client JS, and the full text is in the
 * server-rendered HTML (and so to crawlers and the FAQPage JSON-LD) whether
 * or not a visitor opens it. The guide's first section starts open.
 */
export default async function BreedGuide({
  breedName,
  content,
  faqs,
}: {
  breedName: string
  content?: string | null
  faqs: GuideFaq[]
}) {
  const t = await getPageCopy("shop-by-need")
  const guide = content?.trim() ? splitGuide(content) : null

  return (
    <>
      {guide && (
        <section aria-labelledby="breed-guide" className="bg-[var(--dept-soft)] py-14 md:py-20">
          <div className="kudlz-container grid gap-8 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-14">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <SectionHead
                id="breed-guide"
                eyebrow={t("shop-by-need.breed-guide", "Breed guide")}
                title={
                  <>
                    {t("shop-by-need.know-your", "Know your")} <span className="text-[var(--dept-highlight)]">{breedName}</span>
                  </>
                }
              />
              {guide.sections.length > 0 && (
                <p className="mt-2 text-[13.5px] text-[#8283ae]">
                  {t("shop-by-need.n-sections", "{n} sections · tap any one to open it").replace("{n}", String(guide.sections.length))}
                </p>
              )}
            </div>

            <div className="min-w-0">
              {guide.intro && (
                <div
                  className={`rounded-[22px] border border-[var(--dept-line)] bg-white p-5 md:p-7 md:text-[16px] ${PROSE_CLASS}`}
                  dangerouslySetInnerHTML={{ __html: markdownToSafeHtml(guide.intro) }}
                />
              )}

              {guide.sections.length > 0 && (
                <div className="mt-4 space-y-3">
                  {guide.sections.map((section, i) => (
                    <details
                      key={`${section.title}-${i}`}
                      open={i === 0}
                      className="group overflow-hidden rounded-[18px] border border-[var(--dept-line)] bg-white transition-shadow open:shadow-[0_18px_40px_-28px_rgba(0,2,90,0.45)]"
                    >
                      <summary className={SUMMARY}>
                        <h3 className="text-[16px] font-semibold leading-snug text-[var(--dept-ink)] md:text-[16.5px]">
                          {section.title}
                        </h3>
                        <Chevron />
                      </summary>
                      {section.body && (
                        <div
                          className={`border-t border-[var(--dept-line)] px-5 pb-6 pt-4 md:pl-[4.5rem] md:pr-8 md:text-[16px] ${PROSE_CLASS}`}
                          dangerouslySetInnerHTML={{ __html: markdownToSafeHtml(section.body) }}
                        />
                      )}
                    </details>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {faqs.length > 0 && (
        <section aria-labelledby="breed-faqs" className="py-14 md:py-20">
          <div className="kudlz-container grid gap-8 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-14">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <SectionHead
                id="breed-faqs"
                eyebrow={t("shop-by-need.faqs", "FAQs")}
                title={
                  <>
                    {t("shop-by-need.questions", "Questions,")} <span className="text-[var(--dept-highlight)]">{t("shop-by-need.answered", "answered")}</span>
                  </>
                }
                intro={t("shop-by-need.faq-intro", "What pet parents most often ask about the {name}.").replace("{name}", breedName)}
              />
            </div>

            <div className="divide-y divide-[var(--dept-line)] overflow-hidden rounded-[22px] border border-[var(--dept-line)] bg-white">
              {faqs.map((faq, i) => (
                <details key={`${faq.question}-${i}`} className="group">
                  <summary className={SUMMARY}>
                    <h3 className="text-[15.5px] font-semibold leading-snug text-[var(--dept-ink)] md:text-[16.5px]">
                      {faq.question}
                    </h3>
                    <Chevron />
                  </summary>
                  <div
                    className="px-5 pb-5 text-[15px] leading-relaxed text-[#5e5f97] md:px-6"
                    dangerouslySetInnerHTML={{
                      __html: sanitizeHtml(marked.parseInline(faq.answer, { async: false }) as string),
                    }}
                  />
                </details>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  )
}
