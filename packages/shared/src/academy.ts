/** Lesson text and questions. The correct answers are kept on the server. */
export const LESSONS = [
  { id: "wallet", title: "Wallets and signatures", body: "A wallet holds the keys that control your address. Signing approves an action. Read what you sign, and check the network before you confirm.", q: "Who should know your seed phrase?", options: ["Only you", "Support staff", "The dApp"] },
  { id: "contract", title: "Smart contracts and permissions", body: "A token is a contract. Functions such as mint, pause or blacklist give extra power to whoever can call them. A proxy lets the logic be replaced.", q: "What can an active mint function do?", options: ["Lower gas", "Create more supply", "Verify source code"] },
  { id: "risk", title: "DeFi risk basics", body: "Thin liquidity, concentrated holders and privileged functions are warning signs. No score can remove market risk.", q: "A low risk score means a token is...", options: ["Guaranteed safe", "Sure to gain value", "Showing few of the signals checked"] },
  { id: "scanner", title: "Using the scanner and testnet", body: "Each report records the block, sources and limits. Unavailable data is not a pass. Testnet tokens have no real value.", q: "What does 'unavailable' mean?", options: ["The check passed", "There was no data to judge", "The token is a scam"] },
];
