import { injected } from "wagmi/connectors";

// Только расширение браузера. Подпись запрашивает сам кошелёк.
export const wagmiConnectors = () => [injected({ target: "metaMask" })];
