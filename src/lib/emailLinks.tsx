import type { ReactNode } from "react"

/**
 * Every email address on the site opens a Gmail compose window addressed to it,
 * in a new tab, instead of relying on a mail app being set up (a mailto: link does
 * nothing on many desktops).
 */

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g

export const gmailComposeUrl = (email: string, subject?: string): string =>
  `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}${
    subject ? `&su=${encodeURIComponent(subject)}` : ""
  }`

/** One email address as a link. */
export function EmailLink({ email, className, children }: { email: string; className?: string; children?: ReactNode }) {
  return (
    <a
      href={gmailComposeUrl(email)}
      target="_blank"
      rel="noopener noreferrer"
      className={className ?? "font-semibold text-[#2e2f77] underline-offset-2 hover:underline"}
    >
      {children ?? email}
    </a>
  )
}

/** Plain text in, the same text out with every email address turned into a link. */
export function linkifyEmails(text: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(EMAIL)) {
    const at = m.index ?? 0
    if (at > last) out.push(text.slice(last, at))
    out.push(<EmailLink key={`${at}-${m[0]}`} email={m[0]} />)
    last = at + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out.length ? out : [text]
}

const LINK_ATTRS = 'target="_blank" rel="noopener noreferrer"'

/**
 * The same for HTML that is already built (FAQ answers are rendered from markdown):
 * bare addresses become links, and an existing mailto: link is pointed at Gmail too.
 * Addresses inside an <a> are left as they are.
 */
export function linkifyEmailsInHtml(html: string): string {
  const withMailto = html.replace(
    /<a\s+([^>]*?)href="mailto:([^"?]+)[^"]*"([^>]*)>/gi,
    (_m, before: string, email: string, after: string) =>
      `<a ${before}href="${gmailComposeUrl(decodeURIComponent(email))}" ${LINK_ATTRS}${after ? " " + after.trim() : ""}>`
  )
  let inAnchor = false
  return withMailto
    .split(/(<[^>]+>)/g)
    .map((part) => {
      if (part.startsWith("<")) {
        if (/^<a[\s>]/i.test(part)) inAnchor = true
        else if (/^<\/a\s*>/i.test(part)) inAnchor = false
        return part
      }
      return inAnchor ? part : part.replace(EMAIL, (e) => `<a href="${gmailComposeUrl(e)}" ${LINK_ATTRS}>${e}</a>`)
    })
    .join("")
}
