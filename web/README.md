# NusaBean · website

Next.js (App Router) + TypeScript + Tailwind, wagmi + viem, MetaMask. **Data simulasi, bukan transaksi nyata.**

Tidak ada database. Semua status dibaca langsung dari kontrak. Satu-satunya data di luar blockchain adalah file contoh di
`public/dokumen-contoh/` yang hash-nya dicatat di kontrak.

## Menjalankan

```bash
npm install
npm run dev      # http://localhost:3000
```

Website membaca alamat kontrak dari variabel lingkungan (`.env.local` atau Vercel):

```
NEXT_PUBLIC_CHAIN=sepolia            # atau "local" untuk npx hardhat node
NEXT_PUBLIC_ESCROW_ADDRESS=0x...
NEXT_PUBLIC_TOKEN_ADDRESS=0x...
NEXT_PUBLIC_DEPLOY_BLOCK=1234567
NEXT_PUBLIC_RPC_URL=                 # opsional
NEXT_PUBLIC_SITE_URL=                # opsional, untuk isi QR
```

Untuk blockchain lokal, `npm run demo:local` di folder `contracts` menulis file ini otomatis. Langkah lengkap ada di [README utama](../README.md).

Perintah pemeriksaan: `npm run lint`, `npx tsc --noEmit`, `npm run build`.

## Struktur

| File | Isi |
|---|---|
| `lib/config.ts` | Jaringan, alamat kontrak, explorer |
| `lib/abi.ts` | ABI kontrak (dibuat oleh `npm run export-abi` di `contracts/`, jangan diedit manual) |
| `lib/chain-data.ts` | Membaca lot, trade, atestasi, dan riwayat event dari kontrak |
| `lib/hooks.ts` | Hook data (diperbarui otomatis tiap 15–30 detik) dan jam "sekarang" |
| `lib/errors.ts` | Menerjemahkan penolakan kontrak menjadi pesan Bahasa Indonesia |
| `components/wallet.tsx` | Koneksi MetaMask, peran dari kontrak, cek jaringan |
| `components/tx.tsx` | Mengirim transaksi: disimulasikan dulu, lalu ditandatangani di MetaMask |
| `components/lot-detail.tsx` | Halaman lot dan halaman verifikasi publik |
| `components/lot-qr.tsx` | QR per lot (dibuat di browser), berisi URL `/verifikasi/[ID]` |
| `components/doc-check.tsx` | Mencocokkan hash dokumen contoh dengan hash di kontrak |
| `public/dokumen-contoh/` | Dokumen lot (`lot/*.json`) dan dokumen kirim (`kirim/*.txt`), semua simulasi |

## Catatan

- Setiap transaksi disimulasikan dulu. Jika kontrak akan menolak, pengguna langsung mendapat alasannya tanpa membayar gas.
- Mendanai escrow butuh dua persetujuan MetaMask: izin token (`approve`), lalu setor (`fundTrade`).
- Hash skor Q-grader dihitung dari isi formulir (SHA-256). Skor lengkap tidak disimpan di mana pun, jadi simpan salinannya sendiri jika ingin membuktikannya nanti.
- Di jaringan lokal tidak ada Etherscan, jadi hash transaksi tampil sebagai teks biasa.
