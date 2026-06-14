import type { Metadata } from "next";
import { LanguageProvider } from "@/contexts/LanguageContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "AWS Certification Expiry",
  description: "Track your AWS certification expiry dates from your public Credly profile.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <LanguageProvider>
          <main className="container">{children}</main>
        </LanguageProvider>
      </body>
    </html>
  );
}
