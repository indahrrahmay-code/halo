"use client";

// Status wallet yang terhubung (MetaMask lewat wagmi) dan peran yang dibaca dari kontrak.

import { useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import type { Address } from "viem";
import { useConnect, useConnection, useConnectors, useDisconnect, useSwitchChain } from "wagmi";
import { escrowAbi } from "@/lib/abi";
import { publicClient } from "@/lib/chain-data";
import { CHAIN, ESCROW_ADDRESS, IS_CONFIGURED } from "@/lib/config";
import type { Role } from "@/lib/types";

async function fetchRoles(address: Address): Promise<Role[]> {
  if (!ESCROW_ADDRESS) return [];
  const c = { address: ESCROW_ADDRESS, abi: escrowAbi } as const;
  const [k, q, a] = await Promise.all([
    publicClient.readContract({ ...c, functionName: "KOPERASI_ROLE" }),
    publicClient.readContract({ ...c, functionName: "QGRADER_ROLE" }),
    publicClient.readContract({ ...c, functionName: "ARBITER_ROLE" }),
  ]);
  const [isK, isQ, isA] = await Promise.all(
    [k, q, a].map((role) => publicClient.readContract({ ...c, functionName: "hasRole", args: [role, address] })),
  );
  const roles: Role[] = [];
  if (isK) roles.push("koperasi");
  if (isQ) roles.push("qgrader");
  if (isA) roles.push("arbiter");
  roles.push("pembeli"); // siapa saja bisa ditunjuk sebagai pembeli
  return roles;
}

const noop = () => () => {};

/** false saat render di server dan render pertama di browser, lalu true. */
function useHydrated(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}

export function useWallet() {
  const conn = useConnection();
  // Wallet yang tersimpan di browser baru dipakai setelah halaman selesai dimuat,
  // supaya tampilan awal sama dengan versi server (mencegah error "hydration").
  const hydrated = useHydrated();
  const address = hydrated ? conn.address : undefined;
  const isConnected = hydrated && conn.isConnected;
  const chainId = conn.chainId;
  const connectors = useConnectors();
  const connect = useConnect();
  const disconnect = useDisconnect();
  const switchChain = useSwitchChain();

  const roles = useQuery({
    queryKey: ["roles", address],
    queryFn: () => fetchRoles(address!),
    enabled: !!address && IS_CONFIGURED,
  });

  const injectedConnector = connectors[0];
  return {
    address,
    isConnected,
    roles: roles.data ?? [],
    rolesLoading: roles.isLoading,
    wrongNetwork: isConnected && chainId !== CHAIN.id,
    connecting: connect.isPending,
    connectError: connect.error,
    connect: () => injectedConnector && connect.mutate({ connector: injectedConnector }),
    disconnect: () => disconnect.mutate(),
    switchToTarget: () => switchChain.mutate({ chainId: CHAIN.id }),
  };
}

/** Peran utama untuk label di header. */
export function primaryRole(roles: Role[]): Role | undefined {
  return roles.find((r) => r !== "pembeli" && r !== "arbiter") ?? roles[0];
}
