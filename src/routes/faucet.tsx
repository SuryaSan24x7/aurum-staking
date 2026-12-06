import { createFileRoute } from "@tanstack/react-router";
import { AurumFaucet } from "@/components/staking/AurumFaucet";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { pageSeo } from "@/lib/seo";

export const Route = createFileRoute("/faucet")({
  head: () =>
    pageSeo({
      path: "/faucet",
      title: "AUR Test Token Faucet | Aurum Stake",
      description:
        "Claim 5 AUR test tokens on Hoodi. Check wallet eligibility and the live cooldown before claiming.",
    }),
  component: FaucetPage,
});

function FaucetPage() {
  return (
    <SiteLayout>
      <section className="mx-auto max-w-6xl px-6 py-16 md:py-20">
        <div className="mb-8 max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Hoodi testnet</p>
          <h1 className="mt-2 font-display text-3xl font-semibold md:text-4xl">
            AUR test token faucet
          </h1>
          <p className="mt-3 text-muted-foreground">
            Connect a Hoodi wallet to check your claim eligibility. Eligible wallets can claim 5 AUR
            directly from the faucet contract.
          </p>
        </div>
        <div className="max-w-xl">
          <AurumFaucet />
        </div>
      </section>
    </SiteLayout>
  );
}
