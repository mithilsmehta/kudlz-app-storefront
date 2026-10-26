import type { CSSProperties } from "react"

import type { DepartmentPet } from "@/lib/petDepartment"

/**
 * The only visual difference between the Dogs and Cats stores: a palette,
 * set as CSS variables on the page wrapper and read by every section.
 *
 * Four brand colours only (navy, white, Soft mist, orange): both stores sit on
 * mist and white with navy ink and one orange highlight; the deep band is
 * orange with navy text for dogs, navy with white text for cats. Buttons,
 * prices and the logo never change colour.
 *
 *   --dept-ground         arches, section grounds
 *   --dept-ground-strong  hover and pressed grounds, outlines on ground
 *   --dept-soft           the palest band behind whole sections
 *   --dept-ink            display headings
 *   --dept-highlight      the one highlighted word, numerals (large type only)
 *   --dept-accent         small accent text — AA on white and on --dept-soft
 *   --dept-deep           the dark Care desk band
 *   --dept-deep-ink       text on --dept-deep
 *   --dept-line           hairlines, kolam dots
 */
export const DEPARTMENT_THEME: Record<DepartmentPet, CSSProperties> = {
  dogs: {
    "--dept-ground": "#f2f3f8",
    "--dept-ground-strong": "#e1e1eb",
    "--dept-soft": "#ffffff",
    "--dept-ink": "#00025a",
    "--dept-highlight": "#ff7b00",
    "--dept-accent": "#00025a",
    "--dept-deep": "#ff7b00",
    "--dept-deep-ink": "#00025a",
    "--dept-line": "#e1e1eb",
  } as CSSProperties,
  cats: {
    "--dept-ground": "#f2f3f8",
    "--dept-ground-strong": "#e1e1eb",
    "--dept-soft": "#ffffff",
    "--dept-ink": "#00025a",
    "--dept-highlight": "#ff7b00",
    "--dept-accent": "#00025a",
    "--dept-deep": "#00025a",
    "--dept-deep-ink": "#ffffff",
    "--dept-line": "#e1e1eb",
  } as CSSProperties,
}
