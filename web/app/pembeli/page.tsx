"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RoleGate } from "@/components/role-gate";
import { useMockTx } from "@/components/toast";
import { Button, Card, PageTitle, Stat, StatusBadge, StatusStepper } from "@/components/ui";
import { feeOf, formatAmount } from "@/lib/format";
import { getAttestations, getLot, MOCK_ADDRESSES, MOCK_TOKEN_BALANCE, MOCK_WITHDRAWABLE, TRADES } from "@/lib/mock";
import type { Trade } from "@/lib/types";

export default function PembeliPage() {
  return (
    <>
      <PageTitle title="Dashboard Pembeli" subtitle="Danai escrow, setujui mutu, konfirmasi penerimaan, atau buka sengketa." />
      <RoleGate role="pembeli">
        <PembeliDashboard />
      </RoleGate>
    </>
  );
}

function PembeliDashboard() {
  const mockTx = useMockTx();
  // Hanya trade yang menunjuk alamat wallet ini sebagai pembeli.
  const trades = TRADES.filter((t) => t.buyer === MOCK_ADDRESSES.pembeli);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Saldo token uji di wallet" value={formatAmount(MOCK_TOKEN_BALANCE.pembeli)} />
        <Stat label="Refund siap ditarik" value={formatAmount(MOCK_WITHDRAWABLE.pembeli)} />
        <div className="flex flex-col justify-center gap-2 rounded-xl bg-panel p-4">
          <Button variant="outline" onClick={() => mockTx("Ambil token uji (MockStablecoin)")}>
            Ambil token uji
          </Button>
          <Button variant="outline" onClick={() => mockTx("Tarik refund (withdraw)")}>
            Tarik refund
          </Button>
        </div>
      </div>
      {trades.map((t) => (
        <TradeCard key={t.id} trade={t} />
      ))}
    </div>
  );
}

function TradeCard({ trade }: { trade: Trade }) {
  const mockTx = useMockTx();
  const lot = getLot(trade.lotId)!;
  const signed = getAttestations(trade.lotId).map((a) => a.signer);
  const fee = feeOf(trade.amount);
  const s = trade.status;

  const canFund = s === "Created";
  const canAttest = s === "Funded" && !signed.includes("pembeli");
  const canConfirm = s === "Shipped";
  const canDispute = s === "Funded" || s === "Attested" || s === "Shipped";

  return (
    <Card
      title={`Trade #${trade.id} · ${lot.id}`}
      action={<StatusBadge status={s} />}
    >
      <p className="-mt-2 mb-5 text-sm text-muted">
        {lot.variety} {lot.origin} · {lot.weightKg.toLocaleString("id-ID")} kg ·{" "}
        <Link href={`/lot/${lot.id}`} className="text-link underline">
          lihat detail lot
        </Link>
      </p>
      <StatusStepper status={s} />

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-line p-4 text-sm">
          <h3 className="mb-3 font-serif font-bold">Rincian pembayaran</h3>
          <Row a="Harga (terkunci setelah dana masuk)" b={formatAmount(trade.amount)} />
          {s === "Refunded" ? (
            <Row a="Dikembalikan ke pembeli (tanpa fee)" b={formatAmount(trade.amount)} bold />
          ) : (
            <>
              <Row a="Fee platform 0,5% (dipotong saat cair)" b={formatAmount(fee)} />
              <Row a="Diterima koperasi" b={formatAmount(trade.amount - fee)} bold />
            </>
          )}
          {trade.attestDeadline && <Row a="Tenggat atestasi" b={trade.attestDeadline} />}
          {trade.confirmDeadline && <Row a="Batas konfirmasi" b={trade.confirmDeadline} />}
        </div>

        <div className="space-y-2 rounded-lg border border-line p-4 text-sm">
          <h3 className="mb-1 font-serif font-bold">Aksi</h3>
          {canConfirm && <Countdown />}
          {s === "Disputed" && <p className="text-cherry">Sengketa sedang diproses. Menunggu keputusan arbiter.</p>}
          {(s === "Released" || s === "Refunded") && <p className="text-muted">Trade selesai. Tidak ada aksi lagi.</p>}
          <Button className="w-full" disabled={!canFund} onClick={() => mockTx(`Danai escrow trade #${trade.id}`)}>
            {canFund ? `Danai escrow (${formatAmount(trade.amount)})` : "Danai escrow"}
          </Button>
          {s === "Funded" && (
            <Button className="w-full" variant="outline" disabled={!canAttest} onClick={() => mockTx(`Setujui mutu ${lot.id}`)}>
              {canAttest ? "Setujui mutu (atestasi pembeli)" : "Mutu sudah Anda setujui"}
            </Button>
          )}
          <Button className="w-full" disabled={!canConfirm} onClick={() => mockTx(`Konfirmasi penerimaan trade #${trade.id}`)}>
            Konfirmasi penerimaan
          </Button>
          <Button className="w-full" variant="danger" disabled={!canDispute} onClick={() => mockTx(`Buka sengketa trade #${trade.id}`)}>
            Buka sengketa
          </Button>
          {canFund && (
            <p className="text-xs text-muted">Mendanai butuh 2 transaksi di MetaMask: izin (approve) token, lalu setor ke escrow.</p>
          )}
        </div>
      </div>
    </Card>
  );
}

function Row({ a, b, bold }: { a: string; b: string; bold?: boolean }) {
  return (
    <div className="flex justify-between gap-3 py-1">
      <span className="text-muted">{a}</span>
      <span className={`text-right ${bold ? "font-bold" : ""}`}>{b}</span>
    </div>
  );
}

/** Hitung mundur tiruan: dimulai dari 4:12 saat halaman dibuka. Di Fase 3 dihitung dari batas waktu di kontrak. */
function Countdown() {
  const [left, setLeft] = useState(252);
  useEffect(() => {
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return (
    <p className="font-semibold text-[#8a5a20]">
      {left > 0 ? `Jika tidak dikonfirmasi, dana bisa dicairkan otomatis dalam ${mm}:${ss}` : "Batas waktu lewat: siapa saja bisa mencairkan dana."}
    </p>
  );
}
