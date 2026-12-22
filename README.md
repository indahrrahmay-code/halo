# NusaBean (prototype)

Prototype proyek mata kuliah Blockchain, Telkom University: platform B2B ekspor kopi Indonesia dengan atestasi mutu 2 dari 3 pihak dan pembayaran escrow di smart contract (Ethereum Sepolia testnet).

> Semua data di proyek ini adalah **simulasi, bukan transaksi nyata**. Bukan produk keuangan berizin.

## Isi repositori

| Folder | Isi |
|---|---|
| `contracts/` | Smart contract Solidity + tes otomatis (Hardhat 3). Lihat `contracts/README.md`. |
| `web/` | Website Next.js (Fase 1: semua halaman dengan data tiruan). Cara menjalankan ada di `web/README.md`. |
| `sketsa/` | Sketsa (wireframe) website dalam bentuk PowerPoint. |
| `screenshot-fase1/` | Screenshot hasil Fase 1. |

## Status

- [x] Fase 1: tampilan website dengan data tiruan
- [x] Fase 2: smart contract + tes otomatis (22 tes lulus)
- [ ] Fase 3: deploy ke Sepolia dan hubungkan website
- [ ] Fase 4: QR per lot, README lengkap, panduan deploy ke Vercel

## Catatan keamanan

File `.env` (private key, RPC) tidak boleh di-commit. Aturannya sudah ada di `.gitignore`.
