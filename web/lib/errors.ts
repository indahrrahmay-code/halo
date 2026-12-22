// Menerjemahkan error transaksi menjadi pesan Bahasa Indonesia yang bisa dipahami pengguna.

import { BaseError, ContractFunctionRevertedError, decodeErrorResult, UserRejectedRequestError, type Hex } from "viem";
import { escrowAbi, tokenAbi } from "./abi";

const MESSAGES: Record<string, string> = {
  NotBuyer: "Hanya pembeli yang ditunjuk di trade ini yang boleh melakukan ini.",
  NotSeller: "Hanya koperasi penjual yang boleh mencatat dokumen kirim.",
  NotLotOwner: "Lot ini milik koperasi lain.",
  NotAuthorizedSigner: "Wallet ini bukan salah satu dari 3 penanda tangan untuk lot ini.",
  AlreadyAttested: "Wallet ini sudah menandatangani trade ini. Atestasi tidak bisa diulang atau diubah.",
  DeadlinePassed: "Batas waktu untuk aksi ini sudah lewat.",
  DeadlineNotPassed: "Tenggat atestasi belum lewat, refund belum bisa dilakukan.",
  ReleaseNotAllowed: "Dana belum bisa dicairkan: tunggu konfirmasi pembeli atau batas waktu konfirmasi lewat.",
  WrongStatus: "Aksi ini tidak berlaku untuk status trade saat ini. Muat ulang halaman.",
  LotAlreadyExists: "ID lot ini sudah terdaftar.",
  LotNotFound: "Lot tidak ditemukan.",
  LotHasActiveTrade: "Lot ini masih punya trade yang berjalan.",
  TradeNotFound: "Trade tidak ditemukan.",
  InvalidInput: "Isian tidak valid. Periksa ID lot, alamat pembeli, harga, batas waktu, atau hash.",
  ZeroAddress: "Alamat tidak boleh kosong.",
  NothingToWithdraw: "Tidak ada saldo untuk ditarik.",
  AccessControlUnauthorizedAccount: "Wallet ini tidak punya peran yang dibutuhkan untuk aksi ini.",
  ERC20InsufficientBalance: "Saldo token uji tidak cukup. Tekan \"Ambil token uji\" dulu.",
  ERC20InsufficientAllowance: "Izin token (approve) belum cukup.",
  MintTooLarge: "Jumlah token uji terlalu besar (maksimal 100.000 per permintaan).",
};

const ALL_ERRORS_ABI = [...escrowAbi, ...tokenAbi].filter((x) => x.type === "error");

export function explainError(e: unknown): string {
  if (e instanceof BaseError) {
    if (e.walk((x) => x instanceof UserRejectedRequestError)) return "Transaksi dibatalkan di MetaMask.";

    const reverted = e.walk((x) => x instanceof ContractFunctionRevertedError) as ContractFunctionRevertedError | null;
    let name = reverted?.data?.errorName;
    // Error dari kontrak token (mis. saldo kurang) tidak ada di ABI escrow: coba uraikan dengan ABI gabungan.
    if (!name && reverted?.raw) {
      try {
        name = decodeErrorResult({ abi: ALL_ERRORS_ABI, data: reverted.raw as Hex }).errorName;
      } catch {
        /* biarkan */
      }
    }
    if (name) return MESSAGES[name] ?? `Transaksi ditolak kontrak (${name}).`;
    return e.shortMessage;
  }
  return e instanceof Error ? e.message : String(e);
}
