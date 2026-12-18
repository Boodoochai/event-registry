import "dotenv/config";
import { defineConfig, overrideTask } from "hardhat/config";
import hardhatToolbox from "@nomicfoundation/hardhat-toolbox-mocha-ethers";
import HardhatDeploy from "hardhat-deploy";
import generateTsAbis from "./scripts/generateTsAbis.js";


export const etherscanApiKey = "";

const deployTasks = [
  overrideTask("deploy")
    .setInlineAction(async (args, _hre, runSuper) => {
      // Run the original deploy task
      await runSuper(args);
      // Force run the generateTsAbis script
      await generateTsAbis();
    })
    .build(),
];

export default defineConfig({
  plugins: [hardhatToolbox, HardhatDeploy],
  solidity: {
    compilers: [
      {
        version: '0.8.30',
        settings: {
          optimizer: {
            enabled: true,
            // https://docs.soliditylang.org/en/latest/using-the-compiler.html#optimizer-options
            runs: 200
          }
        }
      }
    ]
  },
  generateTypedArtifacts: {
    destinations: [
      {
        folder: './generated',
        mode: 'typescript'
      }
    ]
  },
  networks: {
    default: { type: 'http', url: 'http://127.0.0.1:8545' },
    hardhat: { type: 'edr-simulated' }
  },
  tasks: deployTasks
});
