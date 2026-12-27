import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Alarmmonitor",
  description: "Übersicht für Alarme und Systemstatus.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="de"><body>{children}</body></html>;
}
