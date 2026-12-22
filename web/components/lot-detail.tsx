// Isi halaman lot (detail lengkap) dan halaman verifikasi publik (ringkas, untuk HP).
// Keduanya membaca data yang sama. Di Fase 1 dari lib/mock.ts, di Fase 3 dari kontrak.

import Link from "next/link";
import { ExplorerLink, Hash, StatusBadge, StatusStepper } from "@/components/ui";
import { formatAmount, SIGNER_LABEL, STATUS_TEXT } from "@/lib/format";
import { getAttestations, getEvents, getLot, getTrade } from "@/lib/mock";
import type { Signer } from "@/lib/types";

function NotFound({ id }: { id: string }) {
  return (
    <div className="mx-auto max-w-lg rounded-xl border border-line p-6 text-center">
      <h1 className="font-serif text-xl font-bold">Lot tidak ditemukan</h1>
      <p className="mt-2 text-sm text-muted">
        Tidak ada lot dengan ID <b>{id}</b>. Periksa kembali ID pada label karung.
      </p>
      <Link href="/verifikasi" className="mt-4 inline-block text-sm text-link underline">
        Cari lot lain
      </Link>
    </div>
  );
}

const SIGNERS: Signer[] = ["koperasi", "qgrader", "pembeli"];

export function LotDetail({ id }: { id: string }) {
  const lot = getLot(id);
  if (!lot) return <NotFound id={id} />;
  const trade = getTrade(lot.tradeId);
  const atts = getAttestations(lot.id);
  const events = getEvents(lot.id);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">
            Lot {lot.id} · {lot.variety} {lot.origin}
          </h1>
          <StatusBadge status={trade?.status} />
        </div>
        <p className="mt-1 text-sm text-muted">
          {lot.cooperative} · {lot.weightKg.toLocaleString("id-ID")} kg · didaftarkan {lot.registeredAt} ·{" "}
          <Link href={`/verifikasi/${lot.id}`} className="text-link underline">
            halaman verifikasi publik
          </Link>
        </p>
      </div>

      {trade && (
        <section className="rounded-xl border border-line p-5">
          <StatusStepper status={trade.status} />
        </section>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-xl bg-panel p-5">
          <h2 className="font-serif text-lg font-bold">Atestasi mutu: {atts.length} dari 3</h2>
          <p className="mb-3 text-xs text-muted">Perlu 2 dari 3 tanda tangan. Atestasi tidak dapat dihapus.</p>
          <ul className="space-y-3 text-sm">
            {SIGNERS.map((s) => {
              const a = atts.find((x) => x.signer === s);
              return (
                <li key={s} className="flex flex-wrap items-start gap-x-3 gap-y-1">
                  <span className={`mt-1 h-3 w-3 shrink-0 rounded-full ${a ? "bg-leaf" : "bg-line"}`} />
                  <span className="w-20 font-semibold">{SIGNER_LABEL[s]}</span>
                  {a ? (
                    <span className="flex-1">
                      <span className="font-semibold text-leaf">Sudah</span> · {a.at}
                      <br />
                      <span className="text-xs text-muted">
                        oleh <ExplorerLink type="address" value={a.address} /> · hash skor <Hash value={a.scoreHash} />
                      </span>
                    </span>
                  ) : (
                    <span className="text-muted">Belum</span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-xl bg-panel p-5 text-sm">
          <h2 className="mb-3 font-serif text-lg font-bold">Escrow & dokumen</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
            <dt className="text-muted">Status</dt>
            <dd>{trade ? STATUS_TEXT[trade.status] : "Lot terdaftar, belum ada trade."}</dd>
            {trade && (
              <>
                <dt className="text-muted">Nilai trade</dt>
                <dd className="font-semibold">{formatAmount(trade.amount)}</dd>
                <dt className="text-muted">Penjual</dt>
                <dd>
                  <ExplorerLink type="address" value={trade.seller} />
                </dd>
                <dt className="text-muted">Pembeli</dt>
                <dd>
                  <ExplorerLink type="address" value={trade.buyer} />
                </dd>
              </>
            )}
            <dt className="text-muted">Hash dokumen lot</dt>
            <dd>
              <Hash value={lot.metadataHash} />
            </dd>
            <dt className="text-muted">Hash dokumen kirim</dt>
            <dd>{trade?.shipmentHash ? <Hash value={trade.shipmentHash} /> : <span className="text-muted">Belum dicatat</span>}</dd>
          </dl>
        </section>
      </div>

      <section>
        <h2 className="mb-3 font-serif text-lg font-bold">Riwayat transaksi</h2>
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-panel text-xs text-muted">
              <tr>
                <th className="px-4 py-2 font-semibold">Waktu (WIB)</th>
                <th className="px-4 py-2 font-semibold">Peristiwa</th>
                <th className="px-4 py-2 font-semibold">Oleh</th>
                <th className="px-4 py-2 font-semibold">Transaksi</th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.txHash} className="border-t border-line">
                  <td className="whitespace-nowrap px-4 py-2">{e.at}</td>
                  <td className="px-4 py-2">{e.label}</td>
                  <td className="px-4 py-2">{e.by}</td>
                  <td className="px-4 py-2">
                    <ExplorerLink type="tx" value={e.txHash} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted">Tautan Sepolia Etherscan aktif setelah website terhubung ke kontrak (Fase 3).</p>
      </section>
    </div>
  );
}

export function PublicVerification({ id }: { id: string }) {
  const lot = getLot(id);
  if (!lot) return <NotFound id={id} />;
  const trade = getTrade(lot.tradeId);
  const atts = getAttestations(lot.id);
  const events = getEvents(lot.id);

  return (
    <div className="mx-auto max-w-md space-y-5">
      <span className="inline-block rounded-full bg-panel px-3 py-1 text-xs font-semibold text-roast">Verifikasi publik · tanpa wallet</span>
      <div>
        <h1 className="font-serif text-2xl font-bold">Lot {lot.id}</h1>
        <p className="text-sm text-muted">
          {lot.variety} {lot.origin} · {lot.weightKg.toLocaleString("id-ID")} kg · {lot.cooperative}
        </p>
      </div>
      <div className="rounded-xl border border-line p-4">
        <StatusBadge status={trade?.status} />
        <p className="mt-2 text-sm">{trade ? STATUS_TEXT[trade.status] : "Lot terdaftar, belum ada trade."}</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-panel p-4">
          <div className="text-xs text-muted">Atestasi mutu</div>
          <div className={`text-xl font-bold ${atts.length >= 2 ? "text-leaf" : ""}`}>{atts.length} dari 3</div>
        </div>
        <div className="rounded-xl bg-panel p-4">
          <div className="text-xs text-muted">Dokumen kirim</div>
          <div className="text-xl font-bold">{trade?.shipmentHash ? "Tercatat" : "Belum"}</div>
        </div>
      </div>
      <section>
        <h2 className="mb-3 font-semibold">Riwayat</h2>
        <ol className="relative space-y-4 border-l-2 border-line pl-5">
          {events.map((e, i) => (
            <li key={e.txHash} className="relative">
              <span className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full ${i === 0 ? "bg-caramel" : "bg-leaf"}`} />
              <div className="text-sm font-semibold">{e.label}</div>
              <div className="text-xs text-muted">
                {e.at} WIB · oleh {e.by} · <ExplorerLink type="tx" value={e.txHash} />
              </div>
            </li>
          ))}
        </ol>
      </section>
      <p className="text-xs text-muted">
        Hash dokumen lot: <Hash value={lot.metadataHash} />. Dokumen asli tidak disimpan di blockchain.
      </p>
    </div>
  );
}
