import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Chef Gemini - AI Cooking Assistant",
  description: "Scan ingredients, get recipes, and plan your cooking",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-gray-50">
        {children}
      </body>
    </html>
  );
}
