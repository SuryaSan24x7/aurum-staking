import { createFileRoute } from "@tanstack/react-router";
import { Boxes, FileCode2, KeyRound, Layers, ShieldCheck, Zap } from "lucide-react";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { pageSeo } from "@/lib/seo";

export const Route = createFileRoute("/standards")({
  head: () =>
    pageSeo({
      path: "/standards",
      title: "ERC-4626 Staking Standards | Aurum Stake",
      description:
        "Review the ERC-4626, ERC-20, EIP-2612, EIP-712, and role-based access standards used by Aurum Stake.",
    }),
  component: StandardsPage,
});

const standards = [
  {
    icon: Layers,
    code: "ERC-4626",
    title: "Tokenized vault",
    text: "Standard deposit, preview, and redeem methods for tokenized vault shares.",
  },
  {
    icon: KeyRound,
    code: "EIP-2612",
    title: "Permit-capable vault",
    text: "The vault supports permit deposits; this dashboard uses explicit approval and deposit transactions.",
  },
  {
    icon: FileCode2,
    code: "EIP-712",
    title: "Typed permit signatures",
    text: "The contract's permit flow uses standard typed-data signatures for token approvals.",
  },
  {
    icon: Zap,
    code: "AccessControl",
    title: "Role-gated admin",
    text: "Admin, guardian, and rewarder actions are shown only to wallets with the matching on-chain role.",
  },
  {
    icon: Boxes,
    code: "ERC-20",
    title: "Liquid receipt token",
    text: "stAUR is a transferable ERC-20 share token whose redeemable value reflects assets held by the vault.",
  },
  {
    icon: ShieldCheck,
    code: "OpenZeppelin 5",
    title: "Standard security primitives",
    text: "AccessControl, Pausable, and ReentrancyGuard are used in the vault implementation.",
  },
] as const;

function StandardsPage() {
  return (
    <SiteLayout>
      <section className="mx-auto max-w-6xl px-6 py-16 md:py-20">
        <p className="font-mono text-xs uppercase tracking-widest text-primary">
          Protocol architecture
        </p>
        <h1 className="mt-2 max-w-3xl font-display text-3xl font-semibold md:text-4xl">
          Open standards for tokenized staking
        </h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Aurum uses established Ethereum interfaces for deposits, share accounting, permits, and
          access control.
        </p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {standards.map(({ icon: Icon, code, title, text }) => (
            <article
              key={code}
              className="rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/50"
            >
              <div className="flex items-center justify-between">
                <Icon className="size-5 text-primary" />
                <span className="font-mono text-xs text-muted-foreground">{code}</span>
              </div>
              <h2 className="mt-5 font-display text-lg font-semibold">{title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{text}</p>
            </article>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}
