// Membaca data dari smart contract. Tidak ada database: semua status berasal dari sini.

import { createPublicClient, http, keccak256, toBytes, zeroAddress, type Hex } from "viem";
import { escrowAbi } from "./abi";
import { CHAIN, DEPLOY_BLOCK, ESCROW_ADDRESS, LOG_BLOCK_RANGE, RPC_URL } from "./config";
import { formatAmount, SIGNER_LABEL } from "./format";
import { SIGNERS, STATUSES, type Attestation, type Lot, type LotEvent, type Trade } from "./types";

export const publicClient = createPublicClient({ chain: CHAIN, transport: http(RPC_URL) });

function escrow() {
  if (!ESCROW_ADDRESS) throw new Error("NEXT_PUBLIC_ESCROW_ADDRESS belum diisi");
  return { address: ESCROW_ADDRESS, abi: escrowAbi } as const;
}

export const lotKeyOf = (id: string): Hex => keccak256(toBytes(id));

async function fetchAttestations(tradeId: bigint): Promise<Attestation[]> {
  const rows = await Promise.all(
    SIGNERS.map((_, seat) => publicClient.readContract({ ...escrow(), functionName: "getAttestation", args: [tradeId, seat] })),
  );
  return rows
    .map((a, seat) => ({ seat: SIGNERS[seat], signer: a.signer, scoreHash: a.scoreHash, at: Number(a.at) }))
    .filter((a) => a.signer !== zeroAddress);
}

async function fetchTradeRaw(tradeId: bigint, lotIdByKey: Map<Hex, string>): Promise<Trade> {
  const [t, attestations] = await Promise.all([
    publicClient.readContract({ ...escrow(), functionName: "getTrade", args: [tradeId] }),
    fetchAttestations(tradeId),
  ]);
  return {
    id: tradeId,
    lotKey: t.lotKey,
    lotId: lotIdByKey.get(t.lotKey) ?? "?",
    seller: t.seller,
    buyer: t.buyer,
    amount: t.amount,
    fundingDeadline: Number(t.fundingDeadline),
    attestDeadline: Number(t.attestDeadline),
    confirmDeadline: Number(t.confirmDeadline),
    shipmentHash: t.shipmentHash,
    status: STATUSES[t.status],
    attestationCount: t.attestationCount,
    receiptConfirmed: t.receiptConfirmed,
    attestations,
  };
}

export interface Snapshot {
  lots: Lot[];
  trades: Trade[]; // semua trade, termasuk trade lama yang sudah selesai
}

/** Mengambil semua lot dan semua trade. Cukup untuk prototype dengan sedikit data. */
export async function fetchSnapshot(): Promise<Snapshot> {
  const [ids, tradeCount] = await Promise.all([
    publicClient.readContract({ ...escrow(), functionName: "getAllLotIds" }),
    publicClient.readContract({ ...escrow(), functionName: "tradeCount" }),
  ]);
  const rawLots = await Promise.all(ids.map((id) => publicClient.readContract({ ...escrow(), functionName: "getLot", args: [id] })));
  const lotIdByKey = new Map(ids.map((id) => [lotKeyOf(id), id] as [Hex, string]));

  const trades = await Promise.all(
    Array.from({ length: Number(tradeCount) }, (_, i) => fetchTradeRaw(BigInt(i + 1), lotIdByKey)),
  );
  const tradeById = new Map(trades.map((t) => [t.id, t]));

  const lots: Lot[] = rawLots.map((l, i) => ({
    id: ids[i],
    key: lotKeyOf(ids[i]),
    owner: l.owner,
    metadataHash: l.metadataHash,
    registeredAt: Number(l.registeredAt),
    activeTradeId: l.activeTradeId,
    trade: l.activeTradeId > 0n ? tradeById.get(l.activeTradeId) : undefined,
  }));
  return { lots, trades };
}

/** Teks riwayat per jenis event. Pelaku bisa disimpulkan dari aturan kontrak (mis. hanya pembeli yang bisa mendanai). */
function describe(e: { eventName: string; args: Record<string, unknown> }): { label: string; by: string } | null {
  const a = e.args;
  switch (e.eventName) {
    case "LotRegistered":
      return { label: "Lot didaftarkan", by: "Koperasi" };
    case "TradeCreated":
      return { label: `Trade #${a.tradeId} dibuat (${formatAmount(a.amount as bigint)})`, by: "Koperasi" };
    case "TradeFunded":
      return { label: `Escrow didanai (trade #${a.tradeId})`, by: "Pembeli" };
    case "Attested": {
      const seat = SIGNERS[Number(a.signerRole)];
      return { label: `Atestasi ${SIGNER_LABEL[seat]} (${a.count} dari 3)`, by: SIGNER_LABEL[seat] };
    }
    case "TradeAttested":
      return { label: "Atestasi 2 dari 3 terpenuhi", by: "Kontrak" };
    case "ShipmentRecorded":
      return { label: "Dokumen kirim dicatat", by: "Koperasi" };
    case "ReceiptConfirmed":
      return { label: "Penerimaan dikonfirmasi", by: "Pembeli" };
    case "Released":
      return { label: `Dana dicairkan: ${formatAmount(a.sellerAmount as bigint)} ke koperasi, fee ${formatAmount(a.fee as bigint)}`, by: "Siapa saja" };
    case "DisputeOpened":
      return { label: "Sengketa dibuka", by: "Pembeli" };
    case "DisputeResolved":
      return { label: a.toSeller ? "Arbiter memutus: dana ke koperasi" : "Arbiter memutus: dana kembali ke pembeli", by: "Arbiter" };
    case "Refunded":
      return { label: `Dana dikembalikan ke pembeli (${formatAmount(a.amount as bigint)})`, by: "Siapa saja / arbiter" };
    default:
      return null; // mis. Withdrawn: tidak terkait lot
  }
}

/** Semua event kontrak yang terkait lot, diambil per potongan blok, lengkap dengan waktu blok. */
export async function fetchEvents(): Promise<LotEvent[]> {
  const latest = await publicClient.getBlockNumber();
  const out: LotEvent[] = [];
  for (let from = DEPLOY_BLOCK; from <= latest; from += LOG_BLOCK_RANGE) {
    const to = from + LOG_BLOCK_RANGE - 1n < latest ? from + LOG_BLOCK_RANGE - 1n : latest;
    const logs = await publicClient.getContractEvents({ ...escrow(), fromBlock: from, toBlock: to });
    for (const log of logs) {
      const args = (log.args ?? {}) as Record<string, unknown>;
      const d = describe({ eventName: log.eventName, args });
      if (!d || !args.lotKey) continue;
      out.push({
        lotKey: args.lotKey as Hex,
        label: d.label,
        by: d.by,
        blockNumber: log.blockNumber,
        logIndex: log.logIndex,
        txHash: log.transactionHash,
      });
    }
  }
  // Waktu diambil dari blok (satu permintaan per blok unik).
  const blocks = [...new Set(out.map((e) => e.blockNumber))];
  const times = new Map(
    await Promise.all(blocks.map(async (n) => [n, Number((await publicClient.getBlock({ blockNumber: n })).timestamp)] as const)),
  );
  for (const e of out) e.at = times.get(e.blockNumber);
  // Terbaru di atas.
  return out.sort((x, y) => (x.blockNumber === y.blockNumber ? y.logIndex - x.logIndex : Number(y.blockNumber - x.blockNumber)));
}

/** Waktu "sekarang" menurut blockchain: dipakai untuk membandingkan tenggat. */
export async function fetchChainTime(): Promise<number> {
  return Number((await publicClient.getBlock()).timestamp);
}
