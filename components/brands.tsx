"use client";
import { NetworkArbitrumOne, NetworkEthereum, NetworkRobinhoodTestnet } from "@web3icons/react";
import { siNextdotjs, siOpenzeppelin, siSolidity } from "simple-icons";

const Simple = ({ path, color, size }: { path: string; color: string; size: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill={color} aria-hidden><path d={path} /></svg>
);

export const RobinhoodLogo = ({ size = 20 }: { size?: number }) => <NetworkRobinhoodTestnet variant="branded" size={size} />;

export const STACK = [
  { name: "Robinhood Chain", logo: <NetworkRobinhoodTestnet variant="branded" size={28} /> },
  { name: "Ethereum", logo: <NetworkEthereum variant="branded" size={28} /> },
  { name: "Arbitrum", logo: <NetworkArbitrumOne variant="branded" size={28} /> },
  { name: "Solidity", logo: <Simple path={siSolidity.path} color="#e6f7f6" size={24} /> },
  { name: "OpenZeppelin", logo: <Simple path={siOpenzeppelin.path} color="#4E5EE4" size={24} /> },
  { name: "Next.js", logo: <Simple path={siNextdotjs.path} color="#fff" size={24} /> },
];
