import { marked } from "marked"
import sanitizeHtml from "sanitize-html"

import SectionHead from "@/components/pet-department/SectionHead"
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
export default function BreedGuide({
  breedName,
  content,
  faqs,
  guideIndex,
  faqIndex,
}: {
  breedName: string
  content?: string | null
  faqs: GuideFaq[]
  guideIndex: number
  faqIndex: number
}) {
  const guide = content?.trim() ? splitGuide(content) : null

  return (
    <>
      {guide && (
        <section aria-labelledby="breed-guide" className="bg-[var(--dept-soft)] py-14 md:py-20">
          <div className="kudlz-container grid gap-8 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-14">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <SectionHead
                index={guideIndex}
                id="breed-guide"
                eyebrow="Breed guide"
                title={
                  <>
                    Know your <span className="text-[var(--dept-highlight)]">{breedName}</span>
                  </>
                }
              />
              {guide.sections.length > 0 && (
                <p className="mt-2 text-[12.5px] text-[#8283ae]">
                  {guide.sections.length} sections · tap any one to open it
                </p>
              )}
            </div>

            <div className="min-w-0">
              {guide.intro && (
                <div
                  className={`rounded-[22px] border border-[var(--dept-line)] bg-white p-5 md:p-7 md:text-[15px] ${PROSE_CLASS}`}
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
                        <span className="dept-display w-8 shrink-0 text-[20px] tabular-nums !text-[var(--dept-highlight)] md:text-[22px]">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <h3 className="text-[15px] font-semibold leading-snug text-[var(--dept-ink)] md:text-[16.5px]">
                          {section.title}
                        </h3>
                        <Chevron />
                      </summary>
                      {section.body && (
                        <div
                          className={`border-t border-[var(--dept-line)] px-5 pb-6 pt-4 md:pl-[4.5rem] md:pr-8 md:text-[15px] ${PROSE_CLASS}`}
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
                index={faqIndex}
                id="breed-faqs"
                eyebrow="FAQs"
                title={
                  <>
                    Questions, <span className="text-[var(--dept-highlight)]">answered</span>
                  </>
                }
                intro={`What pet parents most often ask about the ${breedName}.`}
              />
            </div>

            <div className="divide-y divide-[var(--dept-line)] overflow-hidden rounded-[22px] border border-[var(--dept-line)] bg-white">
              {faqs.map((faq, i) => (
                <details key={`${faq.question}-${i}`} className="group">
                  <summary className={SUMMARY}>
                    <h3 className="text-[14.5px] font-semibold leading-snug text-[var(--dept-ink)] md:text-[15.5px]">
                      {faq.question}
                    </h3>
                    <Chevron />
                  </summary>
                  <div
                    className="px-5 pb-5 text-[14px] leading-relaxed text-[#5e5f97] md:px-6"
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
