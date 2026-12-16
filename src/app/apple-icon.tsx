import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #4F46E5 0%, #312E81 55%, #0F172A 100%)",
          padding: "20px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 6px" }}>
          <span style={{ color: "#FFFFFF", fontSize: "52px", fontWeight: 900, lineHeight: 1 }}>RF</span>
          <span style={{ color: "#38BDF8", fontSize: "46px", fontWeight: 900, lineHeight: 1 }}>♪</span>
        </div>
        <div style={{ display: "flex", position: "relative", width: "100%", height: "70px", gap: "6px" }}>
          <div style={{ flex: 1, background: "#FFFFFF", borderRadius: "8px" }} />
          <div style={{ flex: 1, background: "#FFFFFF", borderRadius: "8px" }} />
          <div style={{ flex: 1, background: "#FFFFFF", borderRadius: "8px" }} />
          <div style={{ flex: 1, background: "#E0E7FF", borderRadius: "8px" }} />
          <div style={{ position: "absolute", top: 0, left: "21px", width: "20px", height: "42px", background: "#0F172A", borderRadius: "0 0 5px 5px" }} />
          <div style={{ position: "absolute", top: 0, left: "57px", width: "20px", height: "42px", background: "#0F172A", borderRadius: "0 0 5px 5px" }} />
          <div style={{ position: "absolute", top: 0, left: "93px", width: "20px", height: "42px", background: "#0F172A", borderRadius: "0 0 5px 5px" }} />
        </div>
      </div>
    ),
    { ...size }
  );
}
