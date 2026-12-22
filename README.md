# NusaBean

Prototype proyek mata kuliah Blockchain, Telkom University.

NusaBean adalah platform B2B untuk ekspor kopi Indonesia. Setiap lot kopi punya catatan digital dengan
atestasi mutu, dan pembayaran ditahan di smart contract escrow sampai syaratnya terpenuhi.

> **Data simulasi, bukan transaksi nyata.** Semua lot, skor mutu, penilai, dan arbiter di prototype ini fiktif.
> Kontrak belum diaudit dan hanya untuk testnet Sepolia. Ini bukan produk keuangan berizin.

## Isi repositori

| Folder | Isi |
|---|---|
| `contracts/` | Smart contract Solidity (Hardhat 3), tes otomatis, skrip deploy. Detail: [contracts/README.md](contracts/README.md) |
| `web/` | Website Next.js + wagmi + viem (MetaMask). Detail: [web/README.md](web/README.md) |
| `sketsa/` | Sketsa tampilan (PowerPoint) |
| `screenshot-fase1/` | Tangkapan layar tampilan awal (Fase 1, data tiruan) |
| `screenshot-fase3/` | Tangkapan layar website yang sudah terhubung ke kontrak (diuji di blockchain lokal) |

## Cara kerja singkat

1. **Koperasi** mendaftarkan lot. Yang dicatat di blockchain hanya ID lot dan **hash** dokumen lot. Dokumennya sendiri tidak disimpan di blockchain.
2. Koperasi membuat **trade**: alamat pembeli, harga (token uji `mUSDC`), dan batas waktu pendanaan.
3. **Pembeli** menyetor dana ke escrow. Sejak itu harga dan aturan tidak bisa diubah, dan tenggat atestasi (demo: 10 menit) mulai berjalan.
4. **Atestasi mutu 2 dari 3**: koperasi, Q-grader, dan pembeli masing-masing boleh menandatangani hash skor/pernyataan mutu. Atestasi tidak bisa dihapus.
5. Koperasi mencatat **hash dokumen pengiriman**.
6. Pembeli **mengonfirmasi** penerimaan, atau batas konfirmasi (demo: 5 menit) lewat. Setelah itu siapa saja bisa memicu **pencairan**: dana ke koperasi dipotong fee platform 0,5%.
7. Jika atestasi tidak terpenuhi sampai tenggat, dana bisa di-**refund** ke pembeli. Pembeli juga bisa membuka **sengketa**, yang diputus oleh arbiter (simulasi).
8. Dana tidak dikirim langsung. Penerima menarik sendiri lewat tombol **Tarik saldo** (pola *pull payment*).
9. Siapa saja bisa mengecek status dan riwayat lot di **halaman verifikasi publik**, tanpa wallet, lewat ID atau QR di label karung.

Peran wallet dibaca dari kontrak: koperasi, Q-grader, dan arbiter diberi peran oleh admin. Pembeli adalah alamat mana saja yang ditunjuk di trade. Petani tidak memegang wallet.

## Kebutuhan

- Node.js 22 atau lebih baru (`node -v`)
- Git
- MetaMask di browser (untuk mencoba transaksi)

## 1. Instalasi

```bash
git clone https://github.com/indahrrahmay-code/halo.git
cd halo
cd contracts && npm install && cd ..
cd web && npm install && cd ..
```

## 2. Menjalankan tes kontrak

```bash
cd contracts
npx hardhat test
```

Hasil yang diharapkan: `22 passing`. Daftar kasus uji ada di [contracts/README.md](contracts/README.md).

## 3. Demo di komputer sendiri (blockchain lokal)

Cara tercepat untuk mencoba semua halaman tanpa Sepolia. Butuh 3 terminal.

```bash
# Terminal 1: blockchain lokal
cd contracts
npm run node

# Terminal 2: deploy + isi 7 lot contoh + tulis web/.env.local
cd contracts
npm run demo:local

# Terminal 3: website
cd web
npm run dev        # buka http://localhost:3000
```

**Tanpa MetaMask:** jalankan `npm run demo:alur` di Terminal 2 (folder `contracts`). Perintah ini menjalankan satu alur lengkap
otomatis memakai akun uji, dari daftar lot sampai dana cair, dan mencetak alamat halaman lot untuk ditonton di browser.
Boleh diulang; setiap kali membuat lot baru.

Supaya MetaMask bisa bertransaksi di blockchain lokal:

1. Tambahkan jaringan di MetaMask: RPC `http://127.0.0.1:8545`, Chain ID `31337`, simbol `ETH`.
2. Impor akun uji Hardhat. Private key-nya tercetak di Terminal 1. Akun #1 = Koperasi, #2 = Q-grader, #3 = Pembeli, #0 = admin/arbiter.
   Kunci ini **publik dan dikenal semua orang**, jadi jangan pernah dipakai di jaringan sungguhan.
3. Jika blockchain lokal diulang (Terminal 1 dimatikan lalu dijalankan lagi), ulangi `npm run demo:local`. Di MetaMask, pilih *Settings → Advanced → Clear activity tab data* supaya nonce direset.

## 4. Deploy ke Sepolia

Lakukan dari laptop salah satu anggota tim. **Jangan pernah mengirim private key lewat chat, email, atau grup.**

1. **Buat wallet khusus testnet** di MetaMask (akun baru, jangan memakai akun yang berisi aset sungguhan).
2. **Isi SepoliaETH** untuk gas dari faucet Sepolia (cari "Sepolia faucet"). Sekitar 0,05 SepoliaETH cukup untuk deploy.
3. **Dapatkan alamat RPC Sepolia** dari penyedia node mana saja (biasanya ada paket gratis), atau pakai RPC publik Sepolia.
4. **Isi `.env`:**
   ```bash
   cd contracts
   cp .env.example .env
   ```
   Buka `.env` lalu isi `SEPOLIA_RPC_URL` dan `SEPOLIA_PRIVATE_KEY`. Isi juga `KOPERASI_ADDRESSES` dan `QGRADER_ADDRESSES` dengan alamat
   wallet anggota tim yang akan berperan (alamat publik, dipisah koma). File `.env` sudah diabaikan git dan tidak akan ikut di-commit.
5. **Deploy:**
   ```bash
   npm run deploy:sepolia
   ```
   Skrip mencetak alamat kontrak dan 4 baris `NEXT_PUBLIC_...`, lalu menyimpannya di `contracts/deployments/sepolia.json`.
   File itu hanya berisi alamat publik, jadi boleh di-commit.
6. **Hubungkan website:** salin baris `NEXT_PUBLIC_...` tadi ke `web/.env.local` (untuk dicoba di laptop) dan ke Vercel (langkah 5).
7. **Opsional, verifikasi kode di Etherscan** (supaya kode kontrak bisa dibaca di Etherscan). Isi `ETHERSCAN_API_KEY` di `.env`, lalu:
   ```bash
   # MockStablecoin (tanpa argumen)
   npx hardhat verify --network sepolia ALAMAT_TOKEN
   # NusaBeanEscrow: token, treasury, tenggat atestasi, batas konfirmasi (lihat deployments/sepolia.json)
   npx hardhat verify --network sepolia ALAMAT_ESCROW ALAMAT_TOKEN ALAMAT_TREASURY 600 300
   ```

Perintah lanjutan (jalankan dari folder `contracts`, memakai `.env` yang sama):

```bash
# Memberi peran ke alamat baru (hanya admin/deployer). ROLE: koperasi | qgrader | arbiter
ROLE=qgrader ADDRESS=0x... npx hardhat run scripts/grant-role.ts --network sepolia

# Arbiter memutus sengketa: TO_SELLER=true dana ke koperasi, false dana kembali ke pembeli
TRADE_ID=3 TO_SELLER=false npx hardhat run scripts/resolve-dispute.ts --network sepolia
```

Pengguna Windows (PowerShell) memasang variabel dengan cara lain, misalnya `$env:ROLE="qgrader"; $env:ADDRESS="0x..."; npx hardhat run ...`.

## 5. Deploy website ke Vercel

1. Push repositori ke GitHub (sudah).
2. Di Vercel: **Add New → Project**, pilih repositori ini.
3. **Root Directory: `web`**. Framework terdeteksi otomatis sebagai Next.js.
4. **Environment Variables** (dari hasil langkah 4):

   | Nama | Isi |
   |---|---|
   | `NEXT_PUBLIC_CHAIN` | `sepolia` |
   | `NEXT_PUBLIC_ESCROW_ADDRESS` | alamat `NusaBeanEscrow` |
   | `NEXT_PUBLIC_TOKEN_ADDRESS` | alamat `MockStablecoin` |
   | `NEXT_PUBLIC_DEPLOY_BLOCK` | nomor blok saat deploy (supaya riwayat dibaca mulai blok itu) |
   | `NEXT_PUBLIC_RPC_URL` | opsional; alamat RPC Sepolia untuk **membaca** data |
   | `NEXT_PUBLIC_SITE_URL` | opsional; mis. `https://nusabean.vercel.app`, dipakai di QR |
   | `NEXT_PUBLIC_LOG_BLOCK_RANGE` | opsional, bawaan `9000`; perkecil (mis. `500`) jika RPC menolak permintaan riwayat |

5. Klik **Deploy**. Setiap mengubah environment variable, lakukan **Redeploy**, karena nilainya ditanam saat build.

Catatan: semua variabel `NEXT_PUBLIC_*` terlihat oleh siapa saja yang membuka website. Jika `NEXT_PUBLIC_RPC_URL` berisi kunci API,
pakai kunci terpisah khusus website ini (sebaiknya dibatasi ke domain Vercel Anda) atau pakai RPC publik.
Transaksi tetap ditandatangani di MetaMask masing-masing pengguna; website tidak pernah memegang private key.

## Halaman website

| URL | Isi | Wallet? |
|---|---|---|
| `/` | Beranda, penjelasan singkat, cek lot | Tidak |
| `/koperasi` | Daftarkan lot, buat trade, tanda tangan mutu, catat dokumen kirim, cairkan/refund, tarik saldo | Peran Koperasi |
| `/qgrader` | Antrean lot, formulir skor, tanda tangan | Peran Q-grader |
| `/pembeli` | Token uji, danai escrow, setujui mutu, konfirmasi, sengketa, refund | Wallet mana saja |
| `/lot/[ID]` | Detail lot, atestasi, escrow, QR, riwayat transaksi + tautan Etherscan | Tidak |
| `/verifikasi`, `/verifikasi/[ID]` | Verifikasi publik ringkas (tujuan QR) | Tidak |

## Batasan prototype

- **Data dan penilai simulasi.** Lot, skor, Q-grader, dan arbiter fiktif. Token `mUSDC` tidak bernilai, dan siapa saja bisa mencetaknya di testnet.
- **Masalah oracle.** Kontrak hanya mencatat *siapa* menandatangani *hash apa* dan *kapan*. Kontrak tidak bisa memastikan kopi benar-benar
  bermutu, skor benar, atau barang benar-benar dikirim. Kepercayaan tetap bergantung pada penanda tangan.
- **Hanya hash.** Dokumen asli disimpan di luar blockchain (di prototype: file contoh di `web/public/dokumen-contoh/`).
  Siapa saja bisa menghitung ulang hash untuk memastikan dokumen tidak diubah, tapi hash tidak membuktikan isi dokumen itu benar.
- **Arbiter terpusat.** Sengketa diputus satu peran arbiter (simulasi), bukan proses hukum.
- **Admin bisa mengatur peran.** Admin bisa memberi atau mencabut peran Q-grader kapan saja, termasuk saat trade berjalan.
  Admin tidak punya fungsi untuk menarik dana escrow.
- **Batas waktu demo sangat pendek** (5 dan 10 menit). Untuk penggunaan nyata, batasnya perlu hari atau minggu.
- **Belum diaudit.** Tes otomatis tidak menjamin kontrak bebas celah.
- **Bukan produk keuangan berizin** dan tidak boleh dipakai untuk dana sungguhan.
- **Riwayat dibaca langsung dari RPC.** Tanpa database atau indexer, halaman riwayat bisa lambat jika rentang bloknya panjang.

## Status

- [x] Fase 1: tampilan dengan data tiruan
- [x] Fase 2: smart contract + 22 tes otomatis
- [x] Fase 3: website terhubung ke kontrak (sudah diuji penuh di blockchain lokal). **Deploy ke Sepolia dijalankan tim dari laptop** (langkah 4).
- [x] Fase 4: QR per lot, verifikasi publik, README, panduan Vercel

## Catatan pengerjaan

Prototype ini dikerjakan tim dengan bantuan asisten AI (Claude Code). Kode, desain, dan keputusannya telah ditinjau dan diuji oleh tim.
