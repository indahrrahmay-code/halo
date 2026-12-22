import { Suspense } from "react";
import { PublicVerification } from "@/components/lot-detail";

// Halaman yang dibuka dari QR di label karung. Tidak butuh wallet.
export default function VerifikasiLotPage({ params }: PageProps<"/verifikasi/[id]">) {
  return (
    <Suspense fallback={<p className="text-muted">Memuat data lot…</p>}>
      {params.then(({ id }) => (
        <PublicVerification id={decodeURIComponent(id)} />
      ))}
    </Suspense>
  );
}
