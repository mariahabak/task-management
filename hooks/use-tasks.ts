"use client"

import useSWR from "swr"
import type { Task, CreateTaskInput, UpdateTaskInput } from "@/lib/db"

interface TasksResponse {
  tasks: Task[]
  count: number
}

const fetcher = async (url: string) => {
  const res = await fetch(url)
  if (!res.ok) {
    const error = await res.json()
    throw new Error(error.error || "Failed to fetch")
  }
  return res.json()
}

export function useTasks(filters?: {
  status?: string
  priority?: string
  search?: string
}) {
  const params = new URLSearchParams()
  if (filters?.status && filters.status !== "all") params.set("status", filters.status)
  if (filters?.priority && filters.priority !== "all") params.set("priority", filters.priority)
  if (filters?.search) params.set("search", filters.search)

  const queryString = params.toString()
  const url = `/api/tasks${queryString ? `?${queryString}` : ""}`

  const { data, error, isLoading, mutate } = useSWR<TasksResponse>(url, fetcher, {
    revalidateOnFocus: false,
    dedupingInterval: 2000,
  })

  const createTask = async (input: CreateTaskInput) => {
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    })
    if (!res.ok) {
      const err = await res.json()
      throw new Error(err.error || "Failed to create task")
    }
    const result = await res.json()
    await mutate()
    return result.task as Task
  }

  const updateTask = async (id: number, input: UpdateTaskInput) => {
    const res = await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    })
    if (!res.ok) {
      const err = await res.json()
      throw new Error(err.error || "Failed to update task")
    }
    const result = await res.json()
    await mutate()
    return result.task as Task
  }

  const deleteTask = async (id: number) => {
    const res = await fetch(`/api/tasks/${id}`, {
      method: "DELETE",
    })
    if (!res.ok) {
      const err = await res.json()
      throw new Error(err.error || "Failed to delete task")
    }
    await mutate()
  }

  return {
    tasks: data?.tasks ?? [],
    count: data?.count ?? 0,
    isLoading,
    error,
    mutate,
    createTask,
    updateTask,
    deleteTask,
  }
}
