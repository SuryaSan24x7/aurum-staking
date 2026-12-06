import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ConnectButton, useConnectModal } from "@rainbow-me/rainbowkit";
import { ArrowDownToLine, ArrowUpFromLine, ExternalLink, Lock, Sparkles } from "lucide-react";
import { type Abi, formatUnits, parseUnits } from "viem";
import {
  useAccount,
  useChainId,
  usePublicClient,
  useReadContract,
  useSwitchChain,
  useWriteContract,
} from "wagmi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import aurumTokenAbiJson from "@/lib/abi/AurumToken.json";
import aurumVaultAbiJson from "@/lib/abi/AurumVault.json";
import {
  AURUM_CHAIN_ID,
  AURUM_EXPLORER_URL,
  AURUM_TOKEN_ADDRESS,
  AURUM_VAULT_ADDRESS,
} from "@/lib/contracts";
import { AdminPanel } from "@/components/staking/AdminPanel";
import { AurumFaucet } from "@/components/staking/AurumFaucet";

const aurumTokenAbi = aurumTokenAbiJson as Abi;
const aurumVaultAbi = aurumVaultAbiJson as Abi;
const fmt = (n: number, d = 2) =>
  n.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });

type Mode = "stake" | "unstake";
type TransactionStep = "approving" | "depositing" | "redeeming";

export function Dashboard() {
  const { address } = useAccount();
  const chainId = useChainId();
  const publicClient = usePublicClient({ chainId: AURUM_CHAIN_ID });
  const { openConnectModal } = useConnectModal();
  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();
  const [mode, setMode] = useState<Mode>("stake");
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [transactionStep, setTransactionStep] = useState<TransactionStep>();

  const totalAssetsQuery = useReadContract({
    abi: aurumVaultAbi,
    address: AURUM_VAULT_ADDRESS,
    functionName: "totalAssets",
    chainId: AURUM_CHAIN_ID,
    query: { refetchInterval: 12_000 },
  });
  const totalSupplyQuery = useReadContract({
    abi: aurumVaultAbi,
    address: AURUM_VAULT_ADDRESS,
    functionName: "totalSupply",
    chainId: AURUM_CHAIN_ID,
    query: { refetchInterval: 12_000 },
  });
  const pausedQuery = useReadContract({
    abi: aurumVaultAbi,
    address: AURUM_VAULT_ADDRESS,
    functionName: "paused",
    chainId: AURUM_CHAIN_ID,
  });
  const assetDecimalsQuery = useReadContract({
    abi: aurumTokenAbi,
    address: AURUM_TOKEN_ADDRESS,
    functionName: "decimals",
    chainId: AURUM_CHAIN_ID,
  });
  const shareDecimalsQuery = useReadContract({
    abi: aurumVaultAbi,
    address: AURUM_VAULT_ADDRESS,
    functionName: "decimals",
    chainId: AURUM_CHAIN_ID,
  });
  const tokenBalanceQuery = useReadContract({
    abi: aurumTokenAbi,
    address: AURUM_TOKEN_ADDRESS,
    functionName: "balanceOf",
    args: [address ?? AURUM_TOKEN_ADDRESS],
    chainId: AURUM_CHAIN_ID,
    query: { enabled: Boolean(address), refetchInterval: 12_000 },
  });
  const shareBalanceQuery = useReadContract({
    abi: aurumVaultAbi,
    address: AURUM_VAULT_ADDRESS,
    functionName: "balanceOf",
    args: [address ?? AURUM_VAULT_ADDRESS],
    chainId: AURUM_CHAIN_ID,
    query: { enabled: Boolean(address), refetchInterval: 12_000 },
  });
  const allowanceQuery = useReadContract({
    abi: aurumTokenAbi,
    address: AURUM_TOKEN_ADDRESS,
    functionName: "allowance",
    args: [address ?? AURUM_TOKEN_ADDRESS, AURUM_VAULT_ADDRESS],
    chainId: AURUM_CHAIN_ID,
    query: { enabled: Boolean(address), refetchInterval: 12_000 },
  });

  const assetDecimals = numberValue(assetDecimalsQuery.data);
  const shareDecimals = numberValue(shareDecimalsQuery.data);
  const totalAssets = bigintValue(totalAssetsQuery.data);
  const totalSupply = bigintValue(totalSupplyQuery.data);
  const tokenBalance = bigintValue(tokenBalanceQuery.data);
  const shareBalance = bigintValue(shareBalanceQuery.data);
  const allowance = bigintValue(allowanceQuery.data);
  const paused = booleanValue(pausedQuery.data);
  const decimals = mode === "stake" ? assetDecimals : shareDecimals;
  const parsedAmount = useMemo(() => {
    if (!amount || decimals === undefined || !/^\d*\.?\d*$/.test(amount)) {
      return undefined;
    }

    try {
      const parsed = parseUnits(amount, decimals);
      return parsed > 0n ? parsed : undefined;
    } catch {
      return undefined;
    }
  }, [amount, decimals]);

  const depositPreviewQuery = useReadContract({
    abi: aurumVaultAbi,
    address: AURUM_VAULT_ADDRESS,
    functionName: "previewDeposit",
    args: [parsedAmount ?? 0n],
    chainId: AURUM_CHAIN_ID,
    query: { enabled: mode === "stake" && parsedAmount !== undefined },
  });
  const redeemPreviewQuery = useReadContract({
    abi: aurumVaultAbi,
    address: AURUM_VAULT_ADDRESS,
    functionName: "previewRedeem",
    args: [parsedAmount ?? 0n],
    chainId: AURUM_CHAIN_ID,
    query: { enabled: mode === "unstake" && parsedAmount !== undefined },
  });
  const positionPreviewQuery = useReadContract({
    abi: aurumVaultAbi,
    address: AURUM_VAULT_ADDRESS,
    functionName: "previewRedeem",
    args: [shareBalance ?? 0n],
    chainId: AURUM_CHAIN_ID,
    query: { enabled: Boolean(address) && shareBalance !== undefined },
  });

  const depositPreview = bigintValue(depositPreviewQuery.data);
  const redeemPreview = bigintValue(redeemPreviewQuery.data);
  const positionPreview = bigintValue(positionPreviewQuery.data);
  const maxAmount = mode === "stake" ? tokenBalance : shareBalance;
  const preview = mode === "stake" ? depositPreview : redeemPreview;
  const sharePrice =
    totalAssets !== undefined &&
    totalSupply !== undefined &&
    assetDecimals !== undefined &&
    shareDecimals !== undefined &&
    totalSupply > 0n
      ? Number(formatUnits(totalAssets, assetDecimals)) /
        Number(formatUnits(totalSupply, shareDecimals))
      : undefined;
  const isCorrectChain = chainId === AURUM_CHAIN_ID;
  const isPaused = paused === true;
  const readError = [
    totalAssetsQuery.error,
    totalSupplyQuery.error,
    pausedQuery.error,
    assetDecimalsQuery.error,
    shareDecimalsQuery.error,
    tokenBalanceQuery.error,
    shareBalanceQuery.error,
    allowanceQuery.error,
    depositPreviewQuery.error,
    redeemPreviewQuery.error,
    positionPreviewQuery.error,
  ].find((error) => error !== null && error !== undefined);
  const dataLoading =
    totalAssetsQuery.isLoading ||
    totalSupplyQuery.isLoading ||
    pausedQuery.isLoading ||
    assetDecimalsQuery.isLoading ||
    shareDecimalsQuery.isLoading ||
    (Boolean(address) &&
      (tokenBalanceQuery.isLoading || shareBalanceQuery.isLoading || allowanceQuery.isLoading));

  const refreshContractData = async () => {
    await Promise.all([
      totalAssetsQuery.refetch(),
      totalSupplyQuery.refetch(),
      pausedQuery.refetch(),
      tokenBalanceQuery.refetch(),
      shareBalanceQuery.refetch(),
      allowanceQuery.refetch(),
    ]);
  };

  const submit = async () => {
    if (!address) {
      openConnectModal?.();
      return;
    }
    if (!isCorrectChain) {
      try {
        await switchChainAsync({ chainId: AURUM_CHAIN_ID });
      } catch (error) {
        toast.error("Could not switch to Hoodi", {
          description: error instanceof Error ? error.message : "Network switch failed",
        });
      }
      return;
    }
    if (!parsedAmount || maxAmount === undefined || parsedAmount > maxAmount) {
      toast.error("Enter a valid amount within your available balance");
      return;
    }
    if (mode === "stake" && isPaused) {
      toast.error("Deposits are currently paused");
      return;
    }
    if (!publicClient) {
      toast.error("Hoodi RPC is unavailable");
      return;
    }

    setSubmitting(true);
    try {
      let hash: `0x${string}`;
      if (mode === "stake") {
        if ((allowance ?? 0n) < parsedAmount) {
          setTransactionStep("approving");
          const approvalHash = await writeContractAsync({
            abi: aurumTokenAbi,
            address: AURUM_TOKEN_ADDRESS,
            functionName: "approve",
            args: [AURUM_VAULT_ADDRESS, parsedAmount],
            chainId: AURUM_CHAIN_ID,
          });
          const approvalReceipt = await publicClient.waitForTransactionReceipt({
            hash: approvalHash,
          });
          if (approvalReceipt.status !== "success") {
            throw new Error("Token approval reverted on-chain");
          }
          await refreshContractData();
        }

        setTransactionStep("depositing");
        hash = await writeContractAsync({
          abi: aurumVaultAbi,
          address: AURUM_VAULT_ADDRESS,
          functionName: "deposit",
          args: [parsedAmount, address],
          chainId: AURUM_CHAIN_ID,
        });
      } else {
        setTransactionStep("redeeming");
        hash = await writeContractAsync({
          abi: aurumVaultAbi,
          address: AURUM_VAULT_ADDRESS,
          functionName: "redeem",
          args: [parsedAmount, address, address],
          chainId: AURUM_CHAIN_ID,
        });
      }

      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      if (receipt.status !== "success") {
        throw new Error("Vault transaction reverted on-chain");
      }

      toast.success(
        mode === "stake" ? "AUR deposited successfully" : "Shares redeemed successfully",
        {
          description: `Confirmed on Hoodi · ${hash.slice(0, 10)}…${hash.slice(-8)}`,
        },
      );
      setAmount("");
      await refreshContractData();
    } catch (error) {
      toast.error("Transaction failed", {
        description: error instanceof Error ? error.message : "Wallet or contract request failed",
      });
    } finally {
      setSubmitting(false);
      setTransactionStep(undefined);
    }
  };

  const setMaxAmount = () => {
    if (maxAmount !== undefined && decimals !== undefined) {
      setAmount(formatUnits(maxAmount, decimals));
    }
  };

  const txLabel =
    transactionStep === "approving"
      ? "Confirming approval…"
      : transactionStep === "depositing"
        ? "Confirming deposit…"
        : transactionStep === "redeeming"
          ? "Confirming redemption…"
          : undefined;
  const buttonLabel = !address
    ? "Connect wallet"
    : !isCorrectChain
      ? "Switch to Hoodi"
      : (txLabel ?? (mode === "stake" ? "Stake AUR" : "Unstake"));

  return (
    <section id="app" className="mx-auto max-w-6xl px-6 py-20">
      <div className="mb-8 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
        <div className="min-w-0">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">
            Hoodi testnet · live contract data
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold md:text-4xl">
            Staking dashboard
          </h1>
        </div>
        <div className="flex shrink-0 items-center">
          <ConnectButton
            chainStatus={{ smallScreen: "icon", largeScreen: "name" }}
            accountStatus={{ smallScreen: "avatar", largeScreen: "address" }}
            showBalance
          />
        </div>
      </div>

      {readError && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-destructive/50 bg-destructive/10 p-4 text-sm"
        >
          Could not load contract data: {readError.message}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Vault total assets", `${formatToken(totalAssets, assetDecimals)} AUR`],
          ["stAUR share price", sharePrice === undefined ? "—" : `${fmt(sharePrice, 6)} AUR`],
          ["Wallet balance", `${formatToken(tokenBalance, assetDecimals)} AUR`],
          ["Your position", `${formatToken(positionPreview, assetDecimals)} AUR`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-2 font-display text-2xl font-semibold tabular-nums">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(19rem,0.8fr)]">
        <div className="rounded-xl border border-border bg-card p-6">
          <Tabs
            value={mode}
            onValueChange={(value) => {
              if (value === "stake" || value === "unstake") {
                setMode(value);
                setAmount("");
              }
            }}
          >
            <TabsList className="grid h-11 w-full grid-cols-2">
              <TabsTrigger value="stake">
                <ArrowDownToLine className="mr-1.5 size-4" />
                Stake
              </TabsTrigger>
              <TabsTrigger value="unstake">
                <ArrowUpFromLine className="mr-1.5 size-4" />
                Unstake
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <label className="mt-6 block text-sm text-muted-foreground" htmlFor="amt">
            {mode === "stake" ? "Amount (AUR)" : "Shares to redeem (stAUR)"}
          </label>
          <div className="mt-2 flex items-center gap-2">
            <Input
              id="amt"
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(event) => setAmount(event.target.value.replace(/[^0-9.]/g, ""))}
              className="h-12 min-w-0 flex-1 bg-background font-display text-2xl shadow-none"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={setMaxAmount}
              className="shrink-0"
            >
              MAX
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Available:{" "}
            {address
              ? `${formatToken(maxAmount, decimals, 4)} ${mode === "stake" ? "AUR" : "stAUR"}`
              : "connect wallet"}
          </p>

          <div className="mt-6 space-y-2 rounded-xl bg-muted/60 p-4 text-sm">
            <Row
              label="Estimated to receive"
              value={`${formatToken(preview, mode === "stake" ? shareDecimals : assetDecimals, 4)} ${mode === "stake" ? "stAUR" : "AUR"}`}
            />
            <Row
              label="Vault status"
              value={isPaused ? "Deposits paused" : "Accepting deposits"}
              accent={!isPaused}
            />
            {mode === "stake" && allowance !== undefined && (
              <Row
                label="Approval"
                value={
                  parsedAmount !== undefined && allowance >= parsedAmount
                    ? "Already approved"
                    : "Required before deposit"
                }
              />
            )}
          </div>

          <Button
            size="lg"
            disabled={
              submitting || dataLoading || Boolean(readError) || (mode === "stake" && isPaused)
            }
            onClick={submit}
            className="mt-6 h-12 w-full text-base"
          >
            {submitting ? txLabel : buttonLabel}
          </Button>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-border bg-card p-6">
            <p className="flex items-center gap-2 font-display font-semibold">
              <Sparkles className="size-4 text-primary" />
              ERC-4626 vault
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Deposits mint stAUR shares. Rewards distributed to the vault increase the value
              redeemable for each share.
            </p>
            <p className="mt-4 flex items-center gap-2 text-sm">
              <Lock className="size-4 text-primary" />
              {isPaused ? "Deposits are paused" : "Deposits and redemptions are on-chain"}
            </p>
            <p className="mt-3 break-all font-mono text-xs text-muted-foreground">
              Vault ·{" "}
              <a
                href={`${AURUM_EXPLORER_URL}/address/${AURUM_VAULT_ADDRESS}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-primary"
              >
                {AURUM_VAULT_ADDRESS}
                <ExternalLink className="size-3 shrink-0" />
              </a>
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-6">
            <p className="font-display font-semibold">Transaction flow</p>
            <p className="mt-3 text-sm text-muted-foreground">
              {mode === "stake"
                ? "If needed, approve AUR for the vault, then confirm the deposit in your wallet."
                : "Confirm the share redemption in your wallet to receive AUR."}
            </p>
            <p className="mt-3 text-xs text-muted-foreground">
              Contract reads and previews are fetched from Hoodi. Wallet transactions require a
              connected Hoodi account.
            </p>
          </div>
          <AurumFaucet onClaimed={refreshContractData} />
        </div>
      </div>
      <AdminPanel
        assetDecimals={assetDecimals}
        tokenBalance={tokenBalance}
        allowance={allowance}
        paused={paused}
        onRefresh={refreshContractData}
      />
    </section>
  );
}

function bigintValue(value: unknown): bigint | undefined {
  return typeof value === "bigint" ? value : undefined;
}

function numberValue(value: unknown): number | undefined {
  return typeof value === "number" ? value : undefined;
}

function booleanValue(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

function formatToken(value: bigint | undefined, decimals: number | undefined, digits = 2): string {
  if (value === undefined || decimals === undefined) return "—";
  return Number(formatUnits(value, decimals)).toLocaleString("en-US", {
    maximumFractionDigits: digits,
  });
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className={`tabular-nums ${accent ? "text-primary" : ""}`}>{value}</span>
    </div>
  );
}
