// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {StakingPool} from "./StakingPool.sol";
import {Treasury} from "./Treasury.sol";

/// @notice Creates a staking pool and a treasury governed by it, for any ERC-20. No admin.
/// Anyone can create one for any token, so a community is not an endorsement by the token's team.
contract CommunityFactory {
    struct Community {
        address creator;
        address token;
        StakingPool pool;
        Treasury treasury;
    }

    Community[] private _communities;

    event CommunityCreated(uint256 indexed id, address indexed token, address indexed creator, address pool, address treasury);

    error NotAToken();

    function create(address token) external returns (uint256 id) {
        if (token.code.length == 0 || IERC20(token).totalSupply() == 0) revert NotAToken();
        StakingPool pool = new StakingPool(IERC20(token), msg.sender);
        Treasury treasury = new Treasury(pool);
        id = _communities.length;
        _communities.push(Community(msg.sender, token, pool, treasury));
        emit CommunityCreated(id, token, msg.sender, address(pool), address(treasury));
    }

    function count() external view returns (uint256) {
        return _communities.length;
    }

    function community(uint256 id) external view returns (Community memory) {
        return _communities[id];
    }
}
