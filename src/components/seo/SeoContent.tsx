import { marked } from "marked"
import sanitizeHtml from "sanitize-html"

import ReadMore from "./ReadMore"

/**
 * Markdown → sanitized HTML. Editor-authored content from the CMS, not
 * hardcoded copy, so it's treated like any other untrusted HTML source.
 */
export function markdownToSafeHtml(content: string): string {
  return sanitizeHtml(marked.parse(content, { async: false }) as string, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(["h2", "h3", "h4"]),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      a: ["href", "name", "target", "rel"],
    },
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { rel: "nofollow noopener noreferrer" }),
    },
  })
}

/** Typography for rendered Markdown, shared by every long-copy block. */
export const PROSE_CLASS = `
  text-[14px] leading-relaxed text-[#444586]
  [&>*:first-child]:mt-0
  [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:font-display [&_h2]:text-[20px] [&_h2]:font-semibold [&_h2]:text-kudlz-primary
  [&_h3]:mt-5 [&_h3]:mb-1.5 [&_h3]:font-display [&_h3]:text-[17px] [&_h3]:font-semibold [&_h3]:text-kudlz-primary
  [&_h4]:mt-5 [&_h4]:mb-1 [&_h4]:text-[15px] [&_h4]:font-semibold [&_h4]:text-kudlz-primary
  [&_strong]:font-semibold [&_strong]:text-kudlz-primary
  [&_table]:mt-4 [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto [&_table]:border-collapse [&_table]:text-left [&_table]:text-[13.5px]
  [&_th]:border-b [&_th]:border-[#dcdce8] [&_th]:py-2 [&_th]:pr-6 [&_th]:font-semibold [&_th]:text-kudlz-primary
  [&_td]:border-b [&_td]:border-[#f2f3f8] [&_td]:py-2 [&_td]:pr-6 [&_td]:align-top
  [&_p]:mt-3
  [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5
  [&_ol]:mt-3 [&_ol]:list-decimal [&_ol]:pl-5
  [&_li]:mt-1
  [&_a]:font-semibold [&_a]:text-kudlz-primary [&_a]:underline
`

/**
 * Renders a Strapi richtext (Markdown) SEO copy block.
 *
 * Server component: the markdown → HTML → sanitize pipeline runs once per
 * request and the result ships in the initial HTML, same as everything else
 * on these pages.
 */
export default function SeoContent({
  content,
  className = "",
}: {
  content?: string | null
  className?: string
}) {
  if (!content?.trim()) return null

  return (
    <section className={`kudlz-container py-10 ${className}`}>
      <ReadMore>
        <div
          className={`max-w-[75ch] ${PROSE_CLASS}`}
          dangerouslySetInnerHTML={{ __html: markdownToSafeHtml(content) }}
        />
      </ReadMore>
    </section>
  )
}
