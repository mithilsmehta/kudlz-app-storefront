"use client"

/**
 * The "Certified" mark on a product's artwork, and the certificate of
 * authenticity it opens.
 *
 * On the wording: this is deliberately KUDLZ's own assurance about how it
 * sources and ships, signed by KUDLZ — not a statement attributed to the
 * manufacturer. A certificate that reads "<Brand> authenticates that KUDLZ is
 * an authorized seller" would be putting a claim in a real company's mouth that
 * only that company can make, on a live storefront. Everything below is a
 * promise KUDLZ makes about itself, which is ours to make and ours to keep.
 *
 * The same certificate is shown on every product; the copy is the approved
 * KUDLZ certificate artwork, rebuilt as markup so it stays crisp and readable.
 */

import { usePageCopy } from "@/lib/useSiteContent"
import Image from "next/image"
import { useCallback, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"

import { Shield, X } from "@/components/icons"
import { useFocusTrap } from "@/lib/useFocusTrap"

/** The certificate's palette — the KUDLZ brown and the coral of its tagline. */
const BROWN = "#222370"
const CORAL = "#ff7b00"

const PROMISES = ["Authentic Products", "Honest Pricing", "Trusted Care"]

/** The round "Authentic · 100% Quality Products" stamp in the corner. */
function AuthenticSeal({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <defs>
        <path id="seal-top" d="M 34 100 A 66 66 0 0 1 166 100" />
        <path id="seal-bottom" d="M 24 100 A 76 76 0 0 0 176 100" />
      </defs>
      <circle cx="100" cy="100" r="98" fill={BROWN} />
      <circle cx="100" cy="100" r="90" fill="none" stroke={CORAL} strokeWidth="2" strokeDasharray="3 3" />
      <circle cx="100" cy="100" r="50" fill="none" stroke={CORAL} strokeWidth="3" />
      <text fill={CORAL} fontSize="22" fontWeight="800" letterSpacing="2" textAnchor="middle">
        <textPath href="#seal-top" startOffset="50%">AUTHENTIC</textPath>
      </text>
      <text fill={CORAL} fontSize="23" fontWeight="800" letterSpacing="3" textAnchor="middle">
        <textPath href="#seal-bottom" startOffset="50%">PRODUCTS</textPath>
      </text>
      <text x="100" y="138" fill={CORAL} fontSize="12" fontWeight="800" textAnchor="middle">
        100% QUALITY
      </text>
      <path d="M 80 98 L 95 113 L 124 80" fill="none" stroke={CORAL} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <text x="30" y="106" fill={CORAL} fontSize="14" textAnchor="middle">★</text>
      <text x="170" y="106" fill={CORAL} fontSize="14" textAnchor="middle">★</text>
    </svg>
  )
}

export default function ProductCertificate({
  productName,
  className = "",
}: {
  productName: string
  /** Accepted for the callers' sake; the certificate reads the same for every product. */
  brand?: string | null
  className?: string
}) {
  const [isOpen, setIsOpen] = useState(false)
  const t = usePageCopy("shop")

  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const trapRef = useRef<HTMLDivElement>(null)
  useFocusTrap(trapRef, isOpen)
  // Where focus was before the dialog opened, so closing returns the keyboard
  // to the badge rather than dumping it at the top of the document.
  const openerRef = useRef<HTMLElement | null>(null)

  const open = () => {
    openerRef.current = document.activeElement as HTMLElement
    setIsOpen(true)
  }

  const close = useCallback(() => {
    setIsOpen(false)
    openerRef.current?.focus()
  }, [])

  /*
   * Esc to dismiss, and the page behind held still while the dialog is up —
   * without the scroll lock, a phone scrolls the product page under the
   * overlay, which makes the dialog feel detached from the page.
   */
  useEffect(() => {
    if (!isOpen) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close()
    }

    document.addEventListener("keydown", onKeyDown)

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    closeButtonRef.current?.focus()

    return () => {
      document.removeEventListener("keydown", onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen, close])

  return (
    <>
      {/* ========================================================
          BADGE
         ======================================================== */}

      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        aria-label={`${productName}: view certificate of authenticity`}
        className={`
          inline-flex
          items-center
          gap-1.5

          rounded-full

          bg-white

          py-1.5
          pl-2.5
          pr-3

          text-[12px]
          font-semibold

          text-kudlz-primary

          shadow-[0_4px_14px_rgba(0,2,90,0.12)]

          transition-all

          hover:bg-kudlz-surface

          focus:outline-none
          focus-visible:ring-2
          focus-visible:ring-[#474888]
          focus-visible:ring-offset-2

          ${className}
        `}
      >
        <Shield className="h-3.5 w-3.5 text-kudlz-coral" aria-hidden="true" />
        {t("shop.product.genuine", "100% genuine")}
      </button>

      {/* ========================================================
          CERTIFICATE

          Portalled to <body>: the badge sits inside the gallery column,
          whose stacking context capped the overlay's z-index, so the pack
          selector cards in the buy box painted over the open certificate.
         ======================================================== */}

      {isOpen && createPortal(
        <div
          className="
            fixed
            inset-0
            z-[60]

            flex
            items-center
            justify-center

            overflow-y-auto

            bg-[#0d0f62]/60

            p-4

            backdrop-blur-[2px]
          "
          // Backdrop only — a click that started inside the card and drifted
          // out should not close it, which is why this is on the overlay and
          // the card below stops propagation.
          onClick={close}
        >
          <div ref={trapRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="certificate-heading"
            onClick={(e) => e.stopPropagation()}
            className="
              relative

              my-auto

              w-full
              max-w-[560px]

              overflow-hidden

              rounded-[20px]

              bg-white

              shadow-[0_20px_60px_rgba(2,4,91,0.30)]
            "
          >
            <button
              ref={closeButtonRef}
              type="button"
              onClick={close}
              aria-label={t("shop.product.certificate-close", "Close certificate")}
              className="
                absolute
                right-4
                top-4

                flex
                h-9
                w-9
                items-center
                justify-center

                rounded-full

                border
                border-[#dfdfea]

                bg-white

                text-[#64659b]

                transition-colors

                hover:bg-kudlz-surface
                hover:text-kudlz-primary

                focus:outline-none
                focus-visible:ring-2
                focus-visible:ring-[#4e508d]
              "
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="px-6 pb-7 pt-8 md:px-10 md:pb-9 md:pt-10">
              <div className="flex items-start justify-between gap-3 pr-10">
                <h2
                  id="certificate-heading"
                  className="font-display text-[26px] font-extrabold uppercase leading-[1.05] md:text-[34px]"
                  style={{ color: BROWN }}
                >
                  {t("shop.product.certificate-of", "Certificate of")}
                  <br />
                  <span style={{ color: CORAL }}>{t("shop.product.certificate-authenticity", "Authenticity")}</span>
                </h2>

                <AuthenticSeal className="h-20 w-20 shrink-0 md:h-24 md:w-24" />
              </div>

              <div className="mt-6 space-y-4 text-[15px] leading-[1.6] md:text-[16px]" style={{ color: BROWN }}>
                <p>{t("shop.product.certificate-p1", "Kudlz hereby certifies that all products listed and sold on the Kudlz platform are 100% authentic, genuine, and sourced directly from verified manufacturers.")}</p>

                <p className="font-bold">{t("shop.product.certificate-p2", "At Kudlz, authenticity is not just a claim – it’s a commitment.")}</p>

                <p>{t("shop.product.certificate-p3", "We stand by our promise to deliver original products at the right price, ensuring complete peace of mind for every pet parent.")}</p>
              </div>

              {/* ====================================================
                  KUDLZ PROMISE
                 ==================================================== */}

              <div className="mt-6 flex flex-wrap items-center gap-4">
                <span
                  className="py-2 pl-4 pr-7 text-[16px] font-bold text-white md:text-[17px]"
                  style={{
                    backgroundColor: CORAL,
                    clipPath: "polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%)",
                  }}
                >
                  {t("shop.product.certificate-promise", "Kudlz Promise")}
                </span>

                <ul
                  className="border-l-2 pl-4 text-[15px] font-bold leading-snug md:text-[16px]"
                  style={{ borderColor: CORAL, color: BROWN }}
                >
                  {[t("shop.product.promise-1", PROMISES[0]), t("shop.product.promise-2", PROMISES[1]), t("shop.product.promise-3", PROMISES[2])].map((promise) => (
                    <li key={promise}>{promise}</li>
                  ))}
                </ul>
              </div>

              {/* ====================================================
                  SIGNATURE
                 ==================================================== */}

              <div className="mt-7">
                <Image
                  src="/images/logo/kudlz-logo-navy.svg"
                  alt="KUDLZ"
                  width={1303}
                  height={378}
                  className="h-[51px] w-auto"
                />
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
