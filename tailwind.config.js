/**
 * KUDLZ — web design tokens (brand kit 2026).
 *
 * Navy #00025A, White, Soft mist #F2F3F8, Orange #FF7B00 — about 60/30/10.
 * Brand colours read the --k-* channels in globals.css, which the Dog / Cat
 * switch re-points (PET THEME there). The legacy names (coral, amber) now hold
 * orange; orange is too light for small text, so use `coral-ink` when it is text,
 * and put navy (never white) on orange fills.
 */
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      /* small text 1px up from Tailwind's defaults, for readability */
      fontSize: {
        xs: ["0.8125rem", { lineHeight: "1.125rem" }],
        sm: ["0.9375rem", { lineHeight: "1.375rem" }],
      },
      colors: {
        kudlz: {
          /* Brand navy — primary buttons, nav, headings */
          primary: "rgb(var(--k-primary) / <alpha-value>)",
          dark: "rgb(var(--k-dark) / <alpha-value>)",
          darker: "rgb(var(--k-darker) / <alpha-value>)",
          deepest: "rgb(var(--k-deepest) / <alpha-value>)",
          tint: "rgb(var(--k-surface) / <alpha-value>)",
          /* Text ramp, navy-grey (no pure black) */
          ink: "rgb(var(--k-primary) / <alpha-value>)",
          body: "rgb(var(--k-body) / <alpha-value>)",
          subtle: "rgb(var(--k-subtle) / <alpha-value>)",
          muted: "rgb(var(--k-muted) / <alpha-value>)",
          faint: "rgb(var(--k-faint) / <alpha-value>)",
          /* Surfaces */
          bg: "rgb(var(--k-bg) / <alpha-value>)",
          surface: "rgb(var(--k-surface) / <alpha-value>)",
          border: "rgb(var(--k-border) / <alpha-value>)",
          divider: "rgb(var(--k-divider) / <alpha-value>)",
          hairline: "#e3e4ed",
          /* Status */
          success: "#63649a",
          danger: "#b4482f",
          /* Promo card (was amber) — coral wash with brown ink */
          "amber-from": "rgb(var(--k-coral-light) / <alpha-value>)",
          "amber-to": "rgb(var(--k-coral-soft) / <alpha-value>)",
          "amber-ink": "rgb(var(--k-primary) / <alpha-value>)",
          "amber-body": "rgb(var(--k-dark) / <alpha-value>)",
          "amber-icon": "rgb(var(--k-coral) / <alpha-value>)",
          /* Accents */
          coral: "rgb(var(--k-coral) / <alpha-value>)",
          "coral-ink": "rgb(var(--k-coral-ink) / <alpha-value>)",
          "coral-light": "rgb(var(--k-coral-light) / <alpha-value>)",
          "coral-soft": "rgb(var(--k-coral-soft) / <alpha-value>)",
          teal: "#adaeca",
          "teal-ink": "#595a93",
          "teal-light": "#f2f3f8",
          violet: "#595a93",
          "violet-light": "#f2f3f8",
        },
      },
      backgroundImage: {
        /* Brand header gradient: deep navy to Navy */
        "kudlz-header": "linear-gradient(135deg, rgb(var(--k-darker)) 0%, rgb(var(--k-primary)) 100%)",
        /* Hero promo wash: coral tint */
        "kudlz-hero": "linear-gradient(135deg, rgb(var(--k-coral-light)) 0%, rgb(var(--k-coral-soft) / 0.6) 100%)",
        /* Web-only gradients for new sections without a mobile counterpart */
        "kudlz-violet": "linear-gradient(135deg, #595a93 0%, #adaeca 100%)",
        "kudlz-teal": "linear-gradient(135deg, #595a93 0%, #adaeca 100%)",
        "kudlz-sunset": "linear-gradient(135deg, rgb(var(--k-coral)) 0%, rgb(var(--k-coral-soft)) 100%)",
      },
      borderRadius: {
        /* Mobile borderRadius values that Tailwind's scale doesn't cover */
        "kudlz-card": "14px",
        "kudlz-tile": "18px",
        "kudlz-hero": "linear-gradient(135deg, rgb(var(--k-coral-light)) 0%, rgb(var(--k-coral-soft) / 0.6) 100%)",
        "kudlz-header": "linear-gradient(135deg, rgb(var(--k-darker)) 0%, rgb(var(--k-primary)) 100%)",
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: [
          "var(--font-body)",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        blob: {
          "0%, 100%": { transform: "translate(0, 0) scale(1)" },
          "33%": { transform: "translate(12px, -18px) scale(1.08)" },
          "66%": { transform: "translate(-14px, 10px) scale(0.95)" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        /* The department hero's stickers bob; --float-rotate keeps each one's tilt. */
        float: {
          "0%, 100%": { transform: "translateY(0) rotate(var(--float-rotate, 0deg))" },
          "50%": { transform: "translateY(-8px) rotate(var(--float-rotate, 0deg))" },
        },
        /* The Dogs/Cats mega menu dropping in, and the phone menu's drill-in panel. */
        "menu-in": {
          "0%": { opacity: "0", transform: "translateY(-6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "panel-in": {
          "0%": { transform: "translateX(100%)" },
          "100%": { transform: "translateX(0)" },
        },
        /* The shortlist's rotation timer; its duration is set inline. */
        progress: {
          "0%": { transform: "scaleX(0)" },
          "100%": { transform: "scaleX(1)" },
        },
        /* A light sweep across the nav's Offers pill; idles most of the cycle. */
        shimmer: {
          "0%": { transform: "translateX(-120%)" },
          "40%, 100%": { transform: "translateX(220%)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.6s ease-out both",
        blob: "blob 9s ease-in-out infinite",
        marquee: "marquee 22s linear infinite",
        float: "float 6s ease-in-out infinite",
        "spin-slow": "spin 24s linear infinite",
        "menu-in": "menu-in 180ms ease-out both",
        "panel-in": "panel-in 240ms cubic-bezier(0.2, 0.8, 0.2, 1) both",
        shimmer: "shimmer 3s ease-in-out infinite",
      },
    },
  },
  plugins: [],
}
