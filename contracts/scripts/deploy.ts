// Deploy NusaBean ke jaringan yang dipilih. Untuk Sepolia:
//   npx hardhat run scripts/deploy.ts --network sepolia
// Isi .env dulu (lihat .env.example).

import { network } from "hardhat";
import { getAddress, isAddress } from "viem";
import { deployNusaBean, parseAddressList, saveDeployment, webEnvLines } from "./deploy-lib.js";

const conn = await network.getOrCreate();
const [deployer] = await conn.viem.getWalletClients();
const me = deployer.account.address;

const treasuryEnv = process.env.TREASURY_ADDRESS?.trim();
if (treasuryEnv && !isAddress(treasuryEnv)) throw new Error("TREASURY_ADDRESS tidak valid");
const arbiter = parseAddressList("ARBITER_ADDRESSES", process.env.ARBITER_ADDRESSES);

console.log(`Jaringan: ${conn.networkName}`);
console.log(`Deployer: ${me}\n`);

const info = await deployNusaBean(conn, {
  treasury: treasuryEnv ? getAddress(treasuryEnv) : me,
  attestationWindow: BigInt(process.env.ATTESTATION_WINDOW_SECONDS?.trim() || "600"),
  confirmationWindow: BigInt(process.env.CONFIRMATION_WINDOW_SECONDS?.trim() || "300"),
  koperasi: parseAddressList("KOPERASI_ADDRESSES", process.env.KOPERASI_ADDRESSES),
  qgrader: parseAddressList("QGRADER_ADDRESSES", process.env.QGRADER_ADDRESSES),
  arbiter: arbiter.length > 0 ? arbiter : [me],
});

const file = await saveDeployment(info);
console.log(`\nSelesai. Alamat disimpan di ${file}`);
console.log("\nSalin baris berikut ke web/.env.local dan ke Environment Variables di Vercel:\n");
console.log(webEnvLines(info, info.chainId === 11155111 ? "sepolia" : "local"));
