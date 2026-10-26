/**
 * ============================================================
 * SHARED KUDLZ SCREEN HEADER
 * ============================================================
 *
 * A page title, and nothing else.
 *
 * ── THE BACK BUTTON WAS REMOVED FROM HERE ─────────────────────────────────
 *
 * It used to render a "Back" control that called `router.back()`, falling back
 * to a per-page `fallbackHref` when there was no history to go back to. Two
 * problems with it:
 *
 *   - It was inconsistent. /wishlist hid this header above `md`, so that page
 *     had no back button on a desktop while every other page did. Users noticed.
 *   - It duplicated the browser. Every browser and every phone already has a
 *     back gesture that works everywhere, including on the pages this control
 *     never appeared on, and the account area has a nav rail for moving between
 *     its own pages.
 *
 * Removing it here fixes every page at once, which is the point of the component
 * — there is no page left that can drift back out of step.
 *
 * The `fallbackHref` prop went with it. It is still accepted and ignored, so the
 * dozen call sites that pass it keep compiling; new call sites should not pass
 * it, and it can be swept when someone is next in those files.
 *
 * NO LONGER A CLIENT COMPONENT. With the router gone this renders identically
 * on the server, so the "use client" directive and the useRouter import are
 * both unnecessary — one less component hydrating on every page that uses it.
 */

export default function ScreenHeader({
  title,
  as: Heading = 'h1',
}: {
  title: string
  /** @deprecated Ignored since the back button was removed. */
  fallbackHref?: string
  /** Heading level to render. Defaults to h1; pass 'h2' when the page already has its own h1. */
  as?: 'h1' | 'h2'
}) {
  return (
    <div
      className="
        border-b
        border-[#f2f3f8]

        bg-kudlz-bg

        md:border-b-0
        md:bg-transparent
      "
    >
      <div
        className="
          kudlz-container

          flex
          h-14
          items-center

          md:h-auto
          md:pt-7
        "
      >
        <Heading
          className="
            min-w-0

            flex-1

            truncate

            font-display
            text-[18px]
            font-semibold

            text-kudlz-primary

            md:text-[27px]
          "
        >
          {title}
        </Heading>
      </div>
    </div>
  )
}
