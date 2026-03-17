// WebAuthn Passkey API client

export interface PasskeyView {
  id: string
  name: string
  credentialID: string
  userId: string
  publicKey: string
  counter: number
  deviceType: string
  backedUp: boolean
  transports?: string
  createdAt: string
}

async function passkeyRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(error || response.statusText)
  }

  if (response.status === 204) return null as T

  const contentType = response.headers.get("content-type")
  if (contentType?.includes("application/json")) {
    return response.json()
  }
  return null as T
}

function bufferToBase64url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let str = ""
  for (const byte of bytes) str += String.fromCharCode(byte)
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "")
}

function base64urlToBuffer(base64url: string): Uint8Array {
  const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/")
  const str = atob(base64)
  const bytes = new Uint8Array(str.length)
  for (let i = 0; i < str.length; i++) bytes[i] = str.charCodeAt(i)
  return bytes
}

function prepareCreationOptions(options: any): PublicKeyCredentialCreationOptions {
  return {
    ...options,
    challenge: base64urlToBuffer(options.challenge),
    user: {
      ...options.user,
      id: base64urlToBuffer(options.user.id),
    },
    excludeCredentials: options.excludeCredentials?.map((c: any) => ({
      ...c,
      id: base64urlToBuffer(c.id),
    })) ?? [],
  }
}

function prepareRequestOptions(options: any): PublicKeyCredentialRequestOptions {
  return {
    ...options,
    challenge: base64urlToBuffer(options.challenge),
    allowCredentials: options.allowCredentials?.map((c: any) => ({
      ...c,
      id: base64urlToBuffer(c.id),
    })) ?? [],
  }
}

function serializeCredential(credential: PublicKeyCredential): object {
  const response = credential.response as AuthenticatorAttestationResponse | AuthenticatorAssertionResponse

  const base: any = {
    id: credential.id,
    rawId: bufferToBase64url(credential.rawId),
    type: credential.type,
  }

  if ("attestationObject" in response) {
    base.response = {
      clientDataJSON: bufferToBase64url(response.clientDataJSON),
      attestationObject: bufferToBase64url((response as AuthenticatorAttestationResponse).attestationObject),
    }
  } else {
    const assertionResponse = response as AuthenticatorAssertionResponse
    base.response = {
      clientDataJSON: bufferToBase64url(assertionResponse.clientDataJSON),
      authenticatorData: bufferToBase64url(assertionResponse.authenticatorData),
      signature: bufferToBase64url(assertionResponse.signature),
      userHandle: assertionResponse.userHandle
        ? bufferToBase64url(assertionResponse.userHandle)
        : null,
    }
  }

  return base
}

export const passkeyApi = {
  async registerPasskey(name: string): Promise<PasskeyView> {
    const options = await passkeyRequest<any>("/api/auth/passkey/generate-register-options")
    const credential = await navigator.credentials.create({
      publicKey: prepareCreationOptions(options),
    }) as PublicKeyCredential | null

    if (!credential) throw new Error("Passkey registration was cancelled")

    return passkeyRequest<PasskeyView>("/api/auth/passkey/verify-registration", {
      method: "POST",
      body: JSON.stringify({ response: serializeCredential(credential), name }),
    })
  },

  async authenticateWithPasskey(): Promise<void> {
    const options = await passkeyRequest<any>("/api/auth/passkey/generate-authenticate-options", {
      method: "POST",
    })
    const credential = await navigator.credentials.get({
      publicKey: prepareRequestOptions(options),
    }) as PublicKeyCredential | null

    if (!credential) throw new Error("Passkey authentication was cancelled")

    await passkeyRequest<unknown>("/api/auth/passkey/verify-authentication", {
      method: "POST",
      body: JSON.stringify({ response: serializeCredential(credential) }),
    })
  },

  async listPasskeys(): Promise<PasskeyView[]> {
    return passkeyRequest<PasskeyView[]>("/api/auth/passkey/list-user-passkeys")
  },

  async deletePasskey(id: string): Promise<void> {
    await passkeyRequest<unknown>("/api/auth/passkey/delete-passkey", {
      method: "POST",
      body: JSON.stringify({ id }),
    })
  },

  async updatePasskey(id: string, name: string): Promise<void> {
    await passkeyRequest<unknown>("/api/auth/passkey/update-passkey", {
      method: "POST",
      body: JSON.stringify({ id, name }),
    })
  },
}
