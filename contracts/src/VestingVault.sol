// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @notice Locks ERC-20 tokens. Nothing unlocks during the cliff, then they unlock linearly over the duration
/// (all at once when the duration is zero). No admin, no revoke.
/// @dev Rebasing tokens are not supported.
contract VestingVault is ReentrancyGuard {
    using SafeERC20 for IERC20;

    struct Plan {
        address beneficiary;
        uint256 amount;
        uint64 cliff;
        uint64 duration;
    }

    struct Schedule {
        address token;
        address funder;
        address beneficiary;
        uint256 total;
        uint256 released;
        uint64 start;
        uint64 cliff;
        uint64 duration;
    }

    uint256 public constant MAX_PLANS = 20;
    uint64 public constant MAX_DURATION = 3650 days;

    Schedule[] private _schedules;
    mapping(address => uint256[]) private _asBeneficiary;
    mapping(address => uint256[]) private _asFunder;

    event Locked(uint256 indexed id, address indexed token, address indexed beneficiary, address funder, uint256 amount);
    event Released(uint256 indexed id, uint256 amount);

    error InvalidPlan();
    error NothingToRelease();

    /// @notice Pulls the tokens from the caller and creates one schedule per plan.
    /// @param start Unix time when vesting begins.
    function lock(IERC20 token, uint64 start, Plan[] calldata plans) external nonReentrant {
        if (plans.length == 0 || plans.length > MAX_PLANS) revert InvalidPlan();
        if (start > block.timestamp + MAX_DURATION) revert InvalidPlan();
        for (uint256 i; i < plans.length; ++i) {
            Plan calldata p = plans[i];
            if (p.beneficiary == address(0) || p.amount == 0 || uint256(p.cliff) + p.duration > MAX_DURATION || (p.cliff == 0 && p.duration == 0)) {
                revert InvalidPlan();
            }
            uint256 before = token.balanceOf(address(this));
            token.safeTransferFrom(msg.sender, address(this), p.amount);
            uint256 received = token.balanceOf(address(this)) - before;
            uint256 id = _schedules.length;
            _schedules.push(
                Schedule(address(token), msg.sender, p.beneficiary, received, 0, start, p.cliff, p.duration)
            );
            _asBeneficiary[p.beneficiary].push(id);
            _asFunder[msg.sender].push(id);
            emit Locked(id, address(token), p.beneficiary, msg.sender, received);
        }
    }

    function vested(uint256 id) public view returns (uint256) {
        Schedule storage s = _schedules[id];
        uint256 begin = uint256(s.start) + s.cliff;
        if (block.timestamp < begin) return 0;
        if (block.timestamp >= begin + s.duration) return s.total;
        return (s.total * (block.timestamp - begin)) / s.duration;
    }

    /// @notice Anyone may call. Tokens always go to the beneficiary.
    function release(uint256 id) external nonReentrant {
        Schedule storage s = _schedules[id];
        uint256 amount = vested(id) - s.released;
        // slither-disable-next-line incorrect-equality
        if (amount == 0) revert NothingToRelease();
        s.released += amount;
        emit Released(id, amount);
        IERC20(s.token).safeTransfer(s.beneficiary, amount);
    }

    function schedule(uint256 id) external view returns (Schedule memory) {
        return _schedules[id];
    }

    function idsFor(address account) external view returns (uint256[] memory asBeneficiary, uint256[] memory asFunder) {
        return (_asBeneficiary[account], _asFunder[account]);
    }
}
