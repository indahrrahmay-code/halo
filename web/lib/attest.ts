import type { Hex } from "viem";
import { sha256Hex } from "@/components/file-hash";

/**
 * Hash pernyataan mutu untuk koperasi dan pembeli.
 * Q-grader mengisi formulir skor lengkap; koperasi dan pembeli cukup menyatakan setuju
 * dengan dokumen lot. Isi pernyataan ikut di-hash supaya tercatat apa yang disetujui.
 */
export function agreementHash(lotId: string, role: "koperasi" | "pembeli", metadataHash: Hex): Promise<Hex> {
  return sha256Hex(
    JSON.stringify({
      lotId,
      role,
      pernyataan: role === "koperasi" ? "Mutu lot sesuai dokumen lot" : "Pembeli menyetujui mutu sampel lot",
      metadataHash,
    }),
  );
}
