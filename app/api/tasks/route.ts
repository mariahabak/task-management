import { NextRequest, NextResponse } from "next/server"
import { getDb, type TaskStatus, type TaskPriority } from "@/lib/db"

const VALID_STATUSES: TaskStatus[] = ["pending", "in_progress", "completed"]
const VALID_PRIORITIES: TaskPriority[] = ["low", "medium", "high"]

// GET /api/tasks - List all tasks with optional filtering
export async function GET(req: NextRequest) {
  try {
    const sql = getDb()
    const { searchParams } = new URL(req.url)
    const status = searchParams.get("status")
    const priority = searchParams.get("priority")
    const search = searchParams.get("search")

    const hasStatus = status && VALID_STATUSES.includes(status as TaskStatus)
    const hasPriority = priority && VALID_PRIORITIES.includes(priority as TaskPriority)
    const hasSearch = search && search.trim().length > 0
    const searchPattern = hasSearch ? `%${search.trim()}%` : ""

    let tasks

    if (hasStatus && hasPriority && hasSearch) {
      tasks = await sql`
        SELECT * FROM tasks
        WHERE status = ${status}
          AND priority = ${priority}
          AND (title ILIKE ${searchPattern} OR description ILIKE ${searchPattern})
        ORDER BY updated_at DESC
      `
    } else if (hasStatus && hasPriority) {
      tasks = await sql`
        SELECT * FROM tasks
        WHERE status = ${status} AND priority = ${priority}
        ORDER BY updated_at DESC
      `
    } else if (hasStatus && hasSearch) {
      tasks = await sql`
        SELECT * FROM tasks
        WHERE status = ${status}
          AND (title ILIKE ${searchPattern} OR description ILIKE ${searchPattern})
        ORDER BY updated_at DESC
      `
    } else if (hasPriority && hasSearch) {
      tasks = await sql`
        SELECT * FROM tasks
        WHERE priority = ${priority}
          AND (title ILIKE ${searchPattern} OR description ILIKE ${searchPattern})
        ORDER BY updated_at DESC
      `
    } else if (hasStatus) {
      tasks = await sql`
        SELECT * FROM tasks
        WHERE status = ${status}
        ORDER BY updated_at DESC
      `
    } else if (hasPriority) {
      tasks = await sql`
        SELECT * FROM tasks
        WHERE priority = ${priority}
        ORDER BY updated_at DESC
      `
    } else if (hasSearch) {
      tasks = await sql`
        SELECT * FROM tasks
        WHERE title ILIKE ${searchPattern} OR description ILIKE ${searchPattern}
        ORDER BY updated_at DESC
      `
    } else {
      tasks = await sql`
        SELECT * FROM tasks
        ORDER BY updated_at DESC
      `
    }

    return NextResponse.json({ tasks, count: tasks.length })
  } catch (error) {
    console.error("Error fetching tasks:", error)
    return NextResponse.json(
      { error: "Failed to fetch tasks" },
      { status: 500 }
    )
  }
}

// POST /api/tasks - Create a new task
export async function POST(req: NextRequest) {
  try {
    const sql = getDb()
    const body = await req.json()

    if (!body.title || typeof body.title !== "string" || body.title.trim().length === 0) {
      return NextResponse.json(
        { error: "Title is required and must be a non-empty string" },
        { status: 400 }
      )
    }

    if (body.title.trim().length > 200) {
      return NextResponse.json(
        { error: "Title must be 200 characters or less" },
        { status: 400 }
      )
    }

    if (body.description && typeof body.description === "string" && body.description.length > 2000) {
      return NextResponse.json(
        { error: "Description must be 2000 characters or less" },
        { status: 400 }
      )
    }

    const taskStatus: TaskStatus = body.status && VALID_STATUSES.includes(body.status) ? body.status : "pending"
    const taskPriority: TaskPriority = body.priority && VALID_PRIORITIES.includes(body.priority) ? body.priority : "medium"
    const description = body.description?.trim() || null
    const title = body.title.trim()

    const result = await sql`
      INSERT INTO tasks (title, description, status, priority)
      VALUES (${title}, ${description}, ${taskStatus}, ${taskPriority})
      RETURNING *
    `

    return NextResponse.json({ task: result[0] }, { status: 201 })
  } catch (error) {
    console.error("Error creating task:", error)
    return NextResponse.json(
      { error: "Failed to create task" },
      { status: 500 }
    )
  }
}
