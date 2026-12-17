import { LoadingState } from "@/components/design-system";

export default function SettingsLoading() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <LoadingState rows={4} />
    </div>
  );
}
