import type { Metadata } from "next";
import { documentLanguage } from "@/lib/game/document-language";
import { demoMetadata, SITE_ORIGIN } from "./site-preview";
import "./globals.css";
import "./repair.css";
import "./desktop.css";
import "./lesson.css";
import "./workflow.css";
import "./pc.css";
import "./practice.css";
import "./career.css";
import "./career-playground.css";
import "./neighborhood-counter.css";
import './career-code.css';
import "./game-art.css";
import "./release.css";
import "./coach.css";
import "./counter-trial.css";
import "./learning.css";
import "./code-lab.css";
import "./challenges-hub.css";
import "./workstation-shell.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  ...demoMetadata(),
  icons: {
    icon: "/favicon.svg?v=localhost-hero-2",
    shortcut: "/favicon.svg?v=localhost-hero-2",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang={documentLanguage()}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
