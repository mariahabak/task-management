"use client"

import { useState } from "react"
import { formatDistanceToNow } from "date-fns"
import {
  MoreHorizontal,
  Pencil,
  Trash2,
  ArrowRightCircle,
  CheckCircle2,
  Sparkles,
  Clock,
} from "lucide-react"

import type { Task } from "@/lib/db"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

const STATUS_CONFIG = {
  pending: {
    label: "Pending",
    className: "bg-secondary text-secondary-foreground",
    icon: Clock,
  },
  in_progress: {
    label: "In Progress",
    className: "bg-accent text-accent-foreground",
    icon: ArrowRightCircle,
  },
  completed: {
    label: "Completed",
    className: "bg-primary/15 text-primary",
    icon: CheckCircle2,
  },
} as const

const PRIORITY_CONFIG = {
  low: {
    label: "Low",
    className: "border-border text-muted-foreground",
  },
  medium: {
    label: "Medium",
    className: "border-chart-4/50 bg-chart-4/10 text-chart-4",
  },
  high: {
    label: "High",
    className: "border-destructive/50 bg-destructive/10 text-destructive",
  },
} as const

type StatusKey = keyof typeof STATUS_CONFIG
type PriorityKey = keyof typeof PRIORITY_CONFIG

function safeStatus(status: unknown): StatusKey {
  if (status === "pending" || status === "in_progress" || status === "completed") return status
  return "pending"
}

function safePriority(priority: unknown): PriorityKey {
  if (priority === "low" || priority === "medium" || priority === "high") return priority
  return "medium"
}

interface TaskItemProps {
  task: Task
  onEdit: (task: Task) => void
  onDelete: (id: number) => void
  onStatusChange: (id: number, status: Task["status"]) => void
  onBreakdown: (task: Task) => void
}

export function TaskItem({ task, onEdit, onDelete, onStatusChange, onBreakdown }: TaskItemProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)

  // ✅ Guard against undefined/invalid values coming from DB/API
  const statusKey = safeStatus((task as any).status)
  const priorityKey = safePriority((task as any).priority)

  const statusConfig = STATUS_CONFIG[statusKey]
  const priorityConfig = PRIORITY_CONFIG[priorityKey]
  const StatusIcon = statusConfig.icon

  const updatedAt =
    (task as any).updated_at ? new Date((task as any).updated_at) : new Date()

  const nextStatus: StatusKey =
    statusKey === "pending" ? "in_progress" : statusKey === "in_progress" ? "completed" : "pending"

  return (
    <>
      <div className="group flex items-start gap-3 rounded-lg border bg-card p-4 transition-all hover:shadow-sm">
        <button
          onClick={() => onStatusChange(task.id, nextStatus)}
          className="mt-0.5 shrink-0 text-muted-foreground hover:text-primary transition-colors"
          aria-label={`Change status from ${statusConfig.label}`}
          type="button"
        >
          <StatusIcon className="size-5" />
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-2">
            <h3
              className={`font-medium text-sm leading-snug ${
                statusKey === "completed"
                  ? "line-through text-muted-foreground"
                  : "text-foreground"
              }`}
            >
              {task.title}
            </h3>
          </div>

          {(task as any).description && (
            <p className="mt-1 text-sm text-muted-foreground line-clamp-2 leading-relaxed">
              {(task as any).description}
            </p>
          )}

          <div className="mt-2.5 flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className={statusConfig.className}>
              {statusConfig.label}
            </Badge>

            <Badge variant="outline" className={priorityConfig.className}>
              {priorityConfig.label}
            </Badge>

            <span className="text-xs text-muted-foreground">
              {formatDistanceToNow(updatedAt, { addSuffix: true })}
            </span>
          </div>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
              aria-label="Task actions"
              type="button"
            >
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEdit(task)}>
              <Pencil className="size-4" />
              Edit
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => onBreakdown(task)}>
              <Sparkles className="size-4" />
              AI Breakdown
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            {statusKey !== "pending" && (
              <DropdownMenuItem onClick={() => onStatusChange(task.id, "pending")}>
                <Clock className="size-4" />
                Set Pending
              </DropdownMenuItem>
            )}

            {statusKey !== "in_progress" && (
              <DropdownMenuItem onClick={() => onStatusChange(task.id, "in_progress")}>
                <ArrowRightCircle className="size-4" />
                Set In Progress
              </DropdownMenuItem>
            )}

            {statusKey !== "completed" && (
              <DropdownMenuItem onClick={() => onStatusChange(task.id, "completed")}>
                <CheckCircle2 className="size-4" />
                Set Completed
              </DropdownMenuItem>
            )}

            <DropdownMenuSeparator />

            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={() => setShowDeleteDialog(true)}
            >
              <Trash2 className="size-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Task</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{task.title}&quot;? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => onDelete(task.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}