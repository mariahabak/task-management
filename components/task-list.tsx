"use client"

import { useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { TaskItem } from "@/components/task-item"
import { TaskForm } from "@/components/task-form"
import { useTasks } from "@/hooks/use-tasks"
import type { Task, TaskStatus, TaskPriority } from "@/lib/db"
import { toast } from "sonner"
import {
  Plus,
  Search,
  ListFilter,
  Loader2,
  ClipboardList,
} from "lucide-react"

interface TaskListProps {
  onBreakdown: (task: Task) => void
}

export function TaskList({ onBreakdown }: TaskListProps) {
  const [statusFilter, setStatusFilter] = useState("all")
  const [priorityFilter, setPriorityFilter] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [formOpen, setFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)

  const { tasks, isLoading, createTask, updateTask, deleteTask } = useTasks({
    status: statusFilter,
    priority: priorityFilter,
    search: debouncedSearch,
  })

  // Simple debounce for search
  const handleSearchChange = useCallback(
    (value: string) => {
      setSearchQuery(value)
      const timer = setTimeout(() => setDebouncedSearch(value), 300)
      return () => clearTimeout(timer)
    },
    []
  )

  const handleCreate = async (data: {
    title: string
    description: string | null
    status: TaskStatus
    priority: TaskPriority
  }) => {
    await createTask(data)
    toast.success("Task created successfully")
  }

  const handleUpdate = async (data: {
    title: string
    description: string | null
    status: TaskStatus
    priority: TaskPriority
  }) => {
    if (!editingTask) return
    await updateTask(editingTask.id, data)
    setEditingTask(null)
    toast.success("Task updated successfully")
  }

  const handleDelete = async (id: number) => {
    try {
      await deleteTask(id)
      toast.success("Task deleted")
    } catch {
      toast.error("Failed to delete task")
    }
  }

  const handleStatusChange = async (id: number, status: TaskStatus) => {
    try {
      await updateTask(id, { status })
      toast.success(`Status changed to ${status.replace("_", " ")}`)
    } catch {
      toast.error("Failed to update status")
    }
  }

  const handleEdit = (task: Task) => {
    setEditingTask(task)
  }

  // Stats
  const pendingCount = tasks.filter((t) => t.status === "pending").length
  const inProgressCount = tasks.filter((t) => t.status === "in_progress").length
  const completedCount = tasks.filter((t) => t.status === "completed").length

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Tasks</h2>
          <p className="text-sm text-muted-foreground">
            {pendingCount} pending, {inProgressCount} in progress,{" "}
            {completedCount} completed
          </p>
        </div>
        <Button onClick={() => setFormOpen(true)} size="sm">
          <Plus className="size-4" />
          New Task
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search tasks..."
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]">
              <ListFilter className="size-4" />
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-[140px]">
              <ListFilter className="size-4" />
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priority</SelectItem>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Task List */}
      <div className="flex flex-col gap-2">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <ClipboardList className="size-12 text-muted-foreground/50" />
            <h3 className="mt-4 text-sm font-medium text-foreground">
              No tasks found
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {debouncedSearch || statusFilter !== "all" || priorityFilter !== "all"
                ? "Try adjusting your filters."
                : "Get started by creating your first task."}
            </p>
            {!debouncedSearch && statusFilter === "all" && priorityFilter === "all" && (
              <Button
                onClick={() => setFormOpen(true)}
                variant="outline"
                size="sm"
                className="mt-4"
              >
                <Plus className="size-4" />
                Create Task
              </Button>
            )}
          </div>
        ) : (
          tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onStatusChange={handleStatusChange}
              onBreakdown={onBreakdown}
            />
          ))
        )}
      </div>

      {/* Create Form Dialog */}
      <TaskForm
        open={formOpen}
        onOpenChange={setFormOpen}
        onSubmit={handleCreate}
      />

      {/* Edit Form Dialog */}
      {editingTask && (
        <TaskForm
          key={editingTask.id}
          open={!!editingTask}
          onOpenChange={(open) => {
            if (!open) setEditingTask(null)
          }}
          task={editingTask}
          onSubmit={handleUpdate}
        />
      )}
    </div>
  )
}
