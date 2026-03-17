"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { authApi } from "@/lib/auth-api"
import { passkeyApi } from "@/lib/passkey-api"
import { useAuth } from "@/hooks/use-auth"
import { ThemeToggle } from "@/components/theme-toggle"
import Link from "next/link"

const formSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
})

export default function LoginPage() {
  const router = useRouter()
  const { refresh } = useAuth()
  const [isPending, setIsPending] = useState(false)
  const [isPasskeyPending, setIsPasskeyPending] = useState(false)
  const [passkeySupported, setPasskeySupported] = useState(false)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: (zodResolver as any)(formSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  })

  useEffect(() => {
    setPasskeySupported(typeof PublicKeyCredential !== "undefined")
  }, [])

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsPending(true)
    try {
      await authApi.signIn(values.email, values.password)
      await refresh()
      router.push("/")
      toast.success("Successfully logged in!")
    } catch (error: any) {
      toast.error(error.message || "Failed to log in")
    } finally {
      setIsPending(false)
    }
  }

  async function handlePasskeyLogin() {
    setIsPasskeyPending(true)
    try {
      await passkeyApi.authenticateWithPasskey()
      await refresh()
      router.push("/")
      toast.success("Successfully logged in!")
    } catch (error: any) {
      if (error?.name !== "NotAllowedError") {
        toast.error(error?.message || "Passkey authentication failed")
      }
    } finally {
      setIsPasskeyPending(false)
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="fixed top-4 right-4">
        <ThemeToggle />
      </div>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl">Login</CardTitle>
          <CardDescription>
            Enter your email below to login to your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input placeholder="m@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input type="password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end">
                <Link href="/forgot-password" className="text-sm underline underline-offset-4">
                  Forgot password?
                </Link>
              </div>
              <Button type="submit" className="w-full" disabled={isPending}>
                {isPending ? "Logging in..." : "Login"}
              </Button>
            </form>
          </Form>
          {passkeySupported && (
            <>
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">Or</span>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={handlePasskeyLogin}
                disabled={isPasskeyPending}
              >
                {isPasskeyPending ? "Authenticating..." : "Login with Passkey"}
              </Button>
            </>
          )}
          <div className="mt-4 text-center text-sm">
            Don&apos;t have an account?{" "}
            <Link href="/signup" className="underline underline-offset-4">
              Sign up
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
