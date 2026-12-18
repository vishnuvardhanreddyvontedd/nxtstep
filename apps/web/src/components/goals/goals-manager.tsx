"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { Goal, GoalStatus } from "@nxtstep/shared";
import { createGoalSchema, type CreateGoalInput } from "@nxtstep/validation";
import {
  CheckCircle2,
  Edit3,
  Loader2,
  Map,
  Pause,
  Play,
  Plus,
  Target,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useForm } from "react-hook-form";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  GoalCard,
  Input,
  PageTransition,
  PendingLink,
  PrimaryButton,
  SectionHeader,
  SuccessBanner,
  Textarea,
  buttonVariants,
} from "@/components/design-system";
import { createGoalAction, deleteGoalAction, updateGoalAction } from "@/lib/actions/goals";
import { cn } from "@/lib/utils";

type FilterStatus = "all" | GoalStatus;

const STATUS_LABELS: Record<GoalStatus, string> = {
  active: "Active",
  paused: "Paused",
  completed: "Completed",
  archived: "Archived",
};

export function GoalsManager({ initialGoals }: { initialGoals: Goal[] }) {
  const router = useRouter();
  const [goals, setGoals] = React.useState<Goal[]>(initialGoals);
  const [prevInitialGoals, setPrevInitialGoals] = React.useState<Goal[]>(initialGoals);
  if (initialGoals !== prevInitialGoals) {
    setPrevInitialGoals(initialGoals);
    setGoals(initialGoals);
  }
  const [filter, setFilter] = React.useState<FilterStatus>("all");
  const [formMode, setFormMode] = React.useState<"closed" | "create" | "edit">("closed");
  const [editingGoal, setEditingGoal] = React.useState<Goal | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [busyGoalId, setBusyGoalId] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateGoalInput>({
    resolver: zodResolver(createGoalSchema),
    defaultValues: { title: "", description: "", targetDate: "" },
  });

  const openCreateForm = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setEditingGoal(null);
    reset({ title: "", description: "", targetDate: "" });
    setFormMode("create");
  };

  const openEditForm = (goal: Goal) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setEditingGoal(goal);
    reset({
      title: goal.title,
      description: goal.description ?? "",
      targetDate: goal.targetDate ?? "",
    });
    setFormMode("edit");
  };

  const closeForm = () => {
    setFormMode("closed");
    setEditingGoal(null);
  };

  const onSubmit = async (values: CreateGoalInput) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const payload: CreateGoalInput = {
      title: values.title,
      description: values.description?.trim() ? values.description.trim() : null,
      targetDate: values.targetDate?.trim() ? values.targetDate.trim() : null,
    };

    if (formMode === "edit" && editingGoal) {
      const res = await updateGoalAction(editingGoal.id, payload);
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      setGoals((prev) => prev.map((g) => (g.id === res.data.id ? res.data : g)));
      setSuccessMsg("Goal updated.");
      closeForm();
      router.refresh();
      return;
    }

    const res = await createGoalAction(payload);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setGoals((prev) => [res.data, ...prev]);
    setSuccessMsg("Goal created.");
    closeForm();
    router.refresh();
  };

  const handleStatusChange = async (goal: Goal, status: GoalStatus) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusyGoalId(goal.id);

    const res = await updateGoalAction(goal.id, { status });
    setBusyGoalId(null);

    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }

    setGoals((prev) => prev.map((g) => (g.id === res.data.id ? res.data : g)));
    setSuccessMsg(`Goal marked as ${status}.`);
    router.refresh();
  };

  const handleDelete = async (goalId: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusyGoalId(goalId);

    const res = await deleteGoalAction(goalId);
    setBusyGoalId(null);
    setConfirmDeleteId(null);

    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }

    setGoals((prev) => prev.filter((g) => g.id !== goalId));
    setSuccessMsg("Goal deleted.");
    router.refresh();
  };

  const filteredGoals = filter === "all" ? goals : goals.filter((goal) => goal.status === filter);

  const counts = {
    all: goals.length,
    active: goals.filter((g) => g.status === "active").length,
    paused: goals.filter((g) => g.status === "paused").length,
    completed: goals.filter((g) => g.status === "completed").length,
  };

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-6">
      <SectionHeader
        eyebrow="Goal Architecture"
        title="Goals"
        description="Create, organize, pause, and track your long-term learning and career goals."
        action={
          <PrimaryButton onClick={formMode === "closed" ? openCreateForm : closeForm}>
            {formMode === "closed" ? (
              <>
                <Plus className="size-4" />
                New Goal
              </>
            ) : (
              <>
                <X className="size-4" />
                Cancel
              </>
            )}
          </PrimaryButton>
        }
      />

      {errorMsg ? <ErrorState message={errorMsg} /> : null}
      {successMsg ? <SuccessBanner message={successMsg} /> : null}

      {formMode !== "closed" ? (
        <Card className="border-primary/35">
          <CardHeader>
            <CardTitle>{formMode === "edit" ? "Edit Goal" : "Create New Goal"}</CardTitle>
            <CardDescription>
              Define a clear outcome and optional target date to stay focused.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="goalTitle" className="text-sm font-medium text-foreground">
                    Goal title
                  </label>
                  <Input
                    id="goalTitle"
                    placeholder="e.g., Become a job-ready React developer in 90 days"
                    {...register("title")}
                  />
                  {errors.title ? (
                    <p className="text-xs text-destructive">{errors.title.message}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="goalTargetDate" className="text-sm font-medium text-foreground">
                    Target date
                  </label>
                  <Input id="goalTargetDate" type="date" {...register("targetDate")} />
                  {errors.targetDate ? (
                    <p className="text-xs text-destructive">{errors.targetDate.message}</p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="goalDescription" className="text-sm font-medium text-foreground">
                  Description (optional)
                </label>
                <Textarea
                  id="goalDescription"
                  placeholder="Describe the skills, projects, or milestones this goal covers..."
                  {...register("description")}
                />
                {errors.description ? (
                  <p className="text-xs text-destructive">{errors.description.message}</p>
                ) : null}
              </div>

              <div className="flex justify-end gap-2.5">
                <Button type="button" variant="outline" onClick={closeForm}>
                  Cancel
                </Button>
                <PrimaryButton type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Saving...
                    </>
                  ) : formMode === "edit" ? (
                    "Save Changes"
                  ) : (
                    "Create Goal"
                  )}
                </PrimaryButton>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter goals by status">
        {(["all", "active", "paused", "completed"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={filter === tab}
            onClick={() => setFilter(tab)}
            className={cn(
              "cursor-pointer rounded-full border px-4 py-1.5 text-xs font-medium capitalize tabular-nums transition-colors duration-150",
              filter === tab
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {tab} ({counts[tab]})
          </button>
        ))}
      </div>

      {filteredGoals.length === 0 ? (
        <EmptyState
          icon={<Target className="size-5" />}
          title={filter === "all" ? "No goals created yet" : `No ${filter} goals`}
          description={
            filter === "all"
              ? "Create your first goal to start planning milestones, daily tasks, and AI-guided roadmaps."
              : "Switch tabs or create a new goal to get started."
          }
          action={
            filter === "all" ? (
              <PrimaryButton onClick={openCreateForm}>
                <Plus className="size-4" />
                Create Your First Goal
              </PrimaryButton>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredGoals.map((goal) => {
            const isBusy = busyGoalId === goal.id;
            const isConfirmingDelete = confirmDeleteId === goal.id;

            return (
              <GoalCard
                key={goal.id}
                goal={{
                  id: goal.id,
                  title: goal.title,
                  description: goal.description,
                  statusLabel: STATUS_LABELS[goal.status],
                  progressPercent: goal.progressPercent,
                  targetDate: goal.targetDate,
                }}
                actions={
                  <div className="flex w-full flex-wrap items-center gap-2">
                    <PendingLink
                      href={`/roadmap?goalId=${goal.id}`}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      <Map className="size-3.5" />
                      Roadmap
                    </PendingLink>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditForm(goal)}
                      disabled={isBusy}
                    >
                      <Edit3 className="size-3.5" />
                      Edit
                    </Button>

                    {goal.status === "active" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleStatusChange(goal, "paused")}
                        disabled={isBusy}
                      >
                        <Pause className="size-3.5" />
                        Pause
                      </Button>
                    ) : null}

                    {goal.status === "paused" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleStatusChange(goal, "active")}
                        disabled={isBusy}
                      >
                        <Play className="size-3.5" />
                        Resume
                      </Button>
                    ) : null}

                    {goal.status !== "completed" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleStatusChange(goal, "completed")}
                        disabled={isBusy}
                      >
                        <CheckCircle2 className="size-3.5 text-success" />
                        Complete
                      </Button>
                    ) : null}

                    <div className="ml-auto flex items-center gap-1.5">
                      {isConfirmingDelete ? (
                        <>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDelete(goal.id)}
                            disabled={isBusy}
                          >
                            {isBusy ? <Loader2 className="size-3.5 animate-spin" /> : "Confirm"}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={isBusy}
                          >
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmDeleteId(goal.id)}
                          disabled={isBusy}
                          aria-label={`Delete ${goal.title}`}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                }
              />
            );
          })}
        </div>
      )}

      <div className="rounded-[16px] border border-border bg-card p-4 text-xs text-muted-foreground">
        Want AI to break down one of these goals into weekly milestones and daily tasks?{" "}
        <PendingLink
          href="/roadmap"
          className={cn(buttonVariants({ variant: "link", size: "sm" }), "px-1")}
        >
          Open AI Roadmap Generator
        </PendingLink>
      </div>
    </PageTransition>
  );
}
