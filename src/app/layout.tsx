import type { Metadata, Viewport } from "next";
import {
  Instrument_Serif,
  JetBrains_Mono,
  Metal_Mania,
  Sevillana,
  Space_Grotesk,
} from "next/font/google";
import { AudioProvider } from "@/components/AudioProvider";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const metalMania = Metal_Mania({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const sevillana = Sevillana({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-lyrics",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Year in Lyrics — Turn 2026 Into an Editorial Music Poster",
  description:
    "An intimate, poetic alternative to Wrapped. Answer 7 quick prompts and press your 2026 into a downloadable 9:16 vinyl poster and original song lyrics.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0c0a09",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${metalMania.variable} ${sevillana.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#0B0A0C] text-[#F5F1EB] font-sans selection:bg-[#E7B57E]/30 selection:text-white flex flex-col">
        <AudioProvider>
          <div className="flex-1 flex flex-col">{children}</div>
          <footer className="relative z-10 w-full border-t border-white/10 bg-[#0B0A0C] px-5 pt-4 pb-20 sm:py-4 text-center font-mono text-[11px] tracking-[0.16em] text-stone-400">
            Made by{" "}
            <span className="text-[#E7B57E] font-medium">
              knightRishi/Arnav
            </span>
          </footer>
        </AudioProvider>
      </body>
    </html>
  );
}
