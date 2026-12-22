"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { CHAIN_LABEL } from "@/lib/config";
import { ROLE_LABEL, shortHex } from "@/lib/format";
import type { Role } from "@/lib/types";
import { primaryRole, useWallet } from "./wallet";

const DASHBOARD: Partial<Record<Role, { href: string; label: string }>> = {
  koperasi: { href: "/koperasi", label: "Koperasi" },
  qgrader: { href: "/qgrader", label: "Q-grader" },
  pembeli: { href: "/pembeli", label: "Pembeli" },
};

type NavLink = { href: string; label: string };

export function Header() {
  const { roles } = useWallet();
  // Menu menyesuaikan peran wallet yang terhubung (dibaca dari kontrak).
  const links: NavLink[] = [
    { href: "/", label: "Beranda" },
    ...roles.flatMap((r) => (DASHBOARD[r] ? [DASHBOARD[r]!] : [])),
    { href: "/verifikasi", label: "Verifikasi" },
  ];

  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <BeanIcon />
          <span className="font-serif text-xl font-bold">NusaBean</span>
        </Link>
        <nav className="order-3 flex w-full flex-wrap gap-x-5 text-sm sm:order-none sm:w-auto">
          {/* Penanda menu aktif bergantung pada URL, yang baru diketahui saat halaman dibuka. */}
          <Suspense fallback={<NavLinks links={links} />}>
            <ActiveNavLinks links={links} />
          </Suspense>
        </nav>
        <div className="ml-auto">
          <WalletButton />
        </div>
      </div>
      <NetworkBanner />
    </header>
  );
}

function ActiveNavLinks({ links }: { links: NavLink[] }) {
  return <NavLinks links={links} pathname={usePathname()} />;
}

function NavLinks({ links, pathname }: { links: NavLink[]; pathname?: string }) {
  return (
    <>
      {links.map((l) => {
        const active = pathname !== undefined && (l.href === "/" ? pathname === "/" : pathname.startsWith(l.href));
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`border-b-2 py-1 ${active ? "border-leaf font-semibold text-leaf" : "border-transparent text-roast hover:text-espresso"}`}
          >
            {l.label}
          </Link>
        );
      })}
    </>
  );
}

function WalletButton() {
  const { address, roles, wrongNetwork, connect, disconnect, connecting, connectError } = useWallet();
  const [open, setOpen] = useState(false);

  if (!address) {
    return (
      <div className="text-right">
        <button
          onClick={() => connect()}
          disabled={connecting}
          className="rounded-md bg-leaf px-4 py-2 text-sm font-semibold text-white hover:bg-leaf-dark disabled:opacity-60"
        >
          {connecting ? "Menghubungkan…" : "Connect Wallet"}
        </button>
        {connectError && (
          <p className="mt-1 max-w-60 text-xs text-cherry">
            {/Provider not found|not found/i.test(connectError.message) ? "MetaMask tidak terdeteksi. Pasang ekstensi MetaMask dulu." : "Koneksi dibatalkan atau gagal."}
          </p>
        )}
      </div>
    );
  }

  const role = primaryRole(roles);
  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1.5 text-sm font-semibold">
        <span className={`h-2 w-2 rounded-full ${wrongNetwork ? "bg-cherry" : "bg-leaf"}`} />
        <span className="font-mono text-xs">{shortHex(address)}</span>
        {role && <span className="text-roast">· {ROLE_LABEL[role]}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-64 rounded-xl border border-line bg-white p-3 text-sm shadow-lg">
          <p className="px-3 pb-2 text-xs text-muted">Peran di kontrak: {roles.map((r) => ROLE_LABEL[r]).join(", ")}</p>
          <button
            onClick={() => {
              disconnect();
              setOpen(false);
            }}
            className="block w-full rounded-md px-3 py-2 text-left text-cherry hover:bg-panel"
          >
            Putuskan wallet
          </button>
        </div>
      )}
    </div>
  );
}

/** Banner jaringan + label simulasi. Selalu tampil di setiap halaman. */
function NetworkBanner() {
  const { wrongNetwork, switchToTarget } = useWallet();
  if (wrongNetwork) {
    return (
      <div role="alert" className="bg-cherry px-4 py-2 text-sm text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3">
          <span className="font-semibold">Wallet Anda berada di jaringan yang salah.</span>
          <span>NusaBean berjalan di {CHAIN_LABEL}. Ganti jaringan sebelum bertransaksi.</span>
          <button onClick={() => switchToTarget()} className="rounded border border-white px-2 py-0.5 text-xs font-semibold hover:bg-white/10">
            Ganti jaringan
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="bg-leaf/10 px-4 py-1.5 text-xs font-semibold text-leaf sm:text-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap gap-x-3">
        <span>Jaringan: {CHAIN_LABEL}</span>
        <span aria-hidden>•</span>
        <span>Data simulasi, bukan transaksi nyata</span>
      </div>
    </div>
  );
}

export function BeanIcon({ className = "h-7 w-7" }: { className?: string }) {
  // Ikon biji kopi sederhana buatan sendiri (bukan aset pihak lain).
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <ellipse cx="16" cy="16" rx="10" ry="13" transform="rotate(30 16 16)" fill="#6b4e3d" />
      <path d="M10 25 C 18 18, 14 12, 22 7" stroke="#f1f3f2" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}
