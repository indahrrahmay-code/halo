// Membaca file .env (jika ada) ke process.env. File .env TIDAK pernah di-commit.
import "dotenv/config";
import hardhatToolboxViemPlugin from "@nomicfoundation/hardhat-toolbox-viem";
import { configVariable, defineConfig } from "hardhat/config";

export default defineConfig({
  plugins: [hardhatToolboxViemPlugin],
  solidity: {
    version: "0.8.28",
    // Opsional: pakai compiler lokal jika komputer tidak bisa mengunduhnya otomatis.
    // Isi SOLC_PATH dengan lokasi soljson.js dari paket npm "solc@0.8.28". Biasanya tidak perlu.
    ...(process.env.SOLC_PATH ? { path: process.env.SOLC_PATH } : {}),
    settings: {
      optimizer: { enabled: true, runs: 200 },
    },
  },
  networks: {
    // Jaringan lokal untuk tes otomatis (tidak butuh internet atau private key).
    hardhatMainnet: {
      type: "edr-simulated",
      chainType: "l1",
    },
    // Node lokal dari `npx hardhat node`, untuk mencoba website tanpa Sepolia.
    localhost: {
      type: "http",
      chainType: "l1",
      url: "http://127.0.0.1:8545",
    },
    // Sepolia testnet. Nilai diambil dari variabel lingkungan / file .env di Fase 3.
    // configVariable hanya dibaca saat jaringan ini dipakai, jadi tes lokal tetap jalan tanpa .env.
    sepolia: {
      type: "http",
      chainType: "l1",
      url: configVariable("SEPOLIA_RPC_URL"),
      accounts: [configVariable("SEPOLIA_PRIVATE_KEY")],
    },
  },
  // Opsional: verifikasi kode sumber di Sepolia Etherscan (npx hardhat verify ...).
  verify: {
    etherscan: {
      apiKey: configVariable("ETHERSCAN_API_KEY"),
    },
  },
});
