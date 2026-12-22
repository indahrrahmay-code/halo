"use client";

// WALLET TIRUAN UNTUK FASE 1.
// Belum ada MetaMask di sini. Tombol "Connect Wallet" membuka pilihan peran
// supaya tim bisa menilai tampilan tiap dashboard.
// Di Fase 3 komponen ini diganti dengan wagmi + MetaMask, dan peran dibaca dari
// smart contract berdasarkan alamat wallet yang terhubung.

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { MOCK_ADDRESSES } from "@/lib/mock";
import type { Role } from "@/lib/types";

interface WalletState {
  address?: `0x${string}`;
  role?: Role;
  wrongNetwork: boolean;
  connect: (role: Role) => void;
  disconnect: () => void;
  setWrongNetwork: (v: boolean) => void;
}

const WalletContext = createContext<WalletState | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role | undefined>();
  const [wrongNetwork, setWrongNetwork] = useState(false);

  const value = useMemo<WalletState>(
    () => ({
      role,
      address: role ? MOCK_ADDRESSES[role] : undefined,
      wrongNetwork,
      connect: (r) => setRole(r),
      disconnect: () => {
        setRole(undefined);
        setWrongNetwork(false);
      },
      setWrongNetwork,
    }),
    [role, wrongNetwork],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletState {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet harus dipakai di dalam WalletProvider");
  return ctx;
}
