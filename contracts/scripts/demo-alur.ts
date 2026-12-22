// DEMO OTOMATIS: menjalankan satu alur lengkap di blockchain lokal memakai akun uji Hardhat,
// tanpa MetaMask. Buka website di browser lalu tonton statusnya berubah.
//
//   Terminal 1:  npm run node
//   Terminal 2:  npm run demo:local      (sekali, setelah node dinyalakan)
//                npm run demo:alur       (boleh diulang; setiap kali membuat lot baru)
//
// Akun: #1 koperasi, #2 Q-grader, #3 pembeli (sama dengan demo-local).

import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { network } from "hardhat";
import { formatUnits, parseUnits, type Hex } from "viem";

const conn = await network.getOrCreate();
const { viem } = conn;
const publicClient = await viem.getPublicClient();
if ((await publicClient.getChainId()) !== 31337) throw new Error("demo-alur hanya untuk node lokal (chainId 31337)");

let info: { escrow: Hex; token: Hex };
try {
  info = JSON.parse(await readFile("deployments/localhost.json", "utf8"));
} catch {
  throw new Error("Kontrak lokal belum ada. Jalankan dulu: npm run demo:local");
}
if (!(await publicClient.getCode({ address: info.escrow }))) {
  throw new Error("Kontrak lokal tidak ditemukan (node baru dinyalakan ulang?). Jalankan dulu: npm run demo:local");
}

const [, koperasi, qgrader, pembeli] = await viem.getWalletClients();
const escrow = await viem.getContractAt("NusaBeanEscrow", info.escrow);
const token = await viem.getContractAt("MockStablecoin", info.token);
const as = (w: typeof koperasi) => ({ account: w.account });
const sha = (data: string | Buffer): Hex => `0x${createHash("sha256").update(data).digest("hex")}`;
const fmt = (v: bigint) => `${Number(formatUnits(v, 6)).toLocaleString("id-ID")} mUSDC`;
const JEDA_MS = Number(process.env.JEDA_DETIK ?? "3") * 1000;

const lotId = `NB-DEMO-${(await escrow.read.lotCount()) + 1n}`;
const harga = parseUnits("1000", 6);
let nomor = 0;

async function langkah(judul: string, kirim: () => Promise<Hex>) {
  nomor++;
  const hash = await kirim();
  await publicClient.waitForTransactionReceipt({ hash });
  console.log(`  ${String(nomor).padStart(2)}. ✔ ${judul}`);
  await new Promise((r) => setTimeout(r, JEDA_MS));
}

console.log(`\nDemo alur lengkap untuk lot ${lotId}`);
console.log(`Tonton di browser: http://localhost:3000/lot/${lotId}\n`);

await langkah("Koperasi mendaftarkan lot (hanya hash dokumen yang dicatat)", () =>
  escrow.write.registerLot([lotId, sha(JSON.stringify({ lotId, catatan: "Data simulasi" }))], as(koperasi)),
);
const now = (await publicClient.getBlock()).timestamp;
await langkah("Koperasi membuat trade: 1.000 mUSDC untuk pembeli", () =>
  escrow.write.createTrade([lotId, pembeli.account.address, harga, now + 86_400n], as(koperasi)),
);
const tradeId = await escrow.read.tradeCount();

await langkah("Pembeli mengambil token uji", () => token.write.mint([pembeli.account.address, harga], as(pembeli)));
await langkah("Pembeli memberi izin token ke escrow (approve)", () => token.write.approve([escrow.address, harga], as(pembeli)));
await langkah("Pembeli menyetor dana ke escrow (status: Funded)", () => escrow.write.fundTrade([tradeId], as(pembeli)));

await langkah("Pembeli menyetujui mutu (atestasi 1 dari 3)", () =>
  escrow.write.attest([lotId, sha(`${lotId}: pembeli menyetujui mutu sampel`)], as(pembeli)),
);
await langkah("Q-grader menandatangani skor (atestasi 2 dari 3, status: Attested)", () =>
  escrow.write.attest([lotId, sha(JSON.stringify({ lotId, cupping: "84,50", catatan: "simulasi" }))], as(qgrader)),
);

const dokKirim = await readFile("../web/public/dokumen-contoh/kirim/NB-2026-001.txt");
await langkah("Koperasi mencatat hash dokumen pengiriman (status: Shipped)", () =>
  escrow.write.recordShipment([tradeId, sha(dokKirim)], as(koperasi)),
);
await langkah("Pembeli mengonfirmasi barang diterima", () => escrow.write.confirmReceipt([tradeId], as(pembeli)));

// Hitung bagian koperasi dari trade ini saja (saldo dari lot lain tidak ikut dihitung).
const sebelum = await escrow.read.withdrawable([koperasi.account.address]);
await langkah("Dana dicairkan (status: Released, fee 0,5% dipotong)", () => escrow.write.release([tradeId], as(pembeli)));
const diterima = (await escrow.read.withdrawable([koperasi.account.address])) - sebelum;
await langkah("Koperasi menarik saldo ke wallet", () => escrow.write.withdraw(as(koperasi)));

console.log(`\nSelesai. Harga ${fmt(harga)}, koperasi menerima ${fmt(diterima)}, fee platform ${fmt(harga - diterima)}.`);
console.log(`Lihat riwayat dan QR-nya: http://localhost:3000/lot/${lotId}\n`);
