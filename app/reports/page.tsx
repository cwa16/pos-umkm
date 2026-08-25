"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { FileText, Eye, X, Calendar, DollarSign } from "lucide-react";

// --- DEFINISI TIPE DATA ---
interface Product {
  name: string;
}

interface TransactionItem {
  id: string;
  quantity: number;
  price: number;
  subtotal: number;
  products: Product; // Relasi ke tabel products
}

interface Transaction {
  id: string;
  total_amount: number;
  payment_method: string;
  created_at: string;
  transaction_items: TransactionItem[]; // Relasi ke detail barang
}

export default function ReportsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // State untuk Modal Detail Transaksi
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    setIsLoading(true);
    // Mengambil data relasional dari 3 tabel sekaligus
    const { data, error } = await supabase
      .from("transactions")
      .select(
        `
        id,
        total_amount,
        payment_method,
        created_at,
        transaction_items (
          id,
          quantity,
          price,
          subtotal,
          products (
            name
          )
        )
      `,
      )
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching transactions:", error);
    } else {
      setTransactions((data as Transaction[] | null) || []);
    }
    setIsLoading(false);
  };

  // --- FORMATTER ---
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  const formatRupiah = (amount: number) => {
    return `Rp ${amount.toLocaleString("id-ID")}`;
  };

  return (
    <div className="p-6 md:p-10 bg-gray-50 min-h-screen">
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
            <FileText className="text-blue-600" /> Laporan Penjualan
          </h1>
          <p className="text-gray-500 mt-1">
            Histori transaksi dan detail barang yang terjual.
          </p>
        </div>
      </div>

      {/* --- TABEL HISTORI TRANSAKSI --- */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-sm border-b">
                <th className="p-4 font-medium flex items-center gap-2">
                  <Calendar size={16} /> Waktu Transaksi
                </th>
                <th className="p-4 font-medium">ID Ref (Struk)</th>
                <th className="p-4 font-medium">Metode</th>
                <th className="p-4 font-medium">Total Belanja</th>
                <th className="p-4 font-medium text-right">Detail</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-500">
                    Memuat histori transaksi...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-500">
                    Belum ada transaksi terjadi.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="border-b hover:bg-gray-50 transition-colors"
                  >
                    <td className="p-4 text-gray-800">
                      {formatDate(tx.created_at)}
                    </td>
                    <td className="p-4 text-gray-500 font-mono text-sm">
                      {tx.id.split("-")[0].toUpperCase()}...{" "}
                      {/* Menampilkan ID singkat */}
                    </td>
                    <td className="p-4">
                      <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-bold uppercase">
                        {tx.payment_method}
                      </span>
                    </td>
                    <td className="p-4 font-bold text-gray-800">
                      {formatRupiah(tx.total_amount)}
                    </td>
                    <td className="p-4 flex justify-end">
                      <button
                        onClick={() => setSelectedTx(tx)}
                        className="px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg flex items-center gap-2 transition-colors text-sm font-medium"
                      >
                        <Eye size={16} /> Lihat
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- MODAL DETAIL TRANSAKSI --- */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header Modal */}
            <div className="p-6 border-b flex justify-between items-center bg-gray-50">
              <div>
                <h2 className="text-xl font-bold text-gray-800">
                  Detail Struk
                </h2>
                <p className="text-sm text-gray-500 font-mono mt-1">
                  Ref: {selectedTx.id}
                </p>
              </div>
              <button
                onClick={() => setSelectedTx(null)}
                className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            {/* List Barang yang Dibeli */}
            <div className="p-6 overflow-y-auto flex-1">
              <div className="space-y-4 mb-6">
                {selectedTx.transaction_items.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between items-start border-b pb-4"
                  >
                    <div>
                      <p className="font-semibold text-gray-800">
                        {item.products?.name || "Produk Dihapus"}
                      </p>
                      <p className="text-sm text-gray-500">
                        {item.quantity} x {formatRupiah(item.price)}
                      </p>
                    </div>
                    <p className="font-bold text-gray-800">
                      {formatRupiah(item.subtotal)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Modal (Total) */}
            <div className="p-6 border-t bg-gray-50 flex justify-between items-center">
              <span className="text-gray-500 font-medium">Total Dibayar</span>
              <span className="text-2xl font-bold text-blue-600 flex items-center gap-1">
                {formatRupiah(selectedTx.total_amount)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
