"use client"

import { createContext, useContext, useEffect, useState } from "react"
import { authApi, SessionResponse } from "@/lib/auth-api"

interface AuthContextType {
  user: SessionResponse["user"] | null
  session: SessionResponse["session"] | null
  isLoading: boolean
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<SessionResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const refresh = async () => {
    try {
      const session = await authApi.getSession()
      setData(session)
    } catch (error) {
      console.error("Failed to fetch session", error)
      setData(null)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    refresh()
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user: data?.user ?? null,
        session: data?.session ?? null,
        isLoading,
        refresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
