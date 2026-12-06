import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { AURUM_EXPLORER_URL, AURUM_VAULT_ADDRESS } from "@/lib/contracts";
import { pageSeo } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () =>
    pageSeo({
      path: "/",
      title: "Aurum Stake | ERC-4626 Liquid Staking on Hoodi",
      description:
        "Explore Aurum Stake on Hoodi testnet. Deposit AUR into an ERC-4626 vault and receive transferable stAUR shares.",
    }),
  component: HomePage,
});

const quickLinks = [
  {
    title: "Stake AUR",
    description: "Deposit AUR, preview stAUR shares, and redeem your vault position.",
    to: "/dashboard",
  },
  {
    title: "Get test tokens",
    description: "Check faucet eligibility and claim 5 AUR on Hoodi.",
    to: "/faucet",
  },
  {
    title: "Explore the standards",
    description: "Learn about the ERC-4626 and token standards used by Aurum.",
    to: "/standards",
  },
] as const;

function HomePage() {
  return (
    <SiteLayout>
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-glow" />
        <div className="relative mx-auto max-w-6xl px-6 py-24 text-center md:py-32">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 font-mono text-xs text-muted-foreground">
            <span className="size-1.5 rounded-full bg-primary" />
            ERC-4626 · Hoodi testnet
          </span>
          <h1 className="mx-auto mt-6 max-w-4xl font-display text-5xl font-bold leading-tight tracking-tight md:text-7xl">
            Liquid staking, <span className="text-gradient">built on open standards.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            Deposit AUR to mint stAUR shares through the ERC-4626 vault. Rewards distributed
            on-chain increase their redeemable value.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Button
              asChild
              size="lg"
              className="h-12 bg-gradient-brand px-6 text-primary-foreground"
            >
              <Link to="/dashboard">
                Open dashboard <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary" className="h-12 px-6">
              <a
                href={`${AURUM_EXPLORER_URL}/address/${AURUM_VAULT_ADDRESS}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                View vault on explorer <ExternalLink />
              </a>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="mb-8">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Explore Aurum</p>
          <h2 className="mt-2 font-display text-3xl font-semibold">A testnet staking experience</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {quickLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/50"
            >
              <h3 className="font-display text-lg font-semibold group-hover:text-primary">
                {item.title}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">{item.description}</p>
              <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary">
                Learn more <ArrowRight className="size-4" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}
