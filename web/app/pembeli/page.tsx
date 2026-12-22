"use client";

import Link from "next/link";
import { parseUnits, type Address } from "viem";
import { lotSummary, useLotDoc } from "@/components/doc-check";
import { RoleGate } from "@/components/gates";
import { useTx, type Call } from "@/components/tx";
import { Button, Card, ErrorBox, Loading, PageTitle, Stat, StatusBadge, StatusStepper } from "@/components/ui";
import { useWallet } from "@/components/wallet";
import { tokenAbi } from "@/lib/abi";
import { agreementHash } from "@/lib/attest";
import { publicClient } from "@/lib/chain-data";
import { ESCROW_ADDRESS, TOKEN_ADDRESS, TOKEN_DECIMALS } from "@/lib/config";
import { feeOf, formatAmount, formatCountdown, formatTime } from "@/lib/format";
import { useBalances, useNow, useSnapshot } from "@/lib/hooks";
import type { Lot, Trade } from "@/lib/types";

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
  const { address } = useWallet();
  const snap = useSnapshot();
  const balances = useBalances(address);
  const { run, busy } = useTx();

  if (snap.isLoading) return <Loading />;
  if (snap.error) return <ErrorBox error={snap.error} />;
  // Hanya trade yang menunjuk alamat wallet ini sebagai pembeli. Terbaru di atas.
  const trades = (snap.data?.trades ?? []).filter((t) => t.buyer.toLowerCase() === address!.toLowerCase()).reverse();
  const lotById = new Map((snap.data?.lots ?? []).map((l) => [l.id, l]));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Saldo token uji di wallet" value={balances.data ? formatAmount(balances.data.token) : "…"} />
        <Stat label="Refund siap ditarik" value={balances.data ? formatAmount(balances.data.withdrawable) : "…"} />
        <div className="flex flex-col justify-center gap-2 rounded-xl bg-panel p-4">
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => run("Ambil 10.000 token uji", [{ contract: "token", functionName: "mint", args: [address, parseUnits("10000", TOKEN_DECIMALS)] }])}
          >
            Ambil 10.000 token uji
          </Button>
          <Button
            variant="outline"
            disabled={busy || !balances.data?.withdrawable}
            onClick={() => run("Tarik refund", [{ contract: "escrow", functionName: "withdraw", args: [] }])}
          >
            Tarik refund
          </Button>
        </div>
      </div>
      {trades.length === 0 && (
        <Card>
          <p className="text-sm text-muted">
            Belum ada trade untuk alamat ini. Berikan alamat wallet Anda ke koperasi supaya mereka membuat trade untuk Anda.
          </p>
        </Card>
      )}
      {trades.map((t) => (
        <TradeCard key={t.id.toString()} trade={t} lot={lotById.get(t.lotId)} me={address!} />
      ))}
    </div>
  );
}

function TradeCard({ trade: t, lot, me }: { trade: Trade; lot?: Lot; me: Address }) {
  const { run, busy } = useTx();
  const now = useNow();
  const doc = useLotDoc(t.lotId);
  const fee = feeOf(t.amount);
  const s = t.status;
  const signed = t.attestations.some((a) => a.signer.toLowerCase() === me.toLowerCase());
  const beforeConfirmDeadline = now <= t.confirmDeadline;

  const canFund = s === "Created" && now <= t.fundingDeadline;
  const canAttest = s === "Funded" && !signed && now <= t.attestDeadline;
  const canConfirm = s === "Shipped" && !t.receiptConfirmed && beforeConfirmDeadline;
  const canRelease = s === "Shipped" && (t.receiptConfirmed || !beforeConfirmDeadline);
  const canDispute = s === "Funded" || s === "Attested" || (s === "Shipped" && !t.receiptConfirmed && beforeConfirmDeadline);
  const canRefund = s === "Funded" && now > t.attestDeadline;

  async function fund() {
    // Mendanai butuh izin (approve) token dulu, lalu setor ke escrow.
    const allowance = await publicClient.readContract({ address: TOKEN_ADDRESS!, abi: tokenAbi, functionName: "allowance", args: [me, ESCROW_ADDRESS!] });
    const calls: Call[] = [];
    if (allowance < t.amount) calls.push({ contract: "token", functionName: "approve", args: [ESCROW_ADDRESS, t.amount] });
    calls.push({ contract: "escrow", functionName: "fundTrade", args: [t.id] });
    await run(`Danai escrow trade #${t.id}`, calls);
  }

  return (
    <Card title={`Trade #${t.id} · ${t.lotId}`} action={<StatusBadge status={s} />}>
      <p className="-mt-2 mb-5 text-sm text-muted">
        {lotSummary(doc.data?.data) ?? "Data lot ada di dokumen lot"} ·{" "}
        <Link href={`/lot/${t.lotId}`} className="text-link underline">
          lihat detail lot
        </Link>
        {lot?.activeTradeId !== t.id && <> · trade lama</>}
      </p>
      <StatusStepper status={s} />

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-line p-4 text-sm">
          <h3 className="mb-3 font-serif font-bold">Rincian pembayaran</h3>
          <Row a="Harga (tidak bisa diubah)" b={formatAmount(t.amount)} />
          {s === "Refunded" ? (
            <Row a="Dikembalikan ke pembeli (tanpa fee)" b={formatAmount(t.amount)} bold />
          ) : (
            <>
              <Row a="Fee platform 0,5% (dipotong saat cair)" b={formatAmount(fee)} />
              <Row a="Diterima koperasi" b={formatAmount(t.amount - fee)} bold />
            </>
          )}
          {s === "Created" && <Row a="Batas mendanai" b={formatTime(t.fundingDeadline)} />}
          {t.attestDeadline > 0 && <Row a="Tenggat atestasi" b={formatTime(t.attestDeadline)} />}
          {t.confirmDeadline > 0 && <Row a="Batas konfirmasi" b={formatTime(t.confirmDeadline)} />}
        </div>

        <div className="space-y-2 rounded-lg border border-line p-4 text-sm">
          <h3 className="mb-1 font-serif font-bold">Aksi</h3>
          {canConfirm && (
            <p className="font-semibold text-[#8a5a20]">Jika tidak dikonfirmasi, dana bisa dicairkan siapa saja dalam {formatCountdown(t.confirmDeadline - now)}</p>
          )}
          {s === "Funded" && !canRefund && <p className="text-muted">Sisa waktu atestasi: {formatCountdown(t.attestDeadline - now)}</p>}
          {s === "Disputed" && <p className="text-cherry">Sengketa sedang diproses. Menunggu keputusan arbiter.</p>}
          {(s === "Released" || s === "Refunded") && <p className="text-muted">Trade selesai. Tidak ada aksi lagi.</p>}
          {s === "Created" && !canFund && <p className="text-muted">Batas waktu mendanai sudah lewat.</p>}

          {s === "Created" && (
            <Button className="w-full" disabled={!canFund || busy} onClick={fund}>
              Danai escrow ({formatAmount(t.amount)})
            </Button>
          )}
          {s === "Funded" && !canRefund && (
            <Button
              className="w-full"
              variant="outline"
              disabled={!canAttest || busy}
              onClick={async () =>
                run(`Setujui mutu ${t.lotId}`, [
                  { contract: "escrow", functionName: "attest", args: [t.lotId, await agreementHash(t.lotId, "pembeli", lot?.metadataHash ?? "0x")] },
                ])
              }
            >
              {signed ? "Mutu sudah Anda setujui" : "Setujui mutu (atestasi pembeli)"}
            </Button>
          )}
          {canRefund && (
            <Button className="w-full" disabled={busy} onClick={() => run(`Refund trade #${t.id}`, [{ contract: "escrow", functionName: "refund", args: [t.id] }])}>
              Tenggat lewat: ambil kembali dana (refund)
            </Button>
          )}
          {s === "Shipped" && (
            <Button
              className="w-full"
              disabled={!(canConfirm || canRelease) || busy}
              onClick={() =>
                canRelease
                  ? run(`Cairkan dana trade #${t.id}`, [{ contract: "escrow", functionName: "release", args: [t.id] }])
                  : run(`Konfirmasi penerimaan trade #${t.id}`, [{ contract: "escrow", functionName: "confirmReceipt", args: [t.id] }])
              }
            >
              {canRelease ? "Cairkan dana ke koperasi" : "Konfirmasi penerimaan"}
            </Button>
          )}
          {canDispute && (
            <Button
              className="w-full"
              variant="danger"
              disabled={busy}
              onClick={() => run(`Buka sengketa trade #${t.id}`, [{ contract: "escrow", functionName: "openDispute", args: [t.id] }])}
            >
              Buka sengketa
            </Button>
          )}
          {s === "Created" && canFund && <p className="text-xs text-muted">Mendanai butuh 2 persetujuan di MetaMask: izin token (approve), lalu setor ke escrow.</p>}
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
