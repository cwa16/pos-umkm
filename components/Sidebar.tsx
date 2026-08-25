"use client";

import { useState, useEffect } from 'react'; // Tambahkan useEffect dan useState
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient'; // Import supabase
import { LayoutDashboard, ShoppingCart, Package, FileText, Store } from 'lucide-react';

export default function Sidebar() {
  const pathname = usePathname();
  const [shopName, setShopName] = useState('Memuat...'); // State untuk nama toko

  // Mengambil data user yang sedang login
  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.user_metadata?.shop_name) {
        setShopName(user.user_metadata.shop_name);
      } else {
        setShopName('POS UMKM'); // Fallback jika tidak ada nama
      }
    };
    
    // Hanya fetch jika bukan di halaman login/register
    const hideSidebarRoutes = ['/login', '/register'];
    if (!hideSidebarRoutes.includes(pathname)) {
      fetchUser();
    }
  }, [pathname]);

  const menuItems = [
    { name: 'Kasir', href: '/pos', icon: ShoppingCart },
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Barang', href: '/products', icon: Package },
    { name: 'Laporan', href: '/reports', icon: FileText },
  ];

  // Sembunyikan sidebar di halaman auth
  const hideSidebarRoutes = ['/login', '/register'];
  if (hideSidebarRoutes.includes(pathname)) {
    return null;
  }

  return (
    <>
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-gray-100 h-screen sticky top-0 shadow-sm">
        
        {/* Header Toko Dinamis */}
        <div className="p-6 border-b border-gray-100 flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-xl text-white min-w-max">
            <Store size={24} />
          </div>
          <h1 className="text-xl font-bold text-gray-800 truncate" title={shopName}>
            {shopName}
          </h1>
        </div>

        {/* Menu Navigasi */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {menuItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-colors ${
                  isActive
                    ? "bg-blue-600 text-white shadow-md"
                    : "text-gray-500 hover:bg-blue-50 hover:text-blue-600"
                }`}
              >
                <Icon size={20} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Footer Sidebar (Opsional) */}
        <div className="p-4 border-t border-gray-100 text-center text-xs text-gray-400">
          <p>POS UMKM v1.0</p>
        </div>
      </aside>

      {/* BOTTOM NAVIGATION UNTUK MOBILE (Layar Kecil) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around p-3 z-50 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        {menuItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-colors ${
                isActive ? "text-blue-600" : "text-gray-400 hover:text-blue-500"
              }`}
            >
              <Icon size={24} />
              <span className="text-[10px] font-medium">{item.name}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
