"use client"

import { useEffect, useRef } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useAuth } from "@/context/AuthContext"

/**
 * Redirects signed-out visitors to sign-in, mirroring the guard the app runs at
 * the top of its Orders, Addresses and Checkout screens. The current path is
 * passed as `next` so the customer resumes where they were aiming.
 *
 * Returns `isReady` — false while the token is still being restored from
 * storage, so callers can hold off rendering instead of flashing empty state.
 */
export function useRequireAuth() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`)
    }
  }, [isLoading, user, router, pathname])

  return { user, isReady: !isLoading && !!user }
}

/**
 * The reverse guard for /login and /register: a visitor who is already signed
 * in when the page loads goes to `next` (QA BUG-14). Keyed on `isLoading`
 * only, so signing in or registering on the page itself doesn't re-trigger it
 * (registration continues to onboarding).
 */
export function useRedirectIfSignedIn(next: string) {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  /*
   * Only the first settled check counts: someone who arrived already signed in.
   * Signing in or up on the page flips isLoading again, and redirecting then
   * raced the page's own redirect — a new signup was sent to /profile instead
   * of the pet profile.
   */
  const checked = useRef(false)

  useEffect(() => {
    if (isLoading || checked.current) return
    checked.current = true
    if (user) router.replace(next)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading])
}
