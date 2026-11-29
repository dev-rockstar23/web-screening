import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ToastContainer";

export const metadata: Metadata = {
  title: "CineSync — Watch Together",
  description:
    "Download any video and watch it together with friends in perfect sync.",
  keywords: ["watch party", "sync video", "movie night", "stream together"],
  openGraph: {
    title: "CineSync — Watch Together",
    description: "Watch movies together in perfect sync.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-cinema-bg text-cinema-text-primary antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
