# NusaBean · smart contract

Prototype mata kuliah. **Belum diaudit. Hanya untuk Sepolia testnet. Data simulasi.**

| File | Isi |
|---|---|
| `contracts/NusaBeanEscrow.sol` | Registri lot, atestasi mutu 2 dari 3, escrow, sengketa, refund, pull payment |
| `contracts/MockStablecoin.sol` | Token ERC-20 uji `mUSDC` (6 desimal), siapa saja bisa mint maks. 100.000 per panggilan |
| `test/NusaBeanEscrow.test.ts` | 22 tes otomatis |
| `scripts/deploy.ts` | Deploy token + escrow ke Sepolia, memberi peran, mencetak isian untuk website |
| `scripts/grant-role.ts` | Memberi peran koperasi / qgrader / arbiter ke alamat baru |
| `scripts/resolve-dispute.ts` | Arbiter (simulasi) memutus sengketa |
| `scripts/demo-local.ts` | Mengisi blockchain lokal dengan 7 lot contoh untuk demo |
| `scripts/export-abi.mjs` | Menyalin ABI kontrak ke `web/lib/abi.ts` |

## Kenapa Hardhat (bukan Foundry)

Tes ditulis dalam TypeScript dengan viem, bahasa yang sama dengan website. Tim cukup belajar Solidity + TypeScript.
Dipakai Hardhat 3 dengan `hardhat-toolbox-viem`, compiler Solidity 0.8.28, OpenZeppelin 5.

## Menjalankan

Butuh Node.js 22 atau lebih baru.

```bash
cd contracts
npm install
npx hardhat test
```

Hardhat mengunduh compiler Solidity otomatis saat pertama kali. Jika unduhan diblokir jaringan, pasang
`npm install solc@0.8.28` di folder lain lalu jalankan dengan `SOLC_PATH=/lokasi/node_modules/solc/soljson.js npx hardhat test`.

Perintah lain:

| Perintah | Fungsi |
|---|---|
| `npm run node` | Menjalankan blockchain lokal di `http://127.0.0.1:8545` |
| `npm run demo:alur` | Menjalankan satu alur lengkap otomatis di blockchain lokal (tanpa MetaMask) |
| `npm run demo:local` | (terminal kedua) deploy ke blockchain lokal + isi 7 lot contoh + tulis `web/.env.local` |
| `npm run deploy:sepolia` | Deploy ke Sepolia (lihat README utama) |
| `npm run export-abi` | Jalankan setelah mengubah kontrak, supaya website memakai ABI terbaru |

## Alur status

```
Created --fundTrade--> Funded --attest x2--> Attested --recordShipment--> Shipped
   --confirmReceipt / lewat 5 menit--> release --> Released (fee 0,5%)

Funded --lewat 10 menit, atestasi < 2--> refund --> Refunded
Funded / Attested / Shipped --openDispute--> Disputed --resolveDispute (arbiter)--> Released atau Refunded
```

Setelah Released atau Refunded, semua fungsi yang memindahkan dana ditolak. Dana tidak dikirim langsung:
kontrak mencatat saldo di `withdrawable`, lalu tiap pihak memanggil `withdraw()`.

## Keputusan desain

- **Peran:** `KOPERASI_ROLE`, `QGRADER_ROLE`, `ARBITER_ROLE` (OpenZeppelin AccessControl). Admin hanya bisa memberi
  atau mencabut peran; tidak ada fungsi admin untuk memindahkan dana.
- **Kursi atestasi** ditentukan dari alamat: penjual lot = Koperasi, pembeli trade = Pembeli, pemegang `QGRADER_ROLE` = Q-grader.
  Satu alamat hanya bisa mengisi satu kursi per trade, jadi tidak ada yang bisa memenuhi 2 dari 3 sendirian.
- **Atestasi disimpan per trade** dan tidak bisa diubah atau dihapus.
- **Satu lot, satu trade aktif.** Lot yang di-refund boleh ditawarkan lagi; lot yang sudah Released tidak.
- **`deadline` di `createTrade`** adalah batas waktu pembeli mendanai. Tenggat atestasi (10 menit) dan
  batas konfirmasi (5 menit) adalah parameter deployment (`constructor`), dihitung sejak dana masuk / dokumen kirim dicatat.
- **Harga dan tenggat** tidak punya fungsi pengubah sama sekali, jadi terkunci sejak trade dibuat.
- **Fee** 50 basis poin (0,5%), dibulatkan ke bawah, hanya dipotong saat dana cair ke penjual. Refund tanpa fee.
- **Waktu** memakai `block.timestamp`, yang bisa bergeser beberapa detik. Cukup untuk tenggat dalam hitungan menit.

## Batasan prototype

- Q-grader, skor, dan arbiter adalah simulasi. Kontrak tidak bisa memastikan isi skor atau dokumen benar
  (masalah oracle): ia hanya mencatat siapa menandatangani hash apa dan kapan.
- Keanggotaan `QGRADER_ROLE` bisa diubah admin kapan saja, termasuk saat trade berjalan.
- Bukan produk keuangan berizin.
