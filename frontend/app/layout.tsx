import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/auth-context";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BriefSync",
  description:
    "Project changes, in sync. AI-powered project change management for real estate design teams.",
  icons: {
    icon: "/logonew.png",
    shortcut: "/logonew.png",
    apple: "/logonew.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#090A0F] text-zinc-50 font-sans flex flex-col">
        <AuthProvider>{children}</AuthProvider>
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#141720",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              color: "#FAFAFA",
              borderRadius: "12px",
              boxShadow: "0 16px 40px rgba(0, 0, 0, 0.55)",
            },
          }}
        />
      </body>
    </html>
  );
}
