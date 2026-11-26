import type { Metadata, Viewport } from "next";
import { Figtree, Outfit } from "next/font/google";
import { BottomNav } from "@/components/BottomNav";
import { LiveSessionProvider } from "@/components/LiveSessionProvider";
import { LogFoodProvider } from "@/components/LogFoodProvider";
import { themeScript } from "@/lib/theme";
import "./globals.css";

/** Body and UI text: warm, and crisp at small sizes. */
const appSans = Figtree({
  variable: "--font-app-sans",
  subsets: ["latin"],
  display: "swap",
});

/** Headings and numbers: round, friendly figures. */
const appDisplay = Outfit({
  variable: "--font-app-display",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "LensBite",
  description: "Point your camera at food and talk to an AI nutrition buddy.",
  appleWebApp: { capable: true, title: "LensBite", statusBarStyle: "black-translucent" },
  icons: {
    icon: [{ url: "/icons/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // lets the live view use the full screen under the notch
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f5f2" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1411" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${appSans.variable} ${appDisplay.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Applies the saved theme before the first paint (no flash of light mode). */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full font-sans">
        <LiveSessionProvider>
          <LogFoodProvider>
            {children}
            <BottomNav />
          </LogFoodProvider>
        </LiveSessionProvider>
      </body>
    </html>
  );
}
