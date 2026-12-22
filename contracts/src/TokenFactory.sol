// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {FixedSupplyToken} from "./FixedSupplyToken.sol";

/// @notice Deploys fixed-supply tokens. Holds no funds and has no admin.
contract TokenFactory {
    uint256 public constant MAX_SUPPLY = 1_000_000_000_000_000 * 1e18;

    event TokenLaunched(
        address indexed creator, address indexed token, string name, string symbol, uint256 supply, string metadataURI
    );

    error InvalidName();
    error InvalidSymbol();
    error InvalidSupply();
    error MetadataTooLong();

    function launch(string calldata name_, string calldata symbol_, uint256 supply_, string calldata metadataURI)
        external
        returns (address token)
    {
        if (bytes(name_).length == 0 || bytes(name_).length > 50) revert InvalidName();
        if (bytes(symbol_).length == 0 || bytes(symbol_).length > 11) revert InvalidSymbol();
        if (supply_ == 0 || supply_ > MAX_SUPPLY) revert InvalidSupply();
        if (bytes(metadataURI).length > 200) revert MetadataTooLong();
        token = address(new FixedSupplyToken(name_, symbol_, supply_, msg.sender));
        emit TokenLaunched(msg.sender, token, name_, symbol_, supply_, metadataURI);
    }
}
