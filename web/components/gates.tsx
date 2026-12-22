"use client";

import type { ReactNode } from "react";
import { IS_CONFIGURED } from "@/lib/config";
import { ROLE_LABEL } from "@/lib/format";
import type { Role } from "@/lib/types";
import { Card, Loading } from "./ui";
import { useWallet } from "./wallet";

/** Pesan jika alamat kontrak belum diisi di variabel lingkungan. */
export function ConfigGate({ children }: { children: ReactNode }) {
  if (IS_CONFIGURED) return <>{children}</>;
  return (
    <Card className="mx-auto max-w-xl">
      <h2 className="font-serif text-xl font-bold">Alamat kontrak belum diatur</h2>
      <p className="mt-2 text-sm text-roast">
        Website belum tahu alamat smart contract. Isi <code>NEXT_PUBLIC_ESCROW_ADDRESS</code>, <code>NEXT_PUBLIC_TOKEN_ADDRESS</code>, dan{" "}
        <code>NEXT_PUBLIC_DEPLOY_BLOCK</code> di <code>web/.env.local</code> (atau Environment Variables di Vercel), lalu build ulang.
        Nilainya dicetak oleh script deploy.
      </p>
    </Card>
  );
}

/** Hanya menampilkan isi dashboard jika wallet terhubung dan punya peran yang sesuai. */
export function RoleGate({ role, children }: { role: Role; children: ReactNode }) {
  const { address, roles, rolesLoading, wrongNetwork } = useWallet();

  if (!IS_CONFIGURED) return <ConfigGate>{null}</ConfigGate>;
  if (!address) {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <h2 className="font-serif text-xl font-bold">Hubungkan wallet dulu</h2>
        <p className="mt-2 text-sm text-muted">
          Halaman ini untuk wallet dengan peran <b>{ROLE_LABEL[role]}</b>. Tekan <b>Connect Wallet</b> di kanan atas.
        </p>
      </Card>
    );
  }
  if (rolesLoading) return <Loading text="Memeriksa peran wallet di kontrak…" />;
  if (!roles.includes(role)) {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <h2 className="font-serif text-xl font-bold">Peran tidak sesuai</h2>
        <p className="mt-2 text-sm text-muted">
          Alamat ini belum punya peran <b>{ROLE_LABEL[role]}</b> di kontrak. Minta admin memberi peran dengan script{" "}
          <code>grant-role</code>.
        </p>
      </Card>
    );
  }
  return (
    <>
      {wrongNetwork && <p className="mb-4 text-sm font-semibold text-cherry">Ganti jaringan wallet dulu sebelum bertransaksi (lihat banner merah).</p>}
      {children}
    </>
  );
}
