import assert from "node:assert/strict";
import test from "node:test";
import { registrationBlock, registrationNumber } from "../packages/nextjs/app/event-registry/rules.ts";

test("Запись доступна только при известном свободном адресе в локальной сети", () => {
  assert.ok(registrationBlock(undefined, 31337, false, false));
  assert.ok(registrationBlock("A", 1, false, false));
  assert.ok(registrationBlock("A", 31337, undefined, false));
  assert.ok(registrationBlock("A", 31337, false, true));
  assert.ok(registrationBlock("A", 31337, true, false));
  assert.equal(registrationBlock("A", 31337, false, false), null);
});

test("Подтверждение требует успешной квитанции и события нужного адреса и контракта", () => {
  const logs = [{ address: "C", args: { participant: "A", number: 7n } }];
  assert.equal(registrationNumber("success", logs, "c", "a"), 7n);
  assert.throws(() => registrationNumber("reverted", logs, "C", "A"));
  assert.throws(() => registrationNumber("success", [], "C", "A"));
  assert.throws(() => registrationNumber("success", logs, "B", "A"));
  assert.throws(() => registrationNumber("success", logs, "C", "B"));
});
