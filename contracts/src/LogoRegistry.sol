// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

/// @notice Stores small token logos on-chain. Each logo is keyed by the account that set it, so a
/// reader decides whose logo to trust (GHOSTBYTE shows only the one set by the token's launcher).
contract LogoRegistry {
    uint256 public constant MAX_BYTES = 8192;

    mapping(address token => mapping(address author => bytes)) public logoOf;

    event LogoSet(address indexed token, address indexed author, uint256 size);

    error TooLarge();

    function setLogo(address token, bytes calldata image) external {
        if (image.length > MAX_BYTES) revert TooLarge();
        logoOf[token][msg.sender] = image;
        emit LogoSet(token, msg.sender, image.length);
    }
}
