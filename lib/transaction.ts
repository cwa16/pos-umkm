import { supabase } from "@/lib/supabaseClient"; // Sesuaikan dengan path file supabase Anda

// Definisikan tipe data sesuai keranjang
interface CartItem {
  id: string;
  price: number;
  quantity: number;
}

export async function processCheckout(
  cartItems: CartItem[],
  totalAmount: number,
  paymentMethod: string = "cash",
) {
  try {
    // LAKAH 1: Insert ke tabel 'transactions'
    const { data: transaction, error: txError } = await supabase
      .from("transactions")
      .insert([
        {
          total_amount: totalAmount,
          payment_method: paymentMethod,
        },
      ])
      .select("id")
      .single(); // Ambil ID transaksi yang baru saja dibuat

    if (txError) throw txError;

    const transactionId = transaction.id;

    // LANGKAH 2: Siapkan array data untuk batch insert ke 'transaction_items'
    const transactionItemsData = cartItems.map((item) => ({
      transaction_id: transactionId,
      product_id: item.id,
      quantity: item.quantity,
      price: item.price,
      subtotal: item.price * item.quantity,
    }));

    // LANGKAH 3: Insert secara Batch (Sekaligus) ke 'transaction_items'
    const { error: itemsError } = await supabase
      .from("transaction_items")
      .insert(transactionItemsData);

    if (itemsError) throw itemsError;

    return { success: true, transactionId };
  } catch (error) {
    console.error("Gagal memproses transaksi:", error);
    return { success: false, error };
  }
}
