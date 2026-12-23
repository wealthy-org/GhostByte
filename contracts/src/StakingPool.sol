// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {SafeCast} from "@openzeppelin/contracts/utils/math/SafeCast.sol";
import {Checkpoints} from "@openzeppelin/contracts/utils/structs/Checkpoints.sol";

/// @notice Stake a token to gain voting power and a share of rewards paid in the same token.
/// Only the funder fixed at creation can add rewards, and an active period can never be shortened or
/// slowed down. No admin. Rebasing tokens are not supported.
contract StakingPool is ReentrancyGuard {
    using SafeERC20 for IERC20;
    using Checkpoints for Checkpoints.Trace208;

    uint256 private constant PRECISION = 1e18;

    IERC20 public immutable token;
    address public immutable funder;
    uint256 public totalStaked;
    mapping(address => uint256) public staked;

    /// @dev Reward per second, scaled by PRECISION.
    uint256 public rewardRate;
    uint256 public periodFinish;
    uint256 private _updatedAt;
    uint256 private _perToken;
    mapping(address => uint256) private _paid;
    mapping(address => uint256) private _owed;

    mapping(address => Checkpoints.Trace208) private _history;
    Checkpoints.Trace208 private _totalHistory;

    event Staked(address indexed account, uint256 amount);
    event Unstaked(address indexed account, uint256 amount);
    event Claimed(address indexed account, uint256 amount);
    event Funded(address indexed from, uint256 amount, uint256 periodFinish);

    error InvalidAmount();
    error InvalidDuration();
    error RateWouldDrop();
    error NotFunder();
    error PeriodWouldShorten();

    constructor(IERC20 token_, address funder_) {
        token = token_;
        funder = funder_;
    }

    function _pull(uint256 amount) private returns (uint256 received) {
        uint256 before = token.balanceOf(address(this));
        token.safeTransferFrom(msg.sender, address(this), amount);
        received = token.balanceOf(address(this)) - before;
        // slither-disable-next-line incorrect-equality
        if (received == 0) revert InvalidAmount();
    }

    function _applicable() private view returns (uint256) {
        return block.timestamp < periodFinish ? block.timestamp : periodFinish;
    }

    function _currentPerToken() private view returns (uint256) {
        // slither-disable-next-line incorrect-equality
        if (totalStaked == 0 || _applicable() <= _updatedAt) return _perToken;
        return _perToken + ((_applicable() - _updatedAt) * rewardRate) / totalStaked;
    }

    function earned(address account) public view returns (uint256) {
        return _owed[account] + (staked[account] * (_currentPerToken() - _paid[account])) / PRECISION;
    }

    function _update(address account) private {
        // Rewards do not run out while nobody is staking: the period is pushed back instead.
        // slither-disable-next-line incorrect-equality
        if (totalStaked == 0 && _updatedAt < periodFinish) periodFinish += block.timestamp - _updatedAt;
        _perToken = _currentPerToken();
        _updatedAt = block.timestamp;
        if (account != address(0)) {
            _owed[account] = earned(account);
            _paid[account] = _perToken;
        }
    }

    function _record(address account) private {
        uint48 time = SafeCast.toUint48(block.timestamp);
        // slither-disable-next-line unused-return
        _history[account].push(time, SafeCast.toUint208(staked[account]));
        // slither-disable-next-line unused-return
        _totalHistory.push(time, SafeCast.toUint208(totalStaked));
    }

    function stake(uint256 amount) external nonReentrant {
        _update(msg.sender);
        uint256 received = _pull(amount);
        staked[msg.sender] += received;
        totalStaked += received;
        _record(msg.sender);
        emit Staked(msg.sender, received);
    }

    function unstake(uint256 amount) external nonReentrant {
        if (amount == 0 || amount > staked[msg.sender]) revert InvalidAmount();
        _update(msg.sender);
        staked[msg.sender] -= amount;
        totalStaked -= amount;
        _record(msg.sender);
        emit Unstaked(msg.sender, amount);
        token.safeTransfer(msg.sender, amount);
    }

    function claim() external nonReentrant {
        _update(msg.sender);
        uint256 amount = _owed[msg.sender];
        // slither-disable-next-line incorrect-equality
        if (amount == 0) revert InvalidAmount();
        _owed[msg.sender] = 0;
        emit Claimed(msg.sender, amount);
        token.safeTransfer(msg.sender, amount);
    }

    /// @notice Adds rewards and restarts the period. It may not shorten or slow down an active period.
    function fund(uint256 amount, uint256 duration) external nonReentrant {
        if (msg.sender != funder) revert NotFunder();
        if (duration < 1 hours || duration > 365 days) revert InvalidDuration();
        _update(address(0));
        // Squeezing the remaining rewards into less time would favour whoever stakes just then.
        // slither-disable-next-line timestamp
        if (block.timestamp < periodFinish && block.timestamp + duration < periodFinish) revert PeriodWouldShorten();
        uint256 received = _pull(amount);
        bool active = block.timestamp < periodFinish;
        // The stored rate is already scaled by PRECISION, so the lost remainder is dust.
        // slither-disable-next-line divide-before-multiply
        uint256 left = active ? (periodFinish - block.timestamp) * rewardRate : 0;
        uint256 rate = (left + received * PRECISION) / duration;
        if (active && rate < rewardRate) revert RateWouldDrop();
        rewardRate = rate;
        periodFinish = block.timestamp + duration;
        emit Funded(msg.sender, received, periodFinish);
    }

    /// @notice Stake held at a past time, used as voting power.
    function stakedAt(address account, uint48 time) external view returns (uint256) {
        return _history[account].upperLookupRecent(time);
    }

    function totalStakedAt(uint48 time) external view returns (uint256) {
        return _totalHistory.upperLookupRecent(time);
    }
}
