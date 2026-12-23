// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Address} from "@openzeppelin/contracts/utils/Address.sol";
import {StakingPool} from "./StakingPool.sol";

/// @notice Funds that move only after stakers vote. No owner and no other way out.
/// @dev Token voting cannot stop a holder of most of the stake from winning votes. The long delays,
/// the spending cap and the cooldown limit how fast that holder can move funds, and give notice.
contract Treasury is ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum State {
        Voting,
        Waiting,
        Ready,
        Defeated,
        Executed,
        Expired
    }

    struct Proposal {
        address proposer;
        address to;
        address asset; // zero address means ETH
        uint256 amount;
        uint48 snapshot;
        uint48 deadline;
        bool executed;
        uint256 forVotes;
        uint256 againstVotes;
        uint256 quorum;
        string description;
    }

    uint256 public constant VOTING_PERIOD = 3 days;
    uint256 public constant TIMELOCK = 3 days;
    uint256 public constant EXECUTION_WINDOW = 14 days;
    /// @dev One proposal may move at most this share of the balance, once per cooldown.
    uint256 public constant MAX_SPEND_PERCENT = 10;
    uint256 public constant EXECUTION_COOLDOWN = 7 days;
    uint256 public lastExecution;
    /// @dev Share of the token's total supply that must vote.
    uint256 public constant QUORUM_PERCENT = 4;

    StakingPool public immutable pool;
    Proposal[] private _proposals;
    mapping(uint256 => mapping(address => bool)) public hasVoted;

    event Proposed(uint256 indexed id, address indexed proposer);
    event Voted(uint256 indexed id, address indexed voter, bool support, uint256 weight);
    event Executed(uint256 indexed id);

    error InvalidProposal();
    error NotEnoughStake();
    error CannotVote();
    error NotReady();
    error CooldownActive();
    error SpendTooLarge();

    constructor(StakingPool pool_) {
        pool = pool_;
    }

    receive() external payable {}

    /// @notice Needs at least 1% of the stake, held before this block.
    function propose(address to, address asset, uint256 amount, string calldata description) external returns (uint256 id) {
        if (to == address(0) || amount == 0 || bytes(description).length == 0 || bytes(description).length > 280) {
            revert InvalidProposal();
        }
        uint48 snapshot = uint48(block.timestamp - 1);
        uint256 own = pool.stakedAt(msg.sender, snapshot);
        // slither-disable-next-line incorrect-equality
        if (own == 0 || own * 100 < pool.totalStakedAt(snapshot)) revert NotEnoughStake();
        id = _proposals.length;
        uint256 quorum = (pool.token().totalSupply() * QUORUM_PERCENT) / 100;
        _proposals.push(
            Proposal(msg.sender, to, asset, amount, snapshot, uint48(block.timestamp + VOTING_PERIOD), false, 0, 0, quorum, description)
        );
        emit Proposed(id, msg.sender);
    }

    function vote(uint256 id, bool support) external {
        Proposal storage p = _proposals[id];
        uint256 weight = pool.stakedAt(msg.sender, p.snapshot);
        if (block.timestamp > p.deadline || hasVoted[id][msg.sender] || weight == 0) revert CannotVote();
        hasVoted[id][msg.sender] = true;
        if (support) p.forVotes += weight;
        else p.againstVotes += weight;
        emit Voted(id, msg.sender, support, weight);
    }

    function state(uint256 id) public view returns (State) {
        Proposal storage p = _proposals[id];
        if (p.executed) return State.Executed;
        if (block.timestamp <= p.deadline) return State.Voting;
        if (p.forVotes <= p.againstVotes || p.forVotes + p.againstVotes < p.quorum) return State.Defeated;
        if (block.timestamp <= p.deadline + TIMELOCK) return State.Waiting;
        if (block.timestamp > p.deadline + TIMELOCK + EXECUTION_WINDOW) return State.Expired;
        return State.Ready;
    }

    function execute(uint256 id) external nonReentrant {
        if (state(id) != State.Ready) revert NotReady();
        Proposal storage p = _proposals[id];
        // slither-disable-next-line timestamp
        if (lastExecution != 0 && block.timestamp < lastExecution + EXECUTION_COOLDOWN) revert CooldownActive();
        uint256 balance = p.asset == address(0) ? address(this).balance : IERC20(p.asset).balanceOf(address(this));
        if (p.amount > (balance * MAX_SPEND_PERCENT) / 100) revert SpendTooLarge();
        lastExecution = block.timestamp;
        p.executed = true;
        emit Executed(id);
        if (p.asset == address(0)) Address.sendValue(payable(p.to), p.amount);
        else IERC20(p.asset).safeTransfer(p.to, p.amount);
    }

    function proposalCount() external view returns (uint256) {
        return _proposals.length;
    }

    function proposal(uint256 id) external view returns (Proposal memory) {
        return _proposals[id];
    }
}
