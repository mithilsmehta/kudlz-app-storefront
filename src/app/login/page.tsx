"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useEffect, useState } from "react"
import { useAuth } from "@/context/AuthContext"
import { useRedirectIfSignedIn } from "@/lib/useRequireAuth"
import { requestEmailLoginOtp, requestPhoneLoginOtp } from "@/lib/api"
import { toMobileDigits } from "@/lib/mobileNumber"
import FormField from "@/components/FormField"
import Spinner from "@/components/Spinner"
import ErrorBanner from "@/components/ErrorBanner"
import AuthShell from "@/components/auth/AuthShell"
import { Eye, EyeOff } from "@/components/icons"

type LoginMode = "email" | "phone"
type EmailMethod = "password" | "otp"

function ModeToggle<T extends string>({
  mode,
  onChange,
  options,
  label,
}: {
  mode: T
  onChange: (mode: T) => void
  options: [T, string][]
  label: string
}) {
  const tabClass = (isActive: boolean) =>
    `flex-1 rounded-lg py-2 text-center text-[14px] font-semibold transition-colors ${
      isActive ? "bg-white text-kudlz-primary shadow-sm" : "text-[#5e5f97]"
    }`

  return (
    <div role="group" aria-label={label} className="mb-4 flex rounded-xl bg-[#f2f3f8] p-1">
      {options.map(([value, text]) => (
        <button
          key={value}
          type="button"
          aria-pressed={mode === value}
          className={tabClass(mode === value)}
          onClick={() => onChange(value)}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

function EmailLoginForm({ next }: { next: string }) {
  const router = useRouter()
  const { login } = useAuth()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) {
      setError("Please enter email and password.")
      return
    }
    setIsLoading(true)
    setError(null)
    try {
      await login(email, password)
      router.replace(next)
    } catch (e: any) {
      setError(e?.message || "Invalid credentials or backend unreached.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-2">
      <FormField
        label="Email Address"
        type="email"
        name="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="customer@example.com"
      />

      <div className="mt-3.5">
        <div className="flex items-baseline justify-between">
          <label htmlFor="password" className="text-sm font-semibold text-kudlz-primary">
            Password
          </label>
          <Link
            href="/forgot-password"
            className="text-[13.5px] font-semibold text-kudlz-primary hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <FormField
          label=""
          type={showPassword ? "text" : "password"}
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="********"
          className="mt-1.5"
          trailing={
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-kudlz-primary/5"
            >
              {showPassword ? (
                <EyeOff className="h-[17px] w-[17px] text-[#7e7fab]" aria-hidden="true" />
              ) : (
                <Eye className="h-[17px] w-[17px] text-[#7e7fab]" aria-hidden="true" />
              )}
            </button>
          }
        />
      </div>

      <ErrorBanner message={error} />

      <button
        type="submit"
        disabled={isLoading}
        className="mt-7 flex h-[50px] w-full items-center justify-center rounded-xl bg-kudlz-primary text-base font-bold text-white transition-colors hover:bg-kudlz-primary disabled:opacity-70"
      >
        {isLoading ? (
          <Spinner className="h-5 w-5 text-white" label="Signing in" />
        ) : (
          "Sign In"
        )}
      </button>
    </form>
  )
}

function CodeLoginForm({ next, channel }: { next: string; channel: LoginMode }) {
  const router = useRouter()
  const { loginWithPhone, loginWithEmailCode } = useAuth()
  const isPhone = channel === "phone"

  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")
  const [step, setStep] = useState<"phone" | "otp">("phone")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [resendAfter, setResendAfter] = useState(0)

  const digitsOnly = phone.replace(/\D/g, "")
  const target = isPhone ? digitsOnly : email.trim()

  useEffect(() => {
    if (resendAfter <= 0) return
    const t = setTimeout(() => setResendAfter((n) => n - 1), 1000)
    return () => clearTimeout(t)
  }, [resendAfter])

  const sendCode = async () => {
    if (isPhone ? digitsOnly.length !== 10 : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      setError(isPhone ? "Enter a valid 10-digit mobile number." : "Enter a valid email address.")
      return
    }
    setIsLoading(true)
    setError(null)
    setInfo(null)
    try {
      const res = isPhone
        ? await requestPhoneLoginOtp(digitsOnly)
        : await requestEmailLoginOtp(target)
      setStep("otp")
      setResendAfter(res.resend_after_seconds)
      const configured = "sms_configured" in res ? res.sms_configured : res.email_configured
      /*
       * "If an account exists" rather than a flat "we've sent it", because the
       * backend deliberately answers the same way for a number it has never
       * seen (see api/store/auth/phone/request-otp/route.ts — the old 404 let
       * anyone enumerate which numbers hold an account). Promising a text that
       * was never sent would make this screen lie to someone who simply has no
       * account yet, and leave them waiting for it.
       */
      setInfo(
        configured
          ? `If an account exists for ${target}, we've sent it a 6-digit code.`
          : `${isPhone ? "SMS" : "Email"} delivery isn't configured yet; check the backend log for the code.`
      )
    } catch (e: any) {
      // 404 = no account for this number/email: say so and point at Register.
      setError(e?.status === 404 ? "Account does not exist. Please register first." : e?.message || "Could not send a code. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault()
    await sendCode()
  }

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!code) {
      setError("Enter the 6-digit code.")
      return
    }
    setIsLoading(true)
    setError(null)
    try {
      await (isPhone ? loginWithPhone(digitsOnly, code) : loginWithEmailCode(target, code))
      router.replace(next)
    } catch (e: any) {
      setError(e?.message || "That code didn't work. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  if (step === "phone") {
    return (
      <form onSubmit={handleSendCode} className="mt-2">
        {isPhone ? (
          <FormField
            label="Mobile Number"
            type="tel"
            name="phone"
            inputMode="numeric"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(toMobileDigits(e.target.value))}
            placeholder="9876543210"
          />
        ) : (
          <FormField
            label="Email Address"
            type="email"
            name="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="customer@example.com"
          />
        )}

        <ErrorBanner message={error} />

        <button
          type="submit"
          disabled={isLoading}
          className="mt-7 flex h-[50px] w-full items-center justify-center rounded-xl bg-kudlz-primary text-base font-bold text-white transition-colors hover:bg-kudlz-primary disabled:opacity-70"
        >
          {isLoading ? (
            <Spinner className="h-5 w-5 text-white" label="Sending code" />
          ) : (
            "Send OTP"
          )}
        </button>
      </form>
    )
  }

  return (
    <form onSubmit={handleVerify} className="mt-2">
      <div className="mb-3.5 flex items-baseline justify-between">
        <p className="text-[14px] text-[#5e5f97]">
          Code requested for <span className="font-semibold text-kudlz-primary">{target}</span>
        </p>
        <button
          type="button"
          onClick={() => {
            setStep("phone")
            setCode("")
            setError(null)
            setInfo(null)
          }}
          className="text-[13.5px] font-semibold text-kudlz-primary hover:underline"
        >
          {isPhone ? "Change number" : "Change email"}
        </button>
      </div>

      <FormField
        label="6-digit code"
        type="text"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
        placeholder="123456"
      />

      {info && <p className="mt-2 text-[13.5px] text-[#5e5f97]">{info}</p>}
      <ErrorBanner message={error} />

      <button
        type="submit"
        disabled={isLoading}
        className="mt-7 flex h-[50px] w-full items-center justify-center rounded-xl bg-kudlz-primary text-base font-bold text-white transition-colors hover:bg-kudlz-primary disabled:opacity-70"
      >
        {isLoading ? (
          <Spinner className="h-5 w-5 text-white" label="Verifying" />
        ) : (
          "Verify & Sign In"
        )}
      </button>

      <button
        type="button"
        disabled={isLoading || resendAfter > 0}
        onClick={sendCode}
        className="mt-3 block w-full text-center text-[13.5px] font-semibold text-kudlz-primary hover:underline disabled:opacity-50"
      >
        {resendAfter > 0 ? `Resend code in ${resendAfter}s` : "Resend code"}
      </button>
    </form>
  )
}

function LoginForm() {
  const searchParams = useSearchParams()
  const [mode, setMode] = useState<LoginMode>("phone")
  const [emailMethod, setEmailMethod] = useState<EmailMethod>("otp")

  const rawNext = searchParams.get("next")
  // Browsers read "/\evil.com" as "//evil.com" and drop tab/CR/LF before parsing.
  const next = rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//") && !/[\\\t\r\n]/.test(rawNext)
    ? rawNext
    : "/profile"
  useRedirectIfSignedIn(next)
  const coupon = new URLSearchParams(next.split("?")[1]).get("coupon")

  return (
    <AuthShell
      title="Welcome back"
      subtitle={
        coupon
          ? `Sign in to apply coupon ${coupon}. We'll take you back to your cart and apply it.`
          : "Sign in to your Kudlz account"
      }
      footer={
        <p className="text-center text-sm text-[#5e5f97]">
          Don&apos;t have an account?{" "}
          <Link
            href={`/register${rawNext ? `?next=${encodeURIComponent(next)}` : ""}`}
            className="font-semibold text-kudlz-primary underline"
          >
            Register
          </Link>
        </p>
      }
    >
      <ModeToggle
        label="Sign in with"
        mode={mode}
        onChange={setMode}
        options={[["phone", "Phone"], ["email", "Email"]]}
      />

      {mode === "phone" ? (
        <CodeLoginForm key="phone" next={next} channel="phone" />
      ) : (
        <>
          <ModeToggle
            label="Email sign-in method"
            mode={emailMethod}
            onChange={setEmailMethod}
            options={[["otp", "Login with OTP"], ["password", "Login with Password"]]}
          />
          {emailMethod === "password" ? (
            <EmailLoginForm next={next} />
          ) : (
            <CodeLoginForm key="email" next={next} channel="email" />
          )}
        </>
      )}
    </AuthShell>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center bg-kudlz-bg">
          <Spinner className="h-8 w-8 text-kudlz-primary" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  )
}
