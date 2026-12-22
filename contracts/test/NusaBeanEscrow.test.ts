// Tes otomatis NusaBeanEscrow. Jalankan dengan: npx hardhat test
// Semua tes berjalan di jaringan lokal tiruan (bukan Sepolia), jadi gratis dan cepat.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { network } from "hardhat";
import { keccak256, parseUnits, toHex } from "viem";

const ATTEST_WINDOW = 600n; // 10 menit (demo)
const CONFIRM_WINDOW = 300n; // 5 menit (demo)
const PRICE = parseUnits("10000", 6); // 10.000 mUSDC (6 desimal)
const FEE = parseUnits("50", 6); // 0,5% dari 10.000
const LOT = "NB-2026-001";
const META = keccak256(toHex("dokumen lot NB-2026-001"));
const SCORE = keccak256(toHex("skor 84,50"));
const SHIP = keccak256(toHex("dokumen kirim NB-2026-001"));

// Nomor status sesuai urutan enum Status di kontrak.
const S = { Created: 0, Funded: 1, Attested: 2, Shipped: 3, Released: 4, Disputed: 5, Refunded: 6 } as const;

describe("NusaBeanEscrow", async function () {
  const { viem, networkHelpers } = await network.create();
  const publicClient = await viem.getPublicClient();
  const [admin, koperasi, qgrader, buyer, arbiter, treasury, stranger] = await viem.getWalletClients();

  // Menyiapkan kontrak dan peran. loadFixture menyimpan "snapshot" supaya setiap tes mulai dari keadaan yang sama.
  async function deploy() {
    const token = await viem.deployContract("MockStablecoin");
    const escrow = await viem.deployContract("NusaBeanEscrow", [token.address, treasury.account.address, ATTEST_WINDOW, CONFIRM_WINDOW]);
    await escrow.write.grantRole([await escrow.read.KOPERASI_ROLE(), koperasi.account.address]);
    await escrow.write.grantRole([await escrow.read.QGRADER_ROLE(), qgrader.account.address]);
    await escrow.write.grantRole([await escrow.read.ARBITER_ROLE(), arbiter.account.address]);
    // Pembeli mencetak token uji dan memberi izin (approve) ke kontrak escrow.
    await token.write.mint([buyer.account.address, PRICE], { account: buyer.account });
    await token.write.approve([escrow.address, PRICE], { account: buyer.account });
    return { token, escrow };
  }

  /** Lot terdaftar + trade dibuat (status Created). */
  async function deployWithTrade() {
    const c = await deploy();
    await c.escrow.write.registerLot([LOT, META], { account: koperasi.account });
    const now = (await publicClient.getBlock()).timestamp;
    await c.escrow.write.createTrade([LOT, buyer.account.address, PRICE, now + 3600n], { account: koperasi.account });
    return c;
  }

  /** Trade sudah didanai (status Funded). */
  async function deployFunded() {
    const c = await deployWithTrade();
    await c.escrow.write.fundTrade([1n], { account: buyer.account });
    return c;
  }

  /** Atestasi 2 dari 3 terpenuhi dan dokumen kirim dicatat (status Shipped). */
  async function deployShipped() {
    const c = await deployFunded();
    await c.escrow.write.attest([LOT, SCORE], { account: koperasi.account });
    await c.escrow.write.attest([LOT, SCORE], { account: qgrader.account });
    await c.escrow.write.recordShipment([1n, SHIP], { account: koperasi.account });
    return c;
  }

  const statusOf = async (escrow: Awaited<ReturnType<typeof deploy>>["escrow"]) => (await escrow.read.getTrade([1n])).status;

  describe("Pendanaan", () => {
    it("hanya pembeli yang ditunjuk bisa mendanai", async () => {
      const { escrow, token } = await networkHelpers.loadFixture(deployWithTrade);
      await token.write.mint([stranger.account.address, PRICE], { account: stranger.account });
      await token.write.approve([escrow.address, PRICE], { account: stranger.account });

      await viem.assertions.revertWithCustomError(escrow.write.fundTrade([1n], { account: stranger.account }), escrow, "NotBuyer");
      await viem.assertions.revertWithCustomError(escrow.write.fundTrade([1n], { account: koperasi.account }), escrow, "NotBuyer");

      await escrow.write.fundTrade([1n], { account: buyer.account });
      assert.equal(await statusOf(escrow), S.Funded);
      assert.equal(await token.read.balanceOf([escrow.address]), PRICE);
    });

    it("pendanaan ditolak setelah batas waktu pendanaan lewat", async () => {
      const { escrow } = await networkHelpers.loadFixture(deployWithTrade);
      await networkHelpers.time.increase(3601);
      await viem.assertions.revertWithCustomError(escrow.write.fundTrade([1n], { account: buyer.account }), escrow, "DeadlinePassed");
    });
  });

  describe("Atestasi 2 dari 3", () => {
    it("satu tanda tangan tidak cukup, dua tanda tangan mengubah status ke Attested", async () => {
      const { escrow } = await networkHelpers.loadFixture(deployFunded);

      await escrow.write.attest([LOT, SCORE], { account: qgrader.account });
      assert.equal(await statusOf(escrow), S.Funded, "1 tanda tangan: status harus tetap Funded");

      await viem.assertions.emit(escrow.write.attest([LOT, SCORE], { account: buyer.account }), escrow, "TradeAttested");
      assert.equal(await statusOf(escrow), S.Attested);
      assert.equal((await escrow.read.getTrade([1n])).attestationCount, 2);
    });

    it("alamat yang sama tidak bisa menandatangani dua kali", async () => {
      const { escrow } = await networkHelpers.loadFixture(deployFunded);
      await escrow.write.attest([LOT, SCORE], { account: qgrader.account });
      await viem.assertions.revertWithCustomError(escrow.write.attest([LOT, SCORE], { account: qgrader.account }), escrow, "AlreadyAttested");
    });

    it("pihak di luar 3 penanda tangan ditolak", async () => {
      const { escrow } = await networkHelpers.loadFixture(deployFunded);
      await viem.assertions.revertWithCustomError(escrow.write.attest([LOT, SCORE], { account: stranger.account }), escrow, "NotAuthorizedSigner");
    });

    it("atestasi sebelum dana masuk ditolak", async () => {
      const { escrow } = await networkHelpers.loadFixture(deployWithTrade);
      await viem.assertions.revertWithCustomError(escrow.write.attest([LOT, SCORE], { account: koperasi.account }), escrow, "WrongStatus");
    });
  });

  describe("Pencairan (release)", () => {
    it("ditolak sebelum dokumen kirim dicatat", async () => {
      const { escrow } = await networkHelpers.loadFixture(deployFunded);
      await escrow.write.attest([LOT, SCORE], { account: koperasi.account });
      await escrow.write.attest([LOT, SCORE], { account: qgrader.account });
      await viem.assertions.revertWithCustomError(escrow.write.release([1n]), escrow, "WrongStatus");
    });

    it("ditolak sebelum konfirmasi pembeli atau batas waktu", async () => {
      const { escrow } = await networkHelpers.loadFixture(deployShipped);
      await viem.assertions.revertWithCustomError(escrow.write.release([1n]), escrow, "ReleaseNotAllowed");
    });

    it("berhasil setelah pembeli konfirmasi, dan fee 0,5% terpotong benar", async () => {
      const { escrow, token } = await networkHelpers.loadFixture(deployShipped);
      await escrow.write.confirmReceipt([1n], { account: buyer.account });
      await escrow.write.release([1n], { account: stranger.account }); // siapa saja boleh memanggil

      assert.equal(await statusOf(escrow), S.Released);
      assert.equal(await escrow.read.withdrawable([koperasi.account.address]), PRICE - FEE); // 9.950 mUSDC
      assert.equal(await escrow.read.withdrawable([treasury.account.address]), FEE); // 50 mUSDC

      // Pull payment: koperasi dan treasury menarik sendiri.
      await escrow.write.withdraw({ account: koperasi.account });
      await escrow.write.withdraw({ account: treasury.account });
      assert.equal(await token.read.balanceOf([koperasi.account.address]), PRICE - FEE);
      assert.equal(await token.read.balanceOf([treasury.account.address]), FEE);
      assert.equal(await token.read.balanceOf([escrow.address]), 0n);
    });

    it("berhasil tanpa konfirmasi setelah batas waktu 5 menit lewat", async () => {
      const { escrow } = await networkHelpers.loadFixture(deployShipped);
      await networkHelpers.time.increase(Number(CONFIRM_WINDOW) + 1);
      await escrow.write.release([1n], { account: stranger.account });
      assert.equal(await statusOf(escrow), S.Released);
    });

    it("release dua kali ditolak", async () => {
      const { escrow } = await networkHelpers.loadFixture(deployShipped);
      await escrow.write.confirmReceipt([1n], { account: buyer.account });
      await escrow.write.release([1n]);
      await viem.assertions.revertWithCustomError(escrow.write.release([1n]), escrow, "WrongStatus");
      assert.equal(await escrow.read.withdrawable([koperasi.account.address]), PRICE - FEE, "saldo tidak boleh bertambah dua kali");
    });

    it("ditolak saat sengketa", async () => {
      const { escrow } = await networkHelpers.loadFixture(deployShipped);
      await escrow.write.openDispute([1n], { account: buyer.account });
      await networkHelpers.time.increase(Number(CONFIRM_WINDOW) + 1);
      await viem.assertions.revertWithCustomError(escrow.write.release([1n]), escrow, "WrongStatus");
    });
  });

  describe("Refund", () => {
    it("dana kembali ke pembeli jika atestasi tidak terpenuhi sampai tenggat", async () => {
      const { escrow, token } = await networkHelpers.loadFixture(deployFunded);
      await escrow.write.attest([LOT, SCORE], { account: koperasi.account }); // hanya 1 dari 3

      await viem.assertions.revertWithCustomError(escrow.write.refund([1n]), escrow, "DeadlineNotPassed");
      await networkHelpers.time.increase(Number(ATTEST_WINDOW) + 1);
      await viem.assertions.revertWithCustomError(escrow.write.attest([LOT, SCORE], { account: qgrader.account }), escrow, "DeadlinePassed");

      await escrow.write.refund([1n], { account: stranger.account });
      assert.equal(await statusOf(escrow), S.Refunded);
      assert.equal(await escrow.read.withdrawable([buyer.account.address]), PRICE, "refund penuh, tanpa fee");
      await viem.assertions.revertWithCustomError(escrow.write.refund([1n]), escrow, "WrongStatus");

      await escrow.write.withdraw({ account: buyer.account });
      assert.equal(await token.read.balanceOf([buyer.account.address]), PRICE);
    });

    it("refund ditolak jika atestasi sudah terpenuhi", async () => {
      const { escrow } = await networkHelpers.loadFixture(deployShipped);
      await networkHelpers.time.increase(Number(ATTEST_WINDOW) + 1);
      await viem.assertions.revertWithCustomError(escrow.write.refund([1n]), escrow, "WrongStatus");
    });
  });

  describe("Sengketa", () => {
    it("hanya arbiter yang bisa memutus sengketa", async () => {
      const { escrow } = await networkHelpers.loadFixture(deployShipped);
      await escrow.write.openDispute([1n], { account: buyer.account });

      for (const who of [admin, koperasi, buyer, stranger]) {
        await viem.assertions.revertWithCustomError(
          escrow.write.resolveDispute([1n, true], { account: who.account }),
          escrow,
          "AccessControlUnauthorizedAccount",
        );
      }

      await escrow.write.resolveDispute([1n, false], { account: arbiter.account });
      assert.equal(await statusOf(escrow), S.Refunded);
      assert.equal(await escrow.read.withdrawable([buyer.account.address]), PRICE);
    });

    it("arbiter memihak penjual: dana cair dengan fee 0,5%", async () => {
      const { escrow } = await networkHelpers.loadFixture(deployShipped);
      await escrow.write.openDispute([1n], { account: buyer.account });
      await escrow.write.resolveDispute([1n, true], { account: arbiter.account });
      assert.equal(await statusOf(escrow), S.Released);
      assert.equal(await escrow.read.withdrawable([koperasi.account.address]), PRICE - FEE);
      await viem.assertions.revertWithCustomError(escrow.write.resolveDispute([1n, false], { account: arbiter.account }), escrow, "WrongStatus");
    });

    it("hanya pembeli yang bisa membuka sengketa, dan tidak setelah konfirmasi", async () => {
      const { escrow } = await networkHelpers.loadFixture(deployShipped);
      await viem.assertions.revertWithCustomError(escrow.write.openDispute([1n], { account: koperasi.account }), escrow, "NotBuyer");
      await escrow.write.confirmReceipt([1n], { account: buyer.account });
      await viem.assertions.revertWithCustomError(escrow.write.openDispute([1n], { account: buyer.account }), escrow, "WrongStatus");
    });
  });

  describe("Perlindungan dana", () => {
    it("owner (admin) tidak bisa menarik dana escrow", async () => {
      const { escrow, token } = await networkHelpers.loadFixture(deployFunded);
      await viem.assertions.revertWithCustomError(escrow.write.withdraw({ account: admin.account }), escrow, "NothingToWithdraw");

      // Bahkan jika admin memberi dirinya peran arbiter, putusan hanya bisa mengirim dana ke penjual atau pembeli.
      await escrow.write.grantRole([await escrow.read.ARBITER_ROLE(), admin.account.address]);
      await escrow.write.openDispute([1n], { account: buyer.account });
      await escrow.write.resolveDispute([1n, false], { account: admin.account });
      assert.equal(await escrow.read.withdrawable([admin.account.address]), 0n);
      assert.equal(await token.read.balanceOf([admin.account.address]), 0n);
    });

    it("kontrak tidak punya fungsi untuk menarik dana, mengubah harga/tenggat, atau menghapus atestasi", async () => {
      const { escrow } = await networkHelpers.loadFixture(deploy);
      // Daftar lengkap fungsi yang bisa mengubah data. Jika suatu hari ada fungsi baru, tes ini gagal
      // dan memaksa tim memeriksa apakah fungsi itu aman.
      const writeFns = escrow.abi
        .filter((x) => x.type === "function" && x.stateMutability !== "view" && x.stateMutability !== "pure")
        .map((x) => (x as { name: string }).name)
        .sort();
      assert.deepEqual(writeFns, [
        "attest",
        "confirmReceipt",
        "createTrade",
        "fundTrade",
        "grantRole",
        "openDispute",
        "recordShipment",
        "refund",
        "registerLot",
        "release",
        "renounceRole",
        "resolveDispute",
        "revokeRole",
        "withdraw",
      ]);
    });

    it("atestasi tetap tersimpan setelah trade selesai", async () => {
      const { escrow } = await networkHelpers.loadFixture(deployFunded);
      await escrow.write.attest([LOT, SCORE], { account: qgrader.account });
      await networkHelpers.time.increase(Number(ATTEST_WINDOW) + 1);
      await escrow.write.refund([1n]);
      const a = await escrow.read.getAttestation([1n, 1]); // 1 = kursi Q-grader
      assert.equal(a.signer.toLowerCase(), qgrader.account.address.toLowerCase());
      assert.equal(a.scoreHash, SCORE);
    });
  });

  describe("Registri lot", () => {
    it("hanya koperasi yang bisa mendaftarkan lot, dan ID tidak boleh dobel", async () => {
      const { escrow } = await networkHelpers.loadFixture(deploy);
      await viem.assertions.revertWithCustomError(
        escrow.write.registerLot([LOT, META], { account: stranger.account }),
        escrow,
        "AccessControlUnauthorizedAccount",
      );
      await escrow.write.registerLot([LOT, META], { account: koperasi.account });
      await viem.assertions.revertWithCustomError(escrow.write.registerLot([LOT, META], { account: koperasi.account }), escrow, "LotAlreadyExists");
      assert.deepEqual(await escrow.read.getAllLotIds(), [LOT]);
      assert.equal((await escrow.read.getLot([LOT])).metadataHash, META);
    });

    it("satu lot hanya boleh punya satu trade aktif; lot yang di-refund boleh ditawarkan lagi", async () => {
      const { escrow } = await networkHelpers.loadFixture(deployFunded);
      const now = (await publicClient.getBlock()).timestamp;
      await viem.assertions.revertWithCustomError(
        escrow.write.createTrade([LOT, buyer.account.address, PRICE, now + 3600n], { account: koperasi.account }),
        escrow,
        "LotHasActiveTrade",
      );
      await networkHelpers.time.increase(Number(ATTEST_WINDOW) + 1);
      await escrow.write.refund([1n]);
      await escrow.write.createTrade([LOT, buyer.account.address, PRICE, now + 7200n], { account: koperasi.account });
      assert.equal(await escrow.read.tradeCount(), 2n);
    });
  });
});
