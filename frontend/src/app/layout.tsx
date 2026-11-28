import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Law At Ease | Know your rights",
  description: "Understand Indian legal information, find official help, and explore your rights with Law At Ease.",
  applicationName: "Law At Ease"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
