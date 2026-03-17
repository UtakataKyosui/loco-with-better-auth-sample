"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { KeyRound, Trash2, Pencil, Check, X, Plus, ArrowLeft } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ThemeToggle } from "@/components/theme-toggle"
import { useAuth } from "@/hooks/use-auth"
import { passkeyApi, PasskeyView } from "@/lib/passkey-api"

export default function SettingsPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const [passkeys, setPasskeys] = useState<PasskeyView[]>([])
  const [isLoadingPasskeys, setIsLoadingPasskeys] = useState(true)
  const [isRegistering, setIsRegistering] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState("")

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login")
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) {
      fetchPasskeys()
    }
  }, [user])

  async function fetchPasskeys() {
    try {
      const data = await passkeyApi.listPasskeys()
      setPasskeys(data)
    } catch {
      toast.error("Failed to load passkeys")
    } finally {
      setIsLoadingPasskeys(false)
    }
  }

  async function handleAddPasskey() {
    const name = `Passkey ${new Date().toLocaleDateString()}`
    setIsRegistering(true)
    try {
      const created = await passkeyApi.registerPasskey(name)
      setPasskeys((prev) => [...prev, created])
      toast.success("Passkey registered successfully")
    } catch (error: any) {
      if (error?.name !== "NotAllowedError") {
        toast.error(error?.message || "Failed to register passkey")
      }
    } finally {
      setIsRegistering(false)
    }
  }

  async function handleDelete(id: string) {
    setPasskeys((prev) => prev.filter((pk) => pk.id !== id))
    try {
      await passkeyApi.deletePasskey(id)
      toast.success("Passkey deleted")
    } catch {
      fetchPasskeys()
      toast.error("Failed to delete passkey")
    }
  }

  async function handleRename(id: string) {
    if (!editValue.trim()) return
    setPasskeys((prev) =>
      prev.map((pk) => (pk.id === id ? { ...pk, name: editValue } : pk))
    )
    setEditingId(null)
    try {
      await passkeyApi.updatePasskey(id, editValue)
    } catch {
      fetchPasskeys()
      toast.error("Failed to rename passkey")
    }
  }

  if (isLoading || !user) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    )
  }

  return (
    <div className="flex min-h-svh flex-col items-center p-6 bg-muted/30">
      <div className="w-full max-w-2xl space-y-6">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-primary">Settings</h1>
              <p className="text-muted-foreground">Manage your account security</p>
            </div>
          </div>
          <ThemeToggle />
        </header>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="h-5 w-5" />
                Passkeys
              </CardTitle>
              <CardDescription>
                Password-free authentication using your device&apos;s biometrics or PIN
              </CardDescription>
            </div>
            <Button onClick={handleAddPasskey} disabled={isRegistering} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              {isRegistering ? "Registering..." : "Add Passkey"}
            </Button>
          </CardHeader>
          <CardContent>
            {isLoadingPasskeys ? (
              <p className="text-sm text-muted-foreground">Loading passkeys...</p>
            ) : passkeys.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No passkeys registered. Add one to enable password-free login.
              </p>
            ) : (
              <div className="space-y-2">
                {passkeys.map((pk) => (
                  <div
                    key={pk.id}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div className="flex items-center gap-3 flex-1 overflow-hidden">
                      <KeyRound className="h-4 w-4 text-muted-foreground shrink-0" />
                      {editingId === pk.id ? (
                        <div className="flex flex-1 items-center gap-2">
                          <Input
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            className="h-7 text-sm"
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleRename(pk.id)
                              if (e.key === "Escape") setEditingId(null)
                            }}
                          />
                          <Button size="icon-sm" onClick={() => handleRename(pk.id)}>
                            <Check className="h-3 w-3" />
                          </Button>
                          <Button variant="ghost" size="icon-sm" onClick={() => setEditingId(null)}>
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex-1 overflow-hidden">
                          <p className="text-sm font-medium truncate">{pk.name}</p>
                          <p className="text-xs text-muted-foreground">
                            Added {new Date(pk.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      )}
                    </div>
                    {editingId !== pk.id && (
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-muted-foreground hover:text-primary"
                          onClick={() => {
                            setEditingId(pk.id)
                            setEditValue(pk.name)
                          }}
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => handleDelete(pk.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
