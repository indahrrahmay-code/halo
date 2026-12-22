import { Suspense } from "react";
import { LotDetail } from "@/components/lot-detail";

// ID lot dibaca dari URL. Karena ID tidak diketahui saat build, bagian ini
// dibungkus <Suspense> (aturan Next.js 16 dengan Cache Components).
export default function LotPage({ params }: PageProps<"/lot/[id]">) {
  return (
    <Suspense fallback={<p className="text-muted">Memuat data lot…</p>}>
      {params.then(({ id }) => (
        <LotDetail id={decodeURIComponent(id)} />
      ))}
    </Suspense>
  );
}
