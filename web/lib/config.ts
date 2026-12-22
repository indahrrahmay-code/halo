// Konfigurasi jaringan dan alamat kontrak, dari variabel lingkungan NEXT_PUBLIC_*.
// Nilainya diisi di web/.env.local (komputer sendiri) atau Environment Variables di Vercel.
// Semua nilai di sini publik (alamat kontrak, nomor blok), bukan rahasia.

import { getAddress, isAddress, type Address } from "viem";
import { hardhat, sepolia } from "viem/chains";

function addr(v: string | undefined): Address | undefined {
  return v && isAddress(v.trim()) ? getAddress(v.trim()) : undefined;
}

/** "sepolia" (bawaan) atau "local" (node `npx hardhat node`). */
export const CHAIN_KEY: "sepolia" | "local" = process.env.NEXT_PUBLIC_CHAIN === "local" ? "local" : "sepolia";
export const CHAIN = CHAIN_KEY === "local" ? hardhat : sepolia;
export const CHAIN_LABEL = CHAIN_KEY === "local" ? "Lokal (Hardhat, chainId 31337)" : "Sepolia (testnet)";

/** RPC untuk membaca data. Kosong = RPC publik bawaan viem (bisa lambat atau dibatasi). */
export const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL?.trim() || undefined;

export const ESCROW_ADDRESS = addr(process.env.NEXT_PUBLIC_ESCROW_ADDRESS);
export const TOKEN_ADDRESS = addr(process.env.NEXT_PUBLIC_TOKEN_ADDRESS);
export const IS_CONFIGURED = !!ESCROW_ADDRESS && !!TOKEN_ADDRESS;

/** Blok saat kontrak di-deploy: riwayat transaksi dicari mulai dari sini. */
export const DEPLOY_BLOCK = BigInt(process.env.NEXT_PUBLIC_DEPLOY_BLOCK?.trim() || "0");
/** Banyak RPC gratis membatasi rentang blok per permintaan log; riwayat diambil per potongan. */
export const LOG_BLOCK_RANGE = BigInt(process.env.NEXT_PUBLIC_LOG_BLOCK_RANGE?.trim() || "9000");

/** Alamat website untuk isi QR. Kosong = alamat tempat website sedang dibuka. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") || undefined;

export const EXPLORER = CHAIN_KEY === "sepolia" ? "https://sepolia.etherscan.io" : undefined;
export const TOKEN_DECIMALS = 6;
