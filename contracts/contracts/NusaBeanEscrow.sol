// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @title NusaBeanEscrow (PROTOTYPE, DATA SIMULASI)
/// @notice Registri lot kopi, atestasi mutu 2 dari 3, dan escrow pembayaran.
/// @dev Prototype mata kuliah. Belum diaudit. Hanya untuk Sepolia testnet.
///
/// Ringkasan alur (lihat juga README):
///   registerLot -> createTrade -> fundTrade -> attest (2 dari 3) -> recordShipment
///   -> confirmReceipt (atau tunggu batas waktu) -> release -> withdraw
/// Cabang: refund (atestasi tidak terpenuhi sampai tenggat), openDispute -> resolveDispute.
///
/// Keputusan penting (bahasa sederhana):
/// - Dokumen asli TIDAK disimpan di sini, hanya hash 32 byte (bytes32).
/// - Pemilik/admin kontrak TIDAK punya fungsi untuk mengambil dana escrow.
///   Dana hanya bisa berpindah ke saldo penjual, pembeli, atau treasury (fee).
/// - Pembayaran memakai pola "pull payment": kontrak mencatat saldo, lalu tiap
///   pihak menarik sendiri lewat withdraw(). Ini mengurangi risiko serangan reentrancy
///   dan menghindari transaksi gagal karena satu penerima bermasalah.
contract NusaBeanEscrow is AccessControl, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ------------------------------------------------------------------
    // Peran
    // ------------------------------------------------------------------
    bytes32 public constant KOPERASI_ROLE = keccak256("KOPERASI_ROLE");
    bytes32 public constant QGRADER_ROLE = keccak256("QGRADER_ROLE");
    bytes32 public constant ARBITER_ROLE = keccak256("ARBITER_ROLE");

    // ------------------------------------------------------------------
    // Aturan tetap
    // ------------------------------------------------------------------
    /// @notice Fee platform 0,5% = 50 basis poin (1 bp = 0,01%).
    uint256 public constant FEE_BPS = 50;
    uint256 public constant BPS_DENOMINATOR = 10_000;
    /// @notice Jumlah tanda tangan yang dibutuhkan dari 3 pihak.
    uint8 public constant REQUIRED_ATTESTATIONS = 2;

    /// @notice Token pembayaran (MockStablecoin di testnet).
    IERC20 public immutable paymentToken;
    /// @notice Alamat penerima fee platform.
    address public immutable treasury;
    /// @notice Lama waktu atestasi setelah dana masuk (detik). Demo: 10 menit.
    uint256 public immutable attestationWindow;
    /// @notice Lama waktu konfirmasi setelah dokumen kirim dicatat (detik). Demo: 5 menit.
    uint256 public immutable confirmationWindow;

    // ------------------------------------------------------------------
    // Data
    // ------------------------------------------------------------------
    enum Status {
        Created, // 0: trade dibuat, belum didanai
        Funded, // 1: dana pembeli ditahan
        Attested, // 2: mutu disetujui 2 dari 3
        Shipped, // 3: hash dokumen kirim tercatat
        Released, // 4: dana dicairkan ke penjual (status akhir)
        Disputed, // 5: sengketa, menunggu arbiter
        Refunded // 6: dana dikembalikan ke pembeli (status akhir)
    }

    /// @notice Tiga "kursi" penanda tangan atestasi.
    enum Signer {
        Koperasi, // 0
        QGrader, // 1
        Pembeli // 2
    }

    struct Lot {
        string lotId;
        address owner; // koperasi yang mendaftarkan
        bytes32 metadataHash; // hash dokumen lot
        uint64 registeredAt;
        uint256 activeTradeId; // 0 = belum ada trade
    }

    struct Trade {
        bytes32 lotKey;
        address seller;
        address buyer;
        uint256 amount; // harga, dalam satuan terkecil token
        uint64 fundingDeadline; // batas waktu pembeli mendanai (parameter createTrade)
        uint64 attestDeadline; // diisi saat didanai
        uint64 confirmDeadline; // diisi saat dokumen kirim dicatat
        bytes32 shipmentHash;
        Status status;
        uint8 attestationCount;
        bool receiptConfirmed;
    }

    struct Attestation {
        address signer;
        bytes32 scoreHash;
        uint64 at;
    }

    /// @dev Kunci lot = keccak256(lotId). Mapping dengan kunci bytes32 lebih hemat gas daripada string.
    mapping(bytes32 lotKey => Lot) private _lots;
    bytes32[] private _lotKeys;

    /// @dev ID trade dimulai dari 1, supaya 0 bisa berarti "tidak ada trade".
    mapping(uint256 tradeId => Trade) private _trades;
    uint256 public tradeCount;

    /// @dev Atestasi per trade, per kursi. Tidak ada fungsi untuk menghapus atau mengubahnya.
    mapping(uint256 tradeId => mapping(Signer => Attestation)) private _attestations;
    mapping(uint256 tradeId => mapping(address => bool)) private _hasAttested;

    /// @notice Saldo yang bisa ditarik lewat withdraw().
    mapping(address account => uint256) public withdrawable;

    // ------------------------------------------------------------------
    // Event (dibaca website untuk riwayat transaksi)
    // ------------------------------------------------------------------
    event LotRegistered(bytes32 indexed lotKey, string lotId, address indexed owner, bytes32 metadataHash);
    event TradeCreated(uint256 indexed tradeId, bytes32 indexed lotKey, address seller, address indexed buyer, uint256 amount, uint64 fundingDeadline);
    event TradeFunded(uint256 indexed tradeId, bytes32 indexed lotKey, uint64 attestDeadline);
    event Attested(uint256 indexed tradeId, bytes32 indexed lotKey, Signer signerRole, address signer, bytes32 scoreHash, uint8 count);
    event TradeAttested(uint256 indexed tradeId, bytes32 indexed lotKey);
    event ShipmentRecorded(uint256 indexed tradeId, bytes32 indexed lotKey, bytes32 docHash, uint64 confirmDeadline);
    event ReceiptConfirmed(uint256 indexed tradeId, bytes32 indexed lotKey);
    event Released(uint256 indexed tradeId, bytes32 indexed lotKey, uint256 sellerAmount, uint256 fee);
    event DisputeOpened(uint256 indexed tradeId, bytes32 indexed lotKey);
    event DisputeResolved(uint256 indexed tradeId, bytes32 indexed lotKey, bool toSeller);
    event Refunded(uint256 indexed tradeId, bytes32 indexed lotKey, uint256 amount);
    event Withdrawn(address indexed account, uint256 amount);

    // ------------------------------------------------------------------
    // Error (lebih hemat gas dan lebih jelas daripada pesan teks)
    // ------------------------------------------------------------------
    error ZeroAddress();
    error InvalidInput();
    error LotAlreadyExists(string lotId);
    error LotNotFound(string lotId);
    error NotLotOwner();
    error LotHasActiveTrade();
    error TradeNotFound(uint256 tradeId);
    error WrongStatus(Status current);
    error NotBuyer();
    error NotSeller();
    error NotAuthorizedSigner();
    error AlreadyAttested();
    error DeadlinePassed();
    error DeadlineNotPassed();
    error ReleaseNotAllowed();
    error NothingToWithdraw();

    /// @param token_ alamat token pembayaran (MockStablecoin)
    /// @param treasury_ penerima fee platform
    /// @param attestationWindow_ detik untuk atestasi setelah dana masuk (demo: 600)
    /// @param confirmationWindow_ detik untuk konfirmasi setelah dokumen kirim (demo: 300)
    constructor(IERC20 token_, address treasury_, uint256 attestationWindow_, uint256 confirmationWindow_) {
        if (address(token_) == address(0) || treasury_ == address(0)) revert ZeroAddress();
        if (attestationWindow_ == 0 || confirmationWindow_ == 0) revert InvalidInput();
        paymentToken = token_;
        treasury = treasury_;
        attestationWindow = attestationWindow_;
        confirmationWindow = confirmationWindow_;
        // Admin hanya bisa memberi/mencabut peran. Tidak ada fungsi admin untuk memindahkan dana.
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
    }

    // ------------------------------------------------------------------
    // Registri lot
    // ------------------------------------------------------------------

    /// @notice Koperasi mendaftarkan lot baru beserta hash dokumennya.
    function registerLot(string calldata lotId, bytes32 metadataHash) external onlyRole(KOPERASI_ROLE) {
        if (bytes(lotId).length == 0 || bytes(lotId).length > 64 || metadataHash == bytes32(0)) revert InvalidInput();
        bytes32 key = lotKeyOf(lotId);
        if (_lots[key].owner != address(0)) revert LotAlreadyExists(lotId);

        _lots[key] = Lot({lotId: lotId, owner: msg.sender, metadataHash: metadataHash, registeredAt: uint64(block.timestamp), activeTradeId: 0});
        _lotKeys.push(key);
        emit LotRegistered(key, lotId, msg.sender, metadataHash);
    }

    // ------------------------------------------------------------------
    // Escrow
    // ------------------------------------------------------------------

    /// @notice Koperasi pemilik lot membuat penawaran trade untuk satu pembeli.
    /// @param deadline batas waktu (timestamp) pembeli harus mendanai trade ini.
    /// @dev Satu lot hanya boleh punya satu trade aktif. Lot yang dananya sudah
    ///      dikembalikan (Refunded) boleh ditawarkan lagi; lot yang sudah Released tidak.
    function createTrade(string calldata lotId, address buyer, uint256 amount, uint64 deadline)
        external
        onlyRole(KOPERASI_ROLE)
        returns (uint256 tradeId)
    {
        bytes32 key = lotKeyOf(lotId);
        Lot storage lot = _lots[key];
        if (lot.owner == address(0)) revert LotNotFound(lotId);
        if (lot.owner != msg.sender) revert NotLotOwner();
        if (buyer == address(0)) revert ZeroAddress();
        if (buyer == msg.sender || amount == 0 || deadline <= block.timestamp) revert InvalidInput();
        if (lot.activeTradeId != 0 && _trades[lot.activeTradeId].status != Status.Refunded) revert LotHasActiveTrade();

        tradeId = ++tradeCount;
        Trade storage t = _trades[tradeId];
        t.lotKey = key;
        t.seller = msg.sender;
        t.buyer = buyer;
        t.amount = amount;
        t.fundingDeadline = deadline;
        t.status = Status.Created;
        lot.activeTradeId = tradeId;

        emit TradeCreated(tradeId, key, msg.sender, buyer, amount, deadline);
    }

    /// @notice Pembeli yang ditunjuk menyetor dana ke escrow.
    /// @dev Pembeli harus lebih dulu memanggil approve() di kontrak token.
    ///      Sejak titik ini harga dan tenggat tidak bisa diubah: kontrak memang
    ///      tidak menyediakan fungsi untuk mengubahnya.
    function fundTrade(uint256 tradeId) external nonReentrant {
        Trade storage t = _getTrade(tradeId);
        if (msg.sender != t.buyer) revert NotBuyer();
        if (t.status != Status.Created) revert WrongStatus(t.status);
        if (block.timestamp > t.fundingDeadline) revert DeadlinePassed();

        // Ubah status dulu, baru pindahkan token ("checks-effects-interactions").
        t.status = Status.Funded;
        t.attestDeadline = uint64(block.timestamp + attestationWindow);
        paymentToken.safeTransferFrom(msg.sender, address(this), t.amount);

        emit TradeFunded(tradeId, t.lotKey, t.attestDeadline);
    }

    /// @notice Salah satu dari tiga pihak menandatangani hash skor mutu.
    /// @dev Kursi ditentukan dari alamat pengirim:
    ///      penjual lot -> Koperasi, pembeli trade -> Pembeli, pemegang QGRADER_ROLE -> Q-grader.
    ///      Satu alamat hanya bisa mengisi satu kursi per trade, jadi satu orang
    ///      tidak bisa memenuhi 2 dari 3 sendirian.
    function attest(string calldata lotId, bytes32 scoreHash) external {
        if (scoreHash == bytes32(0)) revert InvalidInput();
        bytes32 key = lotKeyOf(lotId);
        Lot storage lot = _lots[key];
        if (lot.owner == address(0)) revert LotNotFound(lotId);
        uint256 tradeId = lot.activeTradeId;
        if (tradeId == 0) revert TradeNotFound(0);
        Trade storage t = _trades[tradeId];

        if (t.status == Status.Funded) {
            if (block.timestamp > t.attestDeadline) revert DeadlinePassed();
        } else if (t.status != Status.Attested) {
            // Tanda tangan ketiga masih boleh setelah Attested, selama barang belum dikirim.
            revert WrongStatus(t.status);
        }
        if (_hasAttested[tradeId][msg.sender]) revert AlreadyAttested();

        Signer seat;
        if (msg.sender == t.seller) seat = Signer.Koperasi;
        else if (msg.sender == t.buyer) seat = Signer.Pembeli;
        else if (hasRole(QGRADER_ROLE, msg.sender)) seat = Signer.QGrader;
        else revert NotAuthorizedSigner();
        if (_attestations[tradeId][seat].signer != address(0)) revert AlreadyAttested();

        _attestations[tradeId][seat] = Attestation({signer: msg.sender, scoreHash: scoreHash, at: uint64(block.timestamp)});
        _hasAttested[tradeId][msg.sender] = true;
        t.attestationCount += 1;
        emit Attested(tradeId, key, seat, msg.sender, scoreHash, t.attestationCount);

        if (t.status == Status.Funded && t.attestationCount >= REQUIRED_ATTESTATIONS) {
            t.status = Status.Attested;
            emit TradeAttested(tradeId, key);
        }
    }

    /// @notice Penjual mencatat hash dokumen pengiriman. Batas konfirmasi mulai berjalan.
    function recordShipment(uint256 tradeId, bytes32 docHash) external {
        Trade storage t = _getTrade(tradeId);
        if (msg.sender != t.seller) revert NotSeller();
        if (t.status != Status.Attested) revert WrongStatus(t.status);
        if (docHash == bytes32(0)) revert InvalidInput();

        t.shipmentHash = docHash;
        t.confirmDeadline = uint64(block.timestamp + confirmationWindow);
        t.status = Status.Shipped;
        emit ShipmentRecorded(tradeId, t.lotKey, docHash, t.confirmDeadline);
    }

    /// @notice Pembeli menyatakan barang sudah diterima.
    function confirmReceipt(uint256 tradeId) external {
        Trade storage t = _getTrade(tradeId);
        if (msg.sender != t.buyer) revert NotBuyer();
        if (t.status != Status.Shipped) revert WrongStatus(t.status);
        t.receiptConfirmed = true;
        emit ReceiptConfirmed(tradeId, t.lotKey);
    }

    /// @notice Siapa saja boleh mencairkan dana, setelah pembeli konfirmasi atau batas waktu lewat.
    function release(uint256 tradeId) external {
        Trade storage t = _getTrade(tradeId);
        // Status Released/Refunded/Disputed tidak lolos baris ini, jadi release dua kali ditolak.
        if (t.status != Status.Shipped) revert WrongStatus(t.status);
        if (!t.receiptConfirmed && block.timestamp <= t.confirmDeadline) revert ReleaseNotAllowed();
        _payoutToSeller(tradeId, t);
    }

    /// @notice Pembeli membuka sengketa, sebelum dana dicairkan.
    function openDispute(uint256 tradeId) external {
        Trade storage t = _getTrade(tradeId);
        if (msg.sender != t.buyer) revert NotBuyer();
        if (t.status == Status.Shipped) {
            // Setelah konfirmasi atau setelah batas waktu, dana sudah boleh cair: sengketa ditutup.
            if (t.receiptConfirmed) revert WrongStatus(t.status);
            if (block.timestamp > t.confirmDeadline) revert DeadlinePassed();
        } else if (t.status != Status.Funded && t.status != Status.Attested) {
            revert WrongStatus(t.status);
        }
        t.status = Status.Disputed;
        emit DisputeOpened(tradeId, t.lotKey);
    }

    /// @notice Arbiter (simulasi) memutuskan sengketa: dana ke penjual atau kembali ke pembeli.
    function resolveDispute(uint256 tradeId, bool toSeller) external onlyRole(ARBITER_ROLE) {
        Trade storage t = _getTrade(tradeId);
        if (t.status != Status.Disputed) revert WrongStatus(t.status);
        emit DisputeResolved(tradeId, t.lotKey, toSeller);
        if (toSeller) _payoutToSeller(tradeId, t);
        else _refundBuyer(tradeId, t);
    }

    /// @notice Siapa saja boleh memicu refund jika atestasi tidak terpenuhi sampai tenggat.
    function refund(uint256 tradeId) external {
        Trade storage t = _getTrade(tradeId);
        if (t.status != Status.Funded) revert WrongStatus(t.status);
        if (block.timestamp <= t.attestDeadline) revert DeadlineNotPassed();
        _refundBuyer(tradeId, t);
    }

    /// @notice Menarik seluruh saldo milik pengirim (pull payment).
    function withdraw() external nonReentrant {
        uint256 amount = withdrawable[msg.sender];
        if (amount == 0) revert NothingToWithdraw();
        withdrawable[msg.sender] = 0; // nolkan dulu sebelum transfer
        paymentToken.safeTransfer(msg.sender, amount);
        emit Withdrawn(msg.sender, amount);
    }

    // ------------------------------------------------------------------
    // Fungsi baca (dipakai website)
    // ------------------------------------------------------------------

    function lotKeyOf(string calldata lotId) public pure returns (bytes32) {
        return keccak256(bytes(lotId));
    }

    function getLot(string calldata lotId) external view returns (Lot memory) {
        Lot memory lot = _lots[lotKeyOf(lotId)];
        if (lot.owner == address(0)) revert LotNotFound(lotId);
        return lot;
    }

    function lotCount() external view returns (uint256) {
        return _lotKeys.length;
    }

    /// @notice Semua ID lot. Cukup untuk prototype dengan sedikit lot.
    function getAllLotIds() external view returns (string[] memory ids) {
        ids = new string[](_lotKeys.length);
        for (uint256 i = 0; i < _lotKeys.length; i++) {
            ids[i] = _lots[_lotKeys[i]].lotId;
        }
    }

    function getTrade(uint256 tradeId) external view returns (Trade memory) {
        return _getTrade(tradeId);
    }

    function getAttestation(uint256 tradeId, Signer seat) external view returns (Attestation memory) {
        return _attestations[tradeId][seat];
    }

    // ------------------------------------------------------------------
    // Internal
    // ------------------------------------------------------------------

    function _getTrade(uint256 tradeId) internal view returns (Trade storage t) {
        t = _trades[tradeId];
        if (t.seller == address(0)) revert TradeNotFound(tradeId);
    }

    function _payoutToSeller(uint256 tradeId, Trade storage t) internal {
        uint256 fee = (t.amount * FEE_BPS) / BPS_DENOMINATOR;
        uint256 sellerAmount = t.amount - fee;
        t.status = Status.Released; // status akhir: tidak ada fungsi yang menerima Released
        withdrawable[t.seller] += sellerAmount;
        withdrawable[treasury] += fee;
        emit Released(tradeId, t.lotKey, sellerAmount, fee);
    }

    function _refundBuyer(uint256 tradeId, Trade storage t) internal {
        t.status = Status.Refunded; // status akhir
        withdrawable[t.buyer] += t.amount;
        emit Refunded(tradeId, t.lotKey, t.amount);
    }
}
