"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { Store, Loader2 } from "lucide-react";

export default function HomePage() {
  const router = useRouter();
  const [shopName, setShopName] = useState("Sistem POS");

  useEffect(() => {
    const checkSession = async () => {
      // Cek apakah ada sesi login yang aktif
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session) {
        // Ambil nama toko untuk ditampilkan sejenak sebelum pindah
        const name = session.user?.user_metadata?.shop_name;
        if (name) setShopName(name);

        // Arahkan ke Dashboard
        setTimeout(() => {
          router.replace("/dashboard");
        }, 800);
      } else {
        // Jika tidak ada sesi, arahkan ke Login
        router.replace("/login");
      }
    };

    checkSession();
  }, [router]);

  // Tampilan loading/splash screen singkat saat mengecek status login
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <div className="bg-blue-600 p-4 rounded-2xl text-white mb-6 animate-pulse shadow-lg">
        <Store size={48} />
      </div>
      <h1 className="text-2xl font-bold text-gray-800 mb-2">{shopName}</h1>
      <div className="flex items-center gap-2 text-gray-500">
        <Loader2 size={16} className="animate-spin" />
        <p className="text-sm font-medium">Memuat sistem...</p>
      </div>
    </div>
  );
}
