// DATA TIRUAN (MOCK) UNTUK FASE 1.
// Semua lot, koperasi, alamat wallet, hash, dan transaksi di file ini adalah
// SIMULASI. Tidak ada yang berasal dari blockchain atau transaksi nyata.
// Di Fase 3 file ini diganti dengan pembacaan data dari smart contract.

import type { Attestation, Lot, LotEvent, Role, Trade } from "./types";

export const MOCK_ADDRESSES: Record<Exclude<Role, "tamu">, `0x${string}`> & { tamu: `0x${string}` } = {
  koperasi: "0x12a4c0de5b7e9f1a2b3c4d5e6f708192a3b4c5ab",
  qgrader: "0x7c31f0a9e8d7c6b5a4938271605f4e3d2c1b0a9d",
  pembeli: "0x3f9e8d7c6b5a49382716a5b4c3d2e1f0a9b8c7a1",
  tamu: "0x5555aaaa5555aaaa5555aaaa5555aaaa5555aaaa",
};

/** Pembeli kedua, untuk trade yang bukan milik wallet pembeli demo. */
const OTHER_BUYER: `0x${string}` = "0x9b8a7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b";

export const LOTS: Lot[] = [
  {
    id: "NB-2026-001",
    variety: "Arabika",
    origin: "Gayo, Aceh",
    weightKg: 1200,
    cooperative: "Koperasi Simulasi Gayo",
    owner: MOCK_ADDRESSES.koperasi,
    metadataHash: "0x9f3a6b1d2e4c8a7f0b5d3e1c9a8b7f6e5d4c3b2a1f0e9d8c7b6a5f4e3d2c21e",
    registeredAt: "08 Des 2026, 09.40 WIB",
    tradeId: 1,
  },
  {
    id: "NB-2026-002",
    variety: "Arabika",
    origin: "Toraja, Sulawesi Selatan",
    weightKg: 900,
    cooperative: "Koperasi Simulasi Gayo",
    owner: MOCK_ADDRESSES.koperasi,
    metadataHash: "0x2b7c9d0e1f2a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4",
    registeredAt: "08 Des 2026, 10.05 WIB",
    tradeId: 2,
  },
  {
    id: "NB-2026-003",
    variety: "Robusta",
    origin: "Lampung Barat, Lampung",
    weightKg: 1500,
    cooperative: "Koperasi Simulasi Gayo",
    owner: MOCK_ADDRESSES.koperasi,
    metadataHash: "0x4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c",
    registeredAt: "08 Des 2026, 10.20 WIB",
    tradeId: 3,
  },
  {
    id: "NB-2026-004",
    variety: "Arabika",
    origin: "Kintamani, Bali",
    weightKg: 800,
    cooperative: "Koperasi Simulasi Gayo",
    owner: MOCK_ADDRESSES.koperasi,
    metadataHash: "0x6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e",
    registeredAt: "07 Des 2026, 14.10 WIB",
    tradeId: 4,
  },
  {
    id: "NB-2026-005",
    variety: "Arabika",
    origin: "Bajawa, Flores",
    weightKg: 1000,
    cooperative: "Koperasi Simulasi Gayo",
    owner: MOCK_ADDRESSES.koperasi,
    metadataHash: "0x8192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f70",
    registeredAt: "08 Des 2026, 11.00 WIB",
  },
  {
    id: "NB-2026-006",
    variety: "Arabika",
    origin: "Pangalengan, Jawa Barat",
    weightKg: 700,
    cooperative: "Koperasi Simulasi Gayo",
    owner: MOCK_ADDRESSES.koperasi,
    metadataHash: "0xa3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192",
    registeredAt: "06 Des 2026, 13.30 WIB",
    tradeId: 5,
  },
  {
    id: "NB-2026-007",
    variety: "Robusta",
    origin: "Temanggung, Jawa Tengah",
    weightKg: 1100,
    cooperative: "Koperasi Simulasi Gayo",
    owner: MOCK_ADDRESSES.koperasi,
    metadataHash: "0xc5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4",
    registeredAt: "06 Des 2026, 08.15 WIB",
    tradeId: 6,
  },
];

export const TRADES: Trade[] = [
  {
    id: 1,
    lotId: "NB-2026-001",
    seller: MOCK_ADDRESSES.koperasi,
    buyer: MOCK_ADDRESSES.pembeli,
    amount: 10000,
    status: "Shipped",
    attestDeadline: "08 Des 2026, 09.57 WIB",
    confirmDeadline: "08 Des 2026, 10.07 WIB",
    shipmentHash: "0xa71c3e5f7092b4d6f8a1c3e5079b2d4f6a8c1e3507b9d2f4a6c8e1035b7d904bd",
  },
  {
    id: 2,
    lotId: "NB-2026-002",
    seller: MOCK_ADDRESSES.koperasi,
    buyer: MOCK_ADDRESSES.pembeli,
    amount: 7500,
    status: "Funded",
    attestDeadline: "08 Des 2026, 10.20 WIB",
  },
  {
    id: 3,
    lotId: "NB-2026-003",
    seller: MOCK_ADDRESSES.koperasi,
    buyer: MOCK_ADDRESSES.pembeli,
    amount: 9000,
    status: "Created",
  },
  {
    id: 4,
    lotId: "NB-2026-004",
    seller: MOCK_ADDRESSES.koperasi,
    buyer: OTHER_BUYER,
    amount: 6000,
    status: "Released",
    attestDeadline: "07 Des 2026, 14.35 WIB",
    confirmDeadline: "07 Des 2026, 14.40 WIB",
    shipmentHash: "0xb82d4f6a8c1e3507b9d2f4a6c8e1035b7d9f2a4c6e8013579bdf2468ace0f1c2",
  },
  {
    id: 5,
    lotId: "NB-2026-006",
    seller: MOCK_ADDRESSES.koperasi,
    buyer: MOCK_ADDRESSES.pembeli,
    amount: 5000,
    status: "Disputed",
    attestDeadline: "06 Des 2026, 13.45 WIB",
    confirmDeadline: "06 Des 2026, 14.02 WIB",
    shipmentHash: "0xc93e5a7b9d1f3a5c7e9b1d3f5a7c9e1b3d5f7a9c1e3b5d7f9a1c3e5b7d9f1a3e",
  },
  {
    id: 6,
    lotId: "NB-2026-007",
    seller: MOCK_ADDRESSES.koperasi,
    buyer: MOCK_ADDRESSES.pembeli,
    amount: 8000,
    status: "Refunded",
    attestDeadline: "06 Des 2026, 08.30 WIB",
  },
];

export const ATTESTATIONS: Attestation[] = [
  { lotId: "NB-2026-001", signer: "koperasi", address: MOCK_ADDRESSES.koperasi, scoreHash: "0x1e2f3a4b5c6d7e8f90a1b2c3d4e5f6071829a3b4c5d6e7f8091a2b3c4d5e6f71a", at: "08 Des 2026, 09.51 WIB" },
  { lotId: "NB-2026-001", signer: "qgrader", address: MOCK_ADDRESSES.qgrader, scoreHash: "0x4be1c2d3e4f5061728394a5b6c7d8e9f0a1b2c3d4e5f60718293a4b5c6d777a0", at: "08 Des 2026, 09.55 WIB" },
  { lotId: "NB-2026-002", signer: "koperasi", address: MOCK_ADDRESSES.koperasi, scoreHash: "0x2f3a4b5c6d7e8f90a1b2c3d4e5f6071829a3b4c5d6e7f8091a2b3c4d5e6f7182", at: "08 Des 2026, 10.12 WIB" },
  { lotId: "NB-2026-004", signer: "koperasi", address: MOCK_ADDRESSES.koperasi, scoreHash: "0x3a4b5c6d7e8f90a1b2c3d4e5f6071829a3b4c5d6e7f8091a2b3c4d5e6f718293", at: "07 Des 2026, 14.18 WIB" },
  { lotId: "NB-2026-004", signer: "qgrader", address: MOCK_ADDRESSES.qgrader, scoreHash: "0x5c6d7e8f90a1b2c3d4e5f6071829a3b4c5d6e7f8091a2b3c4d5e6f718293a4b", at: "07 Des 2026, 14.21 WIB" },
  { lotId: "NB-2026-004", signer: "pembeli", address: OTHER_BUYER, scoreHash: "0x6d7e8f90a1b2c3d4e5f6071829a3b4c5d6e7f8091a2b3c4d5e6f718293a4b5c", at: "07 Des 2026, 14.23 WIB" },
  { lotId: "NB-2026-006", signer: "qgrader", address: MOCK_ADDRESSES.qgrader, scoreHash: "0x7e8f90a1b2c3d4e5f6071829a3b4c5d6e7f8091a2b3c4d5e6f718293a4b5c6d", at: "06 Des 2026, 13.40 WIB" },
  { lotId: "NB-2026-006", signer: "pembeli", address: MOCK_ADDRESSES.pembeli, scoreHash: "0x8f90a1b2c3d4e5f6071829a3b4c5d6e7f8091a2b3c4d5e6f718293a4b5c6d7e", at: "06 Des 2026, 13.43 WIB" },
  { lotId: "NB-2026-007", signer: "koperasi", address: MOCK_ADDRESSES.koperasi, scoreHash: "0x90a1b2c3d4e5f6071829a3b4c5d6e7f8091a2b3c4d5e6f718293a4b5c6d7e8f", at: "06 Des 2026, 08.25 WIB" },
];

export const EVENTS: LotEvent[] = [
  { lotId: "NB-2026-001", at: "08 Des 2026, 10.02", label: "Dokumen kirim dicatat", by: "Koperasi", txHash: "0x5d2e8a1f3c4b6d7e9f0a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60" },
  { lotId: "NB-2026-001", at: "08 Des 2026, 09.55", label: "Atestasi Q-grader (2 dari 3 terpenuhi)", by: "Q-grader", txHash: "0x81b0c2d4e6f8a0b2c4d6e8f0a2b4c6d8e0f2a4b6c8d0e2f4a6b8c0d2e4f6a8b0" },
  { lotId: "NB-2026-001", at: "08 Des 2026, 09.51", label: "Atestasi koperasi", by: "Koperasi", txHash: "0x0c94e1f2a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e" },
  { lotId: "NB-2026-001", at: "08 Des 2026, 09.47", label: "Escrow didanai", by: "Pembeli", txHash: "0xe3a7b9c1d3e5f7a9b1c3d5e7f9a1b3c5d7e9f1a3b5c7d9e1f3a5b7c9d1e3f5a7" },
  { lotId: "NB-2026-001", at: "08 Des 2026, 09.43", label: "Trade dibuat", by: "Koperasi", txHash: "0x1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f809" },
  { lotId: "NB-2026-001", at: "08 Des 2026, 09.40", label: "Lot didaftarkan", by: "Koperasi", txHash: "0x2f61a3b5c7d9e1f3a5b7c9d1e3f5a7b9c1d3e5f7a9b1c3d5e7f9a1b3c5d7e9f1" },

  { lotId: "NB-2026-002", at: "08 Des 2026, 10.12", label: "Atestasi koperasi", by: "Koperasi", txHash: "0x3a4b5c6d7e8f90a1b2c3d4e5f6071829a3b4c5d6e7f8091a2b3c4d5e6f718203" },
  { lotId: "NB-2026-002", at: "08 Des 2026, 10.10", label: "Escrow didanai", by: "Pembeli", txHash: "0x4b5c6d7e8f90a1b2c3d4e5f6071829a3b4c5d6e7f8091a2b3c4d5e6f71829304" },
  { lotId: "NB-2026-002", at: "08 Des 2026, 10.08", label: "Trade dibuat", by: "Koperasi", txHash: "0x5c6d7e8f90a1b2c3d4e5f6071829a3b4c5d6e7f8091a2b3c4d5e6f7182930a5" },
  { lotId: "NB-2026-002", at: "08 Des 2026, 10.05", label: "Lot didaftarkan", by: "Koperasi", txHash: "0x6d7e8f90a1b2c3d4e5f6071829a3b4c5d6e7f8091a2b3c4d5e6f7182930a4b6" },

  { lotId: "NB-2026-003", at: "08 Des 2026, 10.24", label: "Trade dibuat", by: "Koperasi", txHash: "0x7e8f90a1b2c3d4e5f6071829a3b4c5d6e7f8091a2b3c4d5e6f7182930a4b5c7" },
  { lotId: "NB-2026-003", at: "08 Des 2026, 10.20", label: "Lot didaftarkan", by: "Koperasi", txHash: "0x8f90a1b2c3d4e5f6071829a3b4c5d6e7f8091a2b3c4d5e6f7182930a4b5c6d8" },

  { lotId: "NB-2026-004", at: "07 Des 2026, 14.39", label: "Dana dicairkan (fee 0,5% dipotong)", by: "Pembeli", txHash: "0x90a1b2c3d4e5f6071829a3b4c5d6e7f8091a2b3c4d5e6f7182930a4b5c6d7e9" },
  { lotId: "NB-2026-004", at: "07 Des 2026, 14.38", label: "Penerimaan dikonfirmasi", by: "Pembeli", txHash: "0xa1b2c3d4e5f6071829a3b4c5d6e7f8091a2b3c4d5e6f7182930a4b5c6d7e8fa" },
  { lotId: "NB-2026-004", at: "07 Des 2026, 14.35", label: "Dokumen kirim dicatat", by: "Koperasi", txHash: "0xb2c3d4e5f6071829a3b4c5d6e7f8091a2b3c4d5e6f7182930a4b5c6d7e8f9ab" },
  { lotId: "NB-2026-004", at: "07 Des 2026, 14.23", label: "Atestasi pembeli", by: "Pembeli", txHash: "0xc3d4e5f6071829a3b4c5d6e7f80091a2b3c4d5e6f7182930a4b5c6d7e8f9a0bc" },
  { lotId: "NB-2026-004", at: "07 Des 2026, 14.21", label: "Atestasi Q-grader (2 dari 3 terpenuhi)", by: "Q-grader", txHash: "0xd4e5f6071829a3b4c5d6e7f80091a2b3c4d5e6f7182930a4b5c6d7e8f9a0b1cd" },
  { lotId: "NB-2026-004", at: "07 Des 2026, 14.18", label: "Atestasi koperasi", by: "Koperasi", txHash: "0xe5f6071829a3b4c5d6e7f80091a2b3c4d5e6f7182930a4b5c6d7e8f9a0b1c2de" },
  { lotId: "NB-2026-004", at: "07 Des 2026, 14.15", label: "Escrow didanai", by: "Pembeli", txHash: "0xf6071829a3b4c5d6e7f80091a2b3c4d5e6f7182930a4b5c6d7e8f9a0b1c2d3ef" },
  { lotId: "NB-2026-004", at: "07 Des 2026, 14.10", label: "Lot didaftarkan", by: "Koperasi", txHash: "0x071829a3b4c5d6e7f80091a2b3c4d5e6f7182930a4b5c6d7e8f9a0b1c2d3e4f0" },

  { lotId: "NB-2026-005", at: "08 Des 2026, 11.00", label: "Lot didaftarkan", by: "Koperasi", txHash: "0x1829a3b4c5d6e7f80091a2b3c4d5e6f7182930a4b5c6d7e8f9a0b1c2d3e4f501" },

  { lotId: "NB-2026-006", at: "06 Des 2026, 14.00", label: "Sengketa dibuka", by: "Pembeli", txHash: "0x29a3b4c5d6e7f80091a2b3c4d5e6f7182930a4b5c6d7e8f9a0b1c2d3e4f50612" },
  { lotId: "NB-2026-006", at: "06 Des 2026, 13.57", label: "Dokumen kirim dicatat", by: "Koperasi", txHash: "0x3a4b5c6d7e8f80091a2b3c4d5e6f7182930a4b5c6d7e8f9a0b1c2d3e4f506123" },
  { lotId: "NB-2026-006", at: "06 Des 2026, 13.43", label: "Atestasi pembeli (2 dari 3 terpenuhi)", by: "Pembeli", txHash: "0x4b5c6d7e8f80091a2b3c4d5e6f7182930a4b5c6d7e8f9a0b1c2d3e4f50612334" },
  { lotId: "NB-2026-006", at: "06 Des 2026, 13.40", label: "Atestasi Q-grader", by: "Q-grader", txHash: "0x5c6d7e8f80091a2b3c4d5e6f7182930a4b5c6d7e8f9a0b1c2d3e4f5061233445" },
  { lotId: "NB-2026-006", at: "06 Des 2026, 13.35", label: "Escrow didanai", by: "Pembeli", txHash: "0x6d7e8f80091a2b3c4d5e6f7182930a4b5c6d7e8f9a0b1c2d3e4f506123344556" },
  { lotId: "NB-2026-006", at: "06 Des 2026, 13.30", label: "Lot didaftarkan", by: "Koperasi", txHash: "0x7e8f80091a2b3c4d5e6f7182930a4b5c6d7e8f9a0b1c2d3e4f50612334455667" },

  { lotId: "NB-2026-007", at: "06 Des 2026, 08.42", label: "Dana dikembalikan ke pembeli (tenggat atestasi lewat)", by: "Siapa saja", txHash: "0x8f80091a2b3c4d5e6f7182930a4b5c6d7e8f9a0b1c2d3e4f5061233445566778" },
  { lotId: "NB-2026-007", at: "06 Des 2026, 08.25", label: "Atestasi koperasi (1 dari 3, tidak cukup)", by: "Koperasi", txHash: "0x80091a2b3c4d5e6f7182930a4b5c6d7e8f9a0b1c2d3e4f506123344556677889" },
  { lotId: "NB-2026-007", at: "06 Des 2026, 08.20", label: "Escrow didanai", by: "Pembeli", txHash: "0x091a2b3c4d5e6f7182930a4b5c6d7e8f9a0b1c2d3e4f50612334455667788990" },
  { lotId: "NB-2026-007", at: "06 Des 2026, 08.15", label: "Lot didaftarkan", by: "Koperasi", txHash: "0x1a2b3c4d5e6f7182930a4b5c6d7e8f9a0b1c2d3e4f5061233445566778899001" },
];

/** Saldo yang bisa ditarik lewat withdraw() (pull payment), simulasi. */
export const MOCK_WITHDRAWABLE: Record<Exclude<Role, "tamu">, number> = {
  koperasi: 5970, // 6.000 dikurangi fee 0,5% dari trade #4
  qgrader: 0,
  pembeli: 8000, // refund trade #6
};

/** Saldo token uji mUSDC di wallet, simulasi. */
export const MOCK_TOKEN_BALANCE: Record<Role, number> = {
  koperasi: 0,
  qgrader: 0,
  pembeli: 25000,
  tamu: 0,
};

// ---------- Fungsi bantu untuk membaca data tiruan ----------

export function getLot(id: string): Lot | undefined {
  return LOTS.find((l) => l.id.toLowerCase() === id.toLowerCase());
}

export function getTrade(id?: number): Trade | undefined {
  return id === undefined ? undefined : TRADES.find((t) => t.id === id);
}

export function getAttestations(lotId: string): Attestation[] {
  return ATTESTATIONS.filter((a) => a.lotId === lotId);
}

/** Riwayat lot, diurutkan dari yang terbaru. */
export function getEvents(lotId: string): LotEvent[] {
  return EVENTS.filter((e) => e.lotId === lotId).sort((a, b) => sortKey(b.at).localeCompare(sortKey(a.at)));
}

// "08 Des 2026, 10.02" -> "2026-12-08 10.02" supaya bisa diurutkan sebagai teks.
function sortKey(at: string): string {
  const m = at.match(/^(\d{2}) (\w{3}) (\d{4}), (\d{2}\.\d{2})/);
  if (!m) return at;
  const months: Record<string, string> = { Jan: "01", Feb: "02", Mar: "03", Apr: "04", Mei: "05", Jun: "06", Jul: "07", Agu: "08", Sep: "09", Okt: "10", Nov: "11", Des: "12" };
  return `${m[3]}-${months[m[2]] ?? "00"}-${m[1]} ${m[4]}`;
}
