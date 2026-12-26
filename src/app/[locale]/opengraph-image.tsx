import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isPl = locale === "pl";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0a0a0a",
          color: "#f2f2f2",
          padding: "56px",
          border: "8px solid #ededed",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "20px",
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "#9a9a9a",
          }}
        >
          <span>mateuszwiewiora.pl</span>
          <span>{isPl ? "PL // EN" : "EN // PL"}</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "84px",
              fontWeight: 900,
              lineHeight: 0.96,
              letterSpacing: "-0.03em",
              textTransform: "uppercase",
            }}
          >
            Mateusz Wiewióra
          </div>
          <div
            style={{
              fontSize: "30px",
              color: "#bdbdbd",
            }}
          >
            {isPl
              ? "Inżynieria mechaniczna i inżynieria oprogramowania"
              : "Software & Mechanical Engineering"}
          </div>
        </div>

        <div style={{ display: "flex", gap: "16px" }}>
          <div
            style={{
              display: "flex",
              backgroundColor: "#15171a",
              color: "#ff4d00",
              border: "3px solid #ff4d00",
              padding: "12px 24px",
              fontSize: "20px",
              fontWeight: 700,
              textTransform: "uppercase",
            }}
          >
            {"01 · Mechanical & CFD"}
          </div>
          <div
            style={{
              display: "flex",
              backgroundColor: "#111520",
              color: "#eef1f8",
              border: "3px solid #0044ff",
              padding: "12px 24px",
              fontSize: "20px",
              fontWeight: 700,
              textTransform: "uppercase",
            }}
          >
            {"02 · IT / MW-OS"}
          </div>
          <div
            style={{
              display: "flex",
              backgroundColor: "#f8f6f0",
              color: "#141414",
              border: "3px solid #c9c3b4",
              padding: "12px 24px",
              fontSize: "20px",
              fontWeight: 700,
              textTransform: "uppercase",
            }}
          >
            {isPl ? "03 · Korepetycje" : "03 · Tutoring"}
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
