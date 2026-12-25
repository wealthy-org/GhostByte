import { LegalPage } from "@/components/legal-page";

export const metadata = { title: "Terms of Use" };

export default function Terms() {
  return (
    <LegalPage
      title="Terms of Use"
      intro="By using GHOSTBYTE you accept these terms. If you do not accept them, do not use the application."
      sections={[
        { title: "Mainnet and real value", body: [
          "The application runs on Robinhood Chain mainnet (chain ID 4663). ETH spent here is real, tokens created here can be bought and sold, and transactions cannot be reversed.",
          "Every transaction is signed in your own wallet. Check the network, the address and the amounts before you confirm. Nobody can recover funds sent by mistake.",
          "It is pre-release software. The contracts and the application have not had an independent audit and may contain errors. Do not commit more than you can afford to lose.",
          "GHOSTBYTE is not affiliated with or endorsed by Robinhood.",
        ] },
        { title: "No advice and no guarantee", body: [
          "Risk scores, explanations, estimates and alerts are information, not financial, legal or investment advice.",
          "A low score or a missing warning does not mean a token is safe. Some data may be unavailable, delayed or wrong.",
          "Alerts may arrive late or not at all.",
        ] },
        { title: "Your responsibility", body: [
          "You review and sign every transaction in your own wallet, and you are responsible for it.",
          "Vesting locks cannot be undone. Staked tokens, treasury deposits and votes are handled only by the contracts. Anyone can create a community for any token, so check who made it.",
          "You are responsible for the tokens you create, including their names and symbols, and for following the laws that apply to you.",
          "Do not impersonate others, infringe their rights, attempt to defraud anyone, or disrupt the service.",
        ] },
        { title: "Liability and changes", body: [
          "The application is provided as is, without warranties, to the extent the law allows.",
          "Features and these terms may change or stop at any time.",
        ] },
      ]}
    />
  );
}
