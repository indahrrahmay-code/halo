"use client";

// Pemberitahuan kecil di pojok layar. Di Fase 1 dipakai untuk menjelaskan bahwa
// tombol transaksi belum terhubung ke blockchain.

import { useWallet } from "./wallet";
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

type Notify = (message: string) => void;
const ToastContext = createContext<Notify>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const notify = useCallback<Notify>((m) => {
    setMessage(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(null), 4500);
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
        {message && (
          <div className="pointer-events-auto max-w-md rounded-lg bg-espresso px-4 py-3 text-sm text-white shadow-lg">
            {message}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): Notify {
  return useContext(ToastContext);
}

/** Pesan standar untuk tombol transaksi di Fase 1. */
export function useMockTx() {
  const notify = useToast();
  const { wrongNetwork } = useWallet();
  return (action: string) =>
    wrongNetwork
      ? notify(`"${action}" dibatalkan: wallet berada di jaringan yang salah. Ganti ke Sepolia dulu.`)
      : notify(`Mode tiruan: "${action}" belum mengirim transaksi. Di Fase 3 tombol ini membuka MetaMask.`);
}
