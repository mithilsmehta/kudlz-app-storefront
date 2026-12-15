import { marked } from "marked"
import sanitizeHtml from "sanitize-html"
import { linkifyEmailsInHtml } from "@/lib/emailLinks"

export interface FaqItem {
  question: string
  answer: string
}

/**
 * A plain <details>/<summary> accordion — no client JS needed for the
 * expand/collapse behavior, and every answer is in the DOM from the first
 * response rather than fetched on click, so this matches whatever FAQPage
 * JSON-LD is built from the same `faqs` prop.
 */
export default function FaqSection({
  faqs,
  title = "Frequently asked questions",
  id = "faq",
  headingLevel = "h2",
}: {
  faqs: FaqItem[]
  title?: string
  id?: string
  headingLevel?: "h2" | "h3"
}) {
  const Heading = headingLevel

  if (!faqs.length) return null

  return (
    <section id={id} className="kudlz-container scroll-mt-28 py-10">
      <Heading className="kudlz-heading mb-5 text-[22px] md:text-[26px]">{title}</Heading>

      <div className="faq-list divide-y divide-[#f2f3f8] rounded-2xl border border-[#f2f3f8] bg-white">
        {faqs.map((faq, index) => {
          const answerHtml = linkifyEmailsInHtml(
            sanitizeHtml(marked.parseInline(faq.answer, { async: false }) as string),
          )

          return (
            <details key={`${faq.question}-${index}`} className="faq-entry group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-semibold text-kudlz-primary marker:content-none">
                {faq.question}
                <span
                  aria-hidden="true"
                  className="shrink-0 text-[18px] text-[#7e7fab] transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <div
                className="mt-3 text-[14.5px] leading-relaxed text-[#5e5f97] [&_a]:font-semibold [&_a]:text-kudlz-primary [&_a]:underline [&_a]:underline-offset-2 [&_a:hover]:text-[#2e2f77] [&_a:focus-visible]:rounded-sm [&_a:focus-visible]:outline [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-kudlz-primary"
                dangerouslySetInnerHTML={{ __html: answerHtml }}
              />
            </details>
          )
        })}
      </div>
    </section>
  )
}
