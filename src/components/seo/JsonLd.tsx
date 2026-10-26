/**
 * Renders one or more schema.org objects as `<script type="application/ld+json">`
 * tags. Server component — this ships in the initial HTML, not injected after
 * hydration, so a crawler that doesn't run JS still sees it.
 *
 * `<` is escaped to its unicode escape: JSON.stringify never escapes it, and an
 * unescaped `</script>` inside a string value (a product description, a review
 * body) would otherwise close the tag early and break the rest of the page.
 */
export default function JsonLd({ data }: { data: object | object[] }) {
  const items = Array.isArray(data) ? data : [data]

  return (
    <>
      {items.map((item, index) => (
        <script
          key={index}
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(item).replace(/</g, "\\u003c"),
          }}
        />
      ))}
    </>
  )
}
