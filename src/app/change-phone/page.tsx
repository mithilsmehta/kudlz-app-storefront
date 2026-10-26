"use client"

/**
 * Mobile Number — port of apps/mobile-ios/app/change-phone.tsx.
 *
 * Two steps: enter a number, then the code texted to it. The registered number
 * is an OTP sign-in identity and is locked once set, so an account that has one
 * can only add (or replace) a contact-only alternate number here; an account
 * without one sets its registered number.
 */

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Smartphone, Shield, CheckCircle, Lock } from "@/components/icons"
import { useAuth } from "@/context/AuthContext"
import { useRequireAuth } from "@/lib/useRequireAuth"
import { confirmPhoneChange, requestPhoneChange } from "@/lib/api"
import CodeInput, { CODE_LENGTH, useCodeInput } from "@/components/auth/CodeInput"
import ScreenHeader from "@/components/ScreenHeader"
import Spinner from "@/components/Spinner"
import ErrorBanner from "@/components/ErrorBanner"
import FormField from "@/components/FormField"
import { toMobileDigits } from "@/lib/mobileNumber"


export default function ChangePhonePage() {
  const router = useRouter()
  const { isReady } = useRequireAuth()
  const { user, refreshUser } = useAuth()

  const [step, setStep] = useState<"phone" | "code">("phone")
  const [newPhone, setNewPhone] = useState("")
  const code = useCodeInput()
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [resendIn, setResendIn] = useState(0)

  useEffect(() => {
    if (resendIn <= 0) return
    const t = setTimeout(() => setResendIn((n) => n - 1), 1000)
    return () => clearTimeout(t)
  }, [resendIn])

  const digits = newPhone
  const alternate = Boolean(user?.phone)
  const alternatePhone =
    typeof user?.metadata?.alternate_phone === "string" ? user.metadata.alternate_phone : ""

  const sendCode = async () => {
    setError(null)
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setError("Enter a valid 10-digit mobile number.")
      return
    }
    if (digits === toMobileDigits(user?.phone || "")) {
      setError("That is already your registered number.")
      return
    }
    if (alternate && digits === toMobileDigits(alternatePhone)) {
      setError("That is already your alternate number.")
      return
    }
    setIsBusy(true)
    try {
      const result = await requestPhoneChange(digits, alternate)
      code.reset()
      setStep("code")
      setResendIn(result.resend_after_seconds ?? 60)
    } catch (err: any) {
      setError(err?.message || "Could not send the code. Please try again.")
    } finally {
      setIsBusy(false)
    }
  }

  const handleRequest = (e: React.FormEvent) => {
    e.preventDefault()
    void sendCode()
  }

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!code.isComplete) {
      setError(`Type the ${CODE_LENGTH}-digit code we sent you.`)
      return
    }
    setIsBusy(true)
    try {
      await confirmPhoneChange(digits, code.code, alternate)
      await refreshUser()
      setDone(true)
      // Long enough to read the confirmation, short enough not to feel stuck.
      setTimeout(() => router.push("/account-settings"), 1400)
    } catch (err: any) {
      code.reset()
      setError(err?.message || "Could not verify the code. Please try again.")
    } finally {
      setIsBusy(false)
    }
  }

  /* One ScreenHeader for both branches, so the page always has exactly one h1. */
  return (
    <div>
      <ScreenHeader title="Mobile Number" fallbackHref="/account-settings" />

      {!isReady || !user ? (
        <div className="flex justify-center py-16">
          <Spinner className="h-8 w-8 text-kudlz-primary" />
        </div>
      ) : (
      <div className="mx-auto max-w-md p-4 md:px-6 md:pb-16">
        {done ? (
          <div className="rounded-kudlz-card border border-kudlz-border bg-white p-6 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-50">
              <CheckCircle className="h-7 w-7 text-green-600" aria-hidden="true" />
            </span>
            {alternate ? (
              <>
                <h2 className="mt-4 text-xl font-bold text-kudlz-ink">Alternate number saved</h2>
                <p className="mt-1.5 text-sm text-kudlz-muted">
                  We may contact you on <span className="font-semibold text-kudlz-ink">+91 {digits}</span>.
                  Keep signing in with your registered number.
                </p>
              </>
            ) : (
              <>
                <h2 className="mt-4 text-xl font-bold text-kudlz-ink">Mobile number added</h2>
                <p className="mt-1.5 text-sm text-kudlz-muted">
                  Use <span className="font-semibold text-kudlz-ink">+91 {digits}</span> to sign in
                  with an OTP from now on.
                </p>
              </>
            )}
          </div>
        ) : step === "phone" ? (
          <form onSubmit={handleRequest}>
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-kudlz-tint">
              <Smartphone className="h-6 w-6 text-kudlz-primary" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-[22px] font-bold text-kudlz-ink">
              {alternate
                ? alternatePhone
                  ? "Change your alternate number"
                  : "Add an alternate number"
                : "Add your mobile number"}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-kudlz-muted">
              {alternate
                ? "Your registered number stays the same. We will text a code to the alternate number to confirm it's yours."
                : "You can also sign in with this number, so we will text a code to it first."}
            </p>

            {user.phone ? (
              <div className="mt-5 rounded-xl border border-kudlz-border bg-kudlz-bg p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-kudlz-muted">
                  Registered number
                  <Lock className="h-3 w-3" aria-hidden="true" />
                </p>
                <p className="mt-1 text-[15px] font-medium text-kudlz-ink">{user.phone}</p>
                <p className="mt-1 text-xs text-kudlz-muted">Used to sign in · can&apos;t be changed</p>
              </div>
            ) : null}

            {alternatePhone ? (
              <div className="mt-3 rounded-xl border border-kudlz-border bg-white p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-kudlz-muted">
                  Alternate number
                </p>
                <p className="mt-1 text-[15px] font-medium text-kudlz-ink">{alternatePhone}</p>
              </div>
            ) : null}

            <div className="mt-5">
              <FormField
                label={
                  alternate
                    ? alternatePhone
                      ? "New alternate number"
                      : "Alternate mobile number"
                    : "Mobile number"
                }
                value={newPhone}
                onChange={(e) => setNewPhone(toMobileDigits(e.target.value))}
                placeholder="9876543210"
                inputMode="numeric"
                autoComplete="tel"
                autoFocus
              />
            </div>

            <ErrorBanner message={error} />

            <button
              type="submit"
              disabled={isBusy}
              className="mt-6 flex h-12 w-full items-center justify-center rounded-xl bg-kudlz-primary text-base font-bold text-white transition-colors hover:bg-kudlz-dark disabled:bg-kudlz-primary/40"
            >
              {isBusy ? <Spinner className="h-5 w-5 text-white" /> : "Send code"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleConfirm}>
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-kudlz-tint">
              <Shield className="h-6 w-6 text-kudlz-primary" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-[22px] font-bold text-kudlz-ink">
              {alternate ? "Verify the alternate number" : "Verify your number"}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-kudlz-muted">
              Enter the {CODE_LENGTH}-digit code sent to{" "}
              <span className="font-semibold text-kudlz-ink">+91 {digits}</span>
            </p>

            <div className="mt-6">
              <CodeInput label="Phone code" input={code} autoFocus disabled={isBusy} />
            </div>

            <ErrorBanner message={error} />

            <button
              type="submit"
              disabled={isBusy}
              className="mt-6 flex h-12 w-full items-center justify-center rounded-xl bg-kudlz-primary text-base font-bold text-white transition-colors hover:bg-kudlz-dark disabled:bg-kudlz-primary/40"
            >
              {isBusy ? <Spinner className="h-5 w-5 text-white" /> : "Confirm number"}
            </button>

            <button
              type="button"
              onClick={() => void sendCode()}
              disabled={isBusy || resendIn > 0}
              className="mt-4 w-full text-sm font-semibold text-kudlz-primary hover:underline disabled:opacity-50 disabled:hover:no-underline"
            >
              {resendIn > 0 ? `Resend code in ${resendIn}s` : "Resend code"}
            </button>

            <button
              type="button"
              onClick={() => {
                code.reset()
                setError(null)
                setStep("phone")
              }}
              disabled={isBusy}
              className="mt-3 w-full text-sm font-semibold text-kudlz-primary hover:underline"
            >
              Use a different number
            </button>
          </form>
        )}
      </div>
      )}
    </div>
  )
}
