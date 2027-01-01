import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { AppProviders } from "@/components/AppProviders";
import { fontVariables } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "MyMemoryBook",
  description: "A private place to save memories by mood.",
  applicationName: "MyMemoryBook",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
  appleWebApp: {
    capable: true,
    title: "MyMemoryBook",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#17161c",
  interactiveWidget: "resizes-content",
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="min-h-dvh antialiased selection:bg-[#ff7a93]/30">
        <AppProviders>
          {children}
          <Toaster
            position="top-center"
            toastOptions={{
              style: {
                background: "#22202A",
                color: "#EDEBF2",
                border: "1px solid rgba(237, 235, 242, 0.14)",
              },
            }}
          />
        </AppProviders>
      </body>
    </html>
  );
}
