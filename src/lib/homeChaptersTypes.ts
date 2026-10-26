export interface HomeGuide {
  title: string
  href: string
  image: string
  category: string
  readMinutes?: number
  species: "dog" | "cat" | null
}

export interface HomeHelpFaq {
  question: string
  answerHtml: string
  searchText: string
  topic: string
}
