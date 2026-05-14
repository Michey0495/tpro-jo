import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Task Board - TPRO AI研修デモ",
  description: "テクノプロ AIペアプログラミング研修 情報系ハンズオンデモアプリ",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja" className="h-full">
      <body className="h-full">{children}</body>
    </html>
  );
}
