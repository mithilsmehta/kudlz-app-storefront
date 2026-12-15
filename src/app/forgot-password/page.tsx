"use client"

// h1-check: expected 2 (the request form and the "check your inbox"
// confirmation are one ternary and never render together)

import Image from "next/image"
import Link from "next/link"
import { useState } from "react"
import { Mail } from "@/components/icons"
import { requestPasswordReset } from "@/lib/api"
import FormField from "@/components/FormField"
import Spinner from "@/components/Spinner"
import ErrorBanner from "@/components/ErrorBanner"

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.")
      return
    }
    setIsLoading(true)
    setError(null)
    try {
      await requestPasswordReset(email.trim().toLowerCase())
    } catch {
    } finally {
      setIsLoading(false)
      setSent(true)
    }
  }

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
          {!sent ? (
            <>
              <h1 className="kudlz-heading text-center text-[26px] text-kudlz-primary sm:text-[28px]">
                Forgot your password?
              </h1>
              <p className="mt-1.5 text-center text-[15px] text-[#5e5f97]">
                Enter your email and we&rsquo;ll send you a link to reset it.
              </p>

              <form onSubmit={handleSubmit} className="mt-7">
                <FormField
                  label="Email Address"
                  type="email"
                  name="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="customer@example.com"
                />

                <ErrorBanner message={error} />

                <button
                  type="submit"
                  disabled={isLoading}
                  className="mt-6 flex h-[50px] w-full items-center justify-center rounded-xl bg-kudlz-primary text-base font-bold text-white transition-colors hover:bg-kudlz-primary disabled:opacity-70"
                >
                  {isLoading ? (
                    <Spinner className="h-5 w-5 text-white" label="Sending link" />
                  ) : (
                    "Send reset link"
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-kudlz-surface">
                <Mail className="h-6 w-6 text-kudlz-primary" aria-hidden="true" />
              </span>
              <h1 className="kudlz-heading mt-4 text-[24px] text-kudlz-primary">
                Check your inbox
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[#5e5f97]">
                If an account exists for{" "}
                <span className="font-semibold text-kudlz-primary">{email.trim().toLowerCase()}</span>,
                a password reset link is on its way.
              </p>
            </div>
          )}

          <Link
            href="/login"
            className="mt-5 block py-1 text-center text-sm font-semibold text-kudlz-primary"
          >
            <span className="underline">Back to Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
