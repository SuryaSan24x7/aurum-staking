import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import {hoodi} from "wagmi/chains";

export const walletChains = [hoodi] as const;

export const wagmiConfig = getDefaultConfig({
  appName: "Aurum Stake",
  projectId: "a9c4ec3c93b40d4aaa75f6103af66c21",
  chains: walletChains,
  ssr: true,
});