"use client";

// Menghitung hash SHA-256 sebuah file langsung di browser.
// File-nya TIDAK diunggah ke mana pun; hanya hash 32 byte yang nanti dicatat di kontrak.
// SHA-256 dipilih karena bisa dicek ulang siapa saja dengan perintah `sha256sum` biasa,
// dan hasilnya pas untuk tipe bytes32 di Solidity.

import { useId, useState } from "react";

export async function sha256Hex(data: ArrayBuffer | string): Promise<`0x${string}`> {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  return `0x${hex}`;
}

export function FileHashInput({ label, onHash }: { label: string; onHash: (hash: `0x${string}` | null) => void }) {
  const id = useId();
  const [name, setName] = useState<string | null>(null);
  const [hash, setHash] = useState<string | null>(null);

  async function handle(file?: File) {
    if (!file) return;
    setName(file.name);
    const h = await sha256Hex(await file.arrayBuffer());
    setHash(h);
    onHash(h);
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-roast">
        {label}
      </label>
      <div className="flex items-center gap-3">
        <label htmlFor={id} className="cursor-pointer rounded-md border border-leaf px-3 py-1.5 text-sm font-semibold text-leaf hover:bg-leaf/5">
          Pilih file
        </label>
        <span className="truncate text-sm text-muted">{name ?? "Belum ada file"}</span>
        <input id={id} type="file" className="sr-only" onChange={(e) => handle(e.target.files?.[0])} />
      </div>
      {hash && (
        <p className="mt-2 break-all font-mono text-xs text-leaf">
          Hash SHA-256: {hash}
        </p>
      )}
      <p className="mt-1 text-xs text-muted">File tidak diunggah. Hanya hash-nya yang akan dicatat di blockchain.</p>
    </div>
  );
}
