"use client";

import Link from "next/link";
import { useSnapshot } from "@/lib/hooks";
import { ConfigGate } from "./gates";
import { ErrorBox, Loading, StatusBadge } from "./ui";

/** Daftar semua lot yang terdaftar di kontrak. limit = tampilkan sebagian saja. */
export function LotList({ limit, compact }: { limit?: number; compact?: boolean }) {
  return (
    <ConfigGate>
      <LotListInner limit={limit} compact={compact} />
    </ConfigGate>
  );
}

function LotListInner({ limit, compact }: { limit?: number; compact?: boolean }) {
  const { data, isLoading, error } = useSnapshot();
  if (isLoading) return <Loading />;
  if (error) return <ErrorBox error={error} />;
  const lots = (data?.lots ?? []).slice().reverse().slice(0, limit);
  if (lots.length === 0) return <p className="text-sm text-muted">Belum ada lot terdaftar.</p>;

  if (compact) {
    return (
      <p className="text-xs text-muted">
        Contoh ID:{" "}
        {lots.map((l, i) => (
          <span key={l.id}>
            {i > 0 && ", "}
            <Link href={`/verifikasi/${l.id}`} className="text-link underline">
              {l.id}
            </Link>
          </span>
        ))}
      </p>
    );
  }
  return (
    <ul className="divide-y divide-line rounded-xl border border-line">
      {lots.map((l) => (
        <li key={l.id}>
          <Link href={`/verifikasi/${l.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-panel">
            <span className="font-semibold">{l.id}</span>
            <StatusBadge status={l.trade?.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
