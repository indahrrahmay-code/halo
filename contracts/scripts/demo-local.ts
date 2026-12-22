// DEMO LOKAL: deploy + isi data simulasi ke node lokal, untuk mencoba website tanpa Sepolia.
//
//   Terminal 1:  npx hardhat node
//   Terminal 2:  npx hardhat run scripts/demo-local.ts --network localhost
//
// Script ini juga menulis web/.env.local supaya website membaca kontrak lokal.
// Akun yang dipakai adalah akun bawaan `hardhat node` (bukan akun sungguhan):
//   #0 admin + arbiter + treasury, #1 koperasi, #2 Q-grader, #3 pembeli, #4 pembeli lain

import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { network } from "hardhat";
import { keccak256, parseUnits, toHex, type Hex } from "viem";
import { deployNusaBean, saveDeployment, webEnvLines } from "./deploy-lib.js";

const conn = await network.getOrCreate();
const { viem, networkHelpers } = conn;
const publicClient = await viem.getPublicClient();
const chainId = await publicClient.getChainId();
if (chainId !== 31337) throw new Error("demo-local hanya untuk node lokal (chainId 31337)");

const [admin, koperasi, qgrader, pembeli, pembeli2] = await viem.getWalletClients();

const info = await deployNusaBean(conn, {
  treasury: admin.account.address,
  attestationWindow: 600n,
  confirmationWindow: 300n,
  koperasi: [koperasi.account.address],
  qgrader: [qgrader.account.address],
  arbiter: [admin.account.address],
});
await saveDeployment(info);

const escrow = await viem.getContractAt("NusaBeanEscrow", info.escrow);
const token = await viem.getContractAt("MockStablecoin", info.token);
const u = (n: number) => parseUnits(String(n), 6);
const fakeHash = (s: string) => keccak256(toHex(s));
const fileHash = async (p: string): Promise<Hex> => `0x${createHash("sha256").update(await readFile(p)).digest("hex")}`;
// Hash dokumen lot = SHA-256 file contoh di web/public/dokumen-contoh/lot/<ID>.json, supaya website bisa mencocokkannya.
const lotDoc = (id: string) => fileHash(`../web/public/dokumen-contoh/lot/${id}.json`);

// Setiap transaksi ditunggu sampai masuk blok.
async function tx(p: Promise<Hex>) {
  await publicClient.waitForTransactionReceipt({ hash: await p });
}
const as = (w: typeof admin) => ({ account: w.account });

for (const w of [pembeli, pembeli2]) {
  await tx(token.write.mint([w.account.address, u(100_000)], as(w)));
  await tx(token.write.approve([escrow.address, u(100_000)], as(w)));
}

let tradeId = 0n;
async function lotWithTrade(id: string, meta: Hex, buyer: typeof admin, price: number) {
  await tx(escrow.write.registerLot([id, meta], as(koperasi)));
  const now = (await publicClient.getBlock()).timestamp;
  await tx(escrow.write.createTrade([id, buyer.account.address, u(price), now + 86_400n], as(koperasi)));
  return ++tradeId;
}
const score = (id: string, who: string) => fakeHash(`skor simulasi ${id} oleh ${who}`);

console.log("\nMengisi data simulasi...");

// NB-2026-007: atestasi tidak terpenuhi, waktu dimajukan, lalu refund. Dikerjakan pertama
// karena memajukan waktu node.
{
  const id = "NB-2026-007";
  const t = await lotWithTrade(id, await lotDoc(id), pembeli, 8000);
  await tx(escrow.write.fundTrade([t], as(pembeli)));
  await tx(escrow.write.attest([id, score(id, "koperasi")], as(koperasi)));
  await networkHelpers.time.increase(601);
  await tx(escrow.write.refund([t], as(admin)));
}
// NB-2026-004: alur lengkap sampai dana cair.
{
  const id = "NB-2026-004";
  const t = await lotWithTrade(id, await lotDoc(id), pembeli2, 6000);
  await tx(escrow.write.fundTrade([t], as(pembeli2)));
  await tx(escrow.write.attest([id, score(id, "koperasi")], as(koperasi)));
  await tx(escrow.write.attest([id, score(id, "qgrader")], as(qgrader)));
  await tx(escrow.write.attest([id, score(id, "pembeli")], as(pembeli2)));
  await tx(escrow.write.recordShipment([t, fakeHash(`kirim ${id}`)], as(koperasi)));
  await tx(escrow.write.confirmReceipt([t], as(pembeli2)));
  await tx(escrow.write.release([t], as(pembeli2)));
}
// NB-2026-006: sengketa terbuka.
{
  const id = "NB-2026-006";
  const t = await lotWithTrade(id, await lotDoc(id), pembeli, 5000);
  await tx(escrow.write.fundTrade([t], as(pembeli)));
  await tx(escrow.write.attest([id, score(id, "qgrader")], as(qgrader)));
  await tx(escrow.write.attest([id, score(id, "pembeli")], as(pembeli)));
  await tx(escrow.write.recordShipment([t, fakeHash(`kirim ${id}`)], as(koperasi)));
  await tx(escrow.write.openDispute([t], as(pembeli)));
}
// NB-2026-001: dokumen kirim tercatat, menunggu konfirmasi. Hash = SHA-256 file contoh di web/public.
{
  const id = "NB-2026-001";
  const t = await lotWithTrade(id, await lotDoc(id), pembeli, 10000);
  await tx(escrow.write.fundTrade([t], as(pembeli)));
  await tx(escrow.write.attest([id, score(id, "koperasi")], as(koperasi)));
  await tx(escrow.write.attest([id, score(id, "qgrader")], as(qgrader)));
  await tx(escrow.write.recordShipment([t, await fileHash("../web/public/dokumen-contoh/kirim/NB-2026-001.txt")], as(koperasi)));
}
// NB-2026-002: didanai, baru 1 dari 3 tanda tangan.
{
  const id = "NB-2026-002";
  const t = await lotWithTrade(id, await lotDoc(id), pembeli, 7500);
  await tx(escrow.write.fundTrade([t], as(pembeli)));
  await tx(escrow.write.attest([id, score(id, "koperasi")], as(koperasi)));
}
// NB-2026-003: trade dibuat, belum didanai.
await lotWithTrade("NB-2026-003", await lotDoc("NB-2026-003"), pembeli, 9000);
// NB-2026-005: hanya terdaftar.
await tx(escrow.write.registerLot(["NB-2026-005", await lotDoc("NB-2026-005")], as(koperasi)));

const env = webEnvLines(info, "local") + "\nNEXT_PUBLIC_RPC_URL=http://127.0.0.1:8545\n";
await writeFile("../web/.env.local", "# Dibuat oleh contracts/scripts/demo-local.ts (jaringan lokal). Tidak di-commit.\n" + env);

console.log(`
Selesai. 7 lot simulasi dibuat. web/.env.local sudah ditulis.

Akun demo (impor private key-nya dari output "npx hardhat node" ke MetaMask, jaringan localhost:8545, chainId 31337):
  Koperasi : ${koperasi.account.address}
  Q-grader : ${qgrader.account.address}
  Pembeli  : ${pembeli.account.address}
  Admin/arbiter: ${admin.account.address}
`);
