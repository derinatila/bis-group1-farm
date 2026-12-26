// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title GROUP1 reward token (BIS DeFi group task)
/// @notice Fixed supply: 100,000,000 tokens, 18 decimals, minted once to the deployer.
///         No mint function, no owner, no transfer tax, no blocking.
contract GroupToken is ERC20 {
    uint256 public constant TOTAL_SUPPLY = 100_000_000 * 10 ** 18;

    /// @param name_   e.g. "Group 1 Token" (change to your group number)
    /// @param symbol_ e.g. "GROUP1"
    constructor(string memory name_, string memory symbol_) ERC20(name_, symbol_) {
        _mint(msg.sender, TOTAL_SUPPLY);
    }
}
