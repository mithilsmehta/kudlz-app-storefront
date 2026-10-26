/**
 * Features that are built but switched off for launch.
 *
 * REFERRALS — Refer & Earn is deferred to phase 2 (decided 2026-10-10). The
 * pages, components, API calls and backend all stay in place; with this off,
 * sign-up has no referral step and redeems no code, the wallet shows no Refer &
 * Earn panel, and /referrals and /r/[code] go to the home page. Turn it back on
 * here (and in apps/mobile-ios/src/lib/features.ts for the app), and switch
 * referrals on in admin.
 */
export const REFERRALS_ENABLED = false
