import { deployScript, artifacts } from "../rocketh/deploy.js";

export default deployScript(
  async env => {
    if (Number(env.network.chain.id) !== 31337 || env.network.fork) {
      throw new Error("EventRegistry предназначен только для локальной сети Hardhat 31337 без форка.");
    }
    const registry = await env.deploy("EventRegistry", {
      account: env.namedAccounts.deployer,
      artifact: artifacts.EventRegistry,
      args: [],
    });
    const total = await env.read(registry, { functionName: "participantCount" });
    console.log("EventRegistry", registry.address, "· участников", total.toString());
  },
  { tags: ["EventRegistry"] },
);
