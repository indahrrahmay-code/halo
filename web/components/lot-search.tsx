"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "./ui";

/** Kolom cek lot: membuka halaman verifikasi publik untuk ID yang diketik. */
export function LotSearch({ initial = "" }: { initial?: string }) {
  const router = useRouter();
  const [id, setId] = useState(initial);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const clean = id.trim().toUpperCase();
        if (clean) router.push(`/verifikasi/${encodeURIComponent(clean)}`);
      }}
      className="flex flex-col gap-2 sm:flex-row"
    >
      <label htmlFor="lot-id" className="sr-only">
        ID lot
      </label>
      <input
        id="lot-id"
        value={id}
        onChange={(e) => setId(e.target.value)}
        placeholder="Masukkan ID lot, mis. NB-2026-001"
        className="flex-1 rounded-md border border-muted bg-white px-3 py-2 text-sm"
      />
      <Button type="submit">Cek lot</Button>
    </form>
  );
}
