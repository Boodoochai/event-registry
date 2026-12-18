export const chainId = 31337;

export function registrationBlock(
  address: string | undefined,
  network: number | undefined,
  registered: boolean | undefined,
  readError: boolean,
) {
  if (!address) return "Подключите учебный аккаунт в MetaMask.";
  if (network !== chainId) return "Переключите кошелёк на Hardhat 31337.";
  if (readError) return "Нет данных контракта. Проверьте локальный узел и деплой.";
  if (registered === undefined) return "Проверяем статус адреса…";
  if (registered) return "Этот адрес уже зарегистрирован.";
  return null;
}

export function registrationNumber(
  status: "success" | "reverted",
  logs: readonly { address: string; args: { participant: string; number: bigint } }[],
  registry: string,
  sender: string,
) {
  if (status !== "success") throw new Error("Сеть отклонила транзакцию.");
  const entry = logs.find(
    log =>
      log.address.toLowerCase() === registry.toLowerCase() &&
      log.args.participant.toLowerCase() === sender.toLowerCase(),
  );
  if (!entry || entry.args.number < 1n) throw new Error("Регистрация не подтверждена событием Registered.");
  return entry.args.number;
}
