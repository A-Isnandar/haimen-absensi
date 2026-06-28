-- ============================================================
-- RLS SETUP — Sistem Absensi Mandiri Terbuka PT Haimen
-- Jalankan di: Supabase Dashboard → SQL Editor → New Query
-- ============================================================

-- 1. AKTIFKAN RLS pada kedua tabel
ALTER TABLE public.master_karyawan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaksi_absensi ENABLE ROW LEVEL SECURITY;


-- ============================================================
-- POLICIES: master_karyawan
-- Hanya baca (READ ONLY) — data karyawan tidak boleh diubah
-- oleh siapapun dari frontend
-- ============================================================

CREATE POLICY "Semua orang bisa melihat daftar karyawan"
  ON public.master_karyawan
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- (Tidak ada INSERT/UPDATE/DELETE policy untuk master_karyawan
--  → data karyawan hanya bisa diubah lewat Supabase Dashboard)


-- ============================================================
-- POLICIES: transaksi_absensi
-- READ: semua bisa lihat (transparan)
-- INSERT: semua bisa input absensi baru
-- UPDATE: semua bisa update (untuk fitur Edit)
-- DELETE: TIDAK diizinkan dari frontend
-- ============================================================

CREATE POLICY "Semua orang bisa melihat rekap absensi"
  ON public.transaksi_absensi
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Semua orang bisa input absensi"
  ON public.transaksi_absensi
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Semua orang bisa edit absensi"
  ON public.transaksi_absensi
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- Tidak ada DELETE policy → data aman dari penghapusan tidak sengaja
