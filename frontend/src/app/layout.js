import { Libre_Baskerville, Outfit } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";

const libreBaskerville = Libre_Baskerville({
  variable: "--font-libre",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const metadata = {
  title: "AdOpt — AI-Powered Ad Optimization",
  description: "Transform your advertising with intelligent AI optimization. Create stunning campaigns that convert.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body className={`${libreBaskerville.variable} ${outfit.variable}`}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
