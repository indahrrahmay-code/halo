"use client";

import Link from "next/link";
import { useState } from "react";
import { isAddress, type Address, type Hex } from "viem";
import { lotSummary, useLotDoc } from "@/components/doc-check";
import { FileHashInput } from "@/components/file-hash";
import { RoleGate } from "@/components/gates";
import { useTx } from "@/components/tx";
import { Button, Card, ErrorBox, Loading, PageTitle, Stat, StatusBadge } from "@/components/ui";
import { useWallet } from "@/components/wallet";
import { agreementHash } from "@/lib/attest";
import { formatAmount, formatCountdown, parseAmountInput } from "@/lib/format";
import { useBalances, useNow, useSnapshot } from "@/lib/hooks";
import type { Lot } from "@/lib/types";

export default function KoperasiPage() {
  return (
    <>
      <PageTitle title="Dashboard Koperasi" subtitle="Daftarkan lot, buat trade, catat dokumen, dan pantau dana escrow." />
      <RoleGate role="koperasi">
        <KoperasiDashboard />
      </RoleGate>
    </>
  );
}

const IN_ESCROW = ["Funded", "Attested", "Shipped", "Disputed"];

function KoperasiDashboard() {
  const { address } = useWallet();
  const snap = useSnapshot();
  const balances = useBalances(address);
  const { run, busy } = useTx();

  if (snap.isLoading) return <Loading />;
  if (snap.error) return <ErrorBox error={snap.error} />;

  const me = address!.toLowerCase();
  const lots = (snap.data?.lots ?? []).filter((l) => l.owner.toLowerCase() === me);
  const inEscrow = lots.reduce((sum, l) => (l.trade && IN_ESCROW.includes(l.trade.status) ? sum + l.trade.amount : sum), 0n);
  const tradable = lots.filter((l) => !l.trade || l.trade.status === "Refunded");

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Lot terdaftar" value={String(lots.length)} />
        <Stat label="Dana ditahan di escrow" value={formatAmount(inEscrow)} />
        <Stat label="Saldo siap ditarik" value={balances.data ? formatAmount(balances.data.withdrawable) : "…"} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card
          title="Lot saya"
          action={
            <Button
              variant="outline"
              className="text-xs"
              disabled={busy || !balances.data?.withdrawable}
              onClick={() => run("Tarik saldo", [{ contract: "escrow", functionName: "withdraw", args: [] }])}
            >
              Tarik saldo
            </Button>
          }
        >
          {lots.length === 0 ? (
            <p className="text-sm text-muted">Belum ada lot. Daftarkan lot pertama lewat formulir di samping.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs text-muted">
                    <th className="py-2 pr-3 font-semibold">ID lot</th>
                    <th className="py-2 pr-3 font-semibold">Status</th>
                    <th className="py-2 font-semibold">Langkah berikutnya</th>
                  </tr>
                </thead>
                <tbody>
                  {lots
                    .slice()
                    .reverse()
                    .map((lot) => (
                      <LotRow key={lot.id} lot={lot} me={address!} />
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <RegisterLotForm />
          <CreateTradeForm lots={tradable} />
        </div>
      </div>
    </div>
  );
}

function LotRow({ lot, me }: { lot: Lot; me: Address }) {
  const { run, busy } = useTx();
  const now = useNow();
  const doc = useLotDoc(lot.id);
  const [shipHash, setShipHash] = useState<Hex | null>(null);
  const [showShip, setShowShip] = useState(false);
  const t = lot.trade;
  const signed = !!t?.attestations.some((a) => a.signer.toLowerCase() === me.toLowerCase());

  let next: React.ReactNode = <span className="text-muted">Buat trade (formulir di samping)</span>;
  if (t) {
    switch (t.status) {
      case "Created":
        next = <span className="text-muted">Menunggu dana pembeli</span>;
        break;
      case "Funded":
        if (now > t.attestDeadline) {
          next = (
            <Button variant="outline" className="text-xs" disabled={busy} onClick={() => run(`Refund trade #${t.id}`, [{ contract: "escrow", functionName: "refund", args: [t.id] }])}>
              Tenggat lewat: picu refund
            </Button>
          );
        } else if (!signed) {
          next = (
            <Button
              className="text-xs"
              disabled={busy}
              onClick={async () =>
                run(`Tanda tangani mutu ${lot.id}`, [
                  { contract: "escrow", functionName: "attest", args: [lot.id, await agreementHash(lot.id, "koperasi", lot.metadataHash)] },
                ])
              }
            >
              Tanda tangani mutu
            </Button>
          );
        } else {
          next = (
            <span className="text-muted">
              Menunggu atestasi ({t.attestationCount}/3) · sisa {formatCountdown(t.attestDeadline - now)}
            </span>
          );
        }
        break;
      case "Attested":
        next = (
          <Button className="text-xs" onClick={() => setShowShip((s) => !s)}>
            Catat dokumen kirim
          </Button>
        );
        break;
      case "Shipped":
        next =
          t.receiptConfirmed || now > t.confirmDeadline ? (
            <Button className="text-xs" disabled={busy} onClick={() => run(`Cairkan dana trade #${t.id}`, [{ contract: "escrow", functionName: "release", args: [t.id] }])}>
              Cairkan dana
            </Button>
          ) : (
            <span className="text-muted">Menunggu konfirmasi pembeli · {formatCountdown(t.confirmDeadline - now)}</span>
          );
        break;
      case "Released":
        next = <span className="text-leaf">Selesai, dana masuk saldo</span>;
        break;
      case "Disputed":
        next = <span className="text-cherry">Sengketa, menunggu arbiter</span>;
        break;
      case "Refunded":
        next = <span className="text-muted">Dana dikembalikan. Boleh buat trade baru.</span>;
        break;
    }
  }

  return (
    <>
      <tr className="border-b border-line/70 align-top">
        <td className="py-3 pr-3">
          <Link href={`/lot/${lot.id}`} className="font-semibold text-link underline">
            {lot.id}
          </Link>
          <div className="text-xs text-muted">{lotSummary(doc.data?.data) ?? "—"}</div>
        </td>
        <td className="py-3 pr-3">
          <StatusBadge status={t?.status} />
          {t && <div className="mt-1 text-xs text-muted">{formatAmount(t.amount)}</div>}
        </td>
        <td className="py-3">{next}</td>
      </tr>
      {showShip && t && (
        <tr className="border-b border-line/70">
          <td colSpan={3} className="bg-panel p-4">
            <FileHashInput label={`Dokumen pengiriman untuk ${lot.id} (mis. bill of lading)`} onHash={setShipHash} />
            <Button
              className="mt-3"
              disabled={!shipHash || busy}
              onClick={async () => {
                if (await run(`Catat dokumen kirim ${lot.id}`, [{ contract: "escrow", functionName: "recordShipment", args: [t.id, shipHash] }])) setShowShip(false);
              }}
            >
              Catat hash dokumen kirim
            </Button>
          </td>
        </tr>
      )}
    </>
  );
}

function RegisterLotForm() {
  const { run, busy } = useTx();
  const [lotId, setLotId] = useState("");
  const [hash, setHash] = useState<Hex | null>(null);
  const [formKey, setFormKey] = useState(0);
  const cleanId = lotId.trim().toUpperCase();

  return (
    <Card title="Daftarkan lot baru">
      <form
        key={formKey}
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!hash) return;
          if (await run(`Daftarkan lot ${cleanId}`, [{ contract: "escrow", functionName: "registerLot", args: [cleanId, hash] }])) {
            setLotId("");
            setHash(null);
            setFormKey((k) => k + 1);
          }
        }}
      >
        <Field label="ID lot" placeholder="NB-2026-008" value={lotId} onChange={(e) => setLotId(e.target.value)} maxLength={64} required />
        <FileHashInput label="Dokumen lot (sertifikat asal, data lot, dll.)" onHash={setHash} />
        <Button type="submit" className="w-full" disabled={!hash || !cleanId || busy}>
          Daftarkan lot
        </Button>
        <p className="text-xs text-muted">
          Asal, varietas, dan berat tidak disimpan di blockchain; semuanya ada di dokumen yang hash-nya dicatat. Contoh dokumen:{" "}
          <a href="/dokumen-contoh/lot/NB-2026-001.json" className="text-link underline" target="_blank">
            NB-2026-001.json
          </a>
          . Supaya halaman lot bisa mencocokkan dokumen, simpan file dengan nama <code>&lt;ID lot&gt;.json</code> di{" "}
          <code>web/public/dokumen-contoh/lot/</code>.
        </p>
      </form>
    </Card>
  );
}

function CreateTradeForm({ lots }: { lots: Lot[] }) {
  const { run, busy } = useTx();
  const now = useNow();
  const [lotId, setLotId] = useState("");
  const [buyer, setBuyer] = useState("");
  const [price, setPrice] = useState("");
  const [hours, setHours] = useState("24");
  const selected = lotId || lots[0]?.id || "";
  const amount = parseAmountInput(price);
  const validBuyer = isAddress(buyer.trim());

  return (
    <Card title="Buat trade">
      {lots.length === 0 ? (
        <p className="text-sm text-muted">Tidak ada lot yang bisa ditawarkan. Lot yang sudah punya trade berjalan atau sudah terjual tidak muncul di sini.</p>
      ) : (
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!amount || !validBuyer) return;
            const deadline = BigInt(now + Math.round(Number(hours) * 3600));
            if (await run(`Buat trade ${selected}`, [{ contract: "escrow", functionName: "createTrade", args: [selected, buyer.trim(), amount, deadline] }])) {
              setBuyer("");
              setPrice("");
            }
          }}
        >
          <label className="block text-xs font-semibold text-roast">
            Lot
            <select
              value={selected}
              onChange={(e) => setLotId(e.target.value)}
              className="mt-1 block w-full rounded-md border border-muted bg-white px-3 py-2 text-sm font-normal text-espresso"
            >
              {lots.map((l) => (
                <option key={l.id}>{l.id}</option>
              ))}
            </select>
          </label>
          <Field label="Alamat wallet pembeli" placeholder="0x…" value={buyer} onChange={(e) => setBuyer(e.target.value)} />
          {buyer && !validBuyer && <p className="text-xs text-cherry">Alamat tidak valid.</p>}
          <Field label="Harga (mUSDC)" placeholder="10.000" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
          {price && !amount && <p className="text-xs text-cherry">Harga tidak valid.</p>}
          <Field label="Batas waktu pembeli mendanai (jam)" inputMode="numeric" value={hours} onChange={(e) => setHours(e.target.value.replace(/\D/g, ""))} />
          <p className="text-xs text-muted">
            Setelah dana masuk: 10 menit untuk atestasi. Setelah dokumen kirim dicatat: 5 menit untuk konfirmasi. Harga tidak bisa diubah setelah trade dibuat.
          </p>
          <Button type="submit" className="w-full" disabled={!amount || !validBuyer || !Number(hours) || busy}>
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
