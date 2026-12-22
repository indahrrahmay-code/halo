"use client";

// Mencocokkan dokumen contoh di public/dokumen-contoh/lot/<ID>.json dengan hash yang tercatat di kontrak.
// Ini menunjukkan cara kerja "hanya hash di blockchain": siapa saja bisa menghitung ulang
// hash dokumen dan membandingkannya. Jika satu huruf saja diubah, hash tidak cocok lagi.

import { useQuery } from "@tanstack/react-query";
import type { Hex } from "viem";
import { sha256Hex } from "./file-hash";

interface LotDoc {
  varietas?: string;
  asal?: string;
  beratKg?: number;
  koperasi?: string;
  proses?: string;
}

async function loadDoc(lotId: string) {
  const res = await fetch(`/dokumen-contoh/lot/${encodeURIComponent(lotId)}.json`);
  if (!res.ok) return null;
  const buf = await res.arrayBuffer();
  const hash = await sha256Hex(buf);
  let data: LotDoc = {};
  try {
    data = JSON.parse(new TextDecoder().decode(buf));
  } catch {
    /* bukan JSON: tetap bisa dicocokkan hash-nya */
  }
  return { hash, data, url: res.url };
}

export function useLotDoc(lotId: string) {
  return useQuery({ queryKey: ["lotDoc", lotId], queryFn: () => loadDoc(lotId), staleTime: Infinity });
}

/** Ringkasan isi dokumen (asal, varietas, berat) jika file contohnya ada. */
export function lotSummary(doc?: LotDoc | null): string | null {
  if (!doc || !doc.asal) return null;
  return [doc.varietas, doc.asal, doc.beratKg ? `${doc.beratKg.toLocaleString("id-ID")} kg` : null].filter(Boolean).join(" · ");
}

export function DocCheck({ lotId, onchainHash }: { lotId: string; onchainHash: Hex }) {
  const { data, isLoading } = useLotDoc(lotId);
  if (isLoading) return <p className="text-xs text-muted">Mencocokkan dokumen…</p>;
  if (!data) {
    return <p className="text-xs text-muted">Dokumen lot tidak dipublikasikan di website. Hanya hash-nya yang tercatat di blockchain.</p>;
  }
  const match = data.hash.toLowerCase() === onchainHash.toLowerCase();
  return (
    <p className={`text-xs font-semibold ${match ? "text-leaf" : "text-cherry"}`}>
      {match ? "✓ Dokumen contoh cocok dengan hash di blockchain." : "✗ Dokumen contoh TIDAK cocok dengan hash di blockchain."}{" "}
      <a href={data.url} target="_blank" rel="noreferrer" className="font-normal text-link underline">
        lihat dokumen
      </a>
    </p>
  );
}
