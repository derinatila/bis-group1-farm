// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title GroupFarm: one staking contract for three fixed Uniswap v2 LP tokens, rewards in GROUP1
/// @notice Each pool has its own time budget (final config: 40,000 GROUP1 per pool over 120 minutes,
///         i.e. 1,000 GROUP1 per pool per 3 minutes). Rewards are split by staked LP amount and time,
///         using a "reward per token" accumulator, so there is no loop over participants.
contract GroupFarm is ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant POOL_COUNT = 3;
    uint256 private constant PRECISION = 1e18;

    struct Pool {
        IERC20 lpToken;               // fixed at deployment
        uint256 totalStaked;          // staked principal (LP), kept apart from rewards
        uint256 rewardPerTokenStored; // accumulated GROUP1 per 1 LP, scaled by 1e18
        uint256 lastUpdateTime;       // last time the accumulator was updated
    }

    struct UserInfo {
        uint256 staked;               // user's LP principal in this pool
        uint256 rewardPerTokenPaid;   // accumulator value already accounted for the user
        uint256 rewards;              // booked, not yet claimed GROUP1
    }

    IERC20 public immutable rewardToken; // GROUP1
    address public immutable owner;
    uint256 public immutable duration;   // seconds (test: 360, final: 7200)
    uint256 public immutable poolBudget; // GROUP1 per pool for the whole campaign (final: 40,000e18)

    bool public started;
    uint256 public startTime;
    uint256 public endTime;
    uint256 public totalClaimed;          // GROUP1 already paid out

    Pool[POOL_COUNT] public pools;
    mapping(uint256 => mapping(address => UserInfo)) public users;

    event SessionStarted(uint256 startTime, uint256 endTime, uint256 totalFund);
    event Staked(address indexed user, uint256 indexed poolId, uint256 amount);
    event Withdrawn(address indexed user, uint256 indexed poolId, uint256 amount);
    event RewardPaid(address indexed user, uint256 indexed poolId, uint256 amount);

    /// @param rewardToken_ GROUP1 address
    /// @param lpTokens_    the three Uniswap v2 pair (LP) addresses: TOKEN_A/GROUP1, TOKEN_B/GROUP1, TOKEN_C/GROUP1
    /// @param duration_    campaign length in seconds (7200 final, e.g. 360 for a short test)
    /// @param poolBudget_  reward per pool in wei (40000 * 1e18 final; 2000 * 1e18 for a 6-minute test)
    constructor(address rewardToken_, address[3] memory lpTokens_, uint256 duration_, uint256 poolBudget_) {
        require(rewardToken_ != address(0), "Reward token is zero");
        require(duration_ > 0 && poolBudget_ > 0, "Bad duration or budget");
        for (uint256 i = 0; i < POOL_COUNT; i++) {
            require(lpTokens_[i] != address(0), "LP token is zero");
            require(lpTokens_[i] != rewardToken_, "LP cannot be the reward token");
            for (uint256 j = 0; j < i; j++) require(lpTokens_[i] != lpTokens_[j], "Duplicate LP token");
            pools[i].lpToken = IERC20(lpTokens_[i]);
        }
        rewardToken = IERC20(rewardToken_);
        owner = msg.sender;
        duration = duration_;
        poolBudget = poolBudget_;
    }

    // ---------- campaign ----------

    /// @notice Total GROUP1 needed: 3 x poolBudget (final: 120,000 GROUP1).
    function totalFund() public view returns (uint256) {
        return poolBudget * POOL_COUNT;
    }

    /// @notice Starts the campaign once, only after the contract holds the full fund.
    ///         Fund it first with a normal GROUP1 transfer to this contract's address.
    function startSession() external {
        require(msg.sender == owner, "Only owner");
        require(!started, "Session already started");
        require(rewardToken.balanceOf(address(this)) >= totalFund(), "Fund not fully deposited");
        started = true;
        startTime = block.timestamp;
        endTime = block.timestamp + duration;
        for (uint256 i = 0; i < POOL_COUNT; i++) pools[i].lastUpdateTime = block.timestamp;
        emit SessionStarted(startTime, endTime, totalFund());
    }

    function lastTimeApplicable() public view returns (uint256) {
        return block.timestamp < endTime ? block.timestamp : endTime;
    }

    // ---------- accounting ----------

    function rewardPerToken(uint256 poolId) public view returns (uint256) {
        Pool storage p = pools[poolId];
        if (!started || p.totalStaked == 0) return p.rewardPerTokenStored;
        uint256 t = lastTimeApplicable();
        if (t <= p.lastUpdateTime) return p.rewardPerTokenStored;
        return p.rewardPerTokenStored + ((t - p.lastUpdateTime) * poolBudget * PRECISION) / (duration * p.totalStaked);
    }

    /// @notice GROUP1 earned and not yet claimed by `account` in `poolId`.
    function earned(address account, uint256 poolId) public view returns (uint256) {
        UserInfo storage u = users[poolId][account];
        return (u.staked * (rewardPerToken(poolId) - u.rewardPerTokenPaid)) / PRECISION + u.rewards;
    }

    function earnedAll(address account) external view returns (uint256 sum) {
        for (uint256 i = 0; i < POOL_COUNT; i++) sum += earned(account, i);
    }

    /// @dev Books everything earned so far before any balance change.
    ///      lastUpdateTime moves forward even when the pool is empty, so empty-pool time
    ///      is never given to the next staker.
    function _update(uint256 poolId, address account) internal {
        Pool storage p = pools[poolId];
        p.rewardPerTokenStored = rewardPerToken(poolId);
        if (started) p.lastUpdateTime = lastTimeApplicable();
        if (account != address(0)) {
            UserInfo storage u = users[poolId][account];
            u.rewards = earned(account, poolId);
            u.rewardPerTokenPaid = p.rewardPerTokenStored;
        }
    }

    modifier validPool(uint256 poolId) {
        require(poolId < POOL_COUNT, "Unknown pool");
        _;
    }

    // ---------- user actions ----------

    /// @notice Stake LP tokens of pool `poolId`. Call approve(farm, amount) on the LP token first.
    function stake(uint256 poolId, uint256 amount) external nonReentrant validPool(poolId) {
        require(amount > 0, "Amount is zero");
        _update(poolId, msg.sender);
        Pool storage p = pools[poolId];
        p.lpToken.safeTransferFrom(msg.sender, address(this), amount);
        p.totalStaked += amount;
        users[poolId][msg.sender].staked += amount;
        emit Staked(msg.sender, poolId, amount);
    }

    /// @notice Withdraw LP principal at any time, also after the campaign.
    function withdraw(uint256 poolId, uint256 amount) external nonReentrant validPool(poolId) {
        require(amount > 0, "Amount is zero");
        UserInfo storage u = users[poolId][msg.sender];
        require(u.staked >= amount, "Not enough staked");
        _update(poolId, msg.sender);
        Pool storage p = pools[poolId];
        u.staked -= amount;
        p.totalStaked -= amount;
        p.lpToken.safeTransfer(msg.sender, amount);
        emit Withdrawn(msg.sender, poolId, amount);
    }

    function claim(uint256 poolId) public nonReentrant validPool(poolId) {
        uint256 paid = _claim(poolId);
        require(paid > 0, "Nothing to claim");
    }

    function claimAll() external nonReentrant {
        uint256 paid;
        for (uint256 i = 0; i < POOL_COUNT; i++) paid += _claim(i);
        require(paid > 0, "Nothing to claim");
    }

    function _claim(uint256 poolId) internal returns (uint256 amount) {
        _update(poolId, msg.sender);
        UserInfo storage u = users[poolId][msg.sender];
        amount = u.rewards;
        if (amount > 0) {
            u.rewards = 0;              // set to zero before transfer: cannot be claimed twice
            totalClaimed += amount;
            rewardToken.safeTransfer(msg.sender, amount);
            emit RewardPaid(msg.sender, poolId, amount);
        }
    }

    // ---------- read helpers for the web page ----------

    function poolInfo(uint256 poolId) external view validPool(poolId) returns (address lpToken, uint256 totalStaked) {
        return (address(pools[poolId].lpToken), pools[poolId].totalStaked);
    }

    function userInfo(uint256 poolId, address account) external view validPool(poolId) returns (uint256 staked, uint256 pending) {
        return (users[poolId][account].staked, earned(account, poolId));
    }

    // Note: there is deliberately no owner withdrawal function. The owner can never take
    // participants' LP tokens or the GROUP1 that covers earned rewards.
}
