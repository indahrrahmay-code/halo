// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title MockStablecoin (TOKEN UJI, TANPA NILAI)
/// @notice Token ERC-20 untuk demo di testnet. Siapa saja bisa mencetak (mint)
///         dalam jumlah terbatas per panggilan, supaya pembeli bisa mencoba escrow.
/// @dev Bukan stablecoin sungguhan dan tidak punya nilai. Jangan dipakai di mainnet.
contract MockStablecoin is ERC20 {
    /// @notice Batas mint per panggilan: 100.000 token.
    uint256 public constant MAX_MINT = 100_000 * 10 ** 6;

    error MintTooLarge();

    constructor() ERC20("Mock USD Coin (uji)", "mUSDC") {}

    /// @dev 6 desimal, seperti stablecoin pada umumnya. 1 mUSDC = 1_000_000 satuan terkecil.
    function decimals() public pure override returns (uint8) {
        return 6;
    }

    /// @notice "Keran" token uji.
    function mint(address to, uint256 amount) external {
        if (amount > MAX_MINT) revert MintTooLarge();
        _mint(to, amount);
    }
}
