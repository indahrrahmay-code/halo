"use client";

// Halaman lot (detail lengkap) dan halaman verifikasi publik (ringkas, untuk HP).
// Keduanya membaca data langsung dari kontrak, tanpa wallet.

import Link from "next/link";
import { ExplorerLink, ErrorBox, Hash, Loading, StatusBadge, StatusStepper } from "@/components/ui";
import { formatAmount, formatTime, SIGNER_LABEL, STATUS_TEXT } from "@/lib/format";
import { useEvents, useSnapshot } from "@/lib/hooks";
import { SIGNERS, type Lot } from "@/lib/types";
import { ConfigGate } from "./gates";
import { DocCheck, lotSummary, useLotDoc } from "./doc-check";
import { LotQr } from "./lot-qr";

function NotFound({ id }: { id: string }) {
  return (
    <div className="mx-auto max-w-lg rounded-xl border border-line p-6 text-center">
      <h1 className="font-serif text-xl font-bold">Lot tidak ditemukan</h1>
      <p className="mt-2 text-sm text-muted">
        Tidak ada lot dengan ID <b>{id}</b> di kontrak. Periksa kembali ID pada label karung.
      </p>
      <Link href="/verifikasi" className="mt-4 inline-block text-sm text-link underline">
        Cari lot lain
      </Link>
    </div>
  );
}

function useLot(id: string): { lot?: Lot; loading: boolean; error: unknown } {
  const snap = useSnapshot();
  const lot = snap.data?.lots.find((l) => l.id.toLowerCase() === id.toLowerCase());
  return { lot, loading: snap.isLoading, error: snap.error };
}

function History({ lotKey, compact }: { lotKey: string; compact?: boolean }) {
  const events = useEvents();
  if (events.isLoading) return <Loading text="Membaca riwayat transaksi…" />;
  if (events.error) return <ErrorBox error={events.error} />;
  const rows = (events.data ?? []).filter((e) => e.lotKey === lotKey);
  if (rows.length === 0) return <p className="text-sm text-muted">Belum ada riwayat.</p>;

  if (compact) {
    return (
      <ol className="relative space-y-4 border-l-2 border-line pl-5">
        {rows.map((e, i) => (
          <li key={`${e.txHash}-${e.logIndex}`} className="relative">
            <span className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full ${i === 0 ? "bg-caramel" : "bg-leaf"}`} />
            <div className="text-sm font-semibold">{e.label}</div>
            <div className="text-xs text-muted">
              {formatTime(e.at)} · oleh {e.by} · <ExplorerLink type="tx" value={e.txHash} />
            </div>
          </li>
        ))}
      </ol>
    );
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full text-left text-sm">
        <thead className="bg-panel text-xs text-muted">
          <tr>
            <th className="px-4 py-2 font-semibold">Waktu</th>
            <th className="px-4 py-2 font-semibold">Peristiwa</th>
            <th className="px-4 py-2 font-semibold">Oleh</th>
            <th className="px-4 py-2 font-semibold">Transaksi</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => (
            <tr key={`${e.txHash}-${e.logIndex}`} className="border-t border-line">
              <td className="whitespace-nowrap px-4 py-2">{formatTime(e.at)}</td>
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
  );
}

export function LotDetail({ id }: { id: string }) {
  return (
    <ConfigGate>
      <LotDetailInner id={id} />
    </ConfigGate>
  );
}

function LotDetailInner({ id }: { id: string }) {
  const { lot, loading, error } = useLot(id);
  const doc = useLotDoc(id);
  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} />;
  if (!lot) return <NotFound id={id} />;
  const trade = lot.trade;
  const summary = lotSummary(doc.data?.data);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">Lot {lot.id}</h1>
          <StatusBadge status={trade?.status} />
        </div>
        <p className="mt-1 text-sm text-muted">
          {summary && <>{summary} · </>}didaftarkan {formatTime(lot.registeredAt)} oleh <ExplorerLink type="address" value={lot.owner} /> ·{" "}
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

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr_auto]">
        <section className="rounded-xl bg-panel p-5">
          <h2 className="font-serif text-lg font-bold">Atestasi mutu: {trade?.attestationCount ?? 0} dari 3</h2>
          <p className="mb-3 text-xs text-muted">Perlu 2 dari 3 tanda tangan. Atestasi tidak dapat dihapus.</p>
          {!trade ? (
            <p className="text-sm text-muted">Belum ada trade untuk lot ini.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {SIGNERS.map((s) => {
                const a = trade.attestations.find((x) => x.seat === s);
                return (
                  <li key={s} className="flex items-start gap-3">
                    <span className={`mt-1 h-3 w-3 shrink-0 rounded-full ${a ? "bg-leaf" : "bg-line"}`} />
                    <span className="w-20 shrink-0 font-semibold">{SIGNER_LABEL[s]}</span>
                    {a ? (
                      <span>
                        <span className="font-semibold text-leaf">Sudah</span> · {formatTime(a.at)}
                        <br />
                        <span className="text-xs text-muted">
                          oleh <ExplorerLink type="address" value={a.signer} /> · hash skor <Hash value={a.scoreHash} />
                        </span>
                      </span>
                    ) : (
                      <span className="text-muted">Belum</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-xl bg-panel p-5 text-sm">
          <h2 className="mb-3 font-serif text-lg font-bold">Escrow & dokumen</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
            <dt className="text-muted">Status</dt>
            <dd>{trade ? STATUS_TEXT[trade.status] : "Lot terdaftar, belum ada trade."}</dd>
            {trade && (
              <>
                <dt className="text-muted">Trade</dt>
                <dd>
                  #{trade.id.toString()} · <span className="font-semibold">{formatAmount(trade.amount)}</span>
                </dd>
                <dt className="text-muted">Pembeli</dt>
                <dd>
                  <ExplorerLink type="address" value={trade.buyer} />
                </dd>
                {trade.attestDeadline > 0 && (
                  <>
                    <dt className="text-muted">Tenggat atestasi</dt>
                    <dd>{formatTime(trade.attestDeadline)}</dd>
                  </>
                )}
                {trade.confirmDeadline > 0 && (
                  <>
                    <dt className="text-muted">Batas konfirmasi</dt>
                    <dd>{formatTime(trade.confirmDeadline)}</dd>
                  </>
                )}
              </>
            )}
            <dt className="text-muted">Hash dokumen lot</dt>
            <dd>
              <Hash value={lot.metadataHash} />
              <DocCheck lotId={lot.id} onchainHash={lot.metadataHash} />
            </dd>
            <dt className="text-muted">Hash dokumen kirim</dt>
            <dd>{trade && /[1-9a-f]/.test(trade.shipmentHash.slice(2)) ? <Hash value={trade.shipmentHash} /> : <span className="text-muted">Belum dicatat</span>}</dd>
          </dl>
        </section>

        <section className="rounded-xl border border-line p-5">
          <h2 className="mb-3 text-center font-serif text-lg font-bold">QR label karung</h2>
          <LotQr lotId={lot.id} />
        </section>
      </div>

      <section>
        <h2 className="mb-3 font-serif text-lg font-bold">Riwayat transaksi</h2>
        <History lotKey={lot.key} />
      </section>
    </div>
  );
}

export function PublicVerification({ id }: { id: string }) {
  return (
    <ConfigGate>
      <PublicVerificationInner id={id} />
    </ConfigGate>
  );
}

function PublicVerificationInner({ id }: { id: string }) {
  const { lot, loading, error } = useLot(id);
  const doc = useLotDoc(id);
  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} />;
  if (!lot) return <NotFound id={id} />;
  const trade = lot.trade;
  const summary = lotSummary(doc.data?.data);
  const shipped = !!trade && /[1-9a-f]/.test(trade.shipmentHash.slice(2));

  return (
    <div className="mx-auto max-w-md space-y-5">
      <span className="inline-block rounded-full bg-panel px-3 py-1 text-xs font-semibold text-roast">Verifikasi publik · tanpa wallet</span>
      <div>
        <h1 className="font-serif text-2xl font-bold">Lot {lot.id}</h1>
        {summary && <p className="text-sm text-muted">{summary}</p>}
      </div>
      <div className="rounded-xl border border-line p-4">
        <StatusBadge status={trade?.status} />
        <p className="mt-2 text-sm">{trade ? STATUS_TEXT[trade.status] : "Lot terdaftar, belum ada trade."}</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-panel p-4">
          <div className="text-xs text-muted">Atestasi mutu</div>
          <div className={`text-xl font-bold ${(trade?.attestationCount ?? 0) >= 2 ? "text-leaf" : ""}`}>{trade?.attestationCount ?? 0} dari 3</div>
        </div>
        <div className="rounded-xl bg-panel p-4">
          <div className="text-xs text-muted">Dokumen kirim</div>
          <div className="text-xl font-bold">{shipped ? "Tercatat" : "Belum"}</div>
        </div>
      </div>
      <section>
        <h2 className="mb-3 font-semibold">Riwayat</h2>
        <History lotKey={lot.key} compact />
      </section>
      <div className="space-y-1 text-xs text-muted">
        <p>
          Hash dokumen lot: <Hash value={lot.metadataHash} />. Dokumen asli tidak disimpan di blockchain.
        </p>
        <DocCheck lotId={lot.id} onchainHash={lot.metadataHash} />
      </div>
      <Link href={`/lot/${lot.id}`} className="block text-center text-sm text-link underline">
        Lihat detail lengkap
      </Link>
    </div>
  );
}
