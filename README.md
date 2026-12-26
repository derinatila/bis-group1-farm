# Group token and liquidity staking (GROUP1 · Uniswap v2 · Sepolia)

BIS practical work `bis30102026`. The task is written for a 3-person group. This submission was done **individually by Derin Atila (Group 1)**, playing all three roles with separate MetaMask test wallets. It builds a small DeFi system on Ethereum Sepolia: one shared reward token (GROUP1), three Uniswap v2 pools (each member's token / GROUP1), one LP staking contract (GroupFarm) and one web app.

```
Personal token + GROUP1 → Uniswap v2 pool → LP tokens → GroupFarm → GROUP1 rewards
```

| Item | Link |
|---|---|
| Staking web app | https://derinatila.github.io/bis-group1-farm/ |
| Liquidity page | https://derinatila.github.io/bis-group1-farm/liquidity.html |
| Source code | https://github.com/derinatila/bis-group1-farm |
| GROUP1 | https://sepolia.etherscan.io/token/0x8b01Ab433EA574A2Ca96F35652fA890215d7a551 |
| Final GroupFarm | https://sepolia.etherscan.io/address/0x0FeFa818Fd011858cfd7Bde057dd0B7b2783119E |

## Files

| File | Purpose |
|---|---|
| `contracts/GroupToken.sol` | GROUP1: 100,000,000 supply, 18 decimals, minted once, no mint/tax/blocking |
| `contracts/PersonalToken.sol` | Simple ERC-20 for a member whose existing token does not meet the rules |
| `contracts/GroupFarm.sol` | Staking for 3 fixed LP tokens, rewards in GROUP1 |
| `index.html`, `app.js` | Staking page (wallet, campaign, pool cards, Approve/Stake/Withdraw/Claim, Claim all) |
| `liquidity.html`, `liquidity.js` | Liquidity management via the official Uniswap v2 Router02 |
| `config.js` | All addresses + ABIs (fill in after deploying) |
| `style.css` | Layout (desktop + mobile) |
| `REPORT.md` | Short report (work division, problems, rewards, risks) |
| `SEPOLIA_RECORD.md` | Early deployment record |

Compiler: Solidity 0.8.x (`^0.8.20`, Remix). Library: OpenZeppelin Contracts 5.x (`ERC20`, `SafeERC20`, `ReentrancyGuard`), imported by Remix from npm. Front end: ethers.js 6.13.4 (CDN).
Uniswap v2 on Sepolia (official docs): Factory `0xF62c03E08ada871A0bEb309762E260a7a6a880E6`, Router02 `0xeE567Fe1712Faf6149d80dA1E6934E354124CfE3`.

## Roles (individual work)

| Role from the task | Done by | Wallet |
|---|---|---|
| Student 1 – GROUP1, distribution, address register | Derin Atila | Account 1 `0x441c…C725` |
| Student 2 – GroupFarm and reward calculation | Derin Atila | Account 1 (owner) |
| Student 3 – web app and wallet integration | Derin Atila | – |
| Pool owners / stakers | Derin Atila | Account 1 (DRN pool, TOKC pool), Account 2 `0x51B5…0A58` (TOKB pool) |

Account 3 `0x2445…5983` received 100,000 GROUP1 ([0xebdc6752…](https://sepolia.etherscan.io/tx/0xebdc67527a96870317df9f8c4ac6405c870f73702b042179823ca2ba79704af6)) and test ETH, but could not be connected to the dApp page, so the TOKC token and pool were created from Account 1 instead.

## 1. Personal tokens (all from `PersonalToken.sol`, fixed supply, no owner/mint/tax/blocking)

| Token | Name / symbol | Address | Decimals | Supply | Deployer | Deploy tx |
|---|---|---|---|---|---|---|
| TOKEN_A | Derin Token / DRN | [`0x4c584Efe721ce3C0C8F8e0Cdc81e487552936763`](https://sepolia.etherscan.io/address/0x4c584Efe721ce3C0C8F8e0Cdc81e487552936763) | 18 | 1,000,000 | Account 1 | [0x3390e491…](https://sepolia.etherscan.io/tx/0x3390e49173099d63ab13b2e0db4b5b8dc0d3a844028ce78aff9c3a84ea1a5f84) |
| TOKEN_B | Token B / TOKB | [`0xc16523E0f20739F0CFb59b46D53111DbeCc1369B`](https://sepolia.etherscan.io/address/0xc16523E0f20739F0CFb59b46D53111DbeCc1369B) | 18 | 1,000,000 | Account 2 | [0xb2e09721…](https://sepolia.etherscan.io/tx/0xb2e09721b04aadb109cba7c9d99e2938e456a9d9eb0d479bc7c72be2401b3652) |
| TOKEN_C | Token C / TOKC | [`0x14AAB89A79a14aaF0dF86061Dc15d1bee07B9a2b`](https://sepolia.etherscan.io/address/0x14AAB89A79a14aaF0dF86061Dc15d1bee07B9a2b) | 18 | 1,000,000 | Account 1 | [0x47d64033…](https://sepolia.etherscan.io/tx/0x47d640332dc53e5cf8d30bdf1fb760c0dc592806b51fc1ebe38f017024472543) |

## 2. GROUP1 token and distribution

`GroupToken("Group 1 Token","GROUP1")` → [`0x8b01Ab433EA574A2Ca96F35652fA890215d7a551`](https://sepolia.etherscan.io/address/0x8b01Ab433EA574A2Ca96F35652fA890215d7a551), deploy tx [0xa662fbc2…](https://sepolia.etherscan.io/tx/0xa662fbc2c0165814dd23f93724e68dde1db54f1aefecb3de5546818d19d7f573). Total supply 100,000,000, 18 decimals, all minted to Account 1.

| Use | GROUP1 | Holder / tx |
|---|---|---|
| DRN pool liquidity | 100,000 | Account 1 (added directly to the pool) |
| TOKB pool liquidity | 100,000 | Account 2 / [0x02d7e873…](https://sepolia.etherscan.io/tx/0x02d7e873ae1c332042885bb5bf216c20f3e52279f2a9552450384b5fa40cdda7) |
| TOKC pool liquidity | 100,000 | Account 1 (added directly to the pool) |
| Account 3 (unused, see Roles) | 100,000 | Account 3 / [0xebdc6752…](https://sepolia.etherscan.io/tx/0xebdc67527a96870317df9f8c4ac6405c870f73702b042179823ca2ba79704af6) |
| Test farm fund (6-minute campaign) | 6,000 | test farm / [0x3c1d5892…](https://sepolia.etherscan.io/tx/0x3c1d5892776475da2c7c2b2561a7fef485259af44a8a4fb01c680c59cd6f3d35) |
| Final farm fund | 120,000 | final GroupFarm / [0xf4fa5cd7…](https://sepolia.etherscan.io/tx/0xf4fa5cd7679371be43f7d1370ddaaef9f22cce7c1dbd5d819b8b1f41df5c2e3b) |
| Reserve (not used) | 99,474,000 + test-farm rewards returned to wallets | Account 1 |
| **Total supply** | **100,000,000** | |

## 3. Uniswap v2 pools (Factory `0xF62c…80E6`, Router02 `0xeE56…CfE3`)

| Pool | GROUP1 | Personal token | Start price (GROUP1 per token) | Pair address | LP received | createPair tx | addLiquidity tx |
|---|---|---|---|---|---|---|---|
| DRN / GROUP1 | 100,000 | 100,000 | 1 | [`0x095420e8aD6f9C8Bff00cF96EbB3510b3d3bf36c`](https://sepolia.etherscan.io/address/0x095420e8aD6f9C8Bff00cF96EbB3510b3d3bf36c) | 99,999.999… (Account 1) | [0xfb5cc093…](https://sepolia.etherscan.io/tx/0xfb5cc0935d2b2d20a5e2c0d2e305385439196722ddf27a5c9101edde6e11fbdf) | [0xa1f99c2b…](https://sepolia.etherscan.io/tx/0xa1f99c2bd675c2a0d8e9c643e76b6ec5f97110f9ee24faae6a5dd7cab2c1333e) |
| TOKB / GROUP1 | 100,000 | 200,000 | 0.5 | [`0xB0B7D1ABBB8d66e2Ed10580a36c15036379FD928`](https://sepolia.etherscan.io/address/0xB0B7D1ABBB8d66e2Ed10580a36c15036379FD928) | 141,421.356… (Account 2) | [0xb379b32d…](https://sepolia.etherscan.io/tx/0xb379b32de997d8bef0a97866428dc278c7208cd0af1a4da4adaa64e6015cc283) | [0x5d9e0f7c…](https://sepolia.etherscan.io/tx/0x5d9e0f7c6a7bd3179c0bb4d603a1db38d8fa45b4c522a3ac0c33cefc0b6600ad) |
| TOKC / GROUP1 | 100,000 | 50,000 | 2 | [`0x9B2CF0cE032b86785A606d4301D926Cc90547F3a`](https://sepolia.etherscan.io/address/0x9B2CF0cE032b86785A606d4301D926Cc90547F3a) | 70,710.678… (Account 1) | [0x48761135…](https://sepolia.etherscan.io/tx/0x487611351085f2375a25ff4ad1fa2e721724a40fb76c2e01ab29d69b9844b091) | [0x45923a20…](https://sepolia.etherscan.io/tx/0x45923a20cda779b56f62b4ff3e08f1e3d0f01010686a9f4af27a29ad77096d4b) |

Start price = GROUP1 amount ÷ personal token amount. LP received = √(amountA × amountB) − 1000 wei (minimum liquidity locked forever). These are v2 ERC-20 LP tokens, not v3/v4 NFT positions. Each pair was created with `Factory.createPair` first and then filled with `Router02.addLiquidity` (see report: pair creation inside the router ran out of gas on Sepolia).

## 4. GroupFarm

| Farm | Address | Settings | Deploy | Fund | startSession |
|---|---|---|---|---|---|
| Test (6 min) | [`0xdbe0B40e15adE458C1257eD8D813e3F47758bCd1`](https://sepolia.etherscan.io/address/0xdbe0B40e15adE458C1257eD8D813e3F47758bCd1) | 360 s, 2,000 per pool | [0x2f6ccdef…](https://sepolia.etherscan.io/tx/0x2f6ccdef4948ebad0e2501c81e86049a1bb25a0c1fb1186710e6dd2e90d928fe) | [0x3c1d5892…](https://sepolia.etherscan.io/tx/0x3c1d5892776475da2c7c2b2561a7fef485259af44a8a4fb01c680c59cd6f3d35) | [0xd82eb7fe…](https://sepolia.etherscan.io/tx/0xd82eb7fe2b052ca3ec010c591bb13e1ebc104254cc98f54ac4bb800a4707f460) |
| **Final (120 min)** | [`0x0FeFa818Fd011858cfd7Bde057dd0B7b2783119E`](https://sepolia.etherscan.io/address/0x0FeFa818Fd011858cfd7Bde057dd0B7b2783119E) | 7,200 s, 40,000 per pool | [0x4532cd2a…](https://sepolia.etherscan.io/tx/0x4532cd2a75f299222421d3b64487078d59b0ef1fde4e73c30d82dd67bfd100bd) | [0xf4fa5cd7…](https://sepolia.etherscan.io/tx/0xf4fa5cd7679371be43f7d1370ddaaef9f22cce7c1dbd5d819b8b1f41df5c2e3b) | [0xb4a4fc58…](https://sepolia.etherscan.io/tx/0xb4a4fc58b952be75b10e48ec895a9aaebb4737db51974034f240e46f2ca328d6) |

Pools in both farms: poolId 0 = DRN/GROUP1, 1 = TOKB/GROUP1, 2 = TOKC/GROUP1.

Constructor: `GroupFarm(GROUP1, [LP_A, LP_B, LP_C], duration, poolBudget)`

| Setting | Final | Short test |
|---|---|---|
| duration | `7200` (120 min) | `360` (6 min) |
| poolBudget | `40000000000000000000000` (40,000 GROUP1) | `2000000000000000000000` (2,000) |
| total fund (3 × budget) | 120,000 GROUP1 | 6,000 |
| reward per pool per 3 min | 1,000 GROUP1 | 1,000 |

Steps: deploy → transfer exactly `totalFund()` GROUP1 to the farm address → owner calls `startSession()` (it reverts until the fund is fully deposited and works only once).

Functions: `startSession()`, `stake(poolId, amount)`, `withdraw(poolId, amount)`, `claim(poolId)`, `claimAll()`, `earned(account, poolId)`; helpers `earnedAll`, `poolInfo`, `userInfo`.

### How rewards are calculated

Every pool has its own accumulator `rewardPerToken`. For a time interval Δt in which the pool holds `totalStaked` LP:

```
rewardPerToken += Δt × poolBudget / duration / totalStaked
earned(user)   = staked(user) × (rewardPerToken − user.paid) + user.booked
```

So reward is proportional to LP amount × time. Example (from the task): in one 3-minute interval A has 100 LP and B 300 LP in the same pool → A gets 1000 × 100/400 = 250, B gets 750 GROUP1. LP of different pools are never compared, because every pool has its own budget and accumulator.

### How each mandatory rule is met

| Requirement | Implementation |
|---|---|
| Start once, only when fully funded | `require(!started)` and `balanceOf(farm) >= totalFund()` in `startSession` |
| Fixed LP addresses | set in the constructor, pools chosen only by `poolId` 0–2; no function accepts a token address |
| No rewards before start or after end | `rewardPerToken` returns the stored value before start; time is capped at `endTime` |
| Empty-pool time is not given to the next staker | when `totalStaked == 0` nothing accrues, and `lastUpdateTime` still moves forward |
| Stake/withdraw book earnings first | both call `_update` before changing balances |
| A reward cannot be claimed twice | `rewards` set to 0 before the transfer; `nonReentrant` |
| Owner cannot take LP or earned rewards | the contract has no owner withdrawal function at all |
| No loop over participants | accumulator pattern; only loops over the fixed 3 pools |
| Reward fund and staked principal kept apart | rewards are GROUP1; principal is LP, tracked in `totalStaked`/`staked` |
| Claim and withdraw at any time, also after the campaign | no time checks in `claim`/`withdraw` |

## 5. Web app

- `index.html`: wallet address and network check (switches to Sepolia), GROUP1 balance, campaign status, start, end, time left, total reward + **Claim all**; one card per pool with pair name, LP address, LP in wallet, your stake, total stake, earned GROUP1, amount input and **Approve / Stake / Withdraw / Claim**, link to liquidity management.
- `liquidity.html`: pair address from the factory, reserves, price, LP balance, add and remove liquidity.
- Transaction status on both pages: *waiting for wallet confirmation → sent → executed / failed*. A sent transaction is not shown as successful until its receipt has status 1.

Published with GitHub Pages from `main` / `(root)` (links at the top of this README).

## 6. Cross tests

A separate test farm (360 s, 2,000 per pool, funded with 6,000 from the reserve) was run first; then the final 120-minute farm was deployed. Negative tests were done with `eth_call` (no transaction, no fee).

| # | Test | Expected | Actual result / tx |
|---|---|---|---|
| 1 | One staker alone | Whole pool reward for the active time | ✅ Test farm: Account 1 alone in pool 0 earned 1,400 GROUP1 = 2,000 × (360 − 108 s before staking)/360 – [0x713dc005…](https://sepolia.etherscan.io/tx/0x713dc005725bf9d28ebaef66ae30cce057b52420a72e5c910a0693b9f3ef97cb) |
| 2 | Second staker joins later | Nothing for the time before joining | ✅ Account 2 joined pool 1 at second 168 and earned 1,066.67 = 2,000 × 192/360 – [0x06e4a807…](https://sepolia.etherscan.io/tx/0x06e4a807a26e37fa2d61733c6ce360668ef9da1798d2e5f860d6649738ea097f) |
| 3 | Staking in several pools | Each pool counted independently | ✅ Account 1 staked in pools 0 and 2 at the same time; each pool paid from its own 2,000 budget (1,400 and 1,333.33) |
| 4 | Partial withdraw | Later reward matches the smaller stake | ✅ Account 1 withdrew half of pool 2 at second 300; reward per LP doubled for the rest of the campaign (single staker, so the pool rate stayed 2,000/360 per s) – [0xd59e5814…](https://sepolia.etherscan.io/tx/0xd59e581450bb9dcce6b522f14b2b7b1f92477a4973ad67352cefc01cc9576423) |
| 5 | Claim twice | Second claim reverts | ✅ claimAll [0xd9ff9645…](https://sepolia.etherscan.io/tx/0xd9ff9645ec0ed49d9703e1add1dc678fe16424a1e96ae97587f075af98b9dbcf) / [0x3d1a6411…](https://sepolia.etherscan.io/tx/0x3d1a6411ab5a0919be8bdc0f02ff926eab665c185eb08c910fb56b03e1e0e402); a second claimAll (eth_call) reverted "Nothing to claim" for both accounts |
| 6 | Empty pool | Empty-period reward not given to the next staker | ✅ Pool 1 was empty for 168 s; the late staker got only 1,066.67 of 2,000. 2,200 GROUP1 (empty-pool time) stayed unpaid in the test farm |
| 7 | After the end | No new rewards; claim and withdraw still work | ✅ earned() identical 15 s apart after endTime; claims and withdrawals after the end succeeded – [0xcbebcc48…](https://sepolia.etherscan.io/tx/0xcbebcc4860a00954bbd3deb52d6fd38634b9cb2d6b150b351e59b4209ce9a3f3), [0x11251665…](https://sepolia.etherscan.io/tx/0x1125166580b21b86cda35ce956c321da1c4fcd7eef86200279f4f0f6c527cb02), [0x5337175c…](https://sepolia.etherscan.io/tx/0x5337175c56e4a31c817be4243c9704a238df1775c96faf2a5214d35bf66099fc) |
| 8 | Wrong token | Not possible | ✅ `stake(3, …)` (eth_call) reverted "Unknown pool"; LP addresses are fixed in the constructor |
| 9 | Fund check | totalClaimed + earned ≤ fund | ✅ Test farm: totalClaimed 3,800 ≤ 6,000; 2,200 left in the contract. Final farm: 119,066.67 ≤ 120,000 (see below) |
| 10 | Start twice / not owner | Reverts | ✅ Final farm (eth_call): "Session already started"; Account 2: "Only owner". "Fund not fully deposited" is enforced by `require` (both farms were funded before start, so it was not triggered on-chain) |
| 11 | Decimals and rounding | Rounding down, in favour of the fund | ✅ e.g. 399.999999999999999996 instead of 400 – the last wei is lost by integer division, never overpaid |
| 12 | Principal recovery | All LP back after withdraw | ✅ Test farm: all LP returned to the wallets (100,000 / 141,421.36 / 70,710.68). Final farm: all LP withdrawn and 10,000 LP of pool 0 removed through the Router (10,000 DRN + 10,000 GROUP1 back), see below |

### Final 120-minute campaign

Started [0xb4a4fc58…](https://sepolia.etherscan.io/tx/0xb4a4fc58b952be75b10e48ec895a9aaebb4737db51974034f240e46f2ca328d6) (startTime 1797588588, endTime 1797595788). Stakes: pool 0 Account 1 [0x7b5efc91…](https://sepolia.etherscan.io/tx/0x7b5efc91512018f873eae30c4c80ccb916c824440c42fd6bfa68fdaa92990559), pool 2 Account 1 [0x182ac79b…](https://sepolia.etherscan.io/tx/0x182ac79bed42a6e0fb408b8d7734b02c3077fcc853ee4f8edddf52878d394901), pool 1 Account 2 [0x1b0182d4…](https://sepolia.etherscan.io/tx/0x1b0182d4b2a1fc9edb031a6a190c44af32da0b900c45c6ddbe9fca642be01a94).

Results after the end (transactions sent on 26 December 2026, after endTime):

| Step | Account | Result | Tx |
|---|---|---|---|
| claimAll | Account 1 | 79,533.33 GROUP1 (pool 0 + pool 2) | [0x06ced3d7…](https://sepolia.etherscan.io/tx/0x06ced3d79844a7914d0b6d86fe98f6d9658c4295ff4ac5d5d9acda010f81e51e) |
| withdraw pool 0 | Account 1 | 99,999.999… LP back | [0xfd955ab2…](https://sepolia.etherscan.io/tx/0xfd955ab2168057bbcfd6360b10a25e1b9d7ca6a9aef8918e45f3d74120121755) |
| withdraw pool 2 | Account 1 | 70,710.678… LP back | [0xd09a9243…](https://sepolia.etherscan.io/tx/0xd09a9243c99b5ee7d4e80c73952e53dde961e4c29802d2fdde223632647e7405) |
| claimAll | Account 2 | 39,533.33 GROUP1 (pool 1) | [0x7eb7b919…](https://sepolia.etherscan.io/tx/0x7eb7b9197309591aa14a2bb5635926e45691ccd3cb5f519841d09f997a5de46d) |
| withdraw pool 1 | Account 2 | 141,421.356… LP back | [0xa617f2b0…](https://sepolia.etherscan.io/tx/0xa617f2b08780fb14a7d0b0691852d195dd274232d2b6355568f8c7e5d63dcf21) |
| approve LP0 → Router | Account 1 | 10,000 LP | [0xe8849148…](https://sepolia.etherscan.io/tx/0xe884914805dbafcfc2975f81452b337f26650b5a0ec3fad4283bcce02c1f6b31) |
| removeLiquidity pool 0 | Account 1 | 10,000 LP burned → 10,000 DRN + 10,000 GROUP1 back (principal recovery, test 12) | [0x343fb64b…](https://sepolia.etherscan.io/tx/0x343fb64b95b34de5f745d72f81d4c00aab58932bf4ed435f2d9f7dbdd97d96ac) |

Fund check for the final farm: `totalClaimed` = 119,066.666… GROUP1 ≤ 120,000. The remaining 933.33 GROUP1 is the budget for the seconds before each pool's first stake (each pool was empty for a short time after `startSession`); by design it is not given to anyone (test 6). No LP is left staked in the farm.

## 7. Submission list

- Three personal token addresses, GROUP1 address
- Three Uniswap v2 pair addresses, GroupFarm address
- Source code, compiler (0.8.x) and library versions (OpenZeppelin 5.x, ethers 6.13.4)
- Tests and results (table above)
- Web code and published URL
- Funding tx and test tx hashes
- Short report (`REPORT.md`)

## AI tools

Code drafts were produced with an AI assistant (Claude). The author reviewed the code and ran the deployment and tests on Sepolia.
