import { ImageResponse } from "next/og";

export const alt = "NxtStep — Search. Plan. Progress.";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        background: "linear-gradient(132deg, #7565E8 0%, #9333EA 36%, #F43F5E 72%, #F59E0B 100%)",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          borderRadius: "32px",
          background: "#FFFFFF",
          padding: "54px 60px",
          boxShadow: "0 30px 70px rgba(23, 23, 23, 0.25)",
        }}
      >
        {/* Top Brand Row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                width: "64px",
                height: "64px",
                borderRadius: "16px",
                background: "#08080A",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg width="42" height="42" viewBox="0 0 100 100" fill="none">
                <path
                  d="M 30 71 L 30 30.5 L 70 71"
                  stroke="#FFFFFF"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M 70 71 L 70 30" stroke="#7565E8" strokeWidth="10" strokeLinecap="round" />
                <circle cx="70" cy="29.8" r="10" fill="#7565E8" />
              </svg>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: "34px",
                  fontWeight: 800,
                  letterSpacing: "-0.03em",
                  color: "#171717",
                }}
              >
                NxtStep
              </span>
              <span
                style={{
                  fontSize: "16px",
                  fontWeight: 600,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: "#7565E8",
                }}
              >
                Search. Plan. Progress.
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              borderRadius: "9999px",
              background: "#B8E0D2",
              padding: "10px 22px",
              fontSize: "18px",
              fontWeight: 700,
              color: "#134E4A",
            }}
          >
            Web + Expo Mobile
          </div>
        </div>

        {/* Center Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <span
            style={{
              fontSize: "52px",
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.04em",
              color: "#171717",
            }}
          >
            Career roadmaps engineered for daily progress.
          </span>
          <span
            style={{
              fontSize: "24px",
              lineHeight: 1.4,
              color: "#525252",
            }}
          >
            Structured AI phases, subtask progress bars, XP &amp; streaks, and phase-aware
            mentorship synced via Supabase.
          </span>
        </div>

        {/* Bottom Accent Bar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <span
              style={{
                borderRadius: "9999px",
                background: "#171717",
                color: "#FFFFFF",
                padding: "10px 20px",
                fontSize: "17px",
                fontWeight: 600,
              }}
            >
              nxtstep-web.vercel.app
            </span>
          </div>
          <div style={{ display: "flex", width: "280px", height: "8px", gap: "6px" }}>
            <div
              style={{
                width: "65%",
                height: "8px",
                borderRadius: "9999px",
                background: "#7565E8",
              }}
            />
            <div
              style={{
                width: "35%",
                height: "8px",
                borderRadius: "9999px",
                background: "#F97316",
              }}
            />
          </div>
        </div>
      </div>
    </div>,
    {
      ...size,
    },
  );
}
