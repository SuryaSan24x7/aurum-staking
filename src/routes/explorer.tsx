import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { SiteLayout } from "@/components/layout/SiteLayout";
import {
  AURUM_CHAIN_ID,
  AURUM_EXPLORER_URL,
  AURUM_FAUCET_ADDRESS,
  AURUM_TOKEN_ADDRESS,
  AURUM_VAULT_ADDRESS,
} from "@/lib/contracts";
import { pageSeo } from "@/lib/seo";

export const Route = createFileRoute("/explorer")({
  head: () =>
    pageSeo({
      path: "/explorer",
      title: "Hoodi Contract Addresses | Aurum Stake",
      description:
        "Open the deployed AurumToken, AurumVault, and AurumFaucet contracts on the Hoodi blockchain explorer.",
    }),
  component: ExplorerPage,
});

const contracts = [
  {
    name: "AurumToken",
    symbol: "AUR",
    description: "Underlying ERC-20 asset deposited into the vault.",
    address: AURUM_TOKEN_ADDRESS,
  },
  {
    name: "AurumVault",
    symbol: "stAUR",
    description: "ERC-4626 staking vault and transferable share token.",
    address: AURUM_VAULT_ADDRESS,
  },
  {
    name: "AurumFaucet",
    symbol: "AUR",
    description: "Hoodi test-token faucet with an on-chain claim cooldown.",
    address: AURUM_FAUCET_ADDRESS,
  },
] as const;

function ExplorerPage() {
  return (
    <SiteLayout>
      <section className="mx-auto max-w-6xl px-6 py-16 md:py-20">
        <p className="font-mono text-xs uppercase tracking-widest text-primary">
          Hoodi testnet · chain {AURUM_CHAIN_ID}
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold md:text-4xl">Contract explorer</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Verify contract addresses and inspect transactions on the Hoodi network.
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {contracts.map((contract) => (
            <article key={contract.name} className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-semibold">{contract.name}</h2>
                  <span className="mt-1 inline-block rounded-md bg-muted px-2 py-1 font-mono text-xs text-muted-foreground">
                    {contract.symbol}
                  </span>
                </div>
                <a
                  href={`${AURUM_EXPLORER_URL}/address/${contract.address}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`View ${contract.name} on Hoodi explorer`}
                  className="inline-flex shrink-0 items-center gap-1 text-sm text-primary hover:underline"
                >
                  Explorer <ExternalLink className="size-4" />
                </a>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">{contract.description}</p>
              <p className="mt-3 break-all font-mono text-xs text-foreground">{contract.address}</p>
            </article>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}
