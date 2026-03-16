export interface Todo {
  id: number
  title: string
  completed: boolean
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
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

  // 204 No Content またはボディが空の場合は json() を呼ばない
  if (response.status === 204 || response.headers.get("Content-Length") === "0") {
    return null as T
  }

  const contentType = response.headers.get("Content-Type")
  if (contentType && contentType.includes("application/json")) {
    return response.json()
  }

  return null as T
}

export const todoClient = {
  async list(): Promise<Todo[]> {
    return request<Todo[]>("/api/todos")
  },
  async add(title: string): Promise<Todo> {
    return request<Todo>("/api/todos", {
      method: "POST",
      body: JSON.stringify({ title, completed: false }),
    })
  },
  async update(id: number, title: string, completed: boolean): Promise<Todo> {
    return request<Todo>(`/api/todos/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ title, completed }),
    })
  },
  async remove(id: number): Promise<void> {
    return request<void>(`/api/todos/${id}`, {
      method: "DELETE",
    })
  },
}
