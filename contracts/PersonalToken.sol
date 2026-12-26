// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title Simple personal ERC-20 test token (TOKEN_A / TOKEN_B / TOKEN_C)
/// @notice Use only if a member's existing token does not meet the rules.
///         Fixed supply minted once to the deployer; no owner, no mint, no tax, no blocking.
contract PersonalToken is ERC20 {
    /// @param name_        e.g. "Derin Token"
    /// @param symbol_      e.g. "DRN"
    /// @param wholeTokens  supply in whole tokens, e.g. 1000000 (18 decimals are added)
    constructor(string memory name_, string memory symbol_, uint256 wholeTokens) ERC20(name_, symbol_) {
        _mint(msg.sender, wholeTokens * 10 ** decimals());
    }
}
