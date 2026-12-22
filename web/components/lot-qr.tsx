"use client";

// QR per lot. Isinya alamat halaman verifikasi publik, jadi cukup dipindai kamera HP biasa.
// QR dibuat di browser (paket "qrcode"), tanpa layanan pihak ketiga.

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { SITE_URL } from "@/lib/config";

export function verifyUrl(lotId: string): string {
  const base = SITE_URL ?? (typeof window !== "undefined" ? window.location.origin : "");
  return `${base}/verifikasi/${encodeURIComponent(lotId)}`;
}

export function LotQr({ lotId }: { lotId: string }) {
  const [img, setImg] = useState<string | null>(null);
  const [url, setUrl] = useState("");

  useEffect(() => {
    const u = verifyUrl(lotId);
    let cancelled = false;
    QRCode.toDataURL(u, { width: 480, margin: 2, color: { dark: "#2b1d14", light: "#ffffff" } }).then((d) => {
      if (!cancelled) {
        setUrl(u);
        setImg(d);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [lotId]);

  return (
    <div className="flex flex-col items-center gap-2 text-center">
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element -- gambar data: buatan browser, tidak perlu next/image
        <img src={img} alt={`QR verifikasi lot ${lotId}`} className="h-44 w-44 rounded-lg border border-line" />
      ) : (
        <div className="h-44 w-44 animate-pulse rounded-lg bg-panel" />
      )}
      <p className="max-w-56 break-all text-xs text-muted">{url}</p>
      {img && (
        <a href={img} download={`QR-${lotId}.png`} className="text-sm font-semibold text-link underline">
          Unduh QR (PNG)
        </a>
      )}
    </div>
  );
}
