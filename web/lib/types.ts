// Tipe data yang dipakai di seluruh website.
// Di Fase 1 semua data berasal dari lib/mock.ts.
// Di Fase 3 bentuk data yang sama akan dibaca dari smart contract.

export type TradeStatus =
  | "Created"
  | "Funded"
  | "Attested"
  | "Shipped"
  | "Released"
  | "Disputed"
  | "Refunded";

/** Peran yang dikenali dari alamat wallet. "tamu" = wallet tanpa peran. */
export type Role = "koperasi" | "qgrader" | "pembeli" | "tamu";

/** Tiga pihak yang boleh menandatangani atestasi mutu. */
export type Signer = "koperasi" | "qgrader" | "pembeli";

export interface Lot {
  id: string; // contoh: NB-2026-001
  variety: string; // Arabika / Robusta
  origin: string; // daerah asal
  weightKg: number;
  cooperative: string; // nama koperasi (simulasi)
  owner: `0x${string}`; // alamat wallet koperasi
  metadataHash: `0x${string}`; // hash dokumen lot, satu-satunya yang dicatat on-chain
  registeredAt: string; // teks waktu siap tampil
  tradeId?: number;
}

export interface Trade {
  id: number;
  lotId: string;
  seller: `0x${string}`;
  buyer: `0x${string}`;
  amount: number; // dalam mUSDC (token uji)
  status: TradeStatus;
  attestDeadline?: string;
  confirmDeadline?: string;
  shipmentHash?: `0x${string}`;
}

export interface Attestation {
  lotId: string;
  signer: Signer;
  address: `0x${string}`;
  scoreHash: `0x${string}`;
  at: string;
}

export interface LotEvent {
  lotId: string;
  at: string;
  label: string;
  by: string;
  txHash: `0x${string}`;
}
