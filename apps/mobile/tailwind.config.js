/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        nxtstep: {
          bg: "#F7F6F2",
          card: "#FFFFFF",
          elevated: "#EFECE4",
          secondarySurface: "#D9D5CC",
          text: "#171717",
          textSecondary: "#525252",
          muted: "#737373",
          primary: "#7565E8",
          progress: "#B8E0D2",
          highlight: "#F0C9A8",
          border: "#E5E3DC",
          success: "#22C55E",
          warning: "#F59E0B",
          error: "#EF4444",
          darkBg: "#111118",
          darkCard: "#1B1B27",
          darkElevated: "#242434",
          darkText: "#F7F6F2",
          darkMuted: "#A1A1AA",
          darkPrimary: "#8B7CFF",
          darkBorder: "#2B2B3D",
        },
      },
      fontFamily: {
        heading: ["SpaceGrotesk_600SemiBold"],
        "heading-bold": ["SpaceGrotesk_700Bold"],
        sans: ["Inter_400Regular"],
        "sans-medium": ["Inter_500Medium"],
        "sans-semibold": ["Inter_600SemiBold"],
      },
      borderRadius: {
        button: "12px",
        input: "12px",
        card: "16px",
        cardLg: "20px",
        sheet: "24px",
      },
    },
  },
  plugins: [],
};
