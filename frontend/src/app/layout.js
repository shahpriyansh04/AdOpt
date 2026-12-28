import { Libre_Baskerville, Outfit } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import Providers from "@/components/Providers";

const schibsted = localFont({
  src: "./fonts/schibsted-grotesk-latin-wght-normal.woff2",
  variable: "--font-schibsted",
  weight: "400 900",
  display: "swap",
});

// Accented letters outside western Europe, fetched only when a page contains one
const schibstedExt = localFont({
  src: "./fonts/schibsted-grotesk-latin-ext-wght-normal.woff2",
  variable: "--font-schibsted-ext",
  weight: "400 900",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0100-02FF, U+1E00-1EFF, U+20A0-20C0" }],
});

// Headlines inside ads
const youngSerif = localFont({
  src: "./fonts/young-serif-latin-400-normal.woff2",
  variable: "--font-young-serif",
  weight: "400",
  display: "swap",
  preload: false,
});

// Used by the pages that still have the old look (.legacy)
const libreBaskerville = Libre_Baskerville({
  variable: "--font-libre",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  preload: false,
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
  preload: false,
});

const fonts = [schibsted, schibstedExt, youngSerif, libreBaskerville, outfit].map((font) => font.variable).join(" ");

export const metadata = {
  title: "AdOpt — AI-Powered Ad Optimization",
  description: "Transform your advertising with intelligent AI optimization. Create stunning campaigns that convert.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={fonts}>
      <body>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
