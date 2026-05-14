import { AutoHistoryClient } from "./_components/auto-history-client";
import { TText } from "@/components/t-text";

export default function AutoHistoryPage() {
  return (
    <div className="max-w-6xl mx-auto px-5">
      <div className="flex justify-center md:justify-normal mb-8">
        <h1 className="text-5xl gradient-title">
          <TText k="auto_history" fallback="Auto History" />
        </h1>
      </div>
      <AutoHistoryClient />
    </div>
  );
}
