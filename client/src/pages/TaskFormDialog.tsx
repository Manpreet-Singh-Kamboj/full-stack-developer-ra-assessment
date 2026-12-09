import { CircleAlert } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { apiErrors, zodErrors, type FormErrors } from "@/lib/form-errors";
import { PRIORITY_LABELS, STATUS_LABELS } from "@/lib/labels";
import { taskSchema, type TaskFormValues } from "@/lib/schemas";
import { createTask, updateTask } from "@/lib/tasks-api";
import type { Task, TaskPriority, TaskStatus } from "@/types";

interface TaskFormDialogProps {
  task: Task | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function TaskFormDialog({ task, onClose, onSaved }: TaskFormDialogProps) {
  const isEditing = task !== null;

  const [values, setValues] = useState<TaskFormValues>({
    title: task?.title ?? "",
    description: task?.description ?? "",
    status: task?.status ?? "todo",
    priority: task?.priority ?? "medium",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const result = taskSchema.safeParse(values);
    if (!result.success) {
      setErrors(zodErrors(result.error));
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      const { title, description, status, priority } = result.data;
      if (task) {
        await updateTask(task.id, { title, status, priority, description: description || null });
      } else {
        await createTask({ title, status, priority, description: description || undefined });
      }
      toast.success(isEditing ? "Task updated" : "Task created");
      onSaved();
    } catch (error) {
      setErrors(apiErrors(error));
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
          <DialogHeader>
            <DialogTitle>{isEditing ? "Edit task" : "New task"}</DialogTitle>
            <DialogDescription>
              {isEditing ? "Update the details of this task." : "Add a task to your list."}
            </DialogDescription>
          </DialogHeader>

          <FieldGroup>
            {errors.form && (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertTitle>{errors.form}</AlertTitle>
              </Alert>
            )}

            <Field>
              <FieldLabel htmlFor="title">Title</FieldLabel>
              <Input
                id="title"
                placeholder="e.g. Write the project report"
                value={values.title}
                onChange={(e) => {
                  setValues({ ...values, title: e.target.value });
                  setErrors({ ...errors, title: "" });
                }}
                aria-invalid={!!errors.title}
              />
              <FieldError>{errors.title}</FieldError>
            </Field>

            <Field>
              <FieldLabel htmlFor="description">Description (optional)</FieldLabel>
              <Textarea
                id="description"
                rows={3}
                value={values.description}
                onChange={(e) => {
                  setValues({ ...values, description: e.target.value });
                  setErrors({ ...errors, description: "" });
                }}
                aria-invalid={!!errors.description}
              />
              <FieldError>{errors.description}</FieldError>
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="status">Status</FieldLabel>
                <Select
                  value={values.status}
                  onValueChange={(value) => setValues({ ...values, status: value as TaskStatus })}
                >
                  <SelectTrigger id="status" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(STATUS_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="priority">Priority</FieldLabel>
                <Select
                  value={values.priority}
                  onValueChange={(value) => setValues({ ...values, priority: value as TaskPriority })}
                >
                  <SelectTrigger id="priority" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
          </FieldGroup>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={saving}>
              {saving && <Spinner />}
              {isEditing ? "Save changes" : "Create task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
