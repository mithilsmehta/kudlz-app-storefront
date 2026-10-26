"use client"
// h1-check: expected 2 (the account overview heading and the section heading are
// separate branches of the profile page and never render together)

/**
 * /profile/subscriptions — the customer's Subscribe & Save subscriptions.
 *
 * Same frame as the other account pages (AccountSubPage: sign-in guard, back
 * bar, account nav); everything else is in components/account/Subscriptions.
 */

import ProfilePage from "@/components/profile-design/Profile"
import Spinner from "@/components/Spinner"
import { useRequireAuth } from "@/lib/useRequireAuth"
import Subscriptions from "@/components/account/Subscriptions"

export default function SubscriptionsPage() {
  const { isReady } = useRequireAuth()
  return (
    <ProfilePage accountSection={{
      title: "Subscriptions",
      description: "Their favourites, right on time. A little less remembering, a little more together.",
      content: isReady ? <Subscriptions /> : <div className="pf-section-loading"><Spinner label="Loading subscriptions" /></div>,
    }} />
  )
}
