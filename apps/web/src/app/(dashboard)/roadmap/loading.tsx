import { LoadingCardSkeleton } from "@/components/shared/state-feedback";

export default function RoadmapLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <LoadingCardSkeleton />
      <LoadingCardSkeleton />
    </div>
  );
}
