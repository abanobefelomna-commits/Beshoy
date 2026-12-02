import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Beshooy Zayer — Video Editor Portfolio",
  description:
    "Cinematic video editing, motion graphics, and visual storytelling by Beshooy Zayer.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
