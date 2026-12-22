"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { sha256Hex } from "@/components/file-hash";
import { RoleGate } from "@/components/role-gate";
import { useMockTx } from "@/components/toast";
import { Button, Card, Notice, PageTitle, SignerDots, StatusBadge } from "@/components/ui";
import { getAttestations, getTrade, LOTS } from "@/lib/mock";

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
  // Antrean: lot yang trade-nya sudah didanai dan Q-grader belum menandatangani.
  const queue = LOTS.filter((l) => {
    const t = getTrade(l.tradeId);
    return t?.status === "Funded" && !getAttestations(l.id).some((a) => a.signer === "qgrader");
  });
  const done = LOTS.filter((l) => getAttestations(l.id).some((a) => a.signer === "qgrader"));
  const [selected, setSelected] = useState(queue[0]?.id);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-6">
        <Card title="Menunggu tanda tangan Anda">
          {queue.length === 0 && <p className="text-sm text-muted">Tidak ada lot dalam antrean.</p>}
          <ul className="space-y-3">
            {queue.map((l) => {
              const t = getTrade(l.tradeId)!;
              const active = l.id === selected;
              return (
                <li key={l.id}>
                  <button
                    onClick={() => setSelected(l.id)}
                    className={`w-full rounded-lg border p-4 text-left ${active ? "border-2 border-leaf" : "border-line hover:border-muted"}`}
                  >
                    <div className="font-semibold">
                      {l.id} · {l.variety} {l.origin}
                    </div>
                    <div className="mt-1 text-xs text-muted">Tenggat atestasi: {t.attestDeadline}</div>
                    <div className="mt-3">
                      <SignerDots signed={getAttestations(l.id).map((a) => a.signer)} />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card title="Sudah Anda tanda tangani">
          <ul className="divide-y divide-line text-sm">
            {done.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 py-2">
                <Link href={`/lot/${l.id}`} className="text-link underline">
                  {l.id} · {l.origin}
                </Link>
                <StatusBadge status={getTrade(l.tradeId)?.status} />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {selected ? <ScoreForm key={selected} lotId={selected} /> : null}
    </div>
  );
}

function ScoreForm({ lotId }: { lotId: string }) {
  const mockTx = useMockTx();
  const [form, setForm] = useState({ cupping: "84,50", moisture: "11,8", defects: "3", notes: "Fruity, clean cup" });
  const [hash, setHash] = useState("");

  // Hash dihitung dari isi formulir. Skor lengkap tidak disimpan di blockchain, hanya hash-nya.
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
          mockTx(`Tanda tangani skor ${lotId}`);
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
        <Button type="submit" className="w-full">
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
