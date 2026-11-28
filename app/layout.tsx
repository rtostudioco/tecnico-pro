import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title:"Técnico Pro | IT Operations & Intelligence", description:"Plataforma de operaciones tecnológicas e inteligencia de soporte de RTO Studio." };
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="es"><body>{children}</body></html>}