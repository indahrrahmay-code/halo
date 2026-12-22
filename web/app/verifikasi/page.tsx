import { LotList } from "@/components/lot-list";
import { LotSearch } from "@/components/lot-search";

export default function VerifikasiPage() {
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold sm:text-3xl">Verifikasi lot</h1>
        <p className="mt-1 text-muted">Siapa saja bisa mengecek status dan riwayat lot tanpa wallet.</p>
      </div>
      <LotSearch />
      <section>
        <h2 className="mb-2 text-sm font-semibold text-roast">Semua lot di kontrak (data simulasi)</h2>
        <LotList />
      </section>
    </div>
  );
}
