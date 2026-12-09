import { CircleAlert, ClipboardList, EllipsisVertical, Plus, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApi } from "@/hooks/use-api";
import { ApiError } from "@/lib/api";
import { formatDate, PRIORITY_LABELS, STATUS_LABELS } from "@/lib/labels";
import { deleteTask, updateTask } from "@/lib/tasks-api";
import type { Task, TaskPriority, TaskStatus } from "@/types";
import TaskFormDialog from "./TaskFormDialog";

type SortOption = "newest" | "oldest" | "priority" | "title";

const PRIORITY_ORDER: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 };

// Light background with darker text of the same colour; the dark: classes keep it readable in dark mode
const STATUS_BADGE_COLORS: Record<TaskStatus, string> = {
  todo: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  "in-progress": "bg-yellow-100 text-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-300",
  done: "bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-400",
};
const PRIORITY_BADGE = { low: "outline", medium: "secondary", high: "destructive" } as const;

export default function TasksPage() {
  const { data: tasks, error, loading, reload } = useApi<Task[]>("/tasks");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | TaskStatus>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TaskPriority>("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const visibleTasks = (tasks ?? [])
    .filter((task) => statusFilter === "all" || task.status === statusFilter)
    .filter((task) => priorityFilter === "all" || task.priority === priorityFilter)
    .filter((task) => task.title.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => {
      if (sortBy === "oldest") return a.createdAt.localeCompare(b.createdAt);
      if (sortBy === "priority") return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
      if (sortBy === "title") return a.title.localeCompare(b.title);
      return b.createdAt.localeCompare(a.createdAt);
    });

  function openCreateForm() {
    setEditingTask(null);
    setFormOpen(true);
  }

  function openEditForm(task: Task) {
    setEditingTask(task);
    setFormOpen(true);
  }

  async function markAsDone(task: Task) {
    try {
      await updateTask(task.id, { status: "done" });
      toast.success("Task marked as done");
      reload();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update the task");
    }
  }

  async function confirmDelete() {
    if (!deletingTask) return;
    try {
      await deleteTask(deletingTask.id);
      toast.success("Task deleted");
      reload();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not delete the task");
    } finally {
      setDeletingTask(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Tasks</h1>
          <p className="text-muted-foreground">Create, filter and update your tasks.</p>
        </div>
        <Button onClick={openCreateForm}>
          <Plus />
          New task
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by title"
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search tasks by title"
          />
        </div>

        <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as "all" | TaskStatus)}>
          <SelectTrigger className="w-full" aria-label="Filter by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={priorityFilter} onValueChange={(value) => setPriorityFilter(value as "all" | TaskPriority)}>
          <SelectTrigger className="w-full" aria-label="Filter by priority">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All priorities</SelectItem>
            {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortOption)}>
          <SelectTrigger className="w-full" aria-label="Sort tasks">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest first</SelectItem>
            <SelectItem value="oldest">Oldest first</SelectItem>
            <SelectItem value="priority">Priority (high to low)</SelectItem>
            <SelectItem value="title">Title (A to Z)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading && !tasks && (
        <div className="flex flex-col gap-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      )}

      {error && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Couldn't load your tasks</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {tasks && tasks.length === 0 && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ClipboardList />
            </EmptyMedia>
            <EmptyTitle>No tasks yet</EmptyTitle>
            <EmptyDescription>Create your first task to get started.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={openCreateForm}>
              <Plus />
              New task
            </Button>
          </EmptyContent>
        </Empty>
      )}

      {tasks && tasks.length > 0 && (
        <Card className="py-0">
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Title</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead className="hidden md:table-cell">Created</TableHead>
                  <TableHead className="hidden md:table-cell">Completed</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleTasks.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      No tasks match your filters.
                    </TableCell>
                  </TableRow>
                )}

                {visibleTasks.map((task) => (
                  <TableRow key={task.id}>
                    <TableCell className="max-w-xs pl-4">
                      <div className="truncate font-medium">{task.title}</div>
                      {task.description && (
                        <div className="truncate text-sm text-muted-foreground">{task.description}</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge className={STATUS_BADGE_COLORS[task.status]}>{STATUS_LABELS[task.status]}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={PRIORITY_BADGE[task.priority]}>{PRIORITY_LABELS[task.priority]}</Badge>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">
                      {formatDate(task.createdAt)}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">
                      {task.completedAt ? formatDate(task.completedAt) : "—"}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label={`Actions for ${task.title}`}>
                            <EllipsisVertical />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => openEditForm(task)}>Edit</DropdownMenuItem>
                          {task.status !== "done" && (
                            <DropdownMenuItem onSelect={() => markAsDone(task)}>Mark as done</DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant="destructive" onSelect={() => setDeletingTask(task)}>
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {formOpen && (
        <TaskFormDialog
          task={editingTask}
          onClose={() => setFormOpen(false)}
          onSaved={() => {
            setFormOpen(false);
            reload();
          }}
        />
      )}

      <AlertDialog open={deletingTask !== null} onOpenChange={(open) => !open && setDeletingTask(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this task?</AlertDialogTitle>
            <AlertDialogDescription>
              "{deletingTask?.title}" will be deleted for good. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
