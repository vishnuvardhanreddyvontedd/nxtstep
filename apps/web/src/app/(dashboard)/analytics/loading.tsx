import { LoadingState } from "@/components/design-system";

export default function AnalyticsLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <LoadingState rows={4} />
    </div>
  );
}
