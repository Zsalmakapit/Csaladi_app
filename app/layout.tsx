import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Családi App",
  description: "Naptár, chat, képek és teendők egy helyen",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="hu">
      <body>{children}</body>
    </html>
  );
}
