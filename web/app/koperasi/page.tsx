"use client";

import Link from "next/link";
import { useState } from "react";
import { FileHashInput } from "@/components/file-hash";
import { RoleGate } from "@/components/role-gate";
import { useMockTx } from "@/components/toast";
import { Button, Card, PageTitle, Stat, StatusBadge } from "@/components/ui";
import { formatAmount } from "@/lib/format";
import { getAttestations, getTrade, LOTS, MOCK_ADDRESSES, MOCK_WITHDRAWABLE } from "@/lib/mock";
import type { Lot, Trade } from "@/lib/types";

export default function KoperasiPage() {
  return (
    <>
      <PageTitle title="Dashboard Koperasi" subtitle="Daftarkan lot, catat dokumen, dan pantau dana escrow." />
      <RoleGate role="koperasi">
        <KoperasiDashboard />
      </RoleGate>
    </>
  );
}

function KoperasiDashboard() {
  const mockTx = useMockTx();
  const lots = LOTS.filter((l) => l.owner === MOCK_ADDRESSES.koperasi);
  const trades = lots.map((l) => getTrade(l.tradeId)).filter((t): t is Trade => !!t);
  const inEscrow = trades
    .filter((t) => ["Funded", "Attested", "Shipped", "Disputed"].includes(t.status))
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Lot terdaftar" value={String(lots.length)} />
        <Stat label="Dana ditahan di escrow" value={formatAmount(inEscrow)} />
        <Stat label="Saldo siap ditarik" value={formatAmount(MOCK_WITHDRAWABLE.koperasi)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card
          title="Lot saya"
          action={
            <Button variant="outline" onClick={() => mockTx("Tarik saldo (withdraw)")} className="text-xs">
              Tarik saldo
            </Button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs text-muted">
                  <th className="py-2 pr-3 font-semibold">ID lot</th>
                  <th className="py-2 pr-3 font-semibold">Asal & varietas</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 font-semibold">Langkah berikutnya</th>
                </tr>
              </thead>
              <tbody>
                {lots.map((lot) => (
                  <LotRow key={lot.id} lot={lot} trade={getTrade(lot.tradeId)} />
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="space-y-6">
          <RegisterLotForm />
          <CreateTradeForm lots={lots.filter((l) => !l.tradeId)} />
        </div>
      </div>
    </div>
  );
}

function LotRow({ lot, trade }: { lot: Lot; trade?: Trade }) {
  const mockTx = useMockTx();
  const [shipHash, setShipHash] = useState<string | null>(null);
  const [showShip, setShowShip] = useState(false);
  const signed = getAttestations(lot.id).map((a) => a.signer);

  let next: React.ReactNode = <span className="text-muted">—</span>;
  if (!trade) next = <span className="text-muted">Buat trade (form di samping)</span>;
  else if (trade.status === "Created") next = <span className="text-muted">Menunggu dana pembeli</span>;
  else if (trade.status === "Funded")
    next = signed.includes("koperasi") ? (
      <span className="text-muted">Menunggu atestasi ({signed.length}/3)</span>
    ) : (
      <button className="font-semibold text-leaf underline" onClick={() => mockTx(`Tanda tangani mutu ${lot.id}`)}>
        Tanda tangani mutu
      </button>
    );
  else if (trade.status === "Attested")
    next = (
      <button className="font-semibold text-leaf underline" onClick={() => setShowShip((s) => !s)}>
        Catat dokumen kirim
      </button>
    );
  else if (trade.status === "Shipped") next = <span className="text-muted">Menunggu konfirmasi pembeli</span>;
  else if (trade.status === "Released") next = <span className="text-leaf">Selesai, dana masuk saldo</span>;
  else if (trade.status === "Disputed") next = <span className="text-cherry">Sengketa, menunggu arbiter</span>;
  else if (trade.status === "Refunded") next = <span className="text-muted">Dana dikembalikan ke pembeli</span>;

  return (
    <>
      <tr className="border-b border-line/70 align-top">
        <td className="py-3 pr-3">
          <Link href={`/lot/${lot.id}`} className="font-semibold text-link underline">
            {lot.id}
          </Link>
        </td>
        <td className="py-3 pr-3">
          {lot.variety} {lot.origin}
          <div className="text-xs text-muted">{lot.weightKg.toLocaleString("id-ID")} kg</div>
        </td>
        <td className="py-3 pr-3">
          <StatusBadge status={trade?.status} />
        </td>
        <td className="py-3">{next}</td>
      </tr>
      {showShip && (
        <tr className="border-b border-line/70">
          <td colSpan={4} className="bg-panel p-4">
            <FileHashInput label={`Dokumen pengiriman untuk ${lot.id} (mis. bill of lading)`} onHash={setShipHash} />
            <Button className="mt-3" disabled={!shipHash} onClick={() => mockTx(`Catat dokumen kirim ${lot.id}`)}>
              Catat hash dokumen kirim
            </Button>
          </td>
        </tr>
      )}
    </>
  );
}

function RegisterLotForm() {
  const mockTx = useMockTx();
  const [hash, setHash] = useState<string | null>(null);
  return (
    <Card title="Daftarkan lot baru">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          mockTx("Daftarkan lot");
        }}
      >
        <Field label="ID lot" placeholder="NB-2026-008" />
        <Field label="Asal & varietas" placeholder="Arabika, Kerinci, Jambi" />
        <Field label="Berat (kg)" placeholder="1.000" inputMode="numeric" />
        <FileHashInput label="Dokumen lot (mis. sertifikat asal, PDF)" onHash={setHash} />
        <Button type="submit" className="w-full" disabled={!hash}>
          Daftarkan lot
        </Button>
        <p className="text-xs text-muted">
          Contoh file untuk dicoba ada di <code>/dokumen-contoh/</code>.
        </p>
      </form>
    </Card>
  );
}

function CreateTradeForm({ lots }: { lots: Lot[] }) {
  const mockTx = useMockTx();
  return (
    <Card title="Buat trade">
      {lots.length === 0 ? (
        <p className="text-sm text-muted">Semua lot sudah punya trade.</p>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            mockTx("Buat trade");
          }}
        >
          <label className="block text-xs font-semibold text-roast">
            Lot
            <select className="mt-1 block w-full rounded-md border border-muted bg-white px-3 py-2 text-sm font-normal text-espresso">
              {lots.map((l) => (
                <option key={l.id}>{l.id}</option>
              ))}
            </select>
          </label>
          <Field label="Alamat wallet pembeli" placeholder="0x…" />
          <Field label="Harga (mUSDC)" placeholder="10.000" inputMode="numeric" />
          <p className="text-xs text-muted">
            Tenggat memakai aturan demo: 10 menit untuk atestasi setelah dana masuk, 5 menit untuk konfirmasi setelah dokumen kirim.
            Harga dan tenggat terkunci setelah pembeli mendanai.
          </p>
          <Button type="submit" className="w-full">
            Buat trade
          </Button>
        </form>
      )}
    </Card>
  );
}

function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block text-xs font-semibold text-roast">
      {label}
      <input {...props} className="mt-1 block w-full rounded-md border border-muted px-3 py-2 text-sm font-normal text-espresso" />
    </label>
  );
}
