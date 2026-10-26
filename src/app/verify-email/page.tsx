"use client"

/**
 * The last step of registration: confirming the email address.
 *
 * Reached from the pet profile, which is reached from /register — the account
 * already exists and the customer is already signed in by the time they arrive,
 * so this page proves the address on an account rather than gating the creation
 * of one. That is why it can be skipped: the account is real either way, and
 * `metadata.email_verified` records which it is.
 *
 * Guarded by useRequireAuth for the same reason /onboarding is — the routes it
 * calls derive the customer from the auth token, so there is nothing for an
 * anonymous visitor to verify.
 *
 * On arrival it only asks the backend for the current state — it does NOT send
 * a code. The customer first chooses between "Send code" and "I'll do this
 * later"; mailing a code before that choice meant everyone who skipped still got
 * an OTP email they never asked for. Someone who has already confirmed (a
 * refresh, a second device, a customer who came back later) is moved straight on.
 */

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useCallback, useEffect, useRef, useState } from "react"
import { CheckCircle, Info, Mail } from "@/components/icons"
import { useAuth } from "@/context/AuthContext"
import {
  confirmEmailVerification,
  getEmailVerificationState,
  requestEmailVerification,
} from "@/lib/api"
import AuthShell, { AuthButton } from "@/components/auth/AuthShell"
import CodeInput, { CODE_LENGTH, useCodeInput } from "@/components/auth/CodeInput"
import ErrorBanner from "@/components/ErrorBanner"
import Spinner from "@/components/Spinner"
import { useRequireAuth } from "@/lib/useRequireAuth"

const safeNext = (raw: string | null): string =>
  raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/profile"

function VerifyEmail() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { isReady } = useRequireAuth()
  const { refreshUser } = useAuth()

  const next = safeNext(searchParams.get("next"))

  const code = useCodeInput()
  const [address, setAddress] = useState("")
  const [emailSent, setEmailSent] = useState(true)
  const [expiresInMinutes, setExpiresInMinutes] = useState(10)
  const [resendIn, setResendIn] = useState(0)
  const [isSending, setIsSending] = useState(false)
  const [isChecking, setIsChecking] = useState(true)
  // Whether a code has been requested on this visit; until then the page offers
  // the choice instead of the code input.
  const [requested, setRequested] = useState(false)
  const [isConfirming, setIsConfirming] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /*
   * React 18 mounts effects twice in development. Without this the page would
   * fire two sends, and the second would be refused by the resend cooldown —
   * showing "please wait 60 seconds" on a screen the customer just opened.
   */
  const startedRef = useRef(false)

  const finish = useCallback(() => {
    router.replace(next)
  }, [router, next])

  const send = useCallback(async () => {
    setError(null)
    setIsSending(true)
    try {
      const result = await requestEmailVerification()
      setRequested(true)
      setAddress(result.email)
      if (result.already_verified) {
        setDone(true)
        return
      }
      setEmailSent(result.email_sent)
      setExpiresInMinutes(result.expires_in_minutes)
      setResendIn(result.resend_after_seconds)
      code.reset()
    } catch (e: any) {
      setError(e?.message || "Could not send the verification email.")
    } finally {
      setIsSending(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!isReady || startedRef.current) return
    startedRef.current = true

    void (async () => {
      try {
        const state = await getEmailVerificationState()
        setAddress(state.email)
        if (state.email_verified) setDone(true)
      } catch {
        // Not fatal: the customer can still ask for a code, and the send route
        // reports already_verified itself.
      } finally {
        setIsChecking(false)
      }
    })()
  }, [isReady])

  useEffect(() => {
    if (resendIn <= 0) return
    const t = setTimeout(() => setResendIn((n) => n - 1), 1000)
    return () => clearTimeout(t)
  }, [resendIn])

  const confirm = async () => {
    setError(null)
    if (code.code.length !== CODE_LENGTH) {
      setError(`Type the ${CODE_LENGTH}-digit code we emailed you.`)
      return
    }

    setIsConfirming(true)
    try {
      await confirmEmailVerification(code.code)
      // The customer in context still says unverified until this lands, and the
      // page they are sent to may well read it.
      await refreshUser().catch(() => {})
      setDone(true)
    } catch (e: any) {
      setError(e?.message || "That code is not correct.")
    } finally {
      setIsConfirming(false)
    }
  }

  if (!isReady || isChecking) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-kudlz-bg">
        <Spinner className="h-8 w-8 text-kudlz-primary" label="Loading" />
      </div>
    )
  }

  if (done) {
    return (
      <AuthShell title="You're all set" subtitle="Your email address is confirmed.">
        <span className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-[#f2f3f8]">
          <CheckCircle className="h-6 w-6 text-kudlz-primary" aria-hidden="true" />
        </span>
        <AuthButton type="button" onClick={finish}>
          Start exploring
        </AuthButton>
      </AuthShell>
    )
  }

  if (!requested) {
    return (
      <AuthShell
        title="Confirm your email"
        subtitle={
          <>
            We&apos;ll email a {CODE_LENGTH}-digit code to{" "}
            <span className="font-semibold text-kudlz-primary">
              {address || "your email address"}
            </span>
            . You can also do this later from your account.
          </>
        }
      >
        <span className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-kudlz-surface">
          <Mail className="h-6 w-6 text-kudlz-primary" aria-hidden="true" />
        </span>

        <ErrorBanner message={error} />

        <AuthButton type="button" onClick={() => send()} disabled={isSending}>
          {isSending ? (
            <Spinner className="h-5 w-5 text-white" label="Sending" />
          ) : (
            "Send verification code"
          )}
        </AuthButton>

        <button
          type="button"
          onClick={finish}
          disabled={isSending}
          className="mt-3 w-full text-sm text-[#5e5f97] hover:underline disabled:opacity-50"
        >
          I&apos;ll do this later
        </button>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title="Confirm your email"
      subtitle={
        <>
          Last step. We sent a {CODE_LENGTH}-digit code to{" "}
          <span className="font-semibold text-kudlz-primary">
            {address || "your email address"}
          </span>
          .
        </>
      }
    >
      <span className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-kudlz-surface">
        <Mail className="h-6 w-6 text-kudlz-primary" aria-hidden="true" />
      </span>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          confirm()
        }}
      >
        <CodeInput
          label="Email code"
          input={code}
          autoFocus
          disabled={isSending || isConfirming}
        />

        {!emailSent && (
          <div className="mt-4 flex items-start gap-2.5 rounded-[12px] border border-amber-200 bg-amber-50 p-3">
            <Info className="mt-px h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <p className="text-[12px] leading-relaxed text-amber-800">
              Email sending isn&apos;t configured on this backend, so nothing was sent.
              The code was printed in the backend terminal instead.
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
          <AuthButton disabled={isSending || isConfirming || !code.isComplete}>
            {isConfirming ? (
              <Spinner className="h-5 w-5 text-white" label="Verifying" />
            ) : (
              "Verify & finish"
            )}
          </AuthButton>
        </div>
      </form>

      <button
        type="button"
        onClick={() => send()}
        disabled={isSending || isConfirming || resendIn > 0}
        className="mt-5 w-full text-sm font-semibold text-kudlz-primary disabled:text-[#9495ba]"
      >
        {isSending ? "Sending…" : "Send the code again"}
      </button>

      {/*
        Skippable on purpose. The account exists and works; refusing to let
        anyone past this screen would trap a customer whose mail is slow behind a
        step that is not, at this point, protecting anything.
      */}
      <button
        type="button"
        onClick={finish}
        disabled={isConfirming}
        className="mt-3 w-full text-sm text-[#5e5f97] hover:underline disabled:opacity-50"
      >
        I&apos;ll do this later
      </button>

      <p className="mt-6 text-center text-xs text-[#9495ba]">
        Wrong address?{" "}
        <Link href="/account-settings" className="font-semibold text-kudlz-primary underline">
          Change it in account settings
        </Link>
      </p>
    </AuthShell>
  )
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center bg-kudlz-bg">
          <Spinner className="h-8 w-8 text-kudlz-primary" />
        </div>
      }
    >
      <VerifyEmail />
    </Suspense>
  )
}
