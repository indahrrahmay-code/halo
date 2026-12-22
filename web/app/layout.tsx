import type { Metadata } from "next";
import { Header } from "@/components/header";
import { ToastProvider } from "@/components/toast";
import { WalletProvider } from "@/components/wallet";
import "./globals.css";

export const metadata: Metadata = {
  title: "NusaBean · Prototype escrow ekspor kopi",
  description: "Prototype mata kuliah Blockchain: catatan mutu lot kopi dan pembayaran escrow di Sepolia testnet. Data simulasi.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <WalletProvider>
          <ToastProvider>
            <Header />
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
            <footer className="border-t border-line px-4 py-6 text-center text-xs text-muted">
              Prototype proyek mata kuliah Blockchain, Telkom University. Data simulasi, bukan transaksi nyata. Bukan produk
              keuangan berizin.
            </footer>
          </ToastProvider>
        </WalletProvider>
      </body>
    </html>
  );
}
