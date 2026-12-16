import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tren Pertumbuhan Model AI di Hugging Face (2022–2026)",
  description:
    "Dashboard interaktif tren pertumbuhan model AI teks, gambar, dan video di Hugging Face (2022–2026).",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        {/* Pasang tema sebelum halaman tampil agar tidak berkedip */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("theme");if(!t)t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`,
          }}
        />
        {/* SF Pro dipakai otomatis di Mac/iPhone; Inter sebagai pengganti terdekat di Windows/Android */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
