"use client"

/**
 * Change Password — port of apps/mobile-ios/app/change-password.tsx.
 *
 * The current password is required, and that requirement is the whole security
 * value of this page: without it, a browser left signed in is enough to lock the
 * real owner out. The backend enforces it too — this is not a client-side
 * courtesy.
 *
 * Framed by AccountSubPage like every other account page. It used to render a
 * bare ScreenHeader and its own auth guard, which left it as a form floating on
 * an empty page with no nav rail — the one account screen you could not get out
 * of without the browser's back button.
 */

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Check, CheckCircle, Eye, EyeOff, Lock } from "@/components/icons"
import { changeCustomerPassword } from "@/lib/api"
import AccountSubPage from "@/components/account/AccountSubPage"
import Spinner from "@/components/Spinner"
import ErrorBanner from "@/components/ErrorBanner"
import FormField from "@/components/FormField"

const MIN_LENGTH = 8

/** Matches the eyebrow above each card on /account-settings. */
function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-2 mt-2 text-xs font-bold uppercase tracking-wide text-[#7374a4]">
      {children}
    </h2>
  )
}

/**
 * One live rule. Shown rather than only enforced on submit: the three reasons
 * this form can be rejected are all knowable while typing, so making someone
 * submit to discover them is a round trip spent on nothing.
 */
function Rule({ met, children }: { met: boolean; children: React.ReactNode }) {
  return (
    <li
      className={`flex items-center gap-2 text-[12.5px] ${
        met ? "font-medium text-kudlz-primary" : "text-[#7e7fab]"
      }`}
    >
      <span
        aria-hidden="true"
        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full transition-colors ${
          met ? "bg-kudlz-primary text-white" : "border border-[#e3e4ed] bg-white"
        }`}
      >
        {met && <Check className="h-2.5 w-2.5" />}
      </span>
      {children}
    </li>
  )
}

export default function ChangePasswordPage() {
  const router = useRouter()

  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [reveal, setReveal] = useState(false)
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  /* The same three conditions handleSubmit enforces, so the checklist cannot
     drift from what the form actually accepts. */
  const longEnough = newPassword.length >= MIN_LENGTH
  const isDifferent = Boolean(newPassword) && newPassword !== currentPassword
  const matches = Boolean(newPassword) && newPassword === confirmPassword

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!currentPassword || !newPassword) {
      setError("Enter your current and new password.")
      return
    }
    if (newPassword.length < MIN_LENGTH) {
      setError(`Your new password must be at least ${MIN_LENGTH} characters.`)
      return
    }
    // Caught here as well as in the backend so the customer is told before the
    // round trip, and told about the field rather than about a rejected request.
    if (newPassword === currentPassword) {
      setError("Your new password must be different from your current one.")
      return
    }
    if (newPassword !== confirmPassword) {
      setError("Re-enter your new password to confirm it.")
      return
    }

    setIsBusy(true)
    try {
      await changeCustomerPassword(currentPassword, newPassword)
      setDone(true)
      setTimeout(() => router.push("/account-settings"), 1400)
    } catch (err: any) {
      setError(err?.message || "Could not change your password. Please try again.")
    } finally {
      setIsBusy(false)
    }
  }

  if (done) {
    return (
      <AccountSubPage title="Change Password">
        <div className="mx-auto max-w-2xl">
          <div className="rounded-[14px] border border-kudlz-border bg-white p-8 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f2f3f8]">
              <CheckCircle className="h-7 w-7 text-green-700" aria-hidden="true" />
            </span>
            <h2 className="kudlz-heading mt-4 text-[21px] leading-tight">
              Password changed
            </h2>
            <p className="mx-auto mt-2 max-w-[38ch] text-[13.5px] leading-relaxed text-[#7374a4]">
              Use your new password next time you sign in. Taking you back to your
              account settings&hellip;
            </p>
          </div>
        </div>
      </AccountSubPage>
    )
  }

  return (
    <AccountSubPage title="Change Password">
      <div className="mx-auto max-w-2xl">
        <SectionLabel>Sign-in &amp; security</SectionLabel>

        <form
          onSubmit={handleSubmit}
          className="rounded-[14px] border border-kudlz-border bg-white p-4 md:p-5"
        >
          <div className="mb-5 flex items-start gap-3.5 border-b border-kudlz-divider pb-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-kudlz-surface">
              <Lock className="h-5 w-5 text-kudlz-primary" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="kudlz-heading text-[17px] leading-tight md:text-[19px]">
                Change password
              </h3>
              <p className="mt-1 text-[13px] leading-relaxed text-[#7374a4]">
                Enter your current password to confirm it&apos;s you, then pick a new
                one.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <FormField
              label="Current password"
              type={reveal ? "text" : "password"}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
            />
            <FormField
              label="New password"
              type={reveal ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 characters"
              autoComplete="new-password"
            />
            <FormField
              label="Confirm new password"
              type={reveal ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter the new password"
              autoComplete="new-password"
            />
          </div>

          {/* Only once there is something to judge — an empty form does not
              need three grey crosses telling it so. */}
          {newPassword.length > 0 && (
            <ul className="mt-4 space-y-2 rounded-[10px] bg-[#f2f3f8] px-3.5 py-3">
              <Rule met={longEnough}>At least {MIN_LENGTH} characters</Rule>
              <Rule met={isDifferent}>Different from your current password</Rule>
              <Rule met={matches}>Both new entries match</Rule>
            </ul>
          )}

          <button
            type="button"
            onClick={() => setReveal((r) => !r)}
            aria-pressed={reveal}
            className="
              mt-4 inline-flex items-center gap-1.5 rounded-full border border-kudlz-border
              bg-white px-3 py-1.5 text-[12px] font-semibold text-kudlz-primary
              transition-colors hover:border-[#4a4b8a] hover:bg-[#f2f3f8]
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary
              focus-visible:ring-offset-2 focus-visible:ring-offset-white
            "
          >
            {reveal ? (
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {reveal ? "Hide passwords" : "Show passwords"}
          </button>

          <ErrorBanner message={error} />

          <button
            type="submit"
            disabled={isBusy}
            className="
              mt-5 flex h-12 w-full items-center justify-center rounded-xl bg-kudlz-primary
              text-[15px] font-bold text-white transition-colors hover:bg-kudlz-dark
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kudlz-primary
              focus-visible:ring-offset-2 focus-visible:ring-offset-white
              disabled:cursor-not-allowed disabled:bg-kudlz-primary/40
              md:w-auto md:px-8
            "
          >
            {isBusy ? (
              <Spinner className="h-5 w-5 text-white" label="Updating" />
            ) : (
              "Update password"
            )}
          </button>
        </form>

        {/*
          Said out loud because the opposite is the common assumption. Medusa's
          customer tokens are stateless JWTs, so there is no server-side session
          to revoke and a password change cannot sign other devices out.

          Outside the card, in the same muted note style /account-settings uses
          under its fields — it is a caveat about the action, not a field.
        */}
        <p className="mb-6 mt-3 px-1 text-xs leading-relaxed text-[#7e7fab]">
          Changing your password does not sign you out on other devices. Tokens
          already issued stay valid until they expire.
        </p>
      </div>
    </AccountSubPage>
  )
}
