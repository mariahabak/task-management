import { neon } from "@neondatabase/serverless"

// ---------- DB client ----------
export function getDb() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("DATABASE_URL environment variable is not set")
  return neon(url)
}

// ---------- Types ----------
export const TASK_STATUSES = ["pending", "in_progress", "completed"] as const
export type TaskStatus = (typeof TASK_STATUSES)[number]

export const TASK_PRIORITIES = ["low", "medium", "high"] as const
export type TaskPriority = (typeof TASK_PRIORITIES)[number]

export interface Task {
  id: number
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  created_at: string
  updated_at: string
}

export interface CreateTaskInput {
  title: string
  description?: string | null
  status?: TaskStatus
  priority?: TaskPriority
}

export interface UpdateTaskInput {
  title?: string
  description?: string | null
  status?: TaskStatus
  priority?: TaskPriority
}

// ---------- Helpers (use these in your API routes) ----------
export function normalizeStatus(value: unknown): TaskStatus {
  return value === "pending" || value === "in_progress" || value === "completed"
    ? value
    : "pending"
}

export function normalizePriority(value: unknown): TaskPriority {
  return value === "low" || value === "medium" || value === "high" ? value : "medium"
}

export function withCreateDefaults(input: CreateTaskInput) {
  return {
    title: input.title,
    description: input.description ?? null,
    status: normalizeStatus(input.status),
    priority: normalizePriority(input.priority),
  }
}

export function withUpdateDefaults(input: UpdateTaskInput) {
  return {
    title: input.title,
    description: input.description,
    status: input.status ? normalizeStatus(input.status) : undefined,
    priority: input.priority ? normalizePriority(input.priority) : undefined,
  }
}