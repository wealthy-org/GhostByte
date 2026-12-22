import { expect, test, type Page } from "@playwright/test";

/** A wallet that forwards requests to the local chain, whose accounts are unlocked. */
async function addWallet(page: Page) {
  await page.addInitScript(() => {
    const request = async ({ method, params }: { method: string; params?: unknown[] }) => {
      const res = await fetch("http://127.0.0.1:8600", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: method === "eth_requestAccounts" ? "eth_accounts" : method, params: params ?? [] }),
      });
      const { result, error } = await res.json();
      if (error) throw Object.assign(new Error(error.message), error);
      return result;
    };
    Object.assign(window, { ethereum: { request, on() {}, removeListener() {} } });
  });
}

test("launch a token, see it on the dashboard and scan it", async ({ page }) => {
  await addWallet(page);
  await page.goto("/app/launch");
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await page.getByRole("button", { name: "Browser wallet" }).click();

  await page.getByRole("button", { name: "Fill in manually" }).click();
  await page.getByLabel(/^Token name/).fill("End To End");
  await page.getByLabel(/^Symbol/).fill("E2E");
  await page.getByLabel(/^Total supply/).fill("1000");
  await page.getByRole("button", { name: "Validate and simulate" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Factory 0x5FbD")).toBeVisible();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Deploy token" }).click();
  await expect(page.getByRole("heading", { name: "E2E is live on testnet" })).toBeVisible();

  // Client-side navigation keeps the connected wallet.
  await page.getByRole("link", { name: "Dashboard" }).first().click();
  const launches = page.getByRole("region", { name: /Your launches/ });
  await expect(launches.getByText("End To End")).toBeVisible();
  // Proves the row came from the factory event, not only from browser storage.
  await expect(launches.getByText(/Pending confirmations|Confirmed/)).toBeVisible();

  await launches.getByRole("link", { name: "Scan", exact: true }).click();
  await expect(page.getByText("End To End").first()).toBeVisible();
});

test("lock tokens in vesting, then stake in a new community", async ({ page }) => {
  await addWallet(page);
  await page.goto("/app/launch");
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await page.getByRole("button", { name: "Browser wallet" }).click();
  await page.getByRole("button", { name: "Fill in manually" }).click();
  await page.getByLabel(/^Token name/).fill("Vest Me");
  await page.getByLabel(/^Symbol/).fill("VEST");
  await page.getByLabel(/^Total supply/).fill("1000");
  await page.getByRole("button", { name: "Validate and simulate" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Deploy token" }).click();
  const token = (await page.getByText(/^0x[0-9a-fA-F]{40}$/).textContent())!;

  await page.getByRole("link", { name: "Blocks" }).first().click();
  await page.getByLabel("Token address").fill(token);
  await page.getByLabel("Recipient wallet").fill("0x000000000000000000000000000000000000bEEF");
  await page.getByLabel("Amount").fill("100");
  await page.getByRole("button", { name: "Approve and lock" }).click();
  await expect(page.getByText(/Claimable now 0\./)).toBeVisible();

  await page.getByRole("button", { name: "Staking and governance" }).click();
  await page.getByLabel("Token address").fill(token);
  await page.getByRole("button", { name: "Create community" }).click();
  await page.getByRole("button", { name: /^VEST/ }).click();
  await page.getByLabel("Amount", { exact: true }).first().fill("50");
  await page.getByRole("button", { name: "Stake", exact: true }).click();
  await expect(page.getByText(/Yours 50 VEST/)).toBeVisible();
});

test("public pages load and legal pages are linked", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { name: "Privacy Policy" })).toBeVisible();
  await page.goto("/terms");
  await expect(page.getByRole("heading", { name: "Terms of Use" })).toBeVisible();
  await page.goto("/app/alerts");
  await expect(page.getByText("Telegram alerts are not set up on this server yet.")).toBeVisible();
  expect(errors).toEqual([]);
});
