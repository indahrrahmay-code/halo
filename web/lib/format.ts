import type { Role, Signer, TradeStatus } from "./types";

/** 0x12a4c0de...c5ab -> 0x12a4…c5ab */
export function shortHex(hex: string, head = 6, tail = 4): string {
  if (hex.length <= head + tail + 2) return hex;
  return `${hex.slice(0, head)}…${hex.slice(-tail)}`;
}

/** 10000 -> "10.000 mUSDC" (format angka Indonesia) */
export function formatAmount(n: number): string {
  return `${n.toLocaleString("id-ID", { maximumFractionDigits: 2 })} mUSDC`;
}

/** Fee platform 0,5% (50 basis poin), dipotong saat dana dicairkan. */
export const FEE_BPS = 50;
export function feeOf(amount: number): number {
  return (amount * FEE_BPS) / 10000;
}

export const ROLE_LABEL: Record<Role, string> = {
  koperasi: "Koperasi",
  qgrader: "Q-grader",
  pembeli: "Pembeli",
  tamu: "Tanpa peran",
};

export const SIGNER_LABEL: Record<Signer, string> = {
  koperasi: "Koperasi",
  qgrader: "Q-grader",
  pembeli: "Pembeli",
};

/** Penjelasan status dalam bahasa sehari-hari (dipakai di halaman publik). */
export const STATUS_TEXT: Record<TradeStatus, string> = {
  Created: "Trade dibuat, menunggu dana dari pembeli.",
  Funded: "Dana pembeli ditahan di escrow, menunggu atestasi mutu.",
  Attested: "Mutu disetujui 2 dari 3 pihak, menunggu dokumen pengiriman.",
  Shipped: "Dokumen pengiriman tercatat, menunggu konfirmasi pembeli.",
  Released: "Dana sudah dicairkan ke koperasi.",
  Disputed: "Dalam sengketa, menunggu keputusan arbiter.",
  Refunded: "Dana dikembalikan ke pembeli.",
};

/** Urutan langkah normal (tanpa cabang sengketa/refund). */
export const MAIN_STEPS: TradeStatus[] = ["Created", "Funded", "Attested", "Shipped", "Released"];

/**
 * Tautan Sepolia Etherscan.
 * Di Fase 1 hash transaksi masih tiruan, jadi tautan belum diaktifkan (lihat ExplorerLink).
 */
export const EXPLORER = "https://sepolia.etherscan.io";
export const MOCK_MODE = true;
