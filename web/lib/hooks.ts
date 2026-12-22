"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { Address } from "viem";
import { escrowAbi, tokenAbi } from "./abi";
import { fetchChainTime, fetchEvents, fetchSnapshot, publicClient } from "./chain-data";
import { ESCROW_ADDRESS, IS_CONFIGURED, TOKEN_ADDRESS } from "./config";

/** Semua lot + trade, diperbarui otomatis tiap 15 detik. */
export function useSnapshot() {
  return useQuery({ queryKey: ["snapshot"], queryFn: fetchSnapshot, enabled: IS_CONFIGURED, refetchInterval: 15_000 });
}

/** Riwayat event kontrak. */
export function useEvents() {
  return useQuery({ queryKey: ["events"], queryFn: fetchEvents, enabled: IS_CONFIGURED, refetchInterval: 30_000 });
}

/**
 * "Sekarang" dalam detik, untuk membandingkan tenggat.
 * Memakai yang lebih besar antara jam komputer dan waktu blok terakhir, karena waktu
 * node lokal bisa dimajukan (mis. saat demo refund).
 */
export function useNow(): number {
  const chain = useQuery({ queryKey: ["chainTime"], queryFn: fetchChainTime, enabled: IS_CONFIGURED, refetchInterval: 15_000 });
  const [wall, setWall] = useState(0);
  useEffect(() => {
    const tick = () => setWall(Math.floor(Date.now() / 1000));
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, []);
  return Math.max(wall, chain.data ?? 0);
}

/** Saldo token uji di wallet dan saldo yang bisa ditarik dari escrow. */
export function useBalances(address?: Address) {
  return useQuery({
    queryKey: ["balances", address],
    enabled: !!address && IS_CONFIGURED,
    refetchInterval: 15_000,
    queryFn: async () => {
      const [token, withdrawable] = await Promise.all([
        publicClient.readContract({ address: TOKEN_ADDRESS!, abi: tokenAbi, functionName: "balanceOf", args: [address!] }),
        publicClient.readContract({ address: ESCROW_ADDRESS!, abi: escrowAbi, functionName: "withdrawable", args: [address!] }),
      ]);
      return { token, withdrawable };
    },
  });
}
