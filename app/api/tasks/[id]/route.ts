import { NextRequest, NextResponse } from "next/server"
import { getDb, type TaskStatus, type TaskPriority } from "@/lib/db"

const VALID_STATUSES: TaskStatus[] = ["pending", "in_progress", "completed"]
const VALID_PRIORITIES: TaskPriority[] = ["low", "medium", "high"]

// GET /api/tasks/:id - Get a single task
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const taskId = parseInt(id, 10)
    if (isNaN(taskId)) {
      return NextResponse.json({ error: "Invalid task ID" }, { status: 400 })
    }

    const sql = getDb()
    const result = await sql`SELECT * FROM tasks WHERE id = ${taskId}`

    if (result.length === 0) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 })
    }

    return NextResponse.json({ task: result[0] })
  } catch (error) {
    console.error("Error fetching task:", error)
    return NextResponse.json(
      { error: "Failed to fetch task" },
      { status: 500 }
    )
  }
}

// PATCH /api/tasks/:id - Update a task
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const taskId = parseInt(id, 10)
    if (isNaN(taskId)) {
      return NextResponse.json({ error: "Invalid task ID" }, { status: 400 })
    }

    const sql = getDb()
    const body = await req.json()

    // Check task exists
    const existing = await sql`SELECT * FROM tasks WHERE id = ${taskId}`
    if (existing.length === 0) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 })
    }

    const current = existing[0]

    // Validate input fields if provided
    if (body.title !== undefined) {
      if (typeof body.title !== "string" || body.title.trim().length === 0) {
        return NextResponse.json(
          { error: "Title must be a non-empty string" },
          { status: 400 }
        )
      }
      if (body.title.trim().length > 200) {
        return NextResponse.json(
          { error: "Title must be 200 characters or less" },
          { status: 400 }
        )
      }
    }

    if (body.description !== undefined && body.description !== null) {
      if (typeof body.description === "string" && body.description.length > 2000) {
        return NextResponse.json(
          { error: "Description must be 2000 characters or less" },
          { status: 400 }
        )
      }
    }

    if (body.status !== undefined && !VALID_STATUSES.includes(body.status as TaskStatus)) {
      return NextResponse.json(
        { error: `Status must be one of: ${VALID_STATUSES.join(", ")}` },
        { status: 400 }
      )
    }

    if (body.priority !== undefined && !VALID_PRIORITIES.includes(body.priority as TaskPriority)) {
      return NextResponse.json(
        { error: `Priority must be one of: ${VALID_PRIORITIES.join(", ")}` },
        { status: 400 }
      )
    }

    // Merge current values with updates
    const newTitle = body.title !== undefined ? body.title.trim() : current.title
    const newDescription = body.description !== undefined
      ? (body.description?.trim() || null)
      : current.description
    const newStatus = body.status !== undefined ? body.status : current.status
    const newPriority = body.priority !== undefined ? body.priority : current.priority

    const result = await sql`
      UPDATE tasks
      SET title = ${newTitle},
          description = ${newDescription},
          status = ${newStatus},
          priority = ${newPriority},
          updated_at = NOW()
      WHERE id = ${taskId}
      RETURNING *
    `

    return NextResponse.json({ task: result[0] })
  } catch (error) {
    console.error("Error updating task:", error)
    return NextResponse.json(
      { error: "Failed to update task" },
      { status: 500 }
    )
  }
}

// DELETE /api/tasks/:id - Delete a task
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const taskId = parseInt(id, 10)
    if (isNaN(taskId)) {
      return NextResponse.json({ error: "Invalid task ID" }, { status: 400 })
    }

    const sql = getDb()
    const result = await sql`DELETE FROM tasks WHERE id = ${taskId} RETURNING id`

    if (result.length === 0) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 })
    }

    return NextResponse.json({ message: "Task deleted successfully" })
  } catch (error) {
    console.error("Error deleting task:", error)
    return NextResponse.json(
      { error: "Failed to delete task" },
      { status: 500 }
    )
  }
}
