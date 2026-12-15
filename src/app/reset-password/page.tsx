"use client"

// h1-check: expected 3 (the form, the success state and the missing-link
// state are one ternary and never render together)

/**
 * Where the "Reset your password" email lands (backend
 * src/subscribers/send-password-reset-email.ts builds the link as
 * /reset-password?token=…&email=…). The token is Medusa's single-use reset
 * JWT; completePasswordReset sends it as the bearer to
 * /auth/customer/emailpass/update. The mobile apps' forgot-password screens
 * send customers here too ("the link opens in your browser").
 */

import Image from "next/image"
import Link from "next/link"
import { Suspense, useState } from "react"
import { useSearchParams } from "next/navigation"
import { CheckCircle, Eye, EyeOff } from "@/components/icons"
import { completePasswordReset } from "@/lib/api"
import FormField from "@/components/FormField"
import Spinner from "@/components/Spinner"
import ErrorBanner from "@/components/ErrorBanner"

const MIN_LENGTH = 8

function ResetPasswordForm() {
  const searchParams = useSearchParams()
  const token = searchParams.get("token") ?? ""
  const email = searchParams.get("email") ?? ""

  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [reveal, setReveal] = useState(false)
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password.length < MIN_LENGTH) {
      setError(`Your new password must be at least ${MIN_LENGTH} characters.`)
      return
    }
    if (password !== confirmPassword) {
      setError("Re-enter your new password to confirm it.")
      return
    }

    setIsBusy(true)
    try {
      await completePasswordReset(token, password)
      setDone(true)
    } catch (err: any) {
      setError(err?.message || "Could not reset your password. Please try again.")
    } finally {
      setIsBusy(false)
    }
  }

  if (!token) {
    return (
      <div className="text-center">
        <h1 className="kudlz-heading text-[24px] text-kudlz-primary">Reset link missing</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#5e5f97]">
          Open the link from your reset email, or request a new one.
        </p>
        <Link href="/forgot-password" className="kudlz-button-primary mt-6 w-full">
          Request a new link
        </Link>
      </div>
    )
  }

  if (done) {
    return (
      <div className="text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f2f3f8]">
          <CheckCircle className="h-7 w-7 text-green-700" aria-hidden="true" />
        </span>
        <h1 className="kudlz-heading mt-4 text-[24px] text-kudlz-primary">Password updated</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#5e5f97]">
          You can now sign in with your new password.
        </p>
        <Link href="/login" className="kudlz-button-primary mt-6 w-full">
          Sign in
        </Link>
      </div>
    )
  }

  return (
    <>
      <h1 className="kudlz-heading text-center text-[26px] text-kudlz-primary sm:text-[28px]">
        Set a new password
      </h1>
      {email && (
        <p className="mt-1.5 text-center text-[15px] text-[#5e5f97]">
          For <span className="font-semibold text-kudlz-primary">{email}</span>
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-7 space-y-4">
        <FormField
          label="New password"
          type={reveal ? "text" : "password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={`At least ${MIN_LENGTH} characters`}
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

        <button
          type="button"
          onClick={() => setReveal((r) => !r)}
          aria-pressed={reveal}
          className="inline-flex items-center gap-1.5 rounded-full border border-kudlz-border bg-white px-3 py-1.5 text-[13px] font-semibold text-kudlz-primary transition-colors hover:bg-[#f2f3f8]"
        >
          {reveal ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
          {reveal ? "Hide passwords" : "Show passwords"}
        </button>

        <ErrorBanner message={error} />

        <button
          type="submit"
          disabled={isBusy}
          className="flex h-[50px] w-full items-center justify-center rounded-xl bg-kudlz-primary text-base font-bold text-white transition-colors hover:bg-kudlz-primary disabled:opacity-70"
        >
          {isBusy ? <Spinner className="h-5 w-5 text-white" label="Saving password" /> : "Save new password"}
        </button>
      </form>

      {error && (
        <Link href="/forgot-password" className="mt-4 block text-center text-sm font-semibold text-kudlz-primary">
          <span className="underline">Request a new link</span>
        </Link>
      )}
    </>
  )
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-kudlz-bg px-4 py-10">
      <div className="w-full max-w-[560px]">
        <Link href="/" aria-label="KUDLZ home" className="mb-8 flex justify-center">
          <Image
            src="/images/logo/kudlz-logo-navy.svg"
            alt="Kudlz"
            width={1303}
            height={378}
            priority
            className="h-[59px] w-auto"
          />
        </Link>

        <div className="auth-recovery auth-form rounded-2xl border border-[#f2f3f8] bg-white p-6 sm:p-8">
          <Suspense fallback={<div className="h-40" aria-hidden="true" />}>
            <ResetPasswordForm />
          </Suspense>

          <Link href="/login" className="mt-5 block py-1 text-center text-sm font-semibold text-kudlz-primary">
            <span className="underline">Back to Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
