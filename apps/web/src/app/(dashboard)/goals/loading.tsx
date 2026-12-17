import { LoadingCardSkeleton } from "@/components/shared/state-feedback";

export default function GoalsLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <LoadingCardSkeleton />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <LoadingCardSkeleton />
        <LoadingCardSkeleton />
      </div>
    </div>
  );
}
