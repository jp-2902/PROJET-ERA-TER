import "dotenv/config";

const sepoliaRpcUrl =
  process.env.SEPOLIA_RPC_URL?.trim();

const deployerPrivateKey =
  process.env.DEPLOYER_PRIVATE_KEY?.trim();

/** @type {import("hardhat/config").HardhatUserConfig} */
const config = {
  solidity: {
    version: "0.8.28",

    settings: {
      evmVersion: "cancun",

      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },

  networks: {
    ...(sepoliaRpcUrl
      ? {
          sepolia: {
            type: "http",
            chainType: "l1",
            chainId: 11155111,
            url: sepoliaRpcUrl,

            accounts: deployerPrivateKey
              ? [deployerPrivateKey]
              : [],
          },
        }
      : {}),
  },
};

export default config;
