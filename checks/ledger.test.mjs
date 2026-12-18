import test from "node:test";
import assert from "node:assert/strict";
import { orderedLog, findParticipant } from "../packages/nextjs/app/event-registry/ledger.ts";

const a = { participant: "0x" + "Aa".repeat(20), number: 1n, block: 5n, hash: "a" };
const b = { participant: "0x" + "bb".repeat(20), number: 2n, block: 6n, hash: "b" };

test("Порядок записей определяется номером, входные данные не изменяются", () => {
  const raw = [b, a];
  assert.deepEqual(orderedLog(raw, 2n), [a, b]);
  assert.deepEqual(raw, [b, a]);
  assert.deepEqual(orderedLog([], 0n), []);
});
test("Неполный журнал, дубликат адреса или пропуск номера отклоняются", () => {
  assert.throws(() => orderedLog([a], 2n), /Счётчик/);
  assert.throws(() => orderedLog([a, { ...b, participant: a.participant.toLowerCase() }], 2n), /Повтор/);
  assert.throws(() => orderedLog([b], 1n), /нумерация/);
});
test("Поиск по полному адресу игнорирует регистр и пробелы по краям", () => {
  assert.equal(findParticipant([a, b], "  " + a.participant.toLowerCase() + " "), a);
  assert.equal(findParticipant([a], b.participant), undefined);
  assert.throws(() => findParticipant([a], "0x12"), /Введите/);
  assert.throws(() => findParticipant([a], "0x" + "zz".repeat(20)), /Введите/);
});
