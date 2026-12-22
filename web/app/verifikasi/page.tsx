import Link from "next/link";
import { LotSearch } from "@/components/lot-search";
import { StatusBadge } from "@/components/ui";
import { getTrade, LOTS } from "@/lib/mock";

export default function VerifikasiPage() {
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold sm:text-3xl">Verifikasi lot</h1>
        <p className="mt-1 text-muted">Siapa saja bisa mengecek status dan riwayat lot tanpa wallet.</p>
      </div>
      <LotSearch />
      <section>
        <h2 className="mb-2 text-sm font-semibold text-roast">Lot contoh (data simulasi)</h2>
        <ul className="divide-y divide-line rounded-xl border border-line">
          {LOTS.map((l) => (
            <li key={l.id}>
              <Link href={`/verifikasi/${l.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-panel">
                <span>
                  <span className="font-semibold">{l.id}</span> <span className="text-sm text-muted">· {l.origin}</span>
                </span>
                <StatusBadge status={getTrade(l.tradeId)?.status} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
