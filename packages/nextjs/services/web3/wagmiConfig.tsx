import { wagmiConnectors } from "./wagmiConnectors";
import { http } from "viem";
import { hardhat } from "viem/chains";
import { createConfig } from "wagmi";

export const enabledChains = [hardhat] as const;
export const wagmiConfig = createConfig({
  chains: enabledChains,
  connectors: wagmiConnectors(),
  multiInjectedProviderDiscovery: false,
  ssr: true,
  transports: { [hardhat.id]: http("http://127.0.0.1:8545") },
});
