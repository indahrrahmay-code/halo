"use client";

import type { ReactNode } from "react";
import { ROLE_LABEL } from "@/lib/format";
import type { Role } from "@/lib/types";
import { Card } from "./ui";
import { useWallet } from "./wallet";

/** Hanya menampilkan isi dashboard jika wallet terhubung dengan peran yang sesuai. */
export function RoleGate({ role, children }: { role: Role; children: ReactNode }) {
  const { address, role: current } = useWallet();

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
  if (current !== role) {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <h2 className="font-serif text-xl font-bold">Peran tidak sesuai</h2>
        <p className="mt-2 text-sm text-muted">
          Wallet yang terhubung berperan <b>{ROLE_LABEL[current ?? "tamu"]}</b>, sedangkan halaman ini untuk <b>{ROLE_LABEL[role]}</b>.
        </p>
      </Card>
    );
  }
  return <>{children}</>;
}
