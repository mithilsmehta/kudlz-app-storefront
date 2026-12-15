"use client"

/** Direct port of apps/mobile-ios/src/context/AuthContext.tsx. */

import React, { createContext, useContext, useState, useEffect, useRef } from "react"
import {
  Customer,
  DeleteAccountResult,
  ProfileUpdate,
  deleteCustomerAccount,
  getCachedCustomer,
  getCurrentCustomer,
  getStoredToken,
  loadSignedInCustomer,
  loginCustomer,
  registerCustomer,
  renewSession,
  setCachedCustomer,
  setStoredToken,
  updateCustomerProfile,
  verifyEmailLoginOtp,
  verifyPhoneLoginOtp,
} from "@/lib/api"

interface AuthContextType {
  user: Customer | null
  token: string | null
  isLoading: boolean
  login: (email: string, pass: string) => Promise<void>
  /** Requires a code already sent via requestPhoneLoginOtp in lib/api.ts. */
  loginWithPhone: (phone: string, code: string) => Promise<void>
  /** Requires a code already sent via requestEmailLoginOtp in lib/api.ts. */
  loginWithEmailCode: (email: string, code: string) => Promise<void>
  /**
   * Requires the phone code already sent via requestSignupOtp in lib/api.ts.
   * `code` (the email one) is optional — omitting it creates the account with
   * its address unverified, to be confirmed afterwards.
   */
  register: (details: {
    email: string
    password: string
    code?: string
    phone: string
    phone_code: string
    first_name?: string
    last_name?: string
    marketing_opt_in?: boolean
    pet_photo_marketing_opt_in?: boolean
  }) => Promise<void>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
  /** Saves the editable profile fields and puts the result straight into state. */
  updateProfile: (details: ProfileUpdate) => Promise<Customer>
  /**
   * Deletes the account server-side and then signs out locally. Both halves
   * belong together: the stored token still parses after the customer row is
   * gone, so leaving it behind would keep the app in a "logged in" state where
   * every authenticated request fails.
   */
  deleteAccount: (password: string) => Promise<DeleteAccountResult>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  isLoading: true,
  login: async () => {},
  loginWithPhone: async () => {},
  loginWithEmailCode: async () => {},
  register: async () => {},
  logout: async () => {},
  refreshUser: async () => {},
  updateProfile: async () => {
    throw new Error("AuthProvider is missing")
  },
  deleteAccount: async () => {
    throw new Error("AuthProvider is missing")
  },
})

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<Customer | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  /*
   * STAYING SIGNED IN — the same rules as the iOS app.
   *
   *   - Only a server REJECTING the sign-in (401) signs the customer out. A
   *     failed or timed-out request keeps them signed in, showing the customer
   *     saved from the last successful read.
   *   - The token is renewed on load and whenever the tab becomes visible again,
   *     so its 30-day lifetime keeps restarting (renewSession).
   */
  const signOutLocally = async () => {
    await setStoredToken(null)
    setToken(null)
    setUser(null)
  }

  const refreshUser = async () => {
    try {
      const storedToken = await getStoredToken()
      setToken(storedToken)
      if (!storedToken) {
        setUser(null)
        return
      }

      const cached = getCachedCustomer()
      if (cached) {
        setUser(cached)
        setIsLoading(false)
      }

      const customer = await loadSignedInCustomer()
      if (customer === "expired") {
        await signOutLocally()
      } else if (customer !== "offline") {
        setUser(customer)
        setCachedCustomer(customer)
      }
    } finally {
      setIsLoading(false)
    }
  }

  /**
   * Renew the token, then re-read the customer. Never shows a loading state.
   * `reread: false` on start-up, which has just read the customer itself.
   */
  const lastRenewal = useRef(0)
  const renew = async ({ reread = true }: { reread?: boolean } = {}) => {
    if (!(await getStoredToken())) return
    // Tab switching fires constantly; once every ten minutes is plenty.
    if (Date.now() - lastRenewal.current < 10 * 60_000) return
    lastRenewal.current = Date.now()

    const result = await renewSession()
    if (result === "expired") {
      await signOutLocally()
      return
    }
    if (result === "renewed") setToken(await getStoredToken())
    if (reread) await refreshUser()
  }

  useEffect(() => {
    refreshUser().then(() => renew({ reread: false }))
    const onVisible = () => {
      if (document.visibilityState === "visible") renew()
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
  }, [])

  const login = async (email: string, pass: string) => {
    setIsLoading(true)
    try {
      const res = await loginCustomer(email, pass)
      setToken(res.token)
      const customer = await getCurrentCustomer()
      setUser(customer)
      setCachedCustomer(customer)
    } finally {
      setIsLoading(false)
    }
  }

  const loginWithPhone = (phone: string, code: string) =>
    finishCodeLogin(() => verifyPhoneLoginOtp(phone, code))

  const loginWithEmailCode = (email: string, code: string) =>
    finishCodeLogin(() => verifyEmailLoginOtp(email, code))

  const finishCodeLogin = async (verify: () => Promise<{ token: string }>) => {
    setIsLoading(true)
    try {
      const res = await verify()
      setToken(res.token)
      const customer = await getCurrentCustomer()
      setUser(customer)
      setCachedCustomer(customer)
    } finally {
      setIsLoading(false)
    }
  }

  const register = async (details: {
    email: string
    password: string
    /** Omitted by the signup flow, which confirms the email after the account exists. */
    code?: string
    phone: string
    phone_code: string
    first_name?: string
    last_name?: string
    marketing_opt_in?: boolean
    pet_photo_marketing_opt_in?: boolean
  }) => {
    setIsLoading(true)
    try {
      const res = await registerCustomer(details)
      if (res.token) setToken(res.token)
      setUser(res.customer)
      setCachedCustomer(res.customer)
    } finally {
      setIsLoading(false)
    }
  }

  const logout = async () => {
    setIsLoading(true)
    try {
      await signOutLocally()
    } finally {
      setIsLoading(false)
    }
  }

  /*
   * No isLoading toggle here, unlike login/register. Those gate the whole app on
   * a loading state; this is a form submit on a settings page, and flipping the
   * global flag would unmount the page the customer is still looking at.
   */
  const updateProfile = async (details: ProfileUpdate) => {
    const updated = await updateCustomerProfile(details)
    setUser(updated)
    setCachedCustomer(updated)
    return updated
  }

  const deleteAccount = async (password: string) => {
    const result = await deleteCustomerAccount(password)
    await logout()
    return result
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        loginWithPhone,
        loginWithEmailCode,
        register,
        logout,
        refreshUser,
        updateProfile,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
