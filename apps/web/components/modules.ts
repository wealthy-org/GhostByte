import { Bell, Blocks, BookOpen, Compass, Fingerprint, LayoutDashboard, Radar, Rocket, ScanSearch, ShieldCheck, SlidersHorizontal, Target } from "lucide-react";

export const MODULES = [
  { href: "/app", label: "Dashboard", icon: LayoutDashboard, text: "Network status and your activity." },
  { href: "/app/launch", label: "Launch", icon: Rocket, text: "Create your own token step by step." },
  { href: "/app/scanner", label: "AI Scanner", icon: ScanSearch, text: "Check a token for warning signs, explained simply." },
  { href: "/app/shield", label: "Shield", icon: ShieldCheck, text: "See every safety check and what it means." },
  { href: "/app/explore", label: "Explore", icon: Compass, text: "Tokens launched here, with their facts and warnings." },
  { href: "/app/simulator", label: "Simulator", icon: SlidersHorizontal, text: "Plan who gets your tokens and when." },
  { href: "/app/radar", label: "Radar", icon: Radar, text: "See new and existing tokens on Robinhood Chain." },
  { href: "/app/alerts", label: "Alerts", icon: Bell, text: "Get told when a token changes." },
  { href: "/app/missions", label: "Missions", icon: Target, text: "Collect points while you learn. Points are not money." },
  { href: "/app/identity", label: "Ghost ID", icon: Fingerprint, text: "Your optional profile and badges." },
  { href: "/app/academy", label: "Academy", icon: BookOpen, text: "Short lessons on wallets and DeFi risk." },
  { href: "/app/blocks", label: "Blocks", icon: Blocks, text: "Lock tokens, staking and community voting." },
];
