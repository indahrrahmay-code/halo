// Arbiter (simulasi) memutus sengketa. Dijalankan oleh wallet yang punya ARBITER_ROLE
// (secara bawaan: wallet deployer).
//   TRADE_ID=1 TO_SELLER=true npx hardhat run scripts/resolve-dispute.ts --network sepolia
// TO_SELLER=true  -> dana ke koperasi (dipotong fee 0,5%)
// TO_SELLER=false -> dana kembali ke pembeli

import { readFile } from "node:fs/promises";
import { network } from "hardhat";

const conn = await network.getOrCreate();
const info = JSON.parse(await readFile(`deployments/${conn.networkName}.json`, "utf8"));
const tradeId = BigInt(process.env.TRADE_ID ?? "0");
const toSellerRaw = (process.env.TO_SELLER ?? "").trim().toLowerCase();
if (tradeId <= 0n) throw new Error("Isi TRADE_ID");
if (toSellerRaw !== "true" && toSellerRaw !== "false") throw new Error("TO_SELLER harus true atau false");

const escrow = await conn.viem.getContractAt("NusaBeanEscrow", info.escrow);
const hash = await escrow.write.resolveDispute([tradeId, toSellerRaw === "true"]);
await (await conn.viem.getPublicClient()).waitForTransactionReceipt({ hash });
console.log(`Sengketa trade #${tradeId} diputus: ${toSellerRaw === "true" ? "dana ke koperasi" : "dana kembali ke pembeli"}.`);
console.log(`Transaksi: ${hash}`);
