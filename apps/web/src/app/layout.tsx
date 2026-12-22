import { APP_NAME, APP_TAGLINE } from "@nxtstep/shared";
import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL && !process.env.NEXT_PUBLIC_APP_URL.includes("localhost")
    ? process.env.NEXT_PUBLIC_APP_URL
    : "https://nxtstep-web.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: `${APP_NAME} — ${APP_TAGLINE}`,
  description:
    "AI-powered personal growth, learning roadmap, and productivity platform. Turn ambitious goals into clear daily steps.",
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: APP_NAME,
    title: `${APP_NAME} — ${APP_TAGLINE}`,
    description:
      "AI-powered personal growth, learning roadmap, and productivity platform. Turn ambitious goals into clear daily steps.",
  },
  twitter: {
    card: "summary_large_image",
    title: `${APP_NAME} — ${APP_TAGLINE}`,
    description:
      "AI-powered personal growth, learning roadmap, and productivity platform. Turn ambitious goals into clear daily steps.",
  },
};

const themeInitScript = `
(function() {
  try {
    localStorage.removeItem("nxtstep-theme");
    var stored = localStorage.getItem("nxtstep-theme-v2");
    var isDark = stored === "dark" ? true : stored === "system" ? window.matchMedia("(prefers-color-scheme: dark)").matches : false;
    if (isDark) document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
  } catch (e) {
    document.documentElement.classList.remove("dark");
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${spaceGrotesk.variable} ${inter.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
