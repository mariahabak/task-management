import { streamText, convertToModelMessages } from "ai"
import { openai } from "@ai-sdk/openai"
import { getDb, normalizePriority, normalizeStatus } from "@/lib/db"

export const maxDuration = 60

type DbTaskRow = {
  id: unknown
  title: unknown
  description: unknown
  status: unknown
  priority: unknown
  updated_at: unknown
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : value == null ? fallback : String(value)
}

function asNullableString(value: unknown): string | null {
  if (value === null || value === undefined) return null
  return typeof value === "string" ? value : String(value)
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null)

    if (!body || typeof body !== "object") {
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    }

    const { messages, mode, taskId } = body as {
      messages?: unknown
      mode?: unknown
      taskId?: unknown
    }

    if (!Array.isArray(messages)) {
      return new Response(JSON.stringify({ error: "Messages array is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      })
    }

    // DB context is helpful, but AI should still work even if DB fails
    const sql = getDb()

    let tasks: DbTaskRow[] = []
    try {
      tasks = (await sql`
        SELECT id, title, description, status, priority, updated_at
        FROM tasks
        ORDER BY updated_at DESC NULLS LAST
      `) as DbTaskRow[]
    } catch (dbError) {
      console.error("Failed to fetch tasks for AI context:", dbError)
      tasks = []
    }

    const tasksSummary =
      tasks.length > 0
        ? tasks
            .map((t) => {
              const status = normalizeStatus(t.status)
              const priority = normalizePriority(t.priority)
              const title = asString(t.title, "(Untitled task)")
              const desc = asNullableString(t.description)
              return `- [${status}] "${title}" (Priority: ${priority})${desc ? ` - ${desc}` : ""}`
            })
            .join("\n")
        : "No tasks found."

    // Build system prompt based on mode
    const modeValue = typeof mode === "string" ? mode : "chat"

    const selectedTask =
      taskId != null ? tasks.find((t) => Number(t.id) === Number(taskId)) : null

    const selectedTaskContext = selectedTask
      ? `Task to break down:
- Title: "${asString(selectedTask.title, "(Untitled task)")}"
- Description: ${asNullableString(selectedTask.description) || "No description provided"}
- Status: ${normalizeStatus(selectedTask.status)}
- Priority: ${normalizePriority(selectedTask.priority)}`
      : "No specific task selected. Help the user break down any task they describe."

    let systemPrompt = ""

    if (modeValue === "analysis") {
      systemPrompt = `You are an AI productivity assistant for a task management app. Analyze the user's tasks and provide actionable insights.

Current Tasks:
${tasksSummary}

Provide analysis covering:
1. **Workload Overview** - Summary of task distribution by status and priority
2. **Priority Assessment** - Are priorities aligned correctly? Any urgent tasks stuck in pending?
3. **Productivity Insights** - Patterns you notice and suggestions for improvement
4. **Action Items** - Specific, prioritized next steps the user should take

Be concise, specific, and actionable. Use markdown formatting for readability.`
    } else if (modeValue === "breakdown") {
      systemPrompt = `You are an AI productivity assistant specializing in task breakdown. Help the user break complex tasks into smaller, actionable subtasks.

${selectedTaskContext}

All Current Tasks (for context):
${tasksSummary}

When breaking down a task:
1. Create 3-7 clear, specific subtasks
2. Each subtask should be independently completable
3. Suggest a logical order of execution
4. Estimate relative effort (small/medium/large) for each subtask
5. Note any dependencies between subtasks

Use markdown formatting with checkboxes for the subtask list.`
    } else {
      systemPrompt = `You are a helpful AI productivity assistant for a task management application.

Current Tasks:
${tasksSummary}

You can help with:
- Analyzing workload and priorities
- Breaking down complex tasks
- Suggesting task improvements
- Providing productivity tips
- Answering questions about task management

Be concise, helpful, and actionable. Use markdown formatting.`
    }

    const modelMessages = await convertToModelMessages(messages)

    const result = streamText({
      // ✅ Correct usage of @ai-sdk/openai
      model: openai("gpt-4o-mini"),
      system: systemPrompt,
      messages: modelMessages,
      abortSignal: req.signal,
    })

    return result.toUIMessageStreamResponse()
  } catch (error) {
    console.error("AI streaming error:", error)
    return new Response(JSON.stringify({ error: "AI service unavailable. Please try again." }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    })
  }
}