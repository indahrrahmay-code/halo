"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Hex } from "viem";
import { sha256Hex } from "@/components/file-hash";
import { RoleGate } from "@/components/gates";
import { useTx } from "@/components/tx";
import { Button, Card, ErrorBox, Loading, Notice, PageTitle, SignerDots, StatusBadge } from "@/components/ui";
import { useWallet } from "@/components/wallet";
import { formatCountdown, formatTime } from "@/lib/format";
import { useNow, useSnapshot } from "@/lib/hooks";

export default function QGraderPage() {
  return (
    <>
      <PageTitle title="Dashboard Q-grader" subtitle="Antrean lot yang menunggu atestasi mutu." />
      <RoleGate role="qgrader">
        <QGraderDashboard />
      </RoleGate>
    </>
  );
}

function QGraderDashboard() {
  const { address } = useWallet();
  const snap = useSnapshot();
  const now = useNow();
  const [selected, setSelected] = useState<string | undefined>();

  if (snap.isLoading) return <Loading />;
  if (snap.error) return <ErrorBox error={snap.error} />;
  const me = address!.toLowerCase();
  const lots = snap.data?.lots ?? [];

  // Antrean: trade sudah didanai, tenggat belum lewat, kursi Q-grader masih kosong,
  // dan wallet ini bukan penjual/pembeli trade tersebut.
  const queue = lots.filter((l) => {
    const t = l.trade;
    return (
      t?.status === "Funded" &&
      now <= t.attestDeadline &&
      !t.attestations.some((a) => a.seat === "qgrader") &&
      t.seller.toLowerCase() !== me &&
      t.buyer.toLowerCase() !== me
    );
  });
  const done = (snap.data?.trades ?? []).filter((t) => t.attestations.some((a) => a.seat === "qgrader" && a.signer.toLowerCase() === me));
  const current = queue.find((l) => l.id === selected) ?? queue[0];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-6">
        <Card title="Menunggu tanda tangan Anda">
          {queue.length === 0 && <p className="text-sm text-muted">Tidak ada lot dalam antrean.</p>}
          <ul className="space-y-3">
            {queue.map((l) => {
              const t = l.trade!;
              const active = l.id === current?.id;
              return (
                <li key={l.id}>
                  <button
                    onClick={() => setSelected(l.id)}
                    className={`w-full rounded-lg border p-4 text-left ${active ? "border-2 border-leaf" : "border-line hover:border-muted"}`}
                  >
                    <div className="font-semibold">{l.id}</div>
                    <div className="mt-1 text-xs text-muted">
                      Tenggat atestasi {formatTime(t.attestDeadline)} · sisa {formatCountdown(t.attestDeadline - now)}
                    </div>
                    <div className="mt-3">
                      <SignerDots signed={t.attestations.map((a) => a.seat)} />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card title="Sudah Anda tanda tangani">
          {done.length === 0 && <p className="text-sm text-muted">Belum ada.</p>}
          <ul className="divide-y divide-line text-sm">
            {done.map((t) => (
              <li key={t.id.toString()} className="flex items-center justify-between gap-3 py-2">
                <Link href={`/lot/${t.lotId}`} className="text-link underline">
                  {t.lotId} · trade #{t.id.toString()}
                </Link>
                <StatusBadge status={t.status} />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {current ? <ScoreForm key={current.id} lotId={current.id} /> : null}
    </div>
  );
}

function ScoreForm({ lotId }: { lotId: string }) {
  const { run, busy } = useTx();
  const [form, setForm] = useState({ cupping: "84,50", moisture: "11,8", defects: "3", notes: "Fruity, clean cup" });
  const [hash, setHash] = useState<Hex | "">("");

  // Hash dihitung dari isi formulir. Skor lengkap tidak disimpan di blockchain, hanya hash-nya.
  // Simpan salinan isian ini sendiri jika ingin membuktikan skor di kemudian hari.
  useEffect(() => {
    let cancelled = false;
    sha256Hex(JSON.stringify({ lotId, ...form })).then((h) => {
      if (!cancelled) setHash(h);
    });
    return () => {
      cancelled = true;
    };
  }, [lotId, form]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <Card title={`Skor mutu ${lotId}`}>
      <Notice>Skor dan penilai di prototype ini adalah simulasi.</Notice>
      <form
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (hash) run(`Tanda tangani skor ${lotId}`, [{ contract: "escrow", functionName: "attest", args: [lotId, hash] }]);
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <Input label="Skor cupping (SCA)" value={form.cupping} onChange={set("cupping")} />
          <Input label="Kadar air (%)" value={form.moisture} onChange={set("moisture")} />
          <Input label="Cacat per 350 g" value={form.defects} onChange={set("defects")} />
          <Input label="Catatan rasa" value={form.notes} onChange={set("notes")} />
        </div>
        <div className="rounded-lg border border-line p-3">
          <div className="text-xs font-semibold text-roast">Hash skor yang akan dicatat on-chain</div>
          <div className="mt-1 break-all font-mono text-xs text-leaf">{hash || "menghitung…"}</div>
        </div>
        <p className="text-xs font-semibold text-cherry">Setelah ditandatangani, atestasi tidak dapat dihapus.</p>
        <Button type="submit" className="w-full" disabled={!hash || busy}>
          Tanda tangani skor
        </Button>
      </form>
    </Card>
  );
}

function Input({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block text-xs font-semibold text-roast">
      {label}
      <input {...props} className="mt-1 block w-full rounded-md border border-muted px-3 py-2 text-sm font-normal text-espresso" />
    </label>
  );
}
