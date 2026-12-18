export type Entry = {
  participant: string;
  number: bigint;
  block: bigint;
  hash: string;
};

export function orderedLog(entries: readonly Entry[], count: bigint) {
  const sorted = [...entries].sort((a, b) => (a.number > b.number ? 1 : a.number === b.number ? 0 : -1));
  if (BigInt(sorted.length) !== count) throw new Error("Счётчик и журнал расходятся. Обновите журнал.");
  const seen = new Set<string>();
  sorted.forEach((entry, index) => {
    const key = entry.participant.toLowerCase();
    if (entry.number !== BigInt(index + 1)) throw new Error("Нарушена нумерация участников.");
    if (seen.has(key)) throw new Error("Повтор участника в журнале.");
    seen.add(key);
  });
  return sorted;
}

export function findParticipant(entries: readonly Entry[], raw: string) {
  const key = raw.trim().toLowerCase();
  if (!/^0x[0-9a-f]{40}$/.test(key)) throw new Error("Введите адрес из 40 шестнадцатеричных цифр после 0x.");
  return entries.find(entry => entry.participant.toLowerCase() === key);
}
