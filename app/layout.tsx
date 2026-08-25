import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";

// Menggunakan font Inter yang modern dan bersih
const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "POS UMKM",
  description: "Aplikasi Point of Sale sederhana dan ciamik untuk UMKM",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className={`${inter.className} bg-gray-50`}>
        {/* Kontainer Flexbox untuk membagi layar: Sidebar Kiri, Konten Kanan */}
        <div className="flex min-h-screen">
          {/* Komponen Sidebar yang baru kita buat */}
          <Sidebar />

          {/* Area Konten Utama */}
          <main className="flex-1 pb-20 md:pb-0 w-full overflow-x-hidden">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
