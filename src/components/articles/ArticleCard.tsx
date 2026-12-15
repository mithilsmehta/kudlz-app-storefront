/**
 * The one way a guide is shown as a card — the Pet Care Journal (/blog),
 * KUDLZ Care and the "more guides" row under a guide all use these, so a
 * guide looks the same wherever it is listed.
 */

import Image from "next/image"
import Link from "next/link"

import { ArrowRight } from "@/components/icons"
import { articleHref } from "@/lib/articles"
import { readingTime } from "@/lib/kudlzCare"
import { getPageCopy, getPageImage, type StrapiArticle } from "@/lib/strapi"

const ARTICLE_FALLBACK_IMAGE = "/images/blog/nutrition-guide.webp"

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-kudlz-primary"

/** Category · reading time. Either half is left out when unknown; nothing is invented. */
export function ArticleMeta({ article, className = "" }: { article: StrapiArticle; className?: string }) {
  const minutes = readingTime(article.content)
  if (!article.category && !minutes) return null
  return (
    <p className={`flex flex-wrap items-center gap-x-2 text-[12px] font-bold uppercase tracking-[0.14em] text-kudlz-faint ${className}`}>
      {article.category && <span className="text-kudlz-coral-ink">{article.category}</span>}
      {article.category && minutes && <span aria-hidden="true">·</span>}
      {minutes && <span>{minutes}</span>}
    </p>
  )
}

/** Cover image. Strapi uploads skip the optimiser (their host isn't configured for it); local files don't. */
export async function ArticleCover({
  article,
  sizes,
  priority,
}: {
  article: StrapiArticle
  sizes: string
  priority?: boolean
}) {
  const img = await getPageImage("blog")
  const src = article.coverImageUrl || img("blog.cover-fallback", ARTICLE_FALLBACK_IMAGE)
  return (
    <Image
      src={src}
      alt=""
      fill
      sizes={sizes}
      priority={priority}
      className="object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.04]"
      unoptimized={/^https?:\/\//.test(src)}
    />
  )
}

export async function ArticleCard({
  article,
  headingLevel = 3,
}: {
  article: StrapiArticle
  headingLevel?: 2 | 3
}) {
  const t = await getPageCopy("blog")
  const Heading = headingLevel === 2 ? "h2" : "h3"
  return (
    <Link href={articleHref(article)} className={`article-card group flex h-full flex-col rounded-[22px] ${FOCUS}`}>
      <div className="relative aspect-[3/2] overflow-hidden rounded-[22px] bg-kudlz-surface">
        <ArticleCover article={article} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw" />
      </div>
      <div className="flex flex-1 flex-col px-5 pb-6 pt-5">
        <ArticleMeta article={article} />
        <Heading className="kudlz-heading mt-2 text-[20px] leading-snug tracking-[-0.01em] group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">
          {article.title}
        </Heading>
        {article.excerpt && <p className="mt-2 line-clamp-3 text-[15px] leading-6 text-kudlz-muted">{article.excerpt}</p>}
        <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-[14px] font-semibold text-kudlz-primary">
          {t("blog.read-guide", "Read guide")}
          <ArrowRight className="h-3.5 w-3.5 transition-transform motion-safe:group-hover:translate-x-1" aria-hidden="true" />
        </span>
      </div>
    </Link>
  )
}
