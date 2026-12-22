import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Snowfall } from "./components/Snowfall";
import { LanguageProvider } from "./language-context";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Bilimbulagy-Мугалимдерге жардамчы",
    template: "%s | Bilimbulagy-Мугалимдерге жардамчы",
  },
  description:
    "1–11-класстар үчүн сабактын иштелмелери, презентациялар, чейректик жана диагностикалык тесттер, ИИ куралдары, 3D моделдер жана интерактивдүү оюндар.",
  icons: {
    icon: [
      { url: "/iog.png?v=3", sizes: "96x96", type: "image/png" },
      { url: "/favicon.ico?v=3" },
    ],
    shortcut: [{ url: "/log.png?v=3", sizes: "96x96", type: "image/png" }],
    apple: [{ url: "/log.png?v=3", sizes: "96x96", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="ky"
      translate="no"
      className={`${geistSans.variable} ${geistMono.variable} notranslate h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <LanguageProvider>
          <Snowfall count={40} />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
