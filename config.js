// >>> Fill in your group's Sepolia addresses after deploying <<<
const CONFIG = {
  groupName: "GROUP1",
  groupToken: "0x8b01Ab433EA574A2Ca96F35652fA890215d7a551", // GROUP1 token
  farm: "0x0FeFa818Fd011858cfd7Bde057dd0B7b2783119E",       // GroupFarm (final, 120 min)
  pools: [
    // name shown on the card, personal token address, LP (Uniswap v2 pair) address
    { name: "DRN / GROUP1", token: "0x4c584Efe721ce3C0C8F8e0Cdc81e487552936763", lp: "0x095420e8aD6f9C8Bff00cF96EbB3510b3d3bf36c" },
    { name: "TOKB / GROUP1", token: "0xc16523E0f20739F0CFb59b46D53111DbeCc1369B", lp: "0xB0B7D1ABBB8d66e2Ed10580a36c15036379FD928" },
    { name: "TOKC / GROUP1", token: "0x14AAB89A79a14aaF0dF86061Dc15d1bee07B9a2b", lp: "0x9B2CF0cE032b86785A606d4301D926Cc90547F3a" },
  ],
  // Official Uniswap v2 deployment on Sepolia (docs: developers.uniswap.org/docs/protocols/v2/deployments)
  uniswapV2Factory: "0xF62c03E08ada871A0bEb309762E260a7a6a880E6",
  uniswapV2Router: "0xeE567Fe1712Faf6149d80dA1E6934E354124CfE3",
};

const SEPOLIA_CHAIN_ID = 11155111n;
const SEPOLIA_HEX = "0xaa36a7";
const ETHERSCAN = "https://sepolia.etherscan.io";

const ERC20_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function totalSupply() view returns (uint256)",
  "function balanceOf(address) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function transfer(address to, uint256 amount) returns (bool)",
];

const FARM_ABI = [
  "function started() view returns (bool)",
  "function startTime() view returns (uint256)",
  "function endTime() view returns (uint256)",
  "function duration() view returns (uint256)",
  "function poolBudget() view returns (uint256)",
  "function totalFund() view returns (uint256)",
  "function totalClaimed() view returns (uint256)",
  "function owner() view returns (address)",
  "function poolInfo(uint256 poolId) view returns (address lpToken, uint256 totalStaked)",
  "function userInfo(uint256 poolId, address account) view returns (uint256 staked, uint256 pending)",
  "function earned(address account, uint256 poolId) view returns (uint256)",
  "function earnedAll(address account) view returns (uint256)",
  "function startSession()",
  "function stake(uint256 poolId, uint256 amount)",
  "function withdraw(uint256 poolId, uint256 amount)",
  "function claim(uint256 poolId)",
  "function claimAll()",
  "event Staked(address indexed user, uint256 indexed poolId, uint256 amount)",
  "event Withdrawn(address indexed user, uint256 indexed poolId, uint256 amount)",
  "event RewardPaid(address indexed user, uint256 indexed poolId, uint256 amount)",
  "event SessionStarted(uint256 startTime, uint256 endTime, uint256 totalFund)",
];

const PAIR_ABI = [
  "function token0() view returns (address)",
  "function token1() view returns (address)",
  "function getReserves() view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)",
  "function balanceOf(address) view returns (uint256)",
  "function totalSupply() view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
];

const FACTORY_ABI = ["function getPair(address tokenA, address tokenB) view returns (address)"];

const ROUTER_ABI = [
  "function addLiquidity(address tokenA, address tokenB, uint amountADesired, uint amountBDesired, uint amountAMin, uint amountBMin, address to, uint deadline) returns (uint amountA, uint amountB, uint liquidity)",
  "function removeLiquidity(address tokenA, address tokenB, uint liquidity, uint amountAMin, uint amountBMin, address to, uint deadline) returns (uint amountA, uint amountB)",
];

// ---- shared helpers ----
const $ = (id) => document.getElementById(id);
const ZERO = "0x0000000000000000000000000000000000000000";
const short = (a) => (!a || a === ZERO ? "–" : a.slice(0, 6) + "…" + a.slice(-4));
const fmt = (v, d = 18, dp = 4) => Number(ethers.formatUnits(v, d)).toLocaleString("en-US", { maximumFractionDigits: dp });

function errText(e) {
  if (e?.code === "ACTION_REJECTED") return "cancelled in MetaMask.";
  return e?.reason || e?.revert?.args?.[0] || e?.shortMessage || e?.message || String(e);
}

// Connects MetaMask and checks Sepolia. Returns { provider, signer, account } or null.
async function connectWallet(statusEl) {
  if (!window.ethereum) { statusEl.textContent = "MetaMask is required."; return null; }
  const provider = new ethers.BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  const net = await provider.getNetwork();
  if (net.chainId !== SEPOLIA_CHAIN_ID) {
    statusEl.textContent = `Wrong network (chainId ${net.chainId}). Switching to Sepolia…`;
    try {
      await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: SEPOLIA_HEX }] });
    } catch (e) { statusEl.textContent = "Please switch MetaMask to Sepolia: " + errText(e); }
    return null; // page reloads on chainChanged
  }
  const signer = await provider.getSigner();
  const account = await signer.getAddress();
  statusEl.textContent = `${account} · Sepolia (11155111)`;
  return { provider, signer, account };
}

// Transaction status: waiting for wallet -> sent -> executed / failed. A sent tx is NOT treated as success.
async function runTx(label, fn, statusEl, logEl, onDone) {
  try {
    statusEl.className = "wait";
    statusEl.textContent = `${label}: waiting for wallet confirmation…`;
    const tx = await fn();
    statusEl.textContent = `${label}: sent, waiting to be mined…`;
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = `${ETHERSCAN}/tx/${tx.hash}`; a.target = "_blank"; a.rel = "noopener"; a.textContent = short(tx.hash);
    li.append(`${label} – sent – `, a); logEl.prepend(li);
    const r = await tx.wait();
    const ok = r.status === 1;
    statusEl.className = ok ? "ok" : "err";
    statusEl.textContent = `${label}: ${ok ? "executed in block " + r.blockNumber : "failed"}.`;
    li.firstChild.textContent = `${label} – ${ok ? "executed" : "failed"} – `;
  } catch (e) {
    statusEl.className = "err";
    statusEl.textContent = `${label}: failed – ${errText(e)}`;
  }
  if (onDone) onDone();
}
