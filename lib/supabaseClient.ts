import { createClient } from "@supabase/supabase-js";

// Mengambil URL dan Key dari Environment Variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

// Inisialisasi Supabase Client
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
