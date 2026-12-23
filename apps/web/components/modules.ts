import { Bell, Blocks, BookOpen, Compass, Fingerprint, LayoutDashboard, Radar, Rocket, ScanSearch, ShieldCheck, SlidersHorizontal, Target } from "lucide-react";

export const MODULES = [
  { href: "/app", label: "Dashboard", icon: LayoutDashboard, text: "Network status and your activity." },
  { href: "/app/launch", label: "Launch", icon: Rocket, text: "Draft, review and deploy a fixed-supply token." },
  { href: "/app/scanner", label: "AI Scanner", icon: ScanSearch, text: "Block-pinned risk score with plain-language reasons." },
  { href: "/app/shield", label: "Shield", icon: ShieldCheck, text: "Every rule, its evidence and its limits." },
  { href: "/app/explore", label: "Explore", icon: Compass, text: "Tokens launched here, with their facts and warnings." },
  { href: "/app/simulator", label: "Simulator", icon: SlidersHorizontal, text: "Plan allocation, vesting and gas before signing." },
  { href: "/app/radar", label: "Radar", icon: Radar, text: "Follow launches and indexed testnet tokens." },
  { href: "/app/alerts", label: "Alerts", icon: Bell, text: "Watch for owner, supply and code changes." },
  { href: "/app/missions", label: "Missions", icon: Target, text: "Earn non-financial XP while you learn." },
  { href: "/app/identity", label: "Ghost ID", icon: Fingerprint, text: "An optional wallet profile kept in your browser." },
  { href: "/app/academy", label: "Academy", icon: BookOpen, text: "Short lessons on wallets and DeFi risk." },
  { href: "/app/blocks", label: "Blocks", icon: Blocks, text: "Vesting, staking, treasury and governance." },
];
