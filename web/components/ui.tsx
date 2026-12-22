// Komponen tampilan kecil yang dipakai di banyak halaman.

import type { ReactNode } from "react";
import { EXPLORER } from "@/lib/config";
import { MAIN_STEPS, shortHex } from "@/lib/format";
import type { Signer, TradeStatus } from "@/lib/types";

type ButtonVariant = "primary" | "outline" | "danger";

const BTN: Record<ButtonVariant, string> = {
  primary: "bg-leaf text-white hover:bg-leaf-dark border border-leaf",
  outline: "bg-white text-leaf border border-leaf hover:bg-leaf/5",
  danger: "bg-white text-cherry border border-cherry hover:bg-cherry/5",
};

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:border-line disabled:bg-panel disabled:text-muted ${BTN[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

const BADGE: Record<TradeStatus, string> = {
  Created: "bg-muted/15 text-muted",
  Funded: "bg-link/15 text-link",
  Attested: "bg-leaf/15 text-leaf",
  Shipped: "bg-caramel/20 text-[#8a5a20]",
  Released: "bg-leaf text-white",
  Disputed: "bg-cherry/15 text-cherry",
  Refunded: "bg-roast/15 text-roast",
};

export function StatusBadge({ status }: { status?: TradeStatus }) {
  if (!status) {
    return <span className="inline-block rounded-full bg-panel px-2.5 py-0.5 text-xs font-semibold text-muted">Belum ada trade</span>;
  }
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${BADGE[status]}`}>{status}</span>;
}

export function Card({ title, children, className = "", action }: { title?: string; children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <section className={`rounded-xl border border-line bg-white p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="font-serif text-lg font-bold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-panel p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 text-lg font-bold">{value}</div>
    </div>
  );
}

/** Hash pendek dengan huruf mono; hash lengkap muncul saat kursor diarahkan. */
export function Hash({ value }: { value: string }) {
  return (
    <code title={value} className="font-mono text-[0.8em] text-leaf">
      {shortHex(value, 8, 6)}
    </code>
  );
}

/** Tautan ke Sepolia Etherscan. Di jaringan lokal tidak ada explorer, jadi hanya teks. */
export function ExplorerLink({ type, value, children }: { type: "tx" | "address"; value: string; children?: ReactNode }) {
  const label = children ?? `${shortHex(value)}${EXPLORER ? " ↗" : ""}`;
  if (!EXPLORER) {
    return (
      <span title={value} className="font-mono text-[0.85em] text-roast">
        {label}
      </span>
    );
  }
  return (
    <a href={`${EXPLORER}/${type}/${value}`} target="_blank" rel="noreferrer" title={value} className="font-mono text-[0.85em] text-link underline">
      {label}
    </a>
  );
}

/** Lingkaran K / Q / P yang menunjukkan siapa saja yang sudah menandatangani. */
export function SignerDots({ signed }: { signed: Signer[] }) {
  const all: [Signer, string][] = [
    ["koperasi", "K"],
    ["qgrader", "Q"],
    ["pembeli", "P"],
  ];
  return (
    <div className="flex items-center gap-1.5">
      {all.map(([s, k]) => {
        const on = signed.includes(s);
        return (
          <span
            key={s}
            title={s}
            className={`flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-bold ${on ? "border-leaf bg-leaf text-white" : "border-muted text-muted"}`}
          >
            {k}
          </span>
        );
      })}
      <span className="ml-1 text-xs text-muted">{signed.length} dari 3 tanda tangan</span>
    </div>
  );
}

/** Progres lima langkah status trade. Status cabang (sengketa/refund) ditampilkan sebagai catatan. */
export function StatusStepper({ status }: { status: TradeStatus }) {
  const branch = status === "Disputed" || status === "Refunded";
  // Untuk status cabang, langkah yang sudah lewat tidak diketahui pasti dari status saja.
  const current = branch ? -1 : MAIN_STEPS.indexOf(status);
  return (
    <div>
      <ol className="flex items-start">
        {MAIN_STEPS.map((step, i) => {
          const done = i < current || status === "Released";
          const cur = i === current && status !== "Released";
          return (
            <li key={step} className="flex flex-1 flex-col items-center last:flex-none sm:last:flex-1">
              <div className="flex w-full items-center">
                <span
                  className={`z-10 mx-auto h-5 w-5 shrink-0 rounded-full border-2 ${done ? "border-leaf bg-leaf" : cur ? "border-caramel bg-caramel" : "border-line bg-white"}`}
                />
              </div>
              <span className={`mt-1.5 text-[11px] sm:text-xs ${cur ? "font-bold text-[#8a5a20]" : "text-muted"}`}>{step}</span>
            </li>
          );
        })}
      </ol>
      {branch && (
        <p className={`mt-3 rounded-md px-3 py-2 text-xs font-semibold ${status === "Disputed" ? "bg-cherry/10 text-cherry" : "bg-roast/10 text-roast"}`}>
          {status === "Disputed" ? "Trade ini dalam sengketa. Arbiter (simulasi) akan memutuskan dana ke koperasi atau ke pembeli." : "Trade selesai dengan pengembalian dana ke pembeli."}
        </p>
      )}
    </div>
  );
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warn" }) {
  return (
    <div className={`rounded-lg px-4 py-3 text-sm ${tone === "warn" ? "bg-cherry/10 text-cherry" : "bg-leaf/10 text-leaf"}`}>{children}</div>
  );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h1 className="font-serif text-2xl font-bold sm:text-3xl">{title}</h1>
      {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
    </div>
  );
}

export function Loading({ text = "Membaca data dari blockchain…" }: { text?: string }) {
  return <p className="animate-pulse text-sm text-muted">{text}</p>;
}

export function ErrorBox({ error }: { error: unknown }) {
  return (
    <Notice tone="warn">
      Gagal membaca data dari blockchain. Periksa koneksi internet atau alamat RPC. ({error instanceof Error ? error.message.slice(0, 160) : String(error)})
    </Notice>
  );
}
