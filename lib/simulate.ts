export type Allocation = { id: string; label: string; percent: number; color: string; cliff: number; vesting: number };

export const defaultAllocations: Allocation[] = [
  { id: "community", label: "Community", percent: 40, color: "#03fadb", cliff: 0, vesting: 24 },
  { id: "liquidity", label: "Liquidity", percent: 25, color: "#38bdf8", cliff: 0, vesting: 0 },
  { id: "treasury", label: "Treasury", percent: 20, color: "#a3e635", cliff: 6, vesting: 30 },
  { id: "team", label: "Team", percent: 15, color: "#c084fc", cliff: 12, vesting: 24 },
];

/** Percentage of total supply unlocked at a given month: nothing before the cliff, then linear vesting. */
export function unlockedAt(allocations: Allocation[], month: number) {
  return allocations.reduce((sum, a) => {
    if (month < a.cliff) return sum;
    const ratio = a.vesting === 0 ? 1 : Math.min(1, (month - a.cliff) / a.vesting);
    return sum + a.percent * ratio;
  }, 0);
}
