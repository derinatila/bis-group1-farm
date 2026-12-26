# GROUP token task – Sepolia record (Derin Atila, Account 1 `0x441c1B4240fb5e27F651e0ed3982FaE1DeCFC725`)

Network: Ethereum Sepolia (chainId 11155111). Compiler: solc 0.8.26 (Remix), OpenZeppelin ERC20 (v5).
Uniswap v2: Factory `0xF62c03E08ada871A0bEb309762E260a7a6a880E6`, Router02 `0xeE567Fe1712Faf6149d80dA1E6934E354124CfE3`.

## Tokens

| Token | Name / symbol | Address | Decimals | Supply | Admin rights | Deploy tx |
|---|---|---|---|---|---|---|
| GROUP1 | Group 1 Token / GROUP1 | `0x8b01Ab433EA574A2Ca96F35652fA890215d7a551` | 18 | 100,000,000 (all to deployer) | none (no owner, no mint, no tax, no blocking) | `0xa662fbc2c0165814dd23f93724e68dde1db54f1aefecb3de5546818d19d7f573` |
| Personal token (Derin) | Derin Token / DRN | `0x4c584Efe721ce3C0C8F8e0Cdc81e487552936763` | 18 | 1,000,000 (all to deployer) | none | `0x3390e49173099d63ab13b2e0db4b5b8dc0d3a844028ce78aff9c3a84ea1a5f84` |

## Pool DRN / GROUP1 (Uniswap v2)

- Pair: `0x095420e8aD6f9C8Bff00cF96EbB3510b3d3bf36c` (token0 = DRN, token1 = GROUP1)
- Reserves: 100,000 DRN + 100,000 GROUP1 → starting price 1 DRN = 1 GROUP1 (equal amounts).
- LP received by Derin: 99,999.999999999999999 LP (total supply 100,000; 1,000 wei locked as MINIMUM_LIQUIDITY).
- Transactions:
  - approve DRN → Router: `0xb01d58102adbf5f35f2d3dc2f4fb6418ece9b77d0dcec06ad73bdcfc6f93ed0b`
  - approve GROUP1 → Router: `0x2f6372a3d9ac00d4857c74b2ebc2f6ffde9c221bb46288265c76dd64a1f187cc`
  - Router.addLiquidity (1st attempt, reverted – pair creation inside the router ran out of gas): `0x0b829bda059ece616bb6ec2fb78f556a8c78b63714403d3b84e860839bfdf29c`
  - Factory.createPair (18,397,672 gas used): `0xfb5cc0935d2b2d20a5e2c0d2e305385439196722ddf27a5c9101edde6e11fbdf`
  - Router.addLiquidity 100,000 + 100,000: `0xa1f99c2bd675c2a0d8e9c643e76b6ec5f97110f9ee24faae6a5dd7cab2c1333e`

## Problems and solutions

- Contract deploys and pair creation on Sepolia need far more gas than expected (ERC-20 deploy ~6.3M gas, createPair ~18.4M gas). Router.addLiquidity tries to create the pair inside one call and reverted. Solution: call Factory.createPair separately with a high gas limit, then Router.addLiquidity (~0.8M gas).
- MetaMask's default priority fee (1.5 gwei) made each deploy cost ~0.0094 SepoliaETH. Solution: priority fee 0.01 gwei, max base fee 0.1 gwei (Sepolia base fee ≈ 0.001 gwei).
