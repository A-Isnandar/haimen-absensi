-- ============================================================
-- AUTO CLEANUP — Hapus data transaksi lebih dari 3 bulan
-- Hapus per batas bulan penuh (BUKAN per hari/90 hari)
--
-- LOGIKA:
--   Cutoff = tanggal_1_bulan_saat_ini - 3 bulan
--   Contoh: hari ini 1 Mei 2026
--     → cutoff = 1 Feb 2026
--     → hapus semua data dengan tanggal < 1 Feb 2026
--     → Januari 2026 dan sebelumnya terhapus
--     → Februari, Maret, April (selesai), Mei (berjalan) = AMAN
--
-- JALANKAN BAGIAN 1 TERLEBIH DAHULU, lalu BAGIAN 2
-- ============================================================


-- ============================================================
-- BAGIAN 1: RLS POLICY — Izinkan delete HANYA data lama
-- (Tambahkan ini di Supabase → SQL Editor)
-- ============================================================

-- Policy ini hanya mengizinkan DELETE untuk baris yang memang
-- sudah lebih dari 3 bulan — tidak bisa dipakai untuk hapus data baru
CREATE POLICY "Hapus otomatis data lebih dari 3 bulan"
  ON public.transaksi_absensi
  FOR DELETE
  TO anon, authenticated
  USING (
    tanggal < (date_trunc('month', current_date) - INTERVAL '3 months')::date
  );


-- ============================================================
-- BAGIAN 2: pg_cron — Jadwalkan hapus otomatis tiap tgl 1
-- (Hanya jika pg_cron extension sudah aktif di Supabase)
-- Aktifkan di: Supabase Dashboard → Database → Extensions → pg_cron
-- ============================================================

-- Aktifkan extension pg_cron (jika belum)
-- CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Buat cron job: jalankan setiap tanggal 1 pukul 00:05 WIB (17:05 UTC)
SELECT cron.schedule(
  'hapus-absensi-lebih-3-bulan',   -- nama job (unik)
  '5 17 1 * *',                    -- cron: menit=5, jam=17UTC(=00WIB+1), tgl=1, tiap bulan
  $$
    DELETE FROM public.transaksi_absensi
    WHERE tanggal < (date_trunc('month', current_date) - INTERVAL '3 months')::date;
  $$
);

-- Verifikasi job terdaftar:
-- SELECT * FROM cron.job;

-- Untuk menghapus job (jika diperlukan):
-- SELECT cron.unschedule('hapus-absensi-lebih-3-bulan');


-- ============================================================
-- BAGIAN 3: Test manual — Preview data yang akan dihapus
-- Jalankan ini SEBELUM delete untuk memastikan benar
-- ============================================================

-- Lihat data apa yang AKAN dihapus jika dijalankan sekarang:
SELECT
  mk.nama,
  ta.tanggal,
  ta.status,
  to_char(ta.tanggal, 'Month YYYY') AS bulan
FROM transaksi_absensi ta
JOIN master_karyawan mk ON mk.id = ta.karyawan_id
WHERE ta.tanggal < (date_trunc('month', current_date) - INTERVAL '3 months')::date
ORDER BY ta.tanggal ASC, mk.nama ASC;

-- Jalankan DELETE manual (opsional, hanya jika pg_cron tidak tersedia):
-- DELETE FROM public.transaksi_absensi
-- WHERE tanggal < (date_trunc('month', current_date) - INTERVAL '3 months')::date;
