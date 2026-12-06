import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useConnectModal } from "@rainbow-me/rainbowkit";
import { Droplets, ExternalLink } from "lucide-react";
import { type Abi } from "viem";
import {
  useAccount,
  useChainId,
  usePublicClient,
  useReadContract,
  useSwitchChain,
  useWriteContract,
} from "wagmi";
import { Button } from "@/components/ui/button";
import faucetAbiJson from "@/lib/abi/AurumFaucet.json";
import { AURUM_CHAIN_ID, AURUM_EXPLORER_URL, AURUM_FAUCET_ADDRESS } from "@/lib/contracts";

const faucetAbi = faucetAbiJson as Abi;

interface AurumFaucetProps {
  onClaimed?: () => Promise<void>;
}

export function AurumFaucet({ onClaimed }: AurumFaucetProps) {
  const { address } = useAccount();
  const chainId = useChainId();
  const publicClient = usePublicClient({ chainId: AURUM_CHAIN_ID });
  const { openConnectModal } = useConnectModal();
  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();
  const [pending, setPending] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState<bigint>();

  const canClaimQuery = useReadContract({
    abi: faucetAbi,
    address: AURUM_FAUCET_ADDRESS,
    functionName: "canClaim",
    args: [address ?? AURUM_FAUCET_ADDRESS],
    chainId: AURUM_CHAIN_ID,
    query: {
      enabled: Boolean(address),
      refetchInterval: 10_000,
    },
  });
  const { refetch: refetchEligibility } = canClaimQuery;
  const eligibility = parseEligibility(canClaimQuery.data);
  const isCorrectChain = chainId === AURUM_CHAIN_ID;

  useEffect(() => {
    setRemainingSeconds(address ? eligibility?.remainingSeconds : undefined);
  }, [address, eligibility?.eligible, eligibility?.remainingSeconds]);

  useEffect(() => {
    const timer = setInterval(() => {
      setRemainingSeconds((remaining) =>
        remaining !== undefined && remaining > 0n ? remaining - 1n : remaining,
      );
    }, 1_000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (address && !eligibility?.eligible && remainingSeconds === 0n) {
      void refetchEligibility();
    }
  }, [address, eligibility?.eligible, refetchEligibility, remainingSeconds]);

  const claim = async () => {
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
    if (!eligibility?.eligible) {
      toast.error("This wallet is not eligible to claim yet");
      return;
    }
    if (!publicClient) {
      toast.error("Hoodi RPC is unavailable");
      return;
    }

    setPending(true);
    try {
      const hash = await writeContractAsync({
        abi: faucetAbi,
        address: AURUM_FAUCET_ADDRESS,
        functionName: "claim",
        args: [],
        chainId: AURUM_CHAIN_ID,
      });
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      if (receipt.status !== "success") {
        throw new Error("Faucet claim reverted on-chain");
      }

      toast.success("5 AUR claimed", {
        description: `Confirmed on Hoodi · ${hash.slice(0, 10)}…${hash.slice(-8)}`,
      });
      try {
        await Promise.all([refetchEligibility(), ...(onClaimed ? [onClaimed()] : [])]);
      } catch (error) {
        toast.error("Claim confirmed, but page data could not refresh", {
          description: error instanceof Error ? error.message : "Refresh failed",
        });
      }
    } catch (error) {
      toast.error("Faucet claim failed", {
        description: error instanceof Error ? error.message : "Wallet or contract request failed",
      });
    } finally {
      setPending(false);
    }
  };

  const buttonLabel = !address
    ? "Connect wallet"
    : !isCorrectChain
      ? "Switch to Hoodi"
      : pending
        ? "Claiming 5 AUR…"
        : "Claim 5 AUR";
  const isChecking = Boolean(address) && canClaimQuery.isLoading;
  const cannotClaim =
    Boolean(address) &&
    isCorrectChain &&
    (isChecking || canClaimQuery.isError || eligibility?.eligible !== true);

  return (
    <div id="faucet" className="rounded-xl border border-border bg-card p-6">
      <p className="flex items-center gap-2 font-display font-semibold">
        <Droplets className="size-4 text-primary" />
        AUR token faucet
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        Claim 5 AUR test tokens on Hoodi. No approval is needed.
      </p>
      <div className="mt-3 min-h-5 text-xs text-muted-foreground" aria-live="polite">
        {!address
          ? "Connect your wallet to check claim availability."
          : canClaimQuery.isError
            ? "Could not check faucet eligibility."
            : isChecking
              ? "Checking claim availability…"
              : eligibility?.eligible
                ? "You are eligible to claim now."
                : remainingSeconds !== undefined
                  ? `Next claim available in ${formatCountdown(remainingSeconds)}.`
                  : "Claim availability is not available."}
      </div>
      {canClaimQuery.isError && address && (
        <Button
          type="button"
          variant="link"
          onClick={() => void refetchEligibility()}
          className="h-auto p-0 text-xs"
        >
          Retry eligibility check
        </Button>
      )}
      <Button
        type="button"
        onClick={() => void claim()}
        disabled={pending || cannotClaim}
        className="mt-4 w-full"
      >
        {buttonLabel}
      </Button>
      <a
        href={`${AURUM_EXPLORER_URL}/address/${AURUM_FAUCET_ADDRESS}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"
      >
        View faucet contract
        <ExternalLink className="size-3" />
      </a>
    </div>
  );
}

function parseEligibility(
  value: unknown,
): { eligible: boolean; remainingSeconds: bigint } | undefined {
  if (!Array.isArray(value) || typeof value[0] !== "boolean" || typeof value[1] !== "bigint") {
    return undefined;
  }

  return { eligible: value[0], remainingSeconds: value[1] };
}

function formatCountdown(seconds: bigint): string {
  const days = seconds / 86_400n;
  const hours = (seconds % 86_400n) / 3_600n;
  const minutes = (seconds % 3_600n) / 60n;
  const remainder = seconds % 60n;
  const pad = (value: bigint) => value.toString().padStart(2, "0");

  return days > 0n
    ? `${days}d ${pad(hours)}:${pad(minutes)}:${pad(remainder)}`
    : `${pad(hours)}:${pad(minutes)}:${pad(remainder)}`;
}
