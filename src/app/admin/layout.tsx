import "@fontsource-variable/inter";
import "@fontsource/playfair-display/600.css";
import "../globals.css";
import "./admin.css";
import type { Metadata, Viewport } from "next";
export const metadata: Metadata = { title: "Admin – Lajkó Autókozmetika", robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#0a0a0b", width: "device-width", initialScale: 1 };
export const dynamic = "force-dynamic";
export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <html lang="hu"><body>{children}</body></html>;
}
