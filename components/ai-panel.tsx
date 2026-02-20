"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import ReactMarkdown from "react-markdown"
import type { Task } from "@/lib/db"
import {
  Sparkles,
  BarChart3,
  GitBranch,
  Send,
  Square,
  Loader2,
  Bot,
  User,
  Trash2,
} from "lucide-react"

type AiMode = "analysis" | "breakdown" | "chat"

interface AiPanelProps {
  breakdownTask?: Task | null
  onClearBreakdown?: () => void
}

function getUIMessageText(
  msg: { parts?: Array<{ type: string; text?: string }> }
): string {
  if (!msg.parts || !Array.isArray(msg.parts)) return ""
  return msg.parts
    .filter(
      (p): p is { type: "text"; text: string } => p.type === "text"
    )
    .map((p) => p.text)
    .join("")
}

export function AiPanel({ breakdownTask, onClearBreakdown }: AiPanelProps) {
  const [mode, setMode] = useState<AiMode>("chat")
  const [input, setInput] = useState("")
  const scrollRef = useRef<HTMLDivElement>(null)
  const prevBreakdownRef = useRef<Task | null | undefined>(undefined)
  const modeRef = useRef<AiMode>("chat")
  const taskIdRef = useRef<number | undefined>(undefined)

  // Keep refs in sync
  modeRef.current = mode
  taskIdRef.current = breakdownTask?.id

  const transport = useCallback(
    () =>
      new DefaultChatTransport({
        api: "/api/ai/stream",
        prepareSendMessagesRequest: ({ id, messages }) => ({
          body: {
            id,
            messages,
            mode: modeRef.current,
            taskId: taskIdRef.current,
          },
        }),
      }),
    []
  )

  const { messages, sendMessage, status, setMessages, stop } = useChat({
    transport: transport(),
  })

  const isStreaming = status === "streaming" || status === "submitted"

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      const scrollContainer = scrollRef.current.querySelector(
        "[data-radix-scroll-area-viewport]"
      )
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight
      }
    }
  }, [messages, status])

  // Handle breakdown task from TaskList
  useEffect(() => {
    if (breakdownTask && breakdownTask !== prevBreakdownRef.current) {
      setMode("breakdown")
      modeRef.current = "breakdown"
      taskIdRef.current = breakdownTask.id
      setMessages([])
      prevBreakdownRef.current = breakdownTask

      const timer = setTimeout(() => {
        sendMessage({
          text: `Break down this task into actionable subtasks: "${breakdownTask.title}"${
            breakdownTask.description
              ? ` - ${breakdownTask.description}`
              : ""
          }`,
        })
      }, 150)
      return () => clearTimeout(timer)
    }
  }, [breakdownTask, sendMessage, setMessages])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isStreaming) return
    sendMessage({ text: input })
    setInput("")
  }

  const handleQuickAction = (actionMode: AiMode, prompt: string) => {
    setMode(actionMode)
    modeRef.current = actionMode
    setMessages([])
    setTimeout(() => {
      sendMessage({ text: prompt })
    }, 150)
  }

  const handleClear = () => {
    setMessages([])
    onClearBreakdown?.()
    prevBreakdownRef.current = undefined
  }

  return (
    <div className="flex flex-col h-full border rounded-lg bg-card overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center size-7 rounded-md bg-primary/10">
            <Bot className="size-4 text-primary" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              AI Assistant
            </h3>
            <p className="text-xs text-muted-foreground">
              {isStreaming ? "Thinking..." : "Ready to help"}
            </p>
          </div>
        </div>
        {messages.length > 0 && (
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            onClick={handleClear}
            aria-label="Clear conversation"
          >
            <Trash2 className="size-3.5" />
          </Button>
        )}
      </div>

      {/* Quick Actions */}
      <div className="flex gap-2 px-4 py-3 border-b overflow-x-auto">
        <Button
          variant={mode === "analysis" ? "default" : "outline"}
          size="sm"
          className="shrink-0 text-xs"
          onClick={() =>
            handleQuickAction(
              "analysis",
              "Analyze all my current tasks and provide insights on my workload, priorities, and productivity suggestions."
            )
          }
          disabled={isStreaming}
        >
          <BarChart3 className="size-3.5" />
          Analyze Tasks
        </Button>
        <Button
          variant={mode === "breakdown" ? "default" : "outline"}
          size="sm"
          className="shrink-0 text-xs"
          onClick={() => {
            setMode("breakdown")
            modeRef.current = "breakdown"
            setMessages([])
          }}
          disabled={isStreaming}
        >
          <GitBranch className="size-3.5" />
          Break Down
        </Button>
        <Button
          variant={mode === "chat" ? "default" : "outline"}
          size="sm"
          className="shrink-0 text-xs"
          onClick={() => {
            setMode("chat")
            modeRef.current = "chat"
          }}
          disabled={isStreaming}
        >
          <Sparkles className="size-3.5" />
          Chat
        </Button>
      </div>

      {/* Messages */}
      <ScrollArea ref={scrollRef} className="flex-1 px-4">
        <div className="flex flex-col gap-4 py-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Sparkles className="size-8 text-primary/40" />
              <p className="mt-3 text-sm font-medium text-foreground">
                {mode === "analysis"
                  ? "Task Analysis"
                  : mode === "breakdown"
                    ? "Task Breakdown"
                    : "AI Assistant"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground max-w-[240px] leading-relaxed">
                {mode === "analysis"
                  ? 'Click "Analyze Tasks" to get insights about your workload and priorities.'
                  : mode === "breakdown"
                    ? "Select a task to break down, or describe a complex task below."
                    : "Ask me anything about your tasks or productivity."}
              </p>
            </div>
          )}

          {messages.map((message) => {
            const text = getUIMessageText(message)
            if (!text) return null

            return (
              <div
                key={message.id}
                className={`flex gap-2.5 ${
                  message.role === "user" ? "flex-row-reverse" : "flex-row"
                }`}
              >
                <div
                  className={`flex items-center justify-center size-7 rounded-full shrink-0 ${
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {message.role === "user" ? (
                    <User className="size-3.5" />
                  ) : (
                    <Bot className="size-3.5" />
                  )}
                </div>
                <div
                  className={`flex-1 rounded-lg px-3 py-2.5 text-sm ${
                    message.role === "user"
                      ? "bg-primary text-primary-foreground ml-8"
                      : "bg-muted text-foreground mr-8"
                  }`}
                >
                  {message.role === "assistant" ? (
                    <div className="prose prose-sm max-w-none dark:prose-invert prose-p:leading-relaxed prose-pre:bg-background prose-pre:border prose-pre:rounded-md">
                      <ReactMarkdown>{text}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="leading-relaxed">{text}</p>
                  )}
                </div>
              </div>
            )
          })}

          {isStreaming && messages.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3 animate-spin" />
              <span>Streaming response...</span>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Breakdown task indicator */}
      {breakdownTask && (
        <div className="flex items-center gap-2 px-4 py-2 border-t bg-accent/50">
          <GitBranch className="size-3.5 text-accent-foreground" />
          <span className="text-xs text-accent-foreground truncate flex-1">
            Breaking down: {breakdownTask.title}
          </span>
          <Badge variant="outline" className="text-xs shrink-0">
            {breakdownTask.priority}
          </Badge>
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSubmit} className="border-t p-3 flex gap-2">
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            mode === "breakdown"
              ? "Describe a task to break down..."
              : mode === "analysis"
                ? "Ask about your tasks..."
                : "Ask me anything..."
          }
          rows={1}
          className="min-h-[40px] max-h-[120px] resize-none text-sm"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault()
              handleSubmit(e)
            }
          }}
          disabled={isStreaming}
        />
        {isStreaming ? (
          <Button
            type="button"
            size="icon"
            variant="outline"
            onClick={() => stop()}
            className="shrink-0 size-10"
            aria-label="Stop streaming"
          >
            <Square className="size-4" />
          </Button>
        ) : (
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim()}
            className="shrink-0 size-10"
            aria-label="Send message"
          >
            <Send className="size-4" />
          </Button>
        )}
      </form>
    </div>
  )
}
