// Group Farm staking page. All numbers are read from the contracts.
let w = null, farm, farmRead, group, readProvider;
const cards = [];

function fmtTime(s) {
  return s ? new Date(Number(s) * 1000).toLocaleString() : "–";
}

async function init() {
  document.querySelectorAll(".grp").forEach((e) => (e.textContent = CONFIG.groupName));
  buildCards();
  if (!window.ethereum) { $("wallet").textContent = "MetaMask is required."; return; }
  window.ethereum.on("accountsChanged", () => location.reload());
  window.ethereum.on("chainChanged", () => location.reload());
  $("connectBtn").onclick = connect;
  const accs = await window.ethereum.request({ method: "eth_accounts" });
  if (accs.length) connect();
  setInterval(() => w && refresh(), 10000);
}

async function connect() {
  try {
    w = await connectWallet($("wallet"));
    if (!w) return;
    $("connectBtn").textContent = "Connected";
    readProvider = w.provider;
    farm = new ethers.Contract(CONFIG.farm, FARM_ABI, w.signer);
    farmRead = new ethers.Contract(CONFIG.farm, FARM_ABI, readProvider);
    group = new ethers.Contract(CONFIG.groupToken, ERC20_ABI, readProvider);
    $("claimAllBtn").onclick = () => tx("Claim all", () => farm.claimAll());
    $("startBtn").onclick = () => tx("Start session", () => farm.startSession());
    await refresh();
  } catch (e) {
    $("txStatus").textContent = "Connection failed: " + errText(e);
  }
}

function tx(label, fn) {
  return runTx(label, fn, $("txStatus"), $("txLog"), refresh);
}

function buildCards() {
  const tpl = $("poolTpl");
  CONFIG.pools.forEach((p, i) => {
    const node = tpl.content.firstElementChild.cloneNode(true);
    node.querySelector(".pName").textContent = `Pool ${i}: ${p.name}`;
    const link = node.querySelector(".pLp");
    link.textContent = p.lp; link.href = `${ETHERSCAN}/address/${p.lp}`;
    const q = (c) => node.querySelector(c);
    const amount = () => {
      const v = q(".pAmount").value.trim();
      if (!v || Number(v) <= 0) throw new Error("Enter a positive LP amount");
      return ethers.parseUnits(v, 18);
    };
    const guard = (label, f) => () => {
      if (!w) return ($("txStatus").textContent = "Connect MetaMask first.");
      let a; try { a = amount(); } catch (e) { $("txStatus").className = "err"; $("txStatus").textContent = e.message; return; }
      tx(label, () => f(a));
    };
    q(".pApprove").onclick = guard(`Approve LP ${i}`, (a) => new ethers.Contract(p.lp, ERC20_ABI, w.signer).approve(CONFIG.farm, a));
    q(".pStakeBtn").onclick = guard(`Stake pool ${i}`, (a) => farm.stake(i, a));
    q(".pWithdraw").onclick = guard(`Withdraw pool ${i}`, (a) => farm.withdraw(i, a));
    q(".pClaim").onclick = () => w && tx(`Claim pool ${i}`, () => farm.claim(i));
    q(".pMax").onclick = () => { if (cards[i].walletBal != null) q(".pAmount").value = ethers.formatUnits(cards[i].walletBal, 18); };
    $("poolCards").append(node);
    cards.push({ node, walletBal: null });
  });
}

async function refresh() {
  try {
    const [started, start, end, fund, budget, claimed, owner, bal, totalEarned] = await Promise.all([
      farmRead.started(), farmRead.startTime(), farmRead.endTime(), farmRead.totalFund(),
      farmRead.poolBudget(), farmRead.totalClaimed(), farmRead.owner(),
      group.balanceOf(w.account), farmRead.earnedAll(w.account),
    ]);
    const now = Math.floor(Date.now() / 1000);
    let status = "Not started";
    if (started) status = now < Number(end) ? "Active" : "Ended";
    $("cStatus").textContent = status;
    $("cStart").textContent = started ? fmtTime(start) : "–";
    $("cEnd").textContent = started ? fmtTime(end) : "–";
    const left = started ? Math.max(0, Number(end) - now) : 0;
    $("cLeft").textContent = started ? `${Math.floor(left / 60)} min ${left % 60} s` : "–";
    $("cFund").textContent = fmt(fund, 18, 0) + " " + CONFIG.groupName;
    $("cBudget").textContent = fmt(budget, 18, 0);
    $("cClaimed").textContent = fmt(claimed);
    $("grpBal").textContent = fmt(bal);
    $("totalEarned").textContent = fmt(totalEarned) + " " + CONFIG.groupName;
    $("startBtn").classList.toggle("hidden", started || owner.toLowerCase() !== w.account.toLowerCase());

    for (let i = 0; i < cards.length; i++) {
      const p = CONFIG.pools[i];
      const lp = new ethers.Contract(p.lp, ERC20_ABI, readProvider);
      const [walletBal, info, ui] = await Promise.all([
        lp.balanceOf(w.account), farmRead.poolInfo(i), farmRead.userInfo(i, w.account),
      ]);
      cards[i].walletBal = walletBal;
      const n = cards[i].node;
      n.querySelector(".pWallet").textContent = fmt(walletBal, 18, 6);
      n.querySelector(".pStake").textContent = fmt(ui.staked, 18, 6);
      n.querySelector(".pTotal").textContent = fmt(info.totalStaked, 18, 6);
      n.querySelector(".pEarned").textContent = fmt(ui.pending);
    }
  } catch (e) {
    $("txStatus").textContent = "Could not read contracts – check addresses in config.js: " + errText(e);
  }
}

init();
