// Tipe data yang dibaca dari smart contract NusaBeanEscrow.

import type { Address, Hex } from "viem";

/** Urutan sama dengan enum Status di kontrak. */
export const STATUSES = ["Created", "Funded", "Attested", "Shipped", "Released", "Disputed", "Refunded"] as const;
export type TradeStatus = (typeof STATUSES)[number];

/** Urutan sama dengan enum Signer di kontrak. */
export const SIGNERS = ["koperasi", "qgrader", "pembeli"] as const;
export type Signer = (typeof SIGNERS)[number];

/** Peran wallet. "pembeli" = wallet apa saja yang terhubung (pembeli ditunjuk per trade). */
export type Role = "koperasi" | "qgrader" | "arbiter" | "pembeli";

export interface Attestation {
  seat: Signer;
  signer: Address;
  scoreHash: Hex;
  at: number; // unix detik
}

export interface Trade {
  id: bigint;
  lotKey: Hex;
  lotId: string;
  seller: Address;
  buyer: Address;
  amount: bigint; // satuan terkecil token (6 desimal)
  fundingDeadline: number;
  attestDeadline: number; // 0 = belum didanai
  confirmDeadline: number; // 0 = dokumen kirim belum dicatat
  shipmentHash: Hex;
  status: TradeStatus;
  attestationCount: number;
  receiptConfirmed: boolean;
  attestations: Attestation[];
}

export interface Lot {
  id: string;
  key: Hex;
  owner: Address;
  metadataHash: Hex;
  registeredAt: number;
  activeTradeId: bigint;
  trade?: Trade;
}

export interface LotEvent {
  lotKey: Hex;
  label: string;
  by: string;
  blockNumber: bigint;
  logIndex: number;
  txHash: Hex;
  at?: number;
}
