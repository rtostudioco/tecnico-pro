import type { Metadata, Viewport } from "next";
import PwaRegister from "@/components/pwa-register";
import AuthControls from "@/components/auth-controls";
import { LocaleProvider } from "@/components/locale-provider";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://127.0.0.1:3000"),
  title: "Técnico Pro | IT Operations & Intelligence",
  description: "Plataforma local-first de operaciones tecnológicas e inteligencia de soporte de RTO Studio.",
  applicationName: "Técnico Pro",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Técnico Pro" },
  icons: {
    icon: [{ url: "/icons/tecnico-pro.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/tecnico-pro.svg", type: "image/svg+xml" }]
  },
  openGraph: {
    title: "Técnico Pro — IT Operations & Intelligence",
    description: "Service management, asset intelligence and operational control by RTO Studio.",
    images: [{ url: "/tecnico-pro-cover.svg", width: 1200, height: 630, alt: "Técnico Pro by RTO Studio" }]
  },
  twitter: {
    card: "summary_large_image",
    title: "Técnico Pro — IT Operations & Intelligence",
    description: "Service management, asset intelligence and operational control.",
    images: ["/tecnico-pro-cover.svg"]
  }
};

export const viewport: Viewport = { themeColor: "#0b0e13" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en-US"><body><LocaleProvider><PwaRegister /><AuthControls />{children}</LocaleProvider></body></html>;
}
