import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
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
  title: {
    default: "Bilimbulagy-Мугалимдерге жардамчы",
    template: "%s | Bilimbulagy-Мугалимдерге жардамчы",
  },
  description:
    "1–11-класстар үчүн сабактын иштемелери, презентациялар, тесттер жана интерактивдүү билим берүүчү оюндар.",
  icons: {
    icon: [
      { url: "/logo-96.png", sizes: "96x96", type: "image/png" },
      { url: "/favicon.ico" },
    ],
    shortcut: [{ url: "/logo-96.png", sizes: "96x96", type: "image/png" }],
    apple: [{ url: "/logo-96.png", sizes: "96x96", type: "image/png" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ky"
      translate="no"
      className={`${geistSans.variable} ${geistMono.variable} notranslate h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
