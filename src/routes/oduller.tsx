import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { DailyReward } from "@/components/DailyReward";
import { useT } from "@/lib/i18n";
import { s } from "@/lib/phrases";

export const Route = createFileRoute("/oduller")({
  head: () => ({ meta: [{ title: "Ödüller · AI Multiverse Cinema" }] }),
  component: Rewards,
});

function Rewards() {
  useT();
  return (
    <AppShell>
      <h1 className="px-4 pt-5 text-2xl text-epic-soft">{s("Ödüller", "Rewards")}</h1>
      <div className="mt-2">
        <DailyReward />
      </div>
    </AppShell>
  );
}
