import { formatUnits, parseUnits } from "viem";
import { TOKEN_DECIMALS } from "./config";
import type { Role, Signer, TradeStatus } from "./types";

/** 0x12a4c0de...c5ab -> 0x12a4…c5ab */
export function shortHex(hex: string, head = 6, tail = 4): string {
  if (hex.length <= head + tail + 2) return hex;
  return `${hex.slice(0, head)}…${hex.slice(-tail)}`;
}

/** 10000000000n (6 desimal) -> "10.000 mUSDC" */
export function formatAmount(raw: bigint): string {
  const n = Number(formatUnits(raw, TOKEN_DECIMALS));
  return `${n.toLocaleString("id-ID", { maximumFractionDigits: 6 })} mUSDC`;
}

/** "10.000" atau "10000,5" -> satuan terkecil token. null jika tidak valid. */
export function parseAmountInput(text: string): bigint | null {
  const clean = text.trim().replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,6})?$/.test(clean)) return null;
  const v = parseUnits(clean, TOKEN_DECIMALS);
  return v > 0n ? v : null;
}

/** Fee platform 0,5% (50 basis poin), dibulatkan ke bawah seperti di kontrak. */
export const FEE_BPS = 50n;
export const feeOf = (amount: bigint) => (amount * FEE_BPS) / 10_000n;

const timeFmt = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
/** Unix detik -> "08 Des 2026, 10.02 WIB" */
export function formatTime(unix?: number): string {
  if (!unix) return "—";
  return `${timeFmt.format(new Date(unix * 1000))} WIB`;
}

/** Sisa detik -> "04:12" */
export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export const ROLE_LABEL: Record<Role, string> = {
  koperasi: "Koperasi",
  qgrader: "Q-grader",
  arbiter: "Arbiter",
  pembeli: "Pembeli",
};

export const SIGNER_LABEL: Record<Signer, string> = {
  koperasi: "Koperasi",
  qgrader: "Q-grader",
  pembeli: "Pembeli",
};

/** Penjelasan status dalam bahasa sehari-hari. */
export const STATUS_TEXT: Record<TradeStatus, string> = {
  Created: "Trade dibuat, menunggu dana dari pembeli.",
  Funded: "Dana pembeli ditahan di escrow, menunggu atestasi mutu.",
  Attested: "Mutu disetujui 2 dari 3 pihak, menunggu dokumen pengiriman.",
  Shipped: "Dokumen pengiriman tercatat, menunggu konfirmasi pembeli.",
  Released: "Dana sudah dicairkan ke koperasi.",
  Disputed: "Dalam sengketa, menunggu keputusan arbiter.",
  Refunded: "Dana dikembalikan ke pembeli.",
};

export const MAIN_STEPS: TradeStatus[] = ["Created", "Funded", "Attested", "Shipped", "Released"];
