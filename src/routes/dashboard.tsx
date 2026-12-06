import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/staking/Dashboard";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { pageSeo } from "@/lib/seo";

export const Route = createFileRoute("/dashboard")({
  head: () =>
    pageSeo({
      path: "/dashboard",
      title: "AUR Staking Dashboard | Aurum Stake",
      description:
        "Stake AUR or redeem stAUR on Hoodi. Check on-chain vault totals, share previews, wallet balances, and role-based admin controls.",
    }),
  component: DashboardPage,
});

function DashboardPage() {
  return (
    <SiteLayout>
      <Dashboard />
    </SiteLayout>
  );
}
