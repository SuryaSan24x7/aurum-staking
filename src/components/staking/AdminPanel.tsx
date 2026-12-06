import { useState } from "react";
import { toast } from "sonner";
import { formatUnits, isAddress, parseUnits, type Abi, type Address, zeroHash } from "viem";
import { useAccount, useChainId, usePublicClient, useReadContract, useWriteContract } from "wagmi";
import { Button } from "@/components/ui/button";
import aurumTokenAbiJson from "@/lib/abi/AurumToken.json";
import aurumVaultAbiJson from "@/lib/abi/AurumVault.json";
import { AURUM_CHAIN_ID, AURUM_TOKEN_ADDRESS, AURUM_VAULT_ADDRESS } from "@/lib/contracts";

const aurumTokenAbi = aurumTokenAbiJson as Abi;
const aurumVaultAbi = aurumVaultAbiJson as Abi;

type RoleName = "admin" | "guardian" | "rewarder";
type RoleAction = "grant" | "revoke";

const ROLE_LABELS: Record<RoleName, string> = {
  admin: "Admin",
  guardian: "Guardian",
  rewarder: "Rewarder",
};

interface AdminPanelProps {
  assetDecimals: number | undefined;
  tokenBalance: bigint | undefined;
  allowance: bigint | undefined;
  paused: boolean | undefined;
  onRefresh: () => Promise<void>;
}

export function AdminPanel({
  assetDecimals,
  tokenBalance,
  allowance,
  paused,
  onRefresh,
}: AdminPanelProps) {
  const { address } = useAccount();
  const chainId = useChainId();
  const publicClient = usePublicClient({ chainId: AURUM_CHAIN_ID });
  const { writeContractAsync } = useWriteContract();
  const [rewardAmount, setRewardAmount] = useState("");
  const [targetAddress, setTargetAddress] = useState("");
  const [selectedRole, setSelectedRole] = useState<RoleName>("rewarder");
  const [renounceSelection, setRenounceSelection] = useState<RoleName>("rewarder");
  const [roleAction, setRoleAction] = useState<RoleAction>("grant");
  const [pendingAction, setPendingAction] = useState("");

  const adminRoleQuery = useReadContract({
    abi: aurumVaultAbi,
    address: AURUM_VAULT_ADDRESS,
    functionName: "DEFAULT_ADMIN_ROLE",
    chainId: AURUM_CHAIN_ID,
  });
  const guardianRoleQuery = useReadContract({
    abi: aurumVaultAbi,
    address: AURUM_VAULT_ADDRESS,
    functionName: "GUARDIAN_ROLE",
    chainId: AURUM_CHAIN_ID,
  });
  const rewarderRoleQuery = useReadContract({
    abi: aurumVaultAbi,
    address: AURUM_VAULT_ADDRESS,
    functionName: "REWARDER_ROLE",
    chainId: AURUM_CHAIN_ID,
  });
  const accountForRead = address ?? AURUM_TOKEN_ADDRESS;
  const adminRole = bytes32Value(adminRoleQuery.data);
  const guardianRole = bytes32Value(guardianRoleQuery.data);
  const rewarderRole = bytes32Value(rewarderRoleQuery.data);
  const adminCheckQuery = useReadContract({
    abi: aurumVaultAbi,
    address: AURUM_VAULT_ADDRESS,
    functionName: "hasRole",
    args: [adminRole ?? zeroHash, accountForRead],
    chainId: AURUM_CHAIN_ID,
    query: { enabled: Boolean(address) && adminRole !== undefined },
  });
  const guardianCheckQuery = useReadContract({
    abi: aurumVaultAbi,
    address: AURUM_VAULT_ADDRESS,
    functionName: "hasRole",
    args: [guardianRole ?? zeroHash, accountForRead],
    chainId: AURUM_CHAIN_ID,
    query: { enabled: Boolean(address) && guardianRole !== undefined },
  });
  const rewarderCheckQuery = useReadContract({
    abi: aurumVaultAbi,
    address: AURUM_VAULT_ADDRESS,
    functionName: "hasRole",
    args: [rewarderRole ?? zeroHash, accountForRead],
    chainId: AURUM_CHAIN_ID,
    query: { enabled: Boolean(address) && rewarderRole !== undefined },
  });

  const hasAdminRole = booleanValue(adminCheckQuery.data);
  const hasGuardianRole = booleanValue(guardianCheckQuery.data);
  const hasRewarderRole = booleanValue(rewarderCheckQuery.data);
  const isCorrectChain = chainId === AURUM_CHAIN_ID;
  const roleReadError = [
    adminRoleQuery.error,
    guardianRoleQuery.error,
    rewarderRoleQuery.error,
    adminCheckQuery.error,
    guardianCheckQuery.error,
    rewarderCheckQuery.error,
  ].find((error) => error !== null && error !== undefined);
  const roleIds: Record<RoleName, `0x${string}` | undefined> = {
    admin: adminRole,
    guardian: guardianRole,
    rewarder: rewarderRole,
  };
  const selectedRoleId = roleIds[selectedRole];
  const ownedRoles: RoleName[] = [];
  if (hasAdminRole) ownedRoles.push("admin");
  if (hasGuardianRole) ownedRoles.push("guardian");
  if (hasRewarderRole) ownedRoles.push("rewarder");
  const renounceRoleName = ownedRoles.includes(renounceSelection)
    ? renounceSelection
    : ownedRoles[0];

  const confirmTransaction = async (hash: `0x${string}`) => {
    if (!publicClient) throw new Error("Hoodi RPC is unavailable");
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") {
      throw new Error("Transaction reverted on-chain");
    }
    return hash;
  };

  const reportFailure = (error: unknown) => {
    toast.error("Admin transaction failed", {
      description: error instanceof Error ? error.message : "Wallet or contract request failed",
    });
  };

  const runVaultAction = async (label: string, action: () => Promise<`0x${string}`>) => {
    if (!address) return;
    if (!isCorrectChain) {
      toast.error("Switch your wallet to Hoodi before using admin controls");
      return;
    }
    if (!publicClient) {
      toast.error("Hoodi RPC is unavailable");
      return;
    }

    setPendingAction(label);
    try {
      const hash = await action();
      await confirmTransaction(hash);
      toast.success(`${label} confirmed`, {
        description: `Hoodi transaction · ${hash.slice(0, 10)}…${hash.slice(-8)}`,
      });
      await Promise.all([
        adminCheckQuery.refetch(),
        guardianCheckQuery.refetch(),
        rewarderCheckQuery.refetch(),
      ]);
      await onRefresh();
    } catch (error) {
      reportFailure(error);
    } finally {
      setPendingAction("");
    }
  };

  const distributeRewards = async () => {
    if (assetDecimals === undefined) {
      toast.error("Token decimals are not available");
      return;
    }
    let amount: bigint;
    try {
      amount = parseUnits(rewardAmount, assetDecimals);
    } catch {
      toast.error("Enter a valid reward amount");
      return;
    }
    if (amount <= 0n || tokenBalance === undefined || amount > tokenBalance) {
      toast.error("Reward amount must be greater than zero and within your AUR balance");
      return;
    }
    if (!hasRewarderRole) {
      toast.error("Your wallet does not have the rewarder role");
      return;
    }
    if (!address || !isCorrectChain || !publicClient) {
      toast.error("Connect an authorized wallet on Hoodi to distribute rewards");
      return;
    }

    setPendingAction("distributing");
    try {
      if ((allowance ?? 0n) < amount) {
        const approvalHash = await writeContractAsync({
          abi: aurumTokenAbi,
          address: AURUM_TOKEN_ADDRESS,
          functionName: "approve",
          args: [AURUM_VAULT_ADDRESS, amount],
          chainId: AURUM_CHAIN_ID,
        });
        await confirmTransaction(approvalHash);
        await onRefresh();
      }

      const hash = await writeContractAsync({
        abi: aurumVaultAbi,
        address: AURUM_VAULT_ADDRESS,
        functionName: "distributeRewards",
        args: [amount],
        chainId: AURUM_CHAIN_ID,
      });
      await confirmTransaction(hash);
      toast.success("Vault rewards distributed", {
        description: `${formatUnits(amount, assetDecimals)} AUR · ${hash.slice(0, 10)}…${hash.slice(-8)}`,
      });
      setRewardAmount("");
      await onRefresh();
    } catch (error) {
      reportFailure(error);
    } finally {
      setPendingAction("");
    }
  };

  const updateRole = async () => {
    const target = targetAddress.trim();
    if (!isAddress(target)) {
      toast.error("Enter a valid wallet address");
      return;
    }
    if (!selectedRoleId || !hasAdminRole) {
      toast.error("Your wallet does not have the admin role");
      return;
    }
    const label = `${roleAction === "grant" ? "Grant" : "Revoke"} ${ROLE_LABELS[selectedRole]} role`;
    await runVaultAction(label, () =>
      writeContractAsync({
        abi: aurumVaultAbi,
        address: AURUM_VAULT_ADDRESS,
        functionName: roleAction === "grant" ? "grantRole" : "revokeRole",
        args: [selectedRoleId, target],
        chainId: AURUM_CHAIN_ID,
      }),
    );
  };

  const renounceRole = async () => {
    const roleId = renounceRoleName ? roleIds[renounceRoleName] : undefined;
    if (!address || !renounceRoleName || !roleId) {
      toast.error("Role data is not available");
      return;
    }
    if (!window.confirm(`Permanently renounce your ${ROLE_LABELS[renounceRoleName]} role?`)) {
      return;
    }
    await runVaultAction(`Renounce ${ROLE_LABELS[renounceRoleName]} role`, () =>
      writeContractAsync({
        abi: aurumVaultAbi,
        address: AURUM_VAULT_ADDRESS,
        functionName: "renounceRole",
        args: [roleId, address],
        chainId: AURUM_CHAIN_ID,
      }),
    );
  };

  if (!address) return null;

  if (roleReadError) {
    return (
      <section
        className="mt-6 rounded-xl border border-destructive/50 bg-destructive/10 p-5 text-sm"
        role="alert"
      >
        Could not verify vault admin roles: {roleReadError.message}
      </section>
    );
  }

  if (!hasAdminRole && !hasGuardianRole && !hasRewarderRole) {
    return null;
  }

  const roleChecksLoading =
    adminRoleQuery.isLoading ||
    guardianRoleQuery.isLoading ||
    rewarderRoleQuery.isLoading ||
    adminCheckQuery.isLoading ||
    guardianCheckQuery.isLoading ||
    rewarderCheckQuery.isLoading;
  if (roleChecksLoading) return null;

  return (
    <section className="mt-8 rounded-xl border border-border bg-card p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-primary">AccessControl</p>
          <h3 className="mt-1 font-display text-2xl font-semibold">Admin panel</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Controls are shown only for roles held by the connected account.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {hasAdminRole && <RoleBadge label="Admin" />}
          {hasGuardianRole && <RoleBadge label="Guardian" />}
          {hasRewarderRole && <RoleBadge label="Rewarder" />}
        </div>
      </div>

      {!isCorrectChain && (
        <p className="mb-4 rounded-lg bg-muted p-3 text-sm text-muted-foreground">
          Switch the connected wallet to Hoodi before submitting admin transactions.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {hasGuardianRole && (
          <div className="rounded-xl border border-border p-4">
            <h4 className="font-display font-semibold">Deposit controls</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              {paused === undefined
                ? "Reading vault status…"
                : paused
                  ? "Deposits are paused."
                  : "Deposits are currently enabled."}
            </p>
            <Button
              type="button"
              variant={paused ? "default" : "destructive"}
              disabled={Boolean(pendingAction) || paused === undefined || !isCorrectChain}
              onClick={() =>
                void runVaultAction(paused ? "Unpause deposits" : "Pause deposits", () =>
                  writeContractAsync({
                    abi: aurumVaultAbi,
                    address: AURUM_VAULT_ADDRESS,
                    functionName: paused ? "unpause" : "pause",
                    args: [],
                    chainId: AURUM_CHAIN_ID,
                  }),
                )
              }
              className="mt-4"
            >
              {pendingAction || (paused ? "Unpause deposits" : "Pause deposits")}
            </Button>
          </div>
        )}

        {hasRewarderRole && (
          <div className="rounded-xl border border-border p-4">
            <h4 className="font-display font-semibold">Distribute vault rewards</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              Transfer AUR to the vault to increase the value of outstanding stAUR shares.
            </p>
            <label htmlFor="reward-amount" className="mt-4 block text-sm text-muted-foreground">
              Amount (AUR)
            </label>
            <input
              id="reward-amount"
              inputMode="decimal"
              value={rewardAmount}
              onChange={(event) => setRewardAmount(event.target.value.replace(/[^0-9.]/g, ""))}
              placeholder="0.00"
              className="mt-2 w-full rounded-lg border border-input bg-background px-3 py-2"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Wallet balance:{" "}
              {tokenBalance !== undefined && assetDecimals !== undefined
                ? `${formatUnits(tokenBalance, assetDecimals)} AUR`
                : "Loading…"}
            </p>
            <Button
              type="button"
              disabled={Boolean(pendingAction) || !isCorrectChain}
              onClick={() => void distributeRewards()}
              className="mt-4"
            >
              {pendingAction === "distributing" ? "Confirming transaction…" : "Distribute rewards"}
            </Button>
          </div>
        )}

        {hasAdminRole && (
          <div className="rounded-xl border border-border p-4 lg:col-span-2">
            <h4 className="font-display font-semibold">Manage roles</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              Grant or revoke contract roles, or renounce one held by this wallet.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <select
                aria-label="Role"
                value={selectedRole}
                onChange={(event) => setSelectedRole(event.target.value as RoleName)}
                className="rounded-lg border border-input bg-background px-3 py-2"
              >
                {Object.entries(ROLE_LABELS).map(([role, label]) => (
                  <option key={role} value={role}>
                    {label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Role action"
                value={roleAction}
                onChange={(event) => setRoleAction(event.target.value as RoleAction)}
                className="rounded-lg border border-input bg-background px-3 py-2"
              >
                <option value="grant">Grant</option>
                <option value="revoke">Revoke</option>
              </select>
              <input
                aria-label="Wallet address"
                value={targetAddress}
                onChange={(event) => setTargetAddress(event.target.value)}
                placeholder="0x… wallet address"
                className="min-w-0 rounded-lg border border-input bg-background px-3 py-2 font-mono text-sm"
              />
              <Button
                type="button"
                disabled={Boolean(pendingAction) || !isCorrectChain}
                onClick={() => void updateRole()}
              >
                {pendingAction ||
                  `${roleAction === "grant" ? "Grant" : "Revoke"} ${ROLE_LABELS[selectedRole]}`}
              </Button>
            </div>
          </div>
        )}

        {(hasAdminRole || hasGuardianRole || hasRewarderRole) && (
          <div className="rounded-xl border border-border p-4 lg:col-span-2">
            <h4 className="font-display font-semibold">Renounce your role</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              Renouncing removes the selected role from your connected wallet and cannot be undone
              without another admin.
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              <select
                aria-label="Role to renounce"
                value={renounceRoleName}
                onChange={(event) => setRenounceSelection(event.target.value as RoleName)}
                className="rounded-lg border border-input bg-background px-3 py-2"
              >
                {ownedRoles.map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="destructive"
                disabled={Boolean(pendingAction) || !isCorrectChain}
                onClick={() => void renounceRole()}
              >
                Renounce selected role
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function bytes32Value(value: unknown): `0x${string}` | undefined {
  return typeof value === "string" && /^0x[0-9a-f]{64}$/i.test(value)
    ? (value as `0x${string}`)
    : undefined;
}

function booleanValue(value: unknown): boolean {
  return value === true;
}

function RoleBadge({ label }: { label: string }) {
  return (
    <span className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
      {label}
    </span>
  );
}
