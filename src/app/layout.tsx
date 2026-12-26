import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Letters from 2026",
  description: "A little place for everything we never wanted to forget.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
