import { createClient } from '@supabase/supabase-js';

// =========================================================
// KONFIGURASI SUPABASE
// Ganti SUPABASE_URL dengan URL project Anda dari:
// Supabase Dashboard → Project Settings → API → Project URL
// Contoh: https://abcdefghijklmnop.supabase.co
// =========================================================
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://pqjhqpfcyzugjxhaazoi.supabase.co';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_RDbihRSvSR5rz2DDYQ3N6Q_48ie2Nsd';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export type Karyawan = {
  id: number;
  nama: string;
  created_at: string;
};

export type TransaksiAbsensi = {
  id: number;
  karyawan_id: number;
  tanggal: string;
  jam_masuk: string | null;
  jam_keluar: string | null;
  status: string;
  updated_at: string;
  master_karyawan?: Karyawan;
};
