import Image from "next/image";
import localFont from "next/font/local";
import Link from "next/link";
import Button from "@/components/ui/Button";
import { bandColors, bandStyle } from "@/lib/brandColor";
import coffee from "@/assets/landing/coffee-sleeve.webp";
import displayAd from "@/assets/landing/ad-display.webp";
import storyAd from "@/assets/landing/ad-story.webp";
import styles from "./landing.module.css";

const karla = localFont({
  src: "./fonts/karla-latin-wght-normal.woff2",
  variable: "--font-karla",
  weight: "200 800",
  display: "swap",
  preload: false,
});

// A fictional brand, shown the way AdOpt reads a real one
const northwind = {
  name: "Northwind Coffee",
  tagline: "Fresh roasts for slower mornings",
  tone: "Warm, honest",
  accent: "#66715a",
  palette: ["#3a2a22", "#66715a", "#a87860", "#d9c8b0", "#f4eee2"],
};

export default function WelcomePage() {
  return (
    <main className={`${styles.page} ${karla.variable}`} style={bandStyle(bandColors([northwind.accent]))}>
      <div className={styles.hero}>
        <div className={styles.intro}>
          <h1 className={styles.name}>AdOpt</h1>
          <div className={styles.pitch}>
            <p className={styles.tagline}>AI-powered advertising that adapts to your brand&apos;s DNA.</p>
            {/* The button inside is the tab stop */}
            <Link href="/auth/login" tabIndex={-1} className="inline-block mt-9">
              <Button variant="primary">Get started</Button>
            </Link>
          </div>
        </div>
        <div className={styles.picture}>
          <Image src={coffee} alt="A cup of coffee and scattered beans, seen from above" fill preload placeholder="blur" sizes="(max-width: 760px) 100vw, 64vw" className="object-cover" />
        </div>
      </div>

      <div className={styles.band}>
        <span>{northwind.name}</span>
        <span>{northwind.tagline}</span>
        <span>{northwind.tone}</span>
      </div>

      <div className={styles.steps}>
        <section className={styles.step}>
          <h2>Brand DNA</h2>
          <p>Colours, fonts and tone, read from your website.</p>
          <div className={styles.palette} role="img" aria-label="Brand palette: dark brown, sage, terracotta, sand and cream">
            {northwind.palette.map((color) => (
              <span key={color} style={{ background: color }} />
            ))}
          </div>
          <div className={styles.fonts}>
            <span className={styles.fontHeading}>Young Serif</span>
            <span className={styles.fontBody}>Karla</span>
          </div>
        </section>

        <section className={styles.step}>
          <h2>Campaign</h2>
          <p>One idea, written in the brand&apos;s voice.</p>
          <div className={styles.campaign}>How to Brew Better Coffee at Home</div>
          <p className={styles.campaignText}>Simple tips on grind, water and timing from our roasters.</p>
        </section>

        <section className={`${styles.step} ${styles.creatives}`}>
          <div>
            <h2>Creatives</h2>
            <p>Sized for each format.</p>
          </div>
          <div className={`${styles.ad} ${styles.display}`} role="img" aria-label="Display ad: Fresh roasts, free delivery. Order your first bag today. Shop beans">
            <Image src={displayAd} alt="" fill sizes="(max-width: 760px) 60vw, 380px" className="object-cover" />
            <div className={styles.copy}>
              <strong>Fresh roasts, free delivery</strong>
              <span>Order your first bag today.</span>
            </div>
            <span className={styles.action}>Shop beans</span>
          </div>
          <div className={`${styles.ad} ${styles.story}`} role="img" aria-label="Story ad: Grind it right. Three small changes that make home coffee taste better. Read the guide">
            <Image src={storyAd} alt="" fill sizes="(max-width: 760px) 30vw, 180px" className="object-cover" />
            <div className={styles.copy}>
              <strong>Grind it right</strong>
              <span>Three small changes that make home coffee taste better.</span>
            </div>
            <span className={styles.action}>Read the guide</span>
          </div>
        </section>
      </div>
    </main>
  );
}
