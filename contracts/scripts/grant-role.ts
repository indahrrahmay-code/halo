// Memberi peran ke alamat baru setelah deploy (hanya admin / deployer).
//   ROLE=koperasi ADDRESS=0x... npx hardhat run scripts/grant-role.ts --network sepolia
// ROLE: koperasi | qgrader | arbiter

import { readFile } from "node:fs/promises";
import { network } from "hardhat";
import { getAddress, isAddress } from "viem";

const conn = await network.getOrCreate();
const info = JSON.parse(await readFile(`deployments/${conn.networkName}.json`, "utf8"));
const roleName = (process.env.ROLE ?? "").trim().toLowerCase();
const address = (process.env.ADDRESS ?? "").trim();
if (!isAddress(address)) throw new Error("ADDRESS tidak valid");

const escrow = await conn.viem.getContractAt("NusaBeanEscrow", info.escrow);
const role = {
  koperasi: await escrow.read.KOPERASI_ROLE(),
  qgrader: await escrow.read.QGRADER_ROLE(),
  arbiter: await escrow.read.ARBITER_ROLE(),
}[roleName];
if (!role) throw new Error("ROLE harus koperasi, qgrader, atau arbiter");

const hash = await escrow.write.grantRole([role, getAddress(address)]);
await (await conn.viem.getPublicClient()).waitForTransactionReceipt({ hash });
console.log(`Peran ${roleName} diberikan ke ${address}. Transaksi: ${hash}`);
