import { isAddress, getAddress } from "viem";
import { describe, expect, it } from "vitest";
import { CANONICAL_ADDRESSES, STOCK_TOKENS, USDG, WETH } from "@ghostbyte/shared/tokens";
import { CHAIN_HEX, CHAIN_ID, CHAIN_NAME, EXPLORER, EXPLORER_API, FACTORY_ADDRESS, IS_TESTNET, robinhood } from "@ghostbyte/shared/chain";

/**
 * The app moved from Robinhood Chain Testnet (46630) to mainnet (4663). These checks exist so that
 * a stale testnet value cannot come back through a copy-paste or a merge without a test failing.
 */
describe("mainnet configuration", () => {
  it("is Robinhood Chain mainnet, not the testnet", () => {
    expect(CHAIN_ID).toBe(4663);
    expect(CHAIN_ID).not.toBe(46630);
    expect(CHAIN_HEX).toBe("0x1237");
    expect(CHAIN_NAME).toBe("Robinhood Chain");
    expect(IS_TESTNET).toBe(false);
    expect(robinhood.testnet).toBeUndefined();
  });

  it("points at the mainnet RPC and explorer, never a testnet host", () => {
    const rpc = robinhood.rpcUrls.default.http[0]!;
    expect(EXPLORER).toBe("https://robinhoodchain.blockscout.com");
    expect(EXPLORER_API.startsWith(EXPLORER)).toBe(true);
    for (const url of [rpc, EXPLORER, EXPLORER_API]) expect(url).not.toMatch(/testnet/i);
  });

  it("has no factory address until one is deployed on mainnet", () => {
    // Empty in contracts/deployments/4663.json, so the app deploys tokens from the user's wallet
    // directly rather than pretending a factory exists.
    expect(FACTORY_ADDRESS === null || isAddress(FACTORY_ADDRESS)).toBe(true);
  });

  it("lists official mainnet contracts with valid checksums", () => {
    for (const address of [WETH, USDG, ...STOCK_TOKENS.map((t) => t.address)]) {
      expect(isAddress(address)).toBe(true);
      expect(getAddress(address)).toBe(address);
    }
    expect(WETH).toBe("0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73");
    expect(CANONICAL_ADDRESSES.has(WETH.toLowerCase())).toBe(true);
    expect(CANONICAL_ADDRESSES.size).toBe(STOCK_TOKENS.length + 2);
  });
});
