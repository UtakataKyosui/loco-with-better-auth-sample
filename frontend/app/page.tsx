"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Trash2, LogOut, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { useAuth } from "@/hooks/use-auth"
import { authApi } from "@/lib/auth-api"
import { todoClient, Todo } from "@/lib/api"

export default function Page() {
  const router = useRouter()
  const { user, isLoading, refresh } = useAuth()
  const [todos, setTodos] = useState<Todo[]>([])
  const [newTodo, setNewTodo] = useState("")
  const [isActionPending, setIsActionPending] = useState(false)

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login")
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) {
      fetchTodos()
    }
  }, [user])

  async function fetchTodos() {
    try {
      const data = await todoClient.list()
      setTodos(data)
    } catch (error) {
      toast.error("Failed to fetch todos")
    }
  }

  async function handleAddTodo(e: React.FormEvent) {
    e.preventDefault()
    if (!newTodo.trim()) return

    setIsActionPending(true)
    try {
      const added = await todoClient.add(newTodo)
      setTodos([...todos, added])
      setNewTodo("")
      toast.success("Todo added")
    } catch (error) {
      toast.error("Failed to add todo")
    } finally {
      setIsActionPending(false)
    }
  }

  async function handleToggleTodo(todo: Todo) {
    try {
      const updated = await todoClient.update(todo.id, todo.title, !todo.completed)
      setTodos(todos.map((t) => (t.id === todo.id ? updated : t)))
    } catch (error) {
      toast.error("Failed to update todo")
    }
  }

  async function handleDeleteTodo(id: number) {
    try {
      await todoClient.remove(id)
      setTodos(todos.filter((t) => t.id !== id))
      toast.success("Todo deleted")
    } catch (error) {
      toast.error("Failed to delete todo")
    }
  }

  async function handleSignOut() {
    try {
      await authApi.signOut()
      await refresh()
      router.push("/login")
      toast.success("Logged out")
    } catch (error) {
      toast.error("Failed to sign out")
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
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-primary">Better TODO</h1>
            <p className="text-muted-foreground">Welcome back, {user.name}</p>
          </div>
          <Button variant="outline" size="sm" onClick={handleSignOut}>
            <LogOut className="mr-2 h-4 w-4" />
            Sign Out
          </Button>
        </header>

        <Card>
          <CardHeader>
            <CardTitle>Add New Task</CardTitle>
            <CardDescription>What needs to be done?</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddTodo} className="flex gap-2">
              <Input
                placeholder="Buy milk, feed the cat..."
                value={newTodo}
                onChange={(e) => setNewTodo(e.target.value)}
                disabled={isActionPending}
              />
              <Button type="submit" disabled={isActionPending || !newTodo.trim()}>
                <Plus className="mr-2 h-4 w-4" />
                Add
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Your Tasks</h2>
          {todos.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center p-12 text-center">
                <p className="text-muted-foreground">No tasks yet. Start by adding one above!</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3">
              {todos.map((todo) => (
                <Card key={todo.id} className="transition-all hover:shadow-md">
                  <CardContent className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <Checkbox
                        id={`todo-${todo.id}`}
                        checked={todo.completed}
                        onCheckedChange={() => handleToggleTodo(todo)}
                      />
                      <label
                        htmlFor={`todo-${todo.id}`}
                        className={`text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 truncate ${
                          todo.completed ? "line-through text-muted-foreground" : ""
                        }`}
                      >
                        {todo.title}
                      </label>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => handleDeleteTodo(todo.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
