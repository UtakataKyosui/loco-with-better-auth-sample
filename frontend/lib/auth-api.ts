export interface User {
  id: string
  email: string
  emailVerified: boolean
  name: string
  createdAt: string
  updatedAt: string
}

export interface Session {
  id: string
  userId: string
  expiresAt: string
  token: string
  createdAt: string
  updatedAt: string
}

export interface SessionResponse {
  user: User
  session: Session
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T | null> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  })

  if (!response.ok) {
    if (response.status === 401) return null
    const error = await response.text()
    throw new Error(error || response.statusText)
  }

  if (response.status === 204) return null as T

  const contentType = response.headers.get("content-type")
  if (contentType && contentType.includes("application/json")) {
    return response.json()
  }
  return null as T
}

export const authApi = {
  async getSession(): Promise<SessionResponse | null> {
    return request<SessionResponse>("/api/auth/get-session")
  },
  async signIn(email: string, password: string): Promise<SessionResponse> {
    const res = await request<SessionResponse>("/api/auth/sign-in/email", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    })
    if (!res) throw new Error("Sign in failed")
    return res
  },
  async signUp(email: string, password: string, name: string): Promise<SessionResponse> {
    const res = await request<SessionResponse>("/api/auth/sign-up/email", {
      method: "POST",
      body: JSON.stringify({ email, password, name }),
    })
    if (!res) throw new Error("Sign up failed")
    return res
  },
  async signOut(): Promise<void> {
    await request<void>("/api/auth/sign-out", {
      method: "POST",
    })
  },
  async forgetPassword(email: string, redirectTo: string): Promise<void> {
    await request<void>("/api/auth/forget-password", {
      method: "POST",
      body: JSON.stringify({ email, redirectTo }),
    })
  },
  async resetPassword(token: string, newPassword: string): Promise<void> {
    await request<void>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, newPassword }),
    })
  },
}
