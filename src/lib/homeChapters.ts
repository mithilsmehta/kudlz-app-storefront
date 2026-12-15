import { getArticles, articleHref, articleSpecies, renderArticle } from "./articles"
import { FAQ_CATEGORIES } from "./faqContent"
import { getFaqs, type StrapiFaqEntry } from "./strapi"
import type { HomeGuide, HomeHelpFaq } from "./homeChaptersTypes"

/** Use the same authored sources as the care hub and FAQ page; send only card data to the client. */
export async function getHomeChapters(homeFaqs: StrapiFaqEntry[]) {
  const [articles, cmsFaqs] = await Promise.all([getArticles(), getFaqs()])
  const titles = new Map(FAQ_CATEGORIES.map(group => [group.key, group.title]))
  const source = homeFaqs.length
    ? homeFaqs.map(faq => ({ ...faq, topic: "Shopping with Kudlz" }))
    : cmsFaqs.length
      ? cmsFaqs.map(faq => ({ ...faq, topic: titles.get(faq.category) || faq.category.replaceAll("_", " ") }))
      : FAQ_CATEGORIES.flatMap(group => group.faqs.slice(0, 2).map(faq => ({ ...faq, topic: group.title })))
  const helpFaqs: HomeHelpFaq[] = source.map(faq => {
    const answerHtml = renderArticle(faq.answer).html
    return { question: faq.question, answerHtml, topic: faq.topic, searchText: `${faq.question} ${answerHtml.replace(/<[^>]*>/g, " ")}`.toLowerCase() }
  })
  const selected = new Map<string, (typeof articles)[number]>()
  for (const pet of ["dog", "cat"] as const) {
    articles.filter(article => articleSpecies(article) === "both" || articleSpecies(article) === pet).slice(0, 3).forEach(article => selected.set(article.slug, article))
  }
  // No cover image: pick a matching stock photo from public/images/guides by topic, then species, so cards do not all share one picture.
  const fallbackImage = (text: string, species: string) => /vaccin|vet|health|disease|illness|worm|tick|flea/i.test(text) ? "/images/guides/vet.webp"
    : /sleep|rest|calm|anxiety/i.test(text) ? "/images/guides/sleep.webp"
    : /walk|exercise|train|outdoor/i.test(text) ? "/images/guides/walk.webp"
    : /kitten|play/i.test(text) ? "/images/guides/kittenPlay.webp"
    : /puppy|adult|age|stage/i.test(text) ? "/images/guides/pupAdult.webp"
    : species === "cat" ? "/images/guides/catBowl.webp" : "/images/guides/kibbleBowl.webp"
  const guides: HomeGuide[] = [...selected.values()].map(article => {
    const species = articleSpecies(article)
    return { title: article.title, href: articleHref(article), image: article.coverImageUrl || fallbackImage(`${article.title} ${article.category ?? ""}`, species), category: article.category || "Everyday care", readMinutes: article.content ? Math.max(1, Math.ceil(article.content.split(/\s+/).length / 200)) : undefined, species: species === "both" ? null : species }
  })
  return { helpFaqs, guides }
}
