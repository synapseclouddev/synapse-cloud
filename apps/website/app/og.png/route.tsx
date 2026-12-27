import { ImageResponse } from "next/og";

export const dynamic = "force-static";

export const GET = () =>
  new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 96, background: "#0a0a0a", color: "#fafafa" }}>
        <div style={{ display: "flex", fontSize: 40, color: "#a3a3a3" }}>Synapse</div>
        <div style={{ display: "flex", fontSize: 72, lineHeight: 1.15, marginTop: 24 }}>Your idle computers are a private compute cluster.</div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
