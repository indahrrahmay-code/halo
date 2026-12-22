"use client";

// Mengirim transaksi ke kontrak lewat MetaMask.
// Setiap transaksi "disimulasikan" dulu: jika kontrak akan menolak, pengguna langsung
// mendapat alasan yang jelas tanpa membuang gas.

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { Hash } from "viem";
import { useWalletClient } from "wagmi";
import { escrowAbi, tokenAbi } from "@/lib/abi";
import { publicClient } from "@/lib/chain-data";
import { ESCROW_ADDRESS, EXPLORER, TOKEN_ADDRESS } from "@/lib/config";
import { explainError } from "@/lib/errors";
import { useToast } from "./toast";
import { useWallet } from "./wallet";

export interface Call {
  contract: "escrow" | "token";
  functionName: string;
  args: readonly unknown[];
}

export function useTx() {
  const { data: walletClient } = useWalletClient();
  const { address, wrongNetwork } = useWallet();
  const notify = useToast();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  async function run(label: string, calls: Call[]): Promise<boolean> {
    if (!address || !walletClient) {
      notify("Hubungkan wallet dulu (tombol Connect Wallet di kanan atas).");
      return false;
    }
    if (wrongNetwork) {
      notify(`"${label}" dibatalkan: wallet berada di jaringan yang salah.`);
      return false;
    }
    setBusy(true);
    let last: Hash | undefined;
    try {
      for (const [i, c] of calls.entries()) {
        const step = calls.length > 1 ? ` (langkah ${i + 1} dari ${calls.length})` : "";
        // Pemanggilan dibuat generik untuk beberapa fungsi; nama fungsi dan argumen
        // tetap diperiksa kontrak saat simulasi.
        const { request } = await publicClient.simulateContract({
          address: c.contract === "escrow" ? ESCROW_ADDRESS! : TOKEN_ADDRESS!,
          abi: c.contract === "escrow" ? escrowAbi : tokenAbi,
          functionName: c.functionName,
          args: c.args,
          account: address,
        } as never);
        notify(`${label}${step}: setujui di MetaMask…`, undefined, true);
        last = await walletClient.writeContract(request as never);
        notify(`${label}${step}: menunggu transaksi masuk blok…`, undefined, true);
        const receipt = await publicClient.waitForTransactionReceipt({ hash: last });
        if (receipt.status !== "success") throw new Error("Transaksi gagal di blockchain.");
      }
      notify(`${label} berhasil.`, last && EXPLORER ? { href: `${EXPLORER}/tx/${last}`, label: "Lihat di Etherscan ↗" } : undefined);
      await queryClient.invalidateQueries();
      return true;
    } catch (e) {
      notify(`${label} gagal: ${explainError(e)}`);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { run, busy };
}
