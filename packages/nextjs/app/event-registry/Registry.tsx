"use client";

import { useState } from "react";
import Link from "next/link";
import { chainId, registrationBlock, registrationNumber } from "./rules";
import { History } from "./History";
import { type Address, BaseError, type EIP1193Provider, encodeFunctionData, parseEventLogs, zeroAddress } from "viem";
import { useAccount, usePublicClient, useReadContract } from "wagmi";
import deployedContracts from "~~/contracts/deployedContracts";

// Scaffold-ETH создаёт эту запись при локальном деплое. Адрес не копируется вручную.
const { address: registry, abi } = deployedContracts[chainId].EventRegistry;
const contract = { chainId, address: registry, abi } as const;
type Mode = "read" | "register";
type Result = { phase: "sign" | "wait" | "ok" | "error"; message: string; hash?: string };

export function Registry({ mode }: { mode: Mode }) {
  const { address, chainId: network, connector } = useAccount();
  const count = useReadContract({
    ...contract,
    functionName: "participantCount",
    query: { refetchInterval: 4000, retry: 1 },
  });
  const status = useReadContract({
    ...contract,
    functionName: "isRegistered",
    args: [address ?? zeroAddress],
    query: { enabled: !!address, refetchInterval: 4000, retry: 1 },
  });
  const hasError = count.isError || (!!address && status.isError);
  const block = registrationBlock(address, network, status.data, hasError);
  const refresh = () => Promise.all([count.refetch(), status.refetch()]);

  return (
    <div className="mx-auto my-8 w-full max-w-3xl px-4">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 text-xs font-bold tracking-widest uppercase">Hardhat · 31337</div>
          <h1 className="m-0 text-3xl font-bold">Встреча разработчиков</h1>
        </div>

      </header>
      <nav className="mb-5 flex gap-2" aria-label="Реестр">
        <Link className={mode === "read" ? "btn btn-primary" : "btn btn-ghost"} href="/event-registry">
          Участники
        </Link>
        <Link className={mode === "register" ? "btn btn-primary" : "btn btn-ghost"} href="/event-registry/register">
          Регистрация
        </Link>
      </nav>
      <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
        <section className="rounded-2xl bg-base-100 p-6 shadow-sm">
          <h2 className="text-sm font-medium opacity-80">Участников</h2>
          <p className="my-4 text-5xl font-bold tabular-nums">
            {count.isError ? "—" : (count.data?.toString() ?? "…")}
          </p>
        </section>
        <section className="rounded-3xl bg-base-100 p-6 shadow-sm">
          <h2 className="text-sm font-medium">Мой статус</h2>
          <p className="text-lg font-semibold" aria-live="polite">
            {block ?? "Можно зарегистрироваться"}
          </p>
          {address && (
            <code className="block text-xs break-all">
              {connector?.name} · {address}
            </code>
          )}
        </section>
      </div>
      {hasError && <p role="alert">Проверьте yarn chain и адрес EventRegistry в deployedContracts.ts.</p>}
      {mode === "read" ? (
        <div>
          <p>Один адрес может записаться один раз. Просмотр реестра не требует подписи.</p>
          <History />
        </div>
      ) : (
        <Register key={address + ":" + network} sender={address} block={block} refresh={refresh} />
      )}
      <footer className="mt-8 border-t border-base-300 pt-4 text-xs break-all">EventRegistry · {registry}</footer>
    </div>
  );
}

function Register({
  sender,
  block,
  refresh,
}: {
  sender?: Address;
  block: string | null;
  refresh: () => Promise<unknown>;
}) {
  const client = usePublicClient({ chainId });
  const { connector } = useAccount();
  const [result, setResult] = useState<Result>();
  const [renew, setRenew] = useState(false);
  const busy = result?.phase === "sign" || result?.phase === "wait";

  async function askForAccess() {
    if (busy || !connector) return;
    setResult({ phase: "sign", message: "Выберите учебный аккаунт в MetaMask…" });
    try {
      const wallet = (await connector.getProvider()) as EIP1193Provider;
      await wallet.request({ method: "wallet_requestPermissions", params: [{ eth_accounts: {} }] });
      const [address] = await wallet.request({ method: "eth_accounts" });
      if (!address || address.toLowerCase() !== sender?.toLowerCase()) {
        setResult({ phase: "error", message: "Проверьте выбранный аккаунт. Обновите страницу и подключите его заново." });
        return;
      }
      setRenew(false);
      setResult({ phase: "ok", message: "Доступ к аккаунту подтверждён. Теперь можно зарегистрироваться." });
    } catch {
      setResult({ phase: "error", message: "Разрешение не получено. Проверьте запрос в MetaMask." });
    }
  }

  async function register() {
    if (!client || !sender || !connector || block || busy) return;
    let hash: `0x${string}` | undefined;
    let stage = "Проверка аккаунта";
    try {
      setResult({ phase: "sign", message: "Проверяем аккаунт и локальную сеть…" });
      const wallet = (await connector.getProvider()) as EIP1193Provider;
      const [address] = await wallet.request({ method: "eth_accounts" });
      if (!address || address.toLowerCase() !== sender.toLowerCase()) {
        setRenew(true);
        throw new Error("MetaMask не подтвердил доступ к выбранному аккаунту. Обновите разрешение.");
      }
      stage = "Проверка сети";
      const current = await wallet.request({ method: "eth_chainId" });
      if (Number(current) !== chainId) throw new Error("Выберите сеть Hardhat 31337 в MetaMask.");
      const [code, localCode] = await Promise.all([
        wallet.request({ method: "eth_getCode", params: [registry, "latest"] }),
        client.getCode({ address: registry }),
      ]);
      if (!localCode || code === "0x" || code !== localCode) {
        throw new Error("Контракт в кошельке отличается от локального. Проверьте адрес RPC.");
      }
      stage = "Запрос регистрации";
      setResult({ phase: "sign", message: "Подтвердите регистрацию в кошельке…" });
      // One explicit wallet request. Never retry a signature or forward it to a node account.
      hash = await wallet.request({
        method: "eth_sendTransaction",
        params: [{
          from: address.toLowerCase() as Address,
          to: registry,
          data: encodeFunctionData({ abi, functionName: "register" }),
          value: "0x0",
          chainId: current,
        }],
      });
      if (!hash || !/^0x[0-9a-f]{64}$/i.test(hash)) {
        throw new Error("Кошелёк не вернул хеш. Перед повтором проверьте журнал участников.");
      }
      stage = "Проверка квитанции";
      setResult({ phase: "wait", message: "Ждём включения в блок…", hash });
      const receipt = await client.waitForTransactionReceipt({ hash, timeout: 60000 });
      const logs = parseEventLogs({ abi, logs: receipt.logs, eventName: "Registered", strict: true });
      const number = registrationNumber(receipt.status, logs, registry, sender);
      setResult({
        phase: "ok",
        message: `Вы зарегистрированы. Номер участника — ${number}.`,
        hash: receipt.transactionHash,
      });
    } catch (error) {
      const code = (error as { code?: number })?.code;
      const reason = error instanceof BaseError ? error.shortMessage : error instanceof Error ? error.message : "Ошибка кошелька";
      const denied = code === 4100 || /not been authorized/i.test(reason);
      if (denied && !hash) setRenew(true);
      const message = denied ? "Нет разрешения MetaMask. Нажмите «Обновить доступ» и выберите учебный аккаунт."
        : code === 4001 ? "Запрос отклонён в MetaMask."
        : code === -32002 ? "Откройте уже ожидающий запрос в MetaMask." : reason;
      setResult({ phase: "error", message: stage + ". " + message, hash });
    } finally {
      await refresh();
    }
  }

  return (
    <section className="mt-4 rounded-3xl bg-base-100 p-6 shadow-sm">
      <h2 className="text-xl font-bold">Записаться на встречу</h2>
      <p>Контракт запишет адрес подписанта. Нужен только газ локальной сети.</p>
      <button className="btn btn-primary" disabled={!!block || busy || !client} onClick={renew ? askForAccess : register}>
        {busy ? "Ожидаем ответ…" : renew ? "Обновить доступ" : "Зарегистрироваться"}
      </button>
      {result && (
        <div role={result.phase === "error" ? "alert" : "status"} className="mt-4 break-words">
          <b>{result.message}</b>
          {result.hash && <code className="mt-2 block text-xs break-all">Хеш · {result.hash}</code>}
        </div>
      )}
    </section>
  );
}
