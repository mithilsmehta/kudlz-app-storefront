/**
 * Static content for homepage sections that have no Medusa-backed data model
 * yet (dog breeds, blog posts, brand directory). Unlike
 * lib/config.ts, none of this describes real store state — it's placeholder
 * copy for sections a future CMS or backend feature could replace.
 */

/**
 * Dog breeds offered as a filter facet and in the homepage strip.
 *
 * This is now a VIEW over lib/breeds.ts rather than a second list. It used to
 * be the list, and it had drifted from both the catalogue and the other three
 * places breeds were defined — most visibly, its `labrador` slug did not match
 * the catalogue's `labrador-retriever` tag, so the Labrador filter matched none
 * of the store's eight Labrador products. Re-exporting keeps every caller
 * (FilterPanel, FilterChips, /products) working unchanged while there is only
 * one place a breed can be added or renamed.
 */

import { breedFilterOptions } from "@/lib/breeds"

export interface Breed {
  name: string
  slug: string
}

export const BREEDS: Breed[] = breedFilterOptions()

export interface BlogPost {
  title: string
  category: string
}

export const BLOG_POSTS: BlogPost[] = [
  {
    title: "How much should you really be feeding your dog?",
    category: "Nutrition",
  },
  {
    title: "5 signs your cat's litter box setup needs a change",
    category: "Cat Care",
  },
  {
    title: "Monsoon grooming: keeping your pet's coat healthy",
    category: "Grooming",
  },
]
