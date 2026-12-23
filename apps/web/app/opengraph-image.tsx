import { ImageResponse } from "next/og";

export const alt = "GHOSTBYTE: see the ghost in the bytes";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 90, background: "#000b0f", color: "#fff" }}>
        <div style={{ fontSize: 34, letterSpacing: 12, color: "#03fadb" }}>GHOSTBYTE</div>
        <div style={{ marginTop: 30, fontSize: 92, fontWeight: 700, lineHeight: 1.05 }}>See the ghost in the bytes.</div>
        <div style={{ marginTop: 34, fontSize: 32, color: "#8fb8bd" }}>Token launch and on-chain risk checks. Robinhood Chain Testnet. Unaudited.</div>
      </div>
    ),
    size,
  );
}
