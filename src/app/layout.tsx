import type { Metadata } from "next";
import {
  Funnel_Display,
  Geist,
  Geist_Mono,
  Inter,
  Merriweather,
  Roboto,
} from "next/font/google";
import { COLOR_SCHEME_INIT_SCRIPT } from "@/lib/color-scheme";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const funnelDisplay = Funnel_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-funnel-display",
});

const geist = Geist({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  preload: false,
  variable: "--font-geist",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  preload: false,
  variable: "--font-geist-mono",
});

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  style: ["normal", "italic"],
  preload: false,
  variable: "--font-roboto",
});

const merriweather = Merriweather({
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  preload: false,
  variable: "--font-merriweather",
});

export const metadata: Metadata = {
  title: "Craftfolio: Pembuat CV ATS sekelas LaTeX untuk pelamar kerja",
  description:
    "Susun CV satu kolom dengan Master Profile, ATS X-Ray asli, dan PDF 100% selectable text langsung di browser tanpa menulis kode LaTeX.",
  icons: {
    icon: [{ url: "/logo.svg", type: "image/svg+xml" }],
    shortcut: "/logo.svg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${inter.variable} ${funnelDisplay.variable} ${geist.variable} ${geistMono.variable} ${roboto.variable} ${merriweather.variable} h-full antialiased scroll-pt-24`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: COLOR_SCHEME_INIT_SCRIPT }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-ui-canvas text-ui-text font-sans">
        {children}
      </body>
    </html>
  );
}
