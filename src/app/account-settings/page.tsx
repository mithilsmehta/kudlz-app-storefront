"use client"

/**
 * Account Settings — port of apps/mobile-ios/app/account-settings.tsx.
 *
 * Split three ways by how much proof each change needs, which is also why it is
 * not one big Save button:
 *
 *   - Name and company: no proof. Saved inline here.
 *   - Email: proof that the new address is reachable, because it is also the
 *     login identifier. Own page, own two-step flow.
 *   - Mobile number: a code texted to the new number, because it is also an
 *     OTP sign-in identity. Own page (/change-phone), like email.
 *   - Password: proof of the current password. Own page.
 *
 * Delete Account sits at the bottom, visually separated, and is the only route
 * out of here that cannot be undone.
 *
 * The app's Alert.alert calls become an inline ErrorBanner for failures and a
 * transient success line for the happy path, matching how the rest of the
 * storefront handles the same prompts.
 */

import Link from "next/link"
import { realEmail } from "@/lib/placeholderEmail"
import { useEffect, useMemo, useState } from "react"
import {
  Mail,
  Smartphone,
  Lock,
  Shield,
  Trash2,
  ChevronRight,
  CheckCircle,
} from "@/components/icons"
import { useAuth } from "@/context/AuthContext"
import { useRequireAuth } from "@/lib/useRequireAuth"
import AccountSubPage from "@/components/account/AccountSubPage"
import Spinner from "@/components/Spinner"
import ErrorBanner from "@/components/ErrorBanner"
import FormField from "@/components/FormField"

export default function AccountSettingsPage() {
  const { isReady } = useRequireAuth()
  const { user, updateProfile, refreshUser } = useAuth()

  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [companyName, setCompanyName] = useState("")
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  // Re-seeds the form from the customer record whenever it changes — including
  // on the way back from the email page, so a just-changed address shows
  // immediately instead of the stale one this page loaded with.
  useEffect(() => {
    if (!user) return
    setFirstName(user.first_name || "")
    setLastName(user.last_name || "")
    setCompanyName(user.company_name || "")
  }, [user])

  // The email row is rendered from `user`, and the email page changes it on the
  // server. Re-reading on mount covers coming back here after that change.
  useEffect(() => {
    if (isReady) refreshUser()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady])

  const isDirty = useMemo(() => {
    if (!user) return false
    return (
      firstName.trim() !== (user.first_name || "") ||
      lastName.trim() !== (user.last_name || "") ||
      companyName.trim() !== (user.company_name || "")
    )
  }, [user, firstName, lastName, companyName])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSaved(false)

    // First name is what the account greets you by, so it is required (QA BUG-018).
    if (!firstName.trim()) {
      setError("Enter your first name.")
      return
    }

    setIsSaving(true)
    try {
      await updateProfile({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        company_name: companyName.trim(),
      })
      setSaved(true)
    } catch (e: any) {
      setError(e?.message || "Could not save your details. Please try again.")
    } finally {
      setIsSaving(false)
    }
  }

  /*
   * AccountSubPage owns the back bar, the nav rail and the sign-in redirect for
   * every account page, so this guard is now only about waiting for the user
   * object rather than about rendering a frame of its own.
   */
  if (!isReady || !user) {
    return (
      <AccountSubPage title="Account Settings">
        <div className="flex justify-center py-16">
          <Spinner className="h-8 w-8 text-kudlz-primary" />
        </div>
      </AccountSubPage>
    )
  }

  return (
    <AccountSubPage title="Account Settings">
      <div className="mx-auto max-w-2xl">
        <SectionLabel>Personal details</SectionLabel>
        <form
          onSubmit={handleSave}
          className="mb-6 rounded-[28px] border border-kudlz-border bg-white p-4 md:p-5"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              label="First name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="John"
              autoComplete="given-name"
              required
            />
            <FormField
              label="Last name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Doe"
              autoComplete="family-name"
            />
          </div>

          {/* <div className="mt-4">
            <FormField
              label="Company (optional)"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="For GST invoices"
              autoComplete="organization"
            />
          </div> */}

          <ErrorBanner message={error} />

          {saved && (
            <p
              role="status"
              className="mt-3 flex items-center gap-2 text-[14px] font-medium text-green-700"
            >
              <CheckCircle className="h-4 w-4" aria-hidden="true" />
              Your details have been updated.
            </p>
          )}

          <button
            type="submit"
            disabled={!isDirty || isSaving || !firstName.trim()}
            className="mt-5 flex h-12 w-full items-center justify-center rounded-xl bg-kudlz-primary text-[16px] font-bold text-white transition-colors hover:bg-kudlz-dark disabled:cursor-not-allowed disabled:bg-kudlz-primary/40 md:w-auto md:px-8"
          >
            {isSaving ? (
              <Spinner className="h-5 w-5 text-white" label="Saving" />
            ) : (
              "Save changes"
            )}
          </button>
        </form>

        <SectionLabel>Sign-in &amp; security</SectionLabel>
        <ul className="mb-6 overflow-hidden rounded-[28px] border border-kudlz-border bg-white">
          <MenuRow
            href="/change-phone"
            icon={
              <Smartphone
                className="h-5 w-5 shrink-0 text-[#4b4d70]"
                aria-hidden="true"
              />
            }
            title="Mobile number"
            value={user.phone || "Add a mobile number"}
          />
          <MenuRow
            href="/change-email"
            icon={
              <Mail
                className="h-5 w-5 shrink-0 text-[#4b4d70]"
                aria-hidden="true"
              />
            }
            title="Email address"
            value={realEmail(user.email) || "Not added"}
          />
          <MenuRow
            href="/change-password"
            icon={
              <Lock
                className="h-5 w-5 shrink-0 text-[#4b4d70]"
                aria-hidden="true"
              />
            }
            title="Password"
            value="Change your password"
          />
          <MenuRow
            href="/privacy-security"
            icon={
              <Shield
                className="h-5 w-5 shrink-0 text-[#4b4d70]"
                aria-hidden="true"
              />
            }
            title="Privacy & security"
            value="Data, tracking and permissions"
            isLast
          />
        </ul>

        <SectionLabel>Danger zone</SectionLabel>
        <div className="rounded-[28px] border border-red-200 bg-red-50/40 p-4 md:p-5">
          <h2 className="text-[16px] font-bold text-red-700">Delete account</h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-red-900/80">
            Permanently removes your profile, addresses, pets and activity
            history.
          </p>
          <Link
            href="/delete-account"
            className="mt-4 inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 text-[16px] font-bold text-[#b4482f] transition-colors hover:bg-red-100"
          >
            <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
            Delete my account
          </Link>
        </div>
      </div>
    </AccountSubPage>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-2 mt-2 text-xs font-bold uppercase tracking-wide text-[#4b4d70]">
      {children}
    </h2>
  )
}

function MenuRow({
  href,
  icon,
  title,
  value,
  isLast,
}: {
  href: string
  icon: React.ReactNode
  title: string
  value: string
  isLast?: boolean
}) {
  return (
    <li>
      <Link
        href={href}
        className={`flex items-center gap-3 p-4 transition-colors hover:bg-kudlz-bg ${
          isLast ? "" : "border-b border-kudlz-divider"
        }`}
      >
        {icon}
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-semibold text-kudlz-primary">
            {title}
          </span>
          <span className="mt-0.5 block truncate text-[14px] text-[#4b4d70]">
            {value}
          </span>
        </span>
        <ChevronRight
          className="h-[18px] w-[18px] shrink-0 text-[#9d9ec0]"
          aria-hidden="true"
        />
      </Link>
    </li>
  )
}
