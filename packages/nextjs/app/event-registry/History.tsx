"use client";

import { useState } from "react";
import { usePublicClient } from "wagmi";
import { useQuery } from "@tanstack/react-query";
import { chainId } from "./rules";
import { orderedLog, findParticipant } from "./ledger";
import deployedContracts from "~~/contracts/deployedContracts";

const registry = deployedContracts[chainId].EventRegistry;

export function History() {
  const [input, setInput] = useState("");
  const client = usePublicClient({ chainId });
  const result = useQuery({
    queryKey: ["registered", chainId, registry.address],
    enabled: !!client,
    retry: 1,
    refetchInterval: 4000,
    queryFn: async () => {
      if (!client) throw new Error("Нет связи с локальной сетью");
      // Считываем счётчик и журнал на одном блоке, даже если за время запроса придёт новая транзакция.
      const block = await client.getBlockNumber({ cacheTime: 0 });
      const [count, events] = await Promise.all([
        client.readContract({
          address: registry.address, abi: registry.abi, functionName: "participantCount", blockNumber: block,
        }),
        client.getContractEvents({
          address: registry.address, abi: registry.abi, eventName: "Registered",
          fromBlock: 0n, toBlock: block, strict: true,
        }),
      ]);
      const entries = events.map(log => ({ ...log.args, block: log.blockNumber, hash: log.transactionHash }));
      return { block, entries: orderedLog(entries, count) };
    },
  });
  if (result.isError) return <p role="alert">Журнал недоступен. Проверьте локальный узел и повторите запрос.</p>;
  if (!result.data) return <p role="status">Читаем журнал…</p>;
  const { entries, block } = result.data;
  let feedback = "";
  if (input.trim()) {
    try {
      const row = findParticipant(entries, input);
      feedback = row ? "Участник № " + row.number + ", блок " + row.block : "На этом блоке запись отсутствует.";
    } catch (e) {
      feedback = e instanceof Error ? e.message : "Проверьте адрес.";
    }
  }

  return (
    <section className="mt-6 border-t pt-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold">Журнал регистрации</h2>
        <span className="text-sm">Блок {String(block)} · Проверено записей {entries.length}</span>
      </div>
      <label className="block my-3">
        Найти номер по адресу
        <input className="input w-full mt-1 font-mono text-sm" placeholder="0x…" value={input}
               onChange={event => setInput(event.target.value)} autoComplete="off" spellCheck={false} />
      </label>
      <div role="status" className="mb-3">{feedback}</div>
      {entries.length === 0 && <p>Пока никто не зарегистрировался.</p>}
      <ol className="divide-y">
        {entries.slice(-10).reverse().map(entry => (
          <li key={entry.hash} className="py-2">
            <b>№ {String(entry.number)}</b> · Блок {String(entry.block)}
            <code className="block break-all text-sm">{entry.participant}</code>
            <details><summary className="cursor-pointer">Хеш транзакции</summary>
              <code className="break-all text-xs">{entry.hash}</code>
            </details>
          </li>
        ))}
      </ol>
      {entries.length > 10 && <p>Показаны 10 последних записей. Поиск работает по всему журналу.</p>}
    </section>
  );
}
