"use client";

// Menyiapkan wagmi (koneksi MetaMask) dan react-query (cache data dari blockchain).

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { createConfig, http, injected, WagmiProvider } from "wagmi";
import { CHAIN, RPC_URL } from "@/lib/config";

const wagmiConfig = createConfig({
  chains: [CHAIN],
  // "injected" = wallet di browser (MetaMask). Tidak memakai layanan pihak ketiga.
  connectors: [injected()],
  transports: { [CHAIN.id]: http(RPC_URL) } as Record<typeof CHAIN.id, ReturnType<typeof http>>,
  ssr: true,
});

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 5_000, retry: 1 } } }));
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiProvider>
  );
}
