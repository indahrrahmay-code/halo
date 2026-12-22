import { LotSearch } from "@/components/lot-search";
import { BeanIcon } from "@/components/header";
import { LOTS } from "@/lib/mock";

export default function Beranda() {
  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="grid items-center gap-8 md:grid-cols-[1.2fr_1fr]">
        <div>
          <h1 className="font-serif text-3xl font-bold leading-tight sm:text-4xl">
            Catatan mutu dan pembayaran escrow untuk ekspor kopi Indonesia
          </h1>
          <p className="mt-4 text-lg text-roast">
            Setiap lot kopi tercatat di blockchain. Mutunya diatestasi oleh 2 dari 3 pihak, dan dana pembeli ditahan di smart contract
            sampai syarat terpenuhi.
          </p>
          <p className="mt-3 text-sm text-muted">
            Pengguna wallet adalah lembaga: koperasi/eksportir, Q-grader/lab, dan pembeli (roaster/importir).
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#cara-kerja" className="rounded-md border border-leaf px-4 py-2 text-sm font-semibold text-leaf hover:bg-leaf/5">
              Lihat cara kerja
            </a>
            <span className="self-center text-sm text-muted">atau tekan Connect Wallet di kanan atas</span>
          </div>
        </div>
        <HeroIllustration />
      </section>

      {/* Cek lot */}
      <section className="rounded-xl bg-panel p-5">
        <h2 className="font-serif text-lg font-bold">Cek lot</h2>
        <p className="mb-3 text-sm text-muted">Tanpa wallet. Ketik ID lot, atau pindai QR pada label karung dengan kamera HP.</p>
        <LotSearch />
        <p className="mt-3 text-xs text-muted">
          Contoh ID: {LOTS.slice(0, 3).map((l) => l.id).join(", ")}
        </p>
      </section>

      {/* Cara kerja */}
      <section id="cara-kerja" className="scroll-mt-8">
        <h2 className="mb-4 font-serif text-2xl font-bold">Cara kerja</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {[
            ["Lot didaftarkan", "Koperasi mencatat lot. Dokumen asli tetap di luar blockchain; hanya hash-nya yang dicatat."],
            ["Atestasi mutu", "Cukup 2 dari 3 pihak (koperasi, Q-grader, pembeli) menandatangani skor mutu. Atestasi tidak dapat dihapus."],
            ["Dana dicairkan", "Setelah hash dokumen kirim tercatat, dana cair saat pembeli mengonfirmasi atau batas waktu lewat. Fee platform 0,5%."],
          ].map(([t, d], i) => (
            <li key={t} className="rounded-xl border border-line p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-leaf font-bold text-white">{i + 1}</span>
                <h3 className="font-semibold">{t}</h3>
              </div>
              <p className="mt-3 text-sm text-roast">{d}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-muted">
          Jika atestasi tidak terpenuhi sampai tenggat, dana dikembalikan ke pembeli. Pemilik kontrak tidak punya fungsi untuk
          menarik dana escrow.
        </p>
      </section>
    </div>
  );
}

function HeroIllustration() {
  // Ilustrasi sederhana buatan sendiri: alur lot → atestasi → escrow.
  const steps = ["Lot", "Atestasi 2/3", "Escrow"];
  return (
    <div className="flex aspect-[4/3] flex-col justify-center gap-4 rounded-2xl bg-espresso p-8 text-white">
      <BeanIcon className="h-14 w-14" />
      <div className="flex items-center gap-2 text-sm">
        {steps.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <span className="rounded-full border border-caramel px-3 py-1 text-caramel">{s}</span>
            {i < steps.length - 1 && <span className="text-caramel">→</span>}
          </div>
        ))}
      </div>
      <p className="text-sm text-white/70">Ilustrasi sementara. Ganti dengan foto atau gambar buatan tim sendiri.</p>
    </div>
  );
}
