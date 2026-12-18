// Liquidity helper: Uniswap v2 Router02 addLiquidity / removeLiquidity for TOKEN / GROUP pairs.
let w = null, router, factory, sel = 0, pairAddress = ZERO;

function init() {
  document.querySelectorAll(".grp").forEach((e) => (e.textContent = CONFIG.groupName));
  CONFIG.pools.forEach((p, i) => {
    const o = document.createElement("option");
    o.value = i; o.textContent = p.name; $("poolSel").append(o);
  });
  $("poolSel").onchange = () => { sel = Number($("poolSel").value); refresh(); };
  if (!window.ethereum) { $("wallet").textContent = "MetaMask is required."; return; }
  window.ethereum.on("accountsChanged", () => location.reload());
  window.ethereum.on("chainChanged", () => location.reload());
  $("connectBtn").onclick = connect;
}

async function connect() {
  try {
    w = await connectWallet($("wallet"));
    if (!w) return;
    $("connectBtn").textContent = "Connected";
    router = new ethers.Contract(CONFIG.uniswapV2Router, ROUTER_ABI, w.signer);
    factory = new ethers.Contract(CONFIG.uniswapV2Factory, FACTORY_ABI, w.provider);
    wire();
    await refresh();
  } catch (e) { $("txStatus").textContent = "Connection failed: " + errText(e); }
}

const tx = (label, fn) => runTx(label, fn, $("txStatus"), $("txLog"), refresh);
const tokenC = () => new ethers.Contract(CONFIG.pools[sel].token, ERC20_ABI, w.signer);
const groupC = () => new ethers.Contract(CONFIG.groupToken, ERC20_ABI, w.signer);
const deadline = () => Math.floor(Date.now() / 1000) + 20 * 60;

async function parse(inputId, tokenAddr) {
  const v = $(inputId).value.trim();
  if (!v || Number(v) <= 0) throw new Error("Enter a positive amount");
  const d = await new ethers.Contract(tokenAddr, ERC20_ABI, w.provider).decimals();
  return ethers.parseUnits(v, d);
}

function wire() {
  const safe = (label, f) => async () => {
    try { const run = await f(); tx(label, run); }
    catch (e) { $("txStatus").className = "err"; $("txStatus").textContent = `${label}: ${errText(e)}`; }
  };
  $("apprTok").onclick = safe("Approve token", async () => {
    const a = await parse("amtTok", CONFIG.pools[sel].token);
    return () => tokenC().approve(CONFIG.uniswapV2Router, a);
  });
  $("apprGrp").onclick = safe("Approve GROUP", async () => {
    const a = await parse("amtGrp", CONFIG.groupToken);
    return () => groupC().approve(CONFIG.uniswapV2Router, a);
  });
  $("addBtn").onclick = safe("Add liquidity", async () => {
    const a = await parse("amtTok", CONFIG.pools[sel].token);
    const b = await parse("amtGrp", CONFIG.groupToken);
    return () => router.addLiquidity(CONFIG.pools[sel].token, CONFIG.groupToken, a, b, 0, 0, w.account, deadline());
  });
  $("apprLp").onclick = safe("Approve LP", async () => {
    if (pairAddress === ZERO) throw new Error("Pair does not exist yet");
    const a = await parse("amtLp", pairAddress);
    return () => new ethers.Contract(pairAddress, PAIR_ABI, w.signer).approve(CONFIG.uniswapV2Router, a);
  });
  $("removeBtn").onclick = safe("Remove liquidity", async () => {
    if (pairAddress === ZERO) throw new Error("Pair does not exist yet");
    const a = await parse("amtLp", pairAddress);
    return () => router.removeLiquidity(CONFIG.pools[sel].token, CONFIG.groupToken, a, 0, 0, w.account, deadline());
  });
}

async function refresh() {
  if (!w) return;
  try {
    const p = CONFIG.pools[sel];
    const tok = new ethers.Contract(p.token, ERC20_ABI, w.provider);
    const grp = new ethers.Contract(CONFIG.groupToken, ERC20_ABI, w.provider);
    const [sym, dec, tb, gb] = await Promise.all([tok.symbol(), tok.decimals(), tok.balanceOf(w.account), grp.balanceOf(w.account)]);
    $("tokInfo").textContent = `${sym} · ${p.token}`;
    $("tokBal").textContent = `${fmt(tb, dec)} ${sym}`;
    $("grpBal").textContent = `${fmt(gb)} ${CONFIG.groupName}`;
    pairAddress = await factory.getPair(p.token, CONFIG.groupToken);
    const link = $("pairAddr");
    if (pairAddress === ZERO) {
      link.textContent = "pair not created yet"; link.removeAttribute("href");
      ["reserves", "price", "lpBal", "lpTotal"].forEach((id) => ($(id).textContent = "–"));
      return;
    }
    link.textContent = pairAddress; link.href = `${ETHERSCAN}/address/${pairAddress}`;
    if (p.lp.toLowerCase() !== pairAddress.toLowerCase()) {
      link.textContent += "  ⚠ differs from config.js – copy this address into config.js";
    }
    const pair = new ethers.Contract(pairAddress, PAIR_ABI, w.provider);
    const [t0, res, lpb, lpt] = await Promise.all([pair.token0(), pair.getReserves(), pair.balanceOf(w.account), pair.totalSupply()]);
    const tokIs0 = t0.toLowerCase() === p.token.toLowerCase();
    const rTok = tokIs0 ? res.reserve0 : res.reserve1;
    const rGrp = tokIs0 ? res.reserve1 : res.reserve0;
    $("reserves").textContent = `${fmt(rTok, dec)} ${sym} / ${fmt(rGrp)} ${CONFIG.groupName}`;
    const price = rTok > 0n ? Number(ethers.formatUnits(rGrp, 18)) / Number(ethers.formatUnits(rTok, dec)) : 0;
    $("price").textContent = `1 ${sym} = ${price.toLocaleString("en-US", { maximumFractionDigits: 6 })} ${CONFIG.groupName}`;
    $("lpBal").textContent = fmt(lpb, 18, 6);
    $("lpTotal").textContent = fmt(lpt, 18, 6);
  } catch (e) {
    $("txStatus").textContent = "Could not read pair – check addresses in config.js: " + errText(e);
  }
}

init();
