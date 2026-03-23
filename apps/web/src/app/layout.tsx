import type { Metadata } from "next";
import { Manrope, Inter } from "next/font/google";
import "../index.css";
import Providers from "@/components/providers";
import Sidebar from "@/components/sidebar";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Cognitive Gallery",
  description: "Intelligent Document Q&A Assistant",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
        <style>{`.material-symbols-outlined { font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24; }`}</style>
      </head>
      <body className={`${manrope.variable} ${inter.variable} bg-[#f8f9fa] text-[#191c1d]`} style={{ fontFamily: "Inter, sans-serif" }}>
        <Providers>
          <div className="flex min-h-screen">
            <Sidebar />
            <div className="ml-64 flex-1 flex flex-col min-h-screen">
              {children}
            </div>
          </div>
        </Providers>
      </body>
    </html>
  );
}
