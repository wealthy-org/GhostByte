export type Launch = { token: string; creator: string; name: string; symbol: string; supply: string; txHash: string; blockNumber: string; time: string; confirmed: boolean };
export type Snapshot = { owner: string | null; supply: string | null; codeHash: string; paused: boolean | null; score: number; block: string };
export type Watched = { address: string; name: string; snapshot: Snapshot };
export type Alert = { key: string; address: string; message: string; time: string };
export type LaunchRecord = { token: string; name: string; symbol: string; txHash: string; wallet: string; time: string };
