"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useCartStore } from "@/store/useCartStore";
import { processCheckout } from "@/lib/transaction"; // Pastikan file lib/transaction.ts sudah ada
import {
  ShoppingCart,
  Trash2,
  Printer,
  Search,
  Plus,
  Minus,
  PackageOpen,
} from "lucide-react";
import { useReactToPrint } from "react-to-print";

interface Product {
  id: string;
  sku: string;
  name: string;
  price: number;
  stock: number;
  image_url?: string;
}

export default function POSPage() {
  // --- STATE ---
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const receiptRef = useRef<HTMLDivElement>(null);
  // Tambahkan state ini di bawah state yang sudah ada
  const [shopName, setShopName] = useState("POS UMKM"); // Default fallback

  const { items, addItem, decreaseItem, removeItem, getTotal, clearCart } =
    useCartStore();

  // --- FETCH DATA USER & PRODUK ---
  useEffect(() => {
    const fetchData = async () => {
      // 1. Ambil data nama toko
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user?.user_metadata?.shop_name) {
        setShopName(user.user_metadata.shop_name);
      }

      // 2. Ambil data produk
      const { data: productsData } = await supabase
        .from("products")
        .select("*")
        .order("name");
      if (productsData) setProducts(productsData);
    };

    fetchData();
  }, []);

  // --- LOGIKA SCAN BARCODE & PENCARIAN ---
  const handleSearchOrScan = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!searchQuery) return;

    // Cek apakah input adalah SKU (Barcode Scanner biasanya mengirim Enter setelah scan)
    const matchedProduct = products.find((p) => p.sku === searchQuery);

    if (matchedProduct) {
      addItem({
        id: matchedProduct.id,
        sku: matchedProduct.sku,
        name: matchedProduct.name,
        price: matchedProduct.price,
      });
      setSearchQuery(""); // Reset otomatis setelah scan sukses
    }
  };

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.includes(searchQuery),
  );

  // --- LOGIKA PEMBAYARAN ---
  const handlePrint = useReactToPrint({ contentRef: receiptRef });

  const handleCheckout = async () => {
    if (items.length === 0) return alert("Keranjang kosong!");
    setIsProcessing(true);

    const result = await processCheckout(items, getTotal(), "cash");

    if (result.success) {
      handlePrint();
      clearCart();
    } else {
      alert("Terjadi kesalahan saat menyimpan transaksi.");
    }
    setIsProcessing(false);
  };

  // --- TAMPILAN ---
  return (
    <div className="flex flex-col md:flex-row h-screen bg-gray-50 overflow-hidden">
      {/* KIRI: Area Katalog & Scanner */}
      <div className="w-full md:w-2/3 flex flex-col h-full">
        {/* Header & Search */}
        <div className="p-6 bg-white border-b border-gray-200 z-10 shadow-sm">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">Kasir</h1>
          <form onSubmit={handleSearchOrScan} className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search className="text-gray-400" size={20} />
            </div>
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Scan Barcode atau ketik nama barang lalu Enter..."
              className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-200 rounded-xl text-lg focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
            />
          </form>
        </div>

        {/* Grid Produk */}
        <div className="flex-1 overflow-y-auto p-6">
          {filteredProducts.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400">
              <PackageOpen size={64} className="mb-4 opacity-50" />
              <p className="text-lg">Barang tidak ditemukan</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pb-24 md:pb-0">
              {filteredProducts.map((product) => (
                <button
                  key={product.id}
                  onClick={() =>
                    addItem({
                      id: product.id,
                      sku: product.sku,
                      name: product.name,
                      price: product.price,
                    })
                  }
                  className="bg-white p-3 rounded-2xl shadow-sm border border-gray-100 hover:border-blue-500 hover:shadow-md transition-all text-left flex flex-col active:scale-95"
                >
                  {/* Gambar Produk */}
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="w-full h-32 object-cover rounded-xl mb-3 border border-gray-50"
                    />
                  ) : (
                    <div className="w-full h-32 bg-gray-50 rounded-xl mb-3 flex items-center justify-center text-gray-300 border border-gray-100">
                      <PackageOpen size={32} />
                    </div>
                  )}

                  <div className="mt-auto">
                    <p className="font-bold text-gray-800 leading-tight mb-1 line-clamp-2">
                      {product.name}
                    </p>
                    <div className="flex justify-between items-end">
                      <p className="text-blue-600 font-bold">
                        Rp {product.price.toLocaleString("id-ID")}
                      </p>
                      <p className="text-[10px] text-gray-400 font-medium">
                        Stok: {product.stock}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* KANAN: Keranjang Belanja */}
      <div className="w-full md:w-1/3 bg-white border-l border-gray-200 shadow-xl flex flex-col h-[50vh] md:h-full relative z-20">
        <div className="p-6 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <ShoppingCart size={24} className="text-blue-600" /> Pesanan
          </h2>
          {items.length > 0 && (
            <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm font-bold">
              {items.reduce((acc, item) => acc + item.quantity, 0)} Item
            </span>
          )}
        </div>

        {/* List Item di Keranjang */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400">
              <ShoppingCart size={48} className="mb-4 opacity-30" />
              <p>Keranjang masih kosong</p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col bg-gray-50 p-3 rounded-xl border border-gray-100"
              >
                <div className="flex justify-between items-start mb-2">
                  <p className="font-bold text-gray-800">{item.name}</p>
                  <button
                    onClick={() => removeItem(item.id)}
                    className="text-red-400 hover:text-red-600 p-1"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="flex justify-between items-center">
                  <p className="text-sm font-medium text-blue-600">
                    Rp {(item.price * item.quantity).toLocaleString("id-ID")}
                  </p>

                  {/* Kontrol Kuantitas */}
                  <div className="flex items-center gap-3 bg-white border border-gray-200 rounded-lg p-1">
                    <button
                      onClick={() => decreaseItem(item.id)}
                      className="w-8 h-8 flex items-center justify-center text-gray-600 hover:bg-gray-100 rounded-md"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="w-4 text-center font-bold text-gray-800">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() =>
                        addItem({
                          id: item.id,
                          sku: item.sku,
                          name: item.name,
                          price: item.price,
                        })
                      }
                      className="w-8 h-8 flex items-center justify-center text-blue-600 hover:bg-blue-50 rounded-md"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Panel Checkout Terbawah */}
        <div className="p-6 bg-white border-t border-gray-200 shadow-[0_-10px_15px_-3px_rgba(0,0,0,0.05)]">
          <div className="flex justify-between text-gray-500 mb-2">
            <span>Subtotal</span>
            <span>Rp {getTotal().toLocaleString("id-ID")}</span>
          </div>
          <div className="flex justify-between text-2xl font-bold text-gray-800 mb-6">
            <span>Total</span>
            <span className="text-blue-600">
              Rp {getTotal().toLocaleString("id-ID")}
            </span>
          </div>

          <button
            onClick={handleCheckout}
            disabled={isProcessing || items.length === 0}
            className="w-full bg-blue-600 disabled:bg-gray-300 text-white p-4 rounded-xl font-bold text-lg hover:bg-blue-700 active:scale-95 flex justify-center items-center gap-2 transition-all"
          >
            <Printer size={24} />
            {isProcessing ? "Memproses..." : "Bayar & Cetak Struk"}
          </button>
        </div>

        {/* STRUK PRINT (Tersembunyi dari layar, hanya muncul saat diprint) */}
        <div className="hidden">
          <div ref={receiptRef} className="p-8 text-black bg-white w-[300px]">
            {/* BAGIAN INI YANG DIUBAH */}
            <h2 className="text-center text-xl font-extrabold mb-1 uppercase">
              {shopName}
            </h2>

            <p className="text-center text-xs text-gray-500 mb-4 border-b border-dashed border-gray-400 pb-4">
              {new Date().toLocaleString("id-ID")}
            </p>

            <table className="w-full text-sm mb-4">
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-1">
                      <div className="font-bold">{item.name}</div>
                      <div className="text-xs">
                        {item.quantity} x {item.price.toLocaleString("id-ID")}
                      </div>
                    </td>
                    <td className="py-1 text-right align-bottom font-bold">
                      {(item.price * item.quantity).toLocaleString("id-ID")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="border-t border-dashed border-gray-400 pt-4 mb-6">
              <div className="flex justify-between font-bold text-lg">
                <span>TOTAL</span>
                <span>Rp {getTotal().toLocaleString("id-ID")}</span>
              </div>
            </div>

            <p className="text-center text-xs font-bold">Terima Kasih!</p>
          </div>
        </div>
      </div>
    </div>
  );
}
