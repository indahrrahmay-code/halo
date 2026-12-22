# NusaBean · website (Fase 1)

Prototype mata kuliah Blockchain. **Semua data di website ini simulasi, bukan transaksi nyata.**

Fase 1 hanya berisi tampilan dengan data tiruan (`lib/mock.ts`). Belum ada blockchain atau MetaMask.
Tombol **Connect Wallet** membuka pilihan peran (Koperasi, Q-grader, Pembeli, Tanpa peran) supaya setiap dashboard bisa dinilai.

## Menjalankan di komputer sendiri

Butuh Node.js 20 atau lebih baru.

```bash
cd web
npm install
npm run dev
```

Buka http://localhost:3000.

## Halaman

| URL | Isi |
|---|---|
| `/` | Beranda, cek lot |
| `/koperasi` | Dashboard koperasi (perlu peran Koperasi) |
| `/qgrader` | Dashboard Q-grader (perlu peran Q-grader) |
| `/pembeli` | Dashboard pembeli (perlu peran Pembeli) |
| `/lot/NB-2026-001` | Detail lot dan riwayat transaksi |
| `/verifikasi`, `/verifikasi/NB-2026-001` | Verifikasi publik, tanpa wallet |

Catatan: wallet tiruan tidak disimpan, jadi peran hilang saat halaman di-refresh. Di Fase 3 diganti MetaMask.

README lengkap (instalasi, tes, deploy, batasan prototype) ditulis di Fase 4.
