"use client"

/**
 * The app's bottom tab bar, reproduced for narrow viewports only. On md+ the
 * same destinations live in the sticky top nav instead (see TopNav), which
 * is why this is hidden rather than duplicated there.
 *
 * No Cart tab: the phone header's cart button beside the search field
 * (MobileCartButton in the root layout) is on every page, and a second one
 * here put two carts on screen.
 */

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, Grid, User } from "@/components/icons"

const TABS = [
  { href: "/", label: "Home", Icon: Home },
  { href: "/products", label: "Products", Icon: Grid },
  { href: "/profile", label: "Profile", Icon: User },
]

export default function TabBar() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="Main"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-kudlz-border bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="flex items-stretch">
        {TABS.map(({ href, label, Icon }) => {
          const isActive =
            href === "/" ? pathname === "/" : pathname.startsWith(href)
          return (
            <li key={href} className="flex-1">
              <Link
                prefetch={false}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={`flex flex-col items-center gap-1 px-1 pb-2 pt-2 text-xs font-semibold ${
                  isActive ? "text-kudlz-primary" : "text-kudlz-muted"
                }`}
              >
                <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
