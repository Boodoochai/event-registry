"use client";

import { useState } from "react";
import { useAccount, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { chainId as localChain } from "~~/app/event-registry/rules";
import { FaucetButton } from "~~/components/scaffold-eth";

export const Header = () => {
  const { address, chainId, isReconnecting } = useAccount();
  const { connectors, connectAsync, isPending: connecting } = useConnect();
  const { switchChainAsync, isPending: switching } = useSwitchChain();
  const { disconnect } = useDisconnect();
  const [notice, setNotice] = useState("");
  const busy = connecting || switching || isReconnecting;

  const connectWallet = async () => {
    setNotice("");
    try {
      // Prefer the extension announced by MetaMask, then its legacy injected provider.
      const wallet = connectors.find(c => c.id === "io.metamask") ?? connectors.find(c => c.id === "metaMask");
      if (!wallet || !(await wallet.getProvider())) {
        setNotice("MetaMask не обнаружен. Откройте страницу в браузере с расширением и обновите её.");
        return;
      }
      await connectAsync({ connector: wallet });
    } catch {
      setNotice("Подключение не завершено. Проверьте запрос в MetaMask и повторите попытку.");
    }
  };

  const selectLocalChain = async () => {
    setNotice("");
    try {
      await switchChainAsync({ chainId: localChain });
    } catch {
      setNotice("Сеть не выбрана. В MetaMask укажите Hardhat, ID 31337, RPC http://127.0.0.1:8545.");
    }
  };

  return (
    <header className="border-b border-base-300">
      <div className="mx-auto flex max-w-3xl items-center justify-between flex-wrap gap-3 p-4">
        <span className="font-bold">Реестр встречи</span>
        <div className="flex items-center flex-wrap gap-2">
          {!address ? (
            <button type="button" className="btn btn-primary" disabled={busy} onClick={connectWallet}>
              {busy ? "Подключение…" : "Подключить MetaMask"}
            </button>
          ) : (
            <>
              <span className="font-mono text-sm">{address.slice(0, 6)}…{address.slice(-4)}</span>
              {chainId === localChain ? (
                <div className="flex items-center gap-1">
                  <span className="text-sm">Тестовый ETH</span>
                  <FaucetButton />
                </div>
              ) : (
                <button type="button" className="btn btn-primary" disabled={busy} onClick={selectLocalChain}>
                  {busy ? "Запрос в MetaMask…" : "Выбрать Hardhat 31337"}
                </button>
              )}
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => {setNotice(""); disconnect();}}>
                Отключить
              </button>
            </>
          )}
        </div>
        {notice && <p role="alert" className="m-0 w-full text-sm">{notice}</p>}
      </div>
    </header>
  );
};
