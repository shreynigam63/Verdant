import { ImageResponse } from "next/og";

// Fallback share image (used until a hero photo is uploaded).
export const alt = "Verdant Villa: private villa with infinity pool near Karjat";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          padding: "72px",
          color: "#fbf8f2",
          background: "radial-gradient(circle at 20% 20%, #4c7a3b 0%, transparent 45%), linear-gradient(160deg, #2a5139, #0e1d14)",
        }}
      >
        <div style={{ fontSize: 26, letterSpacing: 8, textTransform: "uppercase", color: "#c3dbb0" }}>Kashele · Karjat</div>
        <div style={{ fontSize: 110, fontFamily: "serif", marginTop: 12 }}>Verdant Villa</div>
        <div style={{ fontSize: 34, marginTop: 12, color: "#ebe3d3" }}>Infinity pool · 360° mountain views · Sleeps 12</div>
      </div>
    ),
    size,
  );
}
