"use client"

/**
 * ============================================================
 * KUDLZ POINTS
 * ============================================================
 *
 * The loyalty panel, on its own route — balance, what a point is worth, and the
 * ledger of how each one was earned or spent.
 *
 * As with the wallet page, `onSummary` is not passed: it reported the balance up
 * to the account overview's stat tile, and there is no tile on this page.
 */

import AccountSubPage from "@/components/account/AccountSubPage"
import LoyaltyPoints from "@/components/LoyaltyPoints"

export default function PointsPage() {
  return (
    <AccountSubPage title="KUDLZ Points">
      <LoyaltyPoints signedIn />
    </AccountSubPage>
  )
}
