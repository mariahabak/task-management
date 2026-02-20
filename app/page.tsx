"use client"

import { useState } from "react"
import { TaskList } from "@/components/task-list"
import { AiPanel } from "@/components/ai-panel"
import { ThemeToggle } from "@/components/theme-toggle"
import type { Task } from "@/lib/db"
import { Toaster } from "@/components/ui/sonner"
import { CheckSquare, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function Home() {
  const [breakdownTask, setBreakdownTask] = useState<Task | null>(null)
  const [showAiPanel, setShowAiPanel] = useState(false)

  return (
    <>
      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="border-b bg-card">
          <div className="mx-auto max-w-7xl px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center size-9 rounded-lg bg-primary text-primary-foreground">
                <CheckSquare className="size-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-foreground tracking-tight text-balance">
                  TaskFlow
                </h1>
                <p className="text-xs text-muted-foreground">
                  AI-Powered Task Management
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Button
                variant="outline"
                size="sm"
                className="lg:hidden"
                onClick={() => setShowAiPanel(!showAiPanel)}
              >
                <Sparkles className="size-4" />
                <span className="sr-only sm:not-sr-only">
                  {showAiPanel ? "Tasks" : "AI Assistant"}
                </span>
              </Button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="mx-auto max-w-7xl px-4 py-6">
          <div className="flex gap-6">
            {/* Task List Panel */}
            <div
              className={`flex-1 min-w-0 ${showAiPanel ? "hidden lg:block" : ""}`}
            >
              <TaskList
                onBreakdown={(task) => {
                  setBreakdownTask(task)
                  setShowAiPanel(true)
                }}
              />
            </div>

            {/* AI Panel */}
            <div
              className={`w-full lg:w-[420px] lg:shrink-0 h-[calc(100vh-120px)] sticky top-6 ${
                showAiPanel ? "" : "hidden lg:block"
              }`}
            >
              <AiPanel
                breakdownTask={breakdownTask}
                onClearBreakdown={() => setBreakdownTask(null)}
              />
            </div>
          </div>
        </main>
      </div>
      <Toaster position="bottom-right" richColors />
    </>
  )
}
