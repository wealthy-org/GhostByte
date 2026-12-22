import { LegalPage } from "@/components/legal-page";

export const metadata = { title: "Privacy Policy" };

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="GHOSTBYTE is a non-custodial testnet application. It never asks for a private key or seed phrase."
      sections={[
        { title: "Kept in your browser", body: [
          "Your launch history, the in-page watchlist and alerts, and unverified mission and lesson progress are kept in this browser's local storage.",
          "A wallet sign-in session is kept in session storage for one hour at most, or until you close the tab.",
          "Clearing this site's data in your browser removes all of it.",
        ] },
        { title: "Kept on the server", body: [
          "Scan reports and an index of factory launches. Both are built from public blockchain data.",
          "When you sign in: your wallet address and a short-lived sign-in challenge.",
          "When you use Telegram alerts: your wallet address, your Telegram chat ID, your watched token addresses and their last checked values. The bot reads recent messages sent to it to find the Start and Stop commands.",
          "When you use a server account (signed in): your wallet address and the actions counted for missions, namely scanned, simulated, watched and launched token identifiers and passed lessons.",
          "Your IP address is stored briefly with a request counter to limit request rates. Hosting providers may keep request logs.",
        ] },
        { title: "AI model", body: [
          "When a model is configured, your token description and the rule findings of a scan are sent to Google Gemini or Groq to write the draft or explanation. Wallet addresses of users are not added.",
          "On Google's free tier, this content may be used to improve Google products and may be read by human reviewers. Do not type personal or secret information.",
        ] },
        { title: "Stored on the blockchain", body: [
          "Token launches, logos you choose to store, vesting schedules, stakes, votes and proposals are public and permanent. Nobody can edit or delete them.",
        ] },
        { title: "Services involved", body: [
          "Vercel hosts the site, Neon stores the database, Telegram delivers messages, and the Robinhood Chain RPC and explorer answer blockchain queries. Each has its own privacy terms.",
          "Your wallet provider handles your keys and transactions. Your browser talks to it directly.",
          "No advertising or analytics tracker is added by this application.",
        ] },
        { title: "Your choices", body: [
          "Delete my server data on the Alerts page, or Delete server data on Ghost ID, removes your progress, watchlist, Telegram connection and pending sign-in challenges.",
          "Sending /stop to the bot disconnects Telegram on the next check.",
          "Blockchain transactions and contract data are public and permanent. Nobody can delete them.",
          "For other requests, contact the maintainers through the project's repository.",
        ] },
      ]}
    />
  );
}
