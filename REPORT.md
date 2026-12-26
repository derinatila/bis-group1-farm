# Report: Group token and liquidity staking

Group 1 · Done individually by Derin Atila (all three roles, separate MetaMask test wallets: Account 1 `0x441c…C725`, Account 2 `0x51B5…0A58`).

## 1. Work distribution

The task is designed for three students. I did it alone and played every role:

- Role 1: deployed GROUP1 (100,000,000, 18 decimals), distributed 100,000 GROUP1 for each pool, 6,000 to the test farm and 120,000 to the final farm, and kept the address register (README).
- Role 2: deployed and tested GroupFarm (a 6-minute test farm, then the 120-minute final farm).
- Role 3: configured and published the staking page and the liquidity page.
- Three personal tokens (DRN, TOKB, TOKC) and three TOKEN/GROUP1 pools were created from two wallets, so that a second, independent staker (Account 2) could be tested.

## 2. Problems and solutions

| Problem | Solution |
|---|---|
| `Router02.addLiquidity` for a new pair reverted (tx `0x0b829bda…`). On Sepolia, creating a pair costs ~18.4M gas, more than the router call could use. | Called `Factory.createPair` separately with a high gas limit (~18.4M gas used), then `Router02.addLiquidity` (~0.8M gas) worked. |
| MetaMask's default priority fee (1.5 gwei) made each contract deploy cost ~0.0094 SepoliaETH, so the wallet ran low. | Set priority fee 0.01 gwei and max base fee 0.02–0.1 gwei (the Sepolia base fee was ≈0.001 gwei). Deploys then cost ~0.00007 SepoliaETH. |
| Fixed gas limits that are normal on mainnet (21,000 for an ETH transfer, 120,000 for `approve`) ran out of gas: sending ETH to a new address needed ~207,000 gas, `approve` ~130,000. | Every transaction was first simulated with `estimateGas` and sent with a 30–100 % margin. The failed attempts are visible on Etherscan and cost only tiny fees. |
| MetaMask showed "Insufficient funds" although the wallet had enough Sepolia ETH (it checks gas limit × max fee against the balance). | Lowered the max fee and moved some test ETH from Account 2 to Account 1. |
| Sending several transactions from one account at the same time made MetaMask drop one of them. | Sent transactions one after another, waiting for each receipt. |
| A third wallet could not be connected to the dApp page. | The third token and pool (TOKC) were created from Account 1; the 100,000 GROUP1 sent to Account 3 stayed unused. |

## 3. Where do the rewards come from?

The rewards are not created by the farm. They come from the 120,000 GROUP1 the group transferred into the contract before the start. The farm only spreads this fixed fund over 120 minutes: 40,000 per pool, or 1,000 GROUP1 per pool every 3 minutes. When the fund is spent, there are no more rewards. Trading fees of the Uniswap pools stay in the pools and are not part of the farm reward.

## 4. Effect of additional stakers

Each pool pays a fixed amount per second, split by staked LP. When more LP is staked in a pool, each LP gets a smaller share. Example: alone with 100 LP you earn 1,000 GROUP1 per 3 minutes; if someone adds 300 LP, you earn only 250. A high reward rate at the start of a farm therefore says little about what a participant will actually receive later.

## 5. Risks of token owner rights

- Whoever holds the reserve (about 99,474,000 GROUP1, ≈99.5 % of supply, here Account 1) can sell it into the pools and push the GROUP1 price down sharply.
- A token with a mint function, a tax, a blacklist or rebasing could change balances or block transfers. That is why we used tokens with fixed supply and no admin functions, and why GroupFarm has no owner withdrawal function.
- The owner still controls when the campaign starts. Contracts are not audited, so bugs in them are possible.

## 6. Why a high nominal price does not show quality

The pool price is only the ratio of the two reserves that we chose ourselves (e.g. 100,000 GROUP1 against 50,000 TOKEN_C gives a "price" of 2). Anyone can create any price by choosing the amounts. Total supply × price can make a huge "market value", but the liquidity behind it is small, and a big sale would move the price a lot. Quality would show in real use, a sensible distribution, audited code and deep liquidity, not in the number.

## 7. Conclusion

Rewards in test tokens have no real money value, and this is not a promise of profit. The work showed how ERC-20 tokens, Uniswap v2 pools, LP tokens and a time-based reward contract connect, and why the rules have to be enforced in the contract and not in the web page.
