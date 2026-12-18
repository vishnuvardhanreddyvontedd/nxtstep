"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { addDaysToIsoDate, toIsoDate, type LearningStyle, type SkillLevel } from "@nxtstep/shared";
import { onboardingSchema, type OnboardingFormInput } from "@nxtstep/validation";
import { ArrowRight, BookOpen, Code2, Layers, Loader2, PlayCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { ErrorState } from "@/components/shared/state-feedback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { completeOnboardingAction } from "@/lib/actions/onboarding";
import { cn } from "@/lib/utils";

const SKILL_LEVELS: { value: SkillLevel; label: string; hint: string }[] = [
  { value: "beginner", label: "Beginner", hint: "Starting from fundamentals" },
  { value: "intermediate", label: "Intermediate", hint: "Comfortable with core concepts" },
  { value: "advanced", label: "Advanced", hint: "Deepening mastery & specialization" },
];

const LEARNING_STYLES: { value: LearningStyle; label: string; icon: typeof Code2 }[] = [
  { value: "hands_on", label: "Hands-on Projects", icon: Code2 },
  { value: "reading", label: "Docs & Reading", icon: BookOpen },
  { value: "video", label: "Video Lessons", icon: PlayCircle },
  { value: "mixed", label: "Balanced Mix", icon: Layers },
];

const TIME_PRESETS = [30, 60, 90, 120] as const;

export function OnboardingForm({ initialFullName }: { initialFullName: string | null }) {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [redirecting, setRedirecting] = React.useState(false);
  const defaultTargetDate = React.useMemo(() => addDaysToIsoDate(toIsoDate(), 90), []);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingFormInput>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      fullName: initialFullName ?? "",
      primaryGoal: "",
      skillLevel: "beginner",
      dailyMinutesAvailable: 60,
      targetCompletionDate: defaultTargetDate,
      learningStyle: "hands_on",
      currentExperience: "",
    },
  });

  const skillLevel = useWatch({ control, name: "skillLevel" });
  const learningStyle = useWatch({ control, name: "learningStyle" });
  const dailyMinutes = useWatch({ control, name: "dailyMinutesAvailable" });

  const onSubmit = async (values: OnboardingFormInput) => {
    setServerError(null);
    const result = await completeOnboardingAction(values);

    if (!result.ok) {
      setServerError(result.error);
      return;
    }

    setRedirecting(true);
    router.push("/dashboard");
    router.refresh();
  };

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <Badge variant="highlight" className="self-start">
          Personalize Your Workspace
        </Badge>
        <CardTitle className="mt-2 font-heading text-2xl">
          Set up your NxtStep growth profile
        </CardTitle>
        <CardDescription>
          Tell us what you&apos;re working toward and how much daily focus time you have so your
          roadmaps and AI mentor adapt to you.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
          {serverError ? <ErrorState message={serverError} /> : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="fullName" className="text-sm font-medium text-foreground">
                Your name
              </label>
              <Input id="fullName" placeholder="Alex Rivera" {...register("fullName")} />
              {errors.fullName ? (
                <p className="text-xs text-destructive">{errors.fullName.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="targetCompletionDate" className="text-sm font-medium text-foreground">
                Target completion date
              </label>
              <Input id="targetCompletionDate" type="date" {...register("targetCompletionDate")} />
              {errors.targetCompletionDate ? (
                <p className="text-xs text-destructive">{errors.targetCompletionDate.message}</p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="primaryGoal" className="text-sm font-medium text-foreground">
              Primary goal
            </label>
            <Input
              id="primaryGoal"
              placeholder="e.g., Become a job-ready React developer in 90 days"
              {...register("primaryGoal")}
            />
            {errors.primaryGoal ? (
              <p className="text-xs text-destructive">{errors.primaryGoal.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-foreground">Current skill level</span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {SKILL_LEVELS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setValue("skillLevel", option.value, { shouldValidate: true })}
                  className={cn(
                    "cursor-pointer rounded-xl border p-3 text-left transition-all duration-150",
                    skillLevel === option.value
                      ? "border-primary bg-primary/12"
                      : "border-border bg-background/60 hover:border-primary/40",
                  )}
                >
                  <p className="text-sm font-semibold text-foreground">{option.label}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{option.hint}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="dailyMinutesAvailable"
                className="text-sm font-medium text-foreground"
              >
                Available daily time (minutes)
              </label>
              <span className="text-xs font-semibold text-primary tabular-nums">
                {dailyMinutes || 0} min / day
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {TIME_PRESETS.map((minutes) => (
                <button
                  key={minutes}
                  type="button"
                  onClick={() =>
                    setValue("dailyMinutesAvailable", minutes, { shouldValidate: true })
                  }
                  className={cn(
                    "cursor-pointer rounded-[10px] border px-3 py-1.5 text-xs font-medium tabular-nums transition-colors",
                    dailyMinutes === minutes
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  {minutes} min
                </button>
              ))}
              <Input
                id="dailyMinutesAvailable"
                type="number"
                min={15}
                max={720}
                className="h-8 w-28"
                {...register("dailyMinutesAvailable", { valueAsNumber: true })}
              />
            </div>
            {errors.dailyMinutesAvailable ? (
              <p className="text-xs text-destructive">{errors.dailyMinutesAvailable.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-foreground">
              Preferred learning style
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {LEARNING_STYLES.map((style) => {
                const Icon = style.icon;
                return (
                  <button
                    key={style.value}
                    type="button"
                    onClick={() => setValue("learningStyle", style.value, { shouldValidate: true })}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-left transition-all duration-150",
                      learningStyle === style.value
                        ? "border-primary bg-primary/12"
                        : "border-border bg-background/60 hover:border-primary/40",
                    )}
                  >
                    <Icon className="size-4 shrink-0 text-primary" />
                    <span className="text-sm font-medium text-foreground">{style.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="currentExperience" className="text-sm font-medium text-foreground">
              Current experience &amp; background
            </label>
            <Textarea
              id="currentExperience"
              placeholder="Briefly describe what you already know (e.g., built a few HTML/CSS sites, learning JavaScript basics)..."
              {...register("currentExperience")}
            />
            {errors.currentExperience ? (
              <p className="text-xs text-destructive">{errors.currentExperience.message}</p>
            ) : null}
          </div>

          <Button
            type="submit"
            variant="default"
            size="lg"
            className="w-full"
            disabled={isSubmitting || redirecting}
          >
            {isSubmitting || redirecting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                {redirecting ? "Opening dashboard..." : "Saving profile..."}
              </>
            ) : (
              <>
                Complete Setup &amp; Open Dashboard
                <ArrowRight className="size-4" />
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
