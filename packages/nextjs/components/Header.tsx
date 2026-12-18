"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";
import { FaucetButton } from "~~/components/scaffold-eth";
import { useAccount } from "wagmi";

export const Header = () => {
  const { address, chainId } = useAccount();
  return (
    <header className="border-b border-base-300">
      <div className="mx-auto flex max-w-3xl items-center justify-between flex-wrap gap-3 p-4">
        <span className="font-bold">Реестр встречи</span>
        <div className="flex items-center flex-wrap gap-2">
          {address && chainId === 31337 && <FaucetButton />}
          <ConnectButton showBalance={false} />
        </div>
      </div>
    </header>
  );
};
