"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";
import { DollarSign, ShoppingBag, TrendingUp, Loader2 } from "lucide-react";

export default function DashboardPage() {
  const [isLoading, setIsLoading] = useState(true);

  // State untuk Kartu Ringkasan
  const [summaryData, setSummaryData] = useState({
    todaySales: 0,
    todayTransactions: 0,
    topItem: "-",
  });

  // State untuk Grafik
  const [chartData, setChartData] = useState<any[]>([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setIsLoading(true);

    // 1. Siapkan rentang waktu
    const now = new Date();

    // Awal hari ini (00:00:00)
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const startOfTodayISO = startOfToday.toISOString();

    // 7 Hari yang lalu
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);
    const sevenDaysAgoISO = sevenDaysAgo.toISOString();

    try {
      // --- FETCH DATA TRANSAKSI (Untuk Kartu Hari Ini & Grafik) ---
      const { data: txData } = await supabase
        .from("transactions")
        .select("created_at, total_amount")
        .gte("created_at", sevenDaysAgoISO);

      // --- FETCH DATA ITEM (Untuk Barang Terlaris) ---
      // Mengambil data item dari 30 hari terakhir agar lebih relevan
      const thirtyDaysAgo = new Date(now);
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: itemData } = await supabase
        .from("transaction_items")
        .select("quantity, products(name)")
        .gte("created_at", thirtyDaysAgo.toISOString()); // Pastikan tabel ini mencatat created_at, atau gunakan inner join.
      // Note: Jika tabel transaction_items tidak ada created_at, kita proses semua datanya (untuk UMKM masih aman).

      // ====================================================
      // PROSES DATA UNTUK KARTU "HARI INI"
      // ====================================================
      let todayTotal = 0;
      let todayCount = 0;

      txData?.forEach((tx) => {
        if (new Date(tx.created_at) >= startOfToday) {
          todayTotal += Number(tx.total_amount);
          todayCount += 1;
        }
      });

      // ====================================================
      // PROSES DATA UNTUK "BARANG TERLARIS"
      // ====================================================
      const itemMap: Record<string, number> = {};
      itemData?.forEach((item: any) => {
        // Cek apakah relasi products berhasil ditarik
        const name = item.products?.name || "Produk Dihapus";
        itemMap[name] = (itemMap[name] || 0) + item.quantity;
      });

      let topItemName = "-";
      let maxQty = 0;
      for (const [name, qty] of Object.entries(itemMap)) {
        if (qty > maxQty) {
          maxQty = qty;
          topItemName = name;
        }
      }

      setSummaryData({
        todaySales: todayTotal,
        todayTransactions: todayCount,
        topItem: topItemName,
      });

      // ====================================================
      // PROSES DATA UNTUK GRAFIK (7 Hari Terakhir)
      // ====================================================
      // Buat array kosong untuk 7 hari terakhir (agar hari yang kosong tetap tampil di grafik)
      const last7DaysData: Record<string, { date: string; total: number }> = {};

      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const dateKey = d.toISOString().split("T")[0]; // Format: YYYY-MM-DD
        const displayDate = d.toLocaleDateString("id-ID", {
          day: "numeric",
          month: "short",
        });

        last7DaysData[dateKey] = {
          date: displayDate,
          total: 0,
        };
      }

      // Masukkan nilai transaksi ke dalam tanggal yang sesuai
      txData?.forEach((tx) => {
        const dateKey = tx.created_at.split("T")[0];
        if (last7DaysData[dateKey]) {
          last7DaysData[dateKey].total += Number(tx.total_amount);
        }
      });

      // Ubah dari Object ke Array untuk Recharts
      setChartData(Object.values(last7DaysData));
    } catch (error) {
      console.error("Gagal menarik data dashboard:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-4 text-blue-600">
          <Loader2 size={40} className="animate-spin" />
          <p className="font-medium text-gray-500">Memuat Data Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 bg-gray-50 min-h-screen overflow-y-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-gray-500 mt-1">
          Ringkasan performa toko Anda secara real-time.
        </p>
      </div>

      {/* --- KARTU RINGKASAN (SUMMARY CARDS) --- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="p-4 bg-green-100 text-green-600 rounded-xl">
            <DollarSign size={32} />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">
              Penjualan Hari Ini
            </p>
            <h2 className="text-2xl font-bold text-gray-800">
              Rp {summaryData.todaySales.toLocaleString("id-ID")}
            </h2>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="p-4 bg-blue-100 text-blue-600 rounded-xl">
            <ShoppingBag size={32} />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">
              Total Transaksi (Hari Ini)
            </p>
            <h2 className="text-2xl font-bold text-gray-800">
              {summaryData.todayTransactions} Struk
            </h2>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="p-4 bg-purple-100 text-purple-600 rounded-xl">
            <TrendingUp size={32} />
          </div>
          <div className="overflow-hidden w-full">
            <p className="text-sm font-medium text-gray-500">Barang Terlaris</p>
            <h2 className="text-xl font-bold text-gray-800 truncate">
              {summaryData.topItem}
            </h2>
          </div>
        </div>
      </div>

      {/* --- GRAFIK TREN PENJUALAN --- */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-20 md:mb-0">
        <h3 className="text-lg font-bold text-gray-800 mb-6">
          Tren Penjualan (7 Hari Terakhir)
        </h3>

        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e5e7eb"
              />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#6b7280", fontSize: 12 }}
                dy={10}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#6b7280", fontSize: 12 }}
                tickFormatter={(value) => `Rp ${value / 1000}k`}
              />
              <Tooltip
                formatter={(value: any) => [
                  `Rp ${Number(value).toLocaleString("id-ID")}`,
                  "Penjualan",
                ]}
                contentStyle={{
                  borderRadius: "12px",
                  border: "none",
                  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                }}
              />
              <Area
                type="monotone"
                dataKey="total"
                stroke="#3b82f6"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorTotal)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
