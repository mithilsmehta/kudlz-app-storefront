"use client"

/**
 * Registration, as one form and one code screen.
 *
 *   1. Details: name, mobile, email, password, referral code (optional), consents
 *   2. Verify phone (code by SMS), which creates the account
 *
 * then the pet profile (/onboarding), then confirming the email address
 * (/verify-email), which is what finishes registration.
 *
 * WHY THE ACCOUNT IS CREATED BEFORE THE EMAIL IS CONFIRMED
 *
 * The account is created once the PHONE has been proven — not after the email
 * has. Everything after that point (saving a pet, asking the backend to email a
 * code to the customer's own address) needs a signed-in customer to attach
 * itself to, so the account has to exist by then.
 *
 * That means an address can be attached to an account before it has been
 * confirmed, which is a real and deliberate loosening of what this flow used to
 * guarantee. `customer.metadata.email_verified` is what carries the difference —
 * see the note in apps/backend/src/api/store/signup/complete/route.ts.
 *
 * WHY THE EMAIL IS CHECKED BEFORE THE CODE IS SENT
 *
 * The phone code request does not know about the email, so it can't report a
 * taken address. Step 1 asks /store/signup/check-email first, so "that email
 * already has an account" comes before anyone waits for an SMS.
 */

import { REFERRALS_ENABLED } from "@/lib/features"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useEffect, useMemo, useState } from "react"
import { Eye, EyeOff, Info, Smartphone } from "@/components/icons"
import { useAuth } from "@/context/AuthContext"
import { useRedirectIfSignedIn } from "@/lib/useRequireAuth"
import {
  checkSignupEmail,
  redeemReferralCode,
  requestSignupOtp,
} from "@/lib/api"
import AuthShell, {
  AuthButton,
  AuthField,
  AuthProgress,
  authInputClass,
} from "@/components/auth/AuthShell"
import CodeInput, { CODE_LENGTH, useCodeInput } from "@/components/auth/CodeInput"
import PasswordRules, { passwordProblem } from "@/components/auth/PasswordRules"
import ErrorBanner from "@/components/ErrorBanner"
import Spinner from "@/components/Spinner"
import { placeholderEmailFor } from "@/lib/placeholderEmail"
import { toMobileDigits } from "@/lib/mobileNumber"

// New tab, so reading a policy doesn't throw away a half-finished signup.
function PolicyLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-semibold text-kudlz-primary underline underline-offset-2"
    >
      {children}
    </Link>
  )
}

function TermsConsentText() {
  return (
    <span className="text-[14px] leading-relaxed text-[#5e5f97]">
      I agree to Kudlz&apos;s <PolicyLink href="/terms-and-conditions">Terms of Service</PolicyLink> and{" "}
      <PolicyLink href="/privacy-policy">Privacy Policy</PolicyLink>, and consent to receive order updates by
      SMS/WhatsApp.
    </span>
  )
}

type Step = "details" | "phone-otp"
const TOTAL_STEPS = 2

/**
 * Only same-origin paths are honoured. Without this, `?next=//evil.example`
 * would be read by the browser as a protocol-relative URL and turn our own
 * redirect into an off-site one.
 */
const safeNext = (raw: string | null): string =>
  // Browsers read "/\evil.com" as "//evil.com" and drop tab/CR/LF before parsing.
  raw && raw.startsWith("/") && !raw.startsWith("//") && !/[\\\t\r\n]/.test(raw) ? raw : "/profile"

/**
 * Medusa stores a first and last name, the form asks for one. Everything before
 * the last space is the first name, so "Aditi Rao" and "Mary Anne Evans" both
 * split sensibly, and a single word becomes a first name with no surname rather
 * than an error nobody can act on.
 */
const splitName = (fullName: string): { first_name: string; last_name: string } => {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length <= 1) return { first_name: parts[0] ?? "", last_name: "" }
  return { first_name: parts.slice(0, -1).join(" "), last_name: parts[parts.length - 1] }
}

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)

function RegisterFlow() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { register } = useAuth()

  const [step, setStep] = useState<Step>("details")

  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  // "Skip for now" on the email field: the account is made with a stand-in address and the email step is skipped.
  const [skipEmail, setSkipEmail] = useState(false)
  const [phone, setPhone] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [referralCode, setReferralCode] = useState("")
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  // Optional and never pre-ticked: marketing email needs its own, separate consent.
  const [marketingOptIn, setMarketingOptIn] = useState(false)
  // Optional and never pre-ticked, like the email box: its own, separate consent.
  const [petPhotoOptIn, setPetPhotoOptIn] = useState(false)

  const phoneCode = useCodeInput()

  const [smsSent, setSmsSent] = useState(true)
  const [expiresInMinutes, setExpiresInMinutes] = useState(10)
  const [resendIn, setResendIn] = useState(0)
  // The number the live code went to, so coming back from step 2 doesn't re-request one.
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null)

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const rawNext = searchParams.get("next")
  const next = safeNext(rawNext)
  useRedirectIfSignedIn(next)

  const phoneDigits = useMemo(() => phone.replace(/\D/g, "").slice(-10), [phone])
  const cleanEmail = skipEmail ? placeholderEmailFor(phoneDigits) : email.trim().toLowerCase()

  useEffect(() => {
    const directCode = searchParams.get("code")
    const inviteCode = next.startsWith("/referrals?")
      ? new URLSearchParams(next.split("?")[1]).get("code")
      : null
    setReferralCode((directCode || inviteCode || "").slice(0, 64).toUpperCase())
  }, [searchParams, next])

  useEffect(() => {
    if (resendIn <= 0) return
    const t = setTimeout(() => setResendIn((n) => n - 1), 1000)
    return () => clearTimeout(t)
  }, [resendIn])

  // A stale error from the previous screen is noise on the next one.
  const go = (to: Step) => {
    setError(null)
    setStep(to)
  }

  /** Text the phone code. Used by step 1's submit and by "send it again". */
  const sendPhoneCode = async (isResend = false) => {
    setError(null)
    setIsLoading(true)
    try {
      const result = await requestSignupOtp("", phoneDigits, "phone")
      setSmsSent(result.sms_sent)
      setExpiresInMinutes(result.expires_in_minutes)
      setResendIn(result.resend_after_seconds)
      setCodeSentTo(phoneDigits)
      phoneCode.reset()
      if (!isResend) go("phone-otp")
    } catch (e: any) {
      setError(e?.message || "Could not send the verification code.")
    } finally {
      setIsLoading(false)
    }
  }

  const passwordIssue = passwordProblem(password, confirmPassword)

  /** Step 1: check every field, make sure the email is free, then text the code. */
  const submitDetails = async () => {
    setError(null)
    const problem = !fullName.trim()
      ? "Enter your name."
      : phoneDigits.length !== 10
        ? "Enter a valid 10-digit mobile number."
        : !skipEmail && !isEmail(cleanEmail)
          ? "Enter a valid email address."
          : passwordIssue ||
            (!acceptedTerms ? "Please accept the Terms of Service and Privacy Policy." : null)
    if (problem) {
      setError(problem)
      return
    }

    setIsLoading(true)
    try {
      if (!skipEmail) await checkSignupEmail(cleanEmail)
    } catch (e: any) {
      setError(e?.message || "Could not check that email address.")
      setIsLoading(false)
      return
    }
    // Same number as last time: that code is still usable (and "send it again" is on step 2).
    if (codeSentTo === phoneDigits) {
      setIsLoading(false)
      go("phone-otp")
      return
    }
    await sendPhoneCode()
  }

  /**
   * Step 2: create the account (which spends the code), then hand over to the pet profile.
   *
   * A failing referral code must not look like a failing signup — the account is
   * already made by then and the customer is signed in, so that case is only
   * logged and the customer carries on rather than being stranded on this screen.
   */
  const verifyAndCreate = async () => {
    setError(null)
    if (phoneCode.code.length !== CODE_LENGTH) {
      setError(`Type the ${CODE_LENGTH}-digit code we texted you.`)
      return
    }

    setIsLoading(true)
    const { first_name, last_name } = splitName(fullName)
    // A fresh signup with nowhere to return to finishes on their account details.
    const afterSignup = rawNext ? next : "/account-settings"
    const petProfile = `/onboarding?next=${encodeURIComponent(
      skipEmail ? afterSignup : `/verify-email?next=${encodeURIComponent(afterSignup)}`,
    )}`

    try {
      await register({
        email: cleanEmail,
        password,
        phone: phoneDigits,
        phone_code: phoneCode.code,
        first_name,
        last_name,
        marketing_opt_in: marketingOptIn,
        pet_photo_marketing_opt_in: petPhotoOptIn,
      })
    } catch (e: any) {
      setIsLoading(false)
      const message = e?.message || "Could not create your account."
      // A code error means asking for a fresh one here; a problem with a field (say
      // the email was taken in the meantime) is fixed back on the details form; a
      // network or server failure stays here, since the code wasn't spent.
      if (/phone code/i.test(message)) phoneCode.reset()
      else if (/already exists|valid email|at most/i.test(message)) setStep("details")
      setError(message)
      return
    }

    if (REFERRALS_ENABLED && referralCode.trim()) {
      try {
        await redeemReferralCode(referralCode.trim())
      } catch (e: any) {
        console.warn("Referral code could not be applied:", e)
      }
    }

    router.replace(petProfile)
  }

  const submitting = (
    <Spinner className="h-5 w-5 text-white" label="Please wait" />
  )

  const signInLink = (
    <p className="text-center text-sm text-[#5e5f97]">
      Already have an account?{" "}
      <Link
        href={`/login${rawNext ? `?next=${encodeURIComponent(next)}` : ""}`}
        className="font-semibold text-kudlz-primary underline"
      >
        Log in
      </Link>
    </p>
  )

  /* ------------------------------------------------------------- 1. DETAILS */
  if (step === "details") {
    const consentBox =
      "mt-0.5 h-[16px] w-[16px] shrink-0 rounded-[4px] border border-[#e3e4ed] accent-kudlz-primary"
    return (
      <AuthShell
        wide
        title="Create your account"
        subtitle="Takes less than a minute."
        progress={<AuthProgress step={1} total={TOTAL_STEPS} />}
        footer={signInLink}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submitDetails()
          }}
        >
          {/* Paired on sm and up so the whole form fits above the fold. */}
          <div className="grid gap-x-4 gap-y-3.5 sm:grid-cols-2">
            <AuthField
              label="Full name"
              name="name"
              autoComplete="name"
              autoFocus
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Aditi Rao"
            />

            <label className="block">
              <span className="mb-1.5 block text-[14px] font-semibold text-kudlz-primary">
                Mobile number
              </span>
              <span className="flex gap-2">
                <span className="flex h-[48px] w-[52px] shrink-0 items-center justify-center rounded-[10px] border border-[#e3e4ed] bg-kudlz-bg text-[15px] font-semibold text-kudlz-primary">
                  +91
                </span>
                <input
                  type="tel"
                  name="phone"
                  aria-label="Mobile number"
                  inputMode="numeric"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(toMobileDigits(e.target.value))}
                  placeholder="9876543210"
                  className={authInputClass}
                />
              </span>
            </label>

            <div className={REFERRALS_ENABLED ? "" : "sm:col-span-2"}>
              {skipEmail ? (
                <div>
                  <span className="mb-1.5 block text-[14px] font-semibold text-kudlz-primary">Email</span>
                  <p className="flex min-h-[48px] items-center justify-between gap-3 rounded-[10px] border border-[#e3e4ed] bg-kudlz-bg px-3.5 text-[14px] text-[#5e5f97]">
                    <span>Skipped. You can add an email later from your account.</span>
                    <button type="button" onClick={() => setSkipEmail(false)} className="shrink-0 font-semibold text-kudlz-primary underline">
                      Add email
                    </button>
                  </p>
                </div>
              ) : (
                <>
                  <AuthField
                    label="Email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                  <button
                    type="button"
                    onClick={() => { setSkipEmail(true); setError(null) }}
                    className="mt-1.5 text-[13px] font-semibold text-kudlz-primary underline"
                  >
                    Skip for now
                  </button>
                </>
              )}
            </div>

            {/* Phase 2: shown again when REFERRALS_ENABLED is (lib/features.ts). */}
            {REFERRALS_ENABLED && (
              <AuthField
                label="Referral code (optional)"
                name="referral_code"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value.slice(0, 64).toUpperCase())}
                placeholder="Friend's code"
                maxLength={64}
                className="[&_input]:uppercase"
              />
            )}

            <div className="relative">
              <AuthField
                label="Password"
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2 top-[30px] flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-kudlz-primary/5"
              >
                {showPassword ? (
                  <EyeOff className="h-[17px] w-[17px] text-[#7e7fab]" aria-hidden="true" />
                ) : (
                  <Eye className="h-[17px] w-[17px] text-[#7e7fab]" aria-hidden="true" />
                )}
              </button>
            </div>

            <AuthField
              label="Confirm password"
              type={showPassword ? "text" : "password"}
              name="confirm_password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
            />
          </div>

          <div className="mt-2.5">
            <PasswordRules password={password} confirm={confirmPassword} />
          </div>

          <div className="mt-5 space-y-2 border-t border-[#f2f3f8] pt-4">
            <label className="flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className={consentBox}
              />
              <TermsConsentText />
            </label>
            <label className="flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
                className={consentBox}
              />
              <span className="text-[14px] leading-relaxed text-[#5e5f97]">
                Send me offers, promotions and the Kudlz newsletter by email{" "}
                <span className="text-[#8283ae]">(optional, you can unsubscribe any time)</span>
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                checked={petPhotoOptIn}
                onChange={(e) => setPetPhotoOptIn(e.target.checked)}
                className={consentBox}
              />
              <span className="text-[14px] leading-relaxed text-[#5e5f97]">
                Kudlz may use photos of my pet that I share for marketing and promotions{" "}
                <span className="text-[#8283ae]">(optional)</span>
              </span>
            </label>
          </div>

          <ErrorBanner message={error} />

          <div className="mt-5">
            {/* Only disabled while busy, so submitDetails can say which field is blocking. */}
            <AuthButton disabled={isLoading}>
              {isLoading ? submitting : "Send verification code"}
            </AuthButton>
          </div>

          <p className="mt-3 text-center text-xs text-[#9495ba]">
            We&apos;ll text a code to your mobile. {skipEmail ? "" : "Your email gets confirmed after signup."}
          </p>
        </form>
      </AuthShell>
    )
  }

  /* ------------------------------------------------- 2. VERIFY PHONE + CREATE */
  return (
    <AuthShell
      onBack={() => !isLoading && go("details")}
      title="Enter the code"
      progress={<AuthProgress step={2} total={TOTAL_STEPS} />}
      subtitle={
        <>
          We sent a {CODE_LENGTH}-digit code to{" "}
          <span className="font-semibold text-kudlz-primary">
            +91 {phoneDigits}
          </span>{" "}
          via SMS.
        </>
      }
    >
      <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-kudlz-surface">
        <Smartphone className="h-6 w-6 text-kudlz-primary" aria-hidden="true" />
      </span>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          verifyAndCreate()
        }}
      >
        <CodeInput label="SMS code" input={phoneCode} autoFocus disabled={isLoading} />

        {!smsSent && (
          <div className="mt-4 flex items-start gap-2.5 rounded-[12px] border border-amber-200 bg-amber-50 p-3">
            <Info className="mt-px h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <p className="text-[13px] leading-relaxed text-amber-800">
              SMS delivery isn&apos;t confirmed on this backend, so no text may have
              arrived. The code was printed in the backend terminal instead.
            </p>
          </div>
        )}

        <p className="mt-3.5 text-xs text-[#9495ba]">
          {resendIn > 0
            ? `Resend code in ${resendIn}s`
            : `The code expires ${expiresInMinutes} minutes after it was sent.`}
        </p>

        <ErrorBanner message={error} />

        <div className="mt-6">
          <AuthButton disabled={isLoading || !phoneCode.isComplete}>
            {isLoading ? submitting : "Verify & create account"}
          </AuthButton>
        </div>
      </form>

      <p className="mt-4 text-center text-[14px] leading-relaxed text-[#7e7fab]">
        Didn&apos;t get it? Check your SMS app, or{" "}
        <button
          type="button"
          onClick={() => sendPhoneCode(true)}
          disabled={isLoading || resendIn > 0}
          className="font-semibold text-kudlz-primary disabled:text-[#9495ba]"
        >
          send it again
        </button>
        , or{" "}
        <button
          type="button"
          onClick={() => go("details")}
          disabled={isLoading}
          className="font-semibold text-kudlz-primary disabled:text-[#9495ba]"
        >
          change your details
        </button>
        .
      </p>
    </AuthShell>
  )
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center bg-kudlz-bg">
          <Spinner className="h-8 w-8 text-kudlz-primary" />
        </div>
      }
    >
      <RegisterFlow />
    </Suspense>
  )
}
