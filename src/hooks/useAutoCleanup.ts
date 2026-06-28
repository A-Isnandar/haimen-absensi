import { useEffect } from 'react';
import { format, startOfMonth, subMonths } from 'date-fns';
import { supabase } from '../lib/supabaseClient';

/**
 * useAutoCleanup — Frontend backup untuk pg_cron
 *
 * Logika penghapusan:
 *   Hanya berjalan pada tanggal 1 setiap bulan.
 *   Menghapus data dengan tanggal < (awal_bulan_ini - 3 bulan).
 *
 *   Contoh — app dibuka pada 1 Mei 2026:
 *     cutoff  = 1 Feb 2026
 *     Hapus   = Januari 2026 ke bawah
 *     Simpan  = Feb, Mar, Apr (selesai) + Mei (berjalan) ✓
 *
 *   Contoh — app dibuka pada 1 Juni 2026:
 *     cutoff  = 1 Mar 2026
 *     Hapus   = Jan & Feb 2026
 *     Simpan  = Mar, Apr, Mei (selesai) + Jun (berjalan) ✓
 *
 * Menggunakan localStorage agar tidak dijalankan lebih dari sekali
 * dalam satu bulan yang sama.
 *
 * CATATAN: Memerlukan RLS DELETE policy dari supabase-auto-cleanup.sql
 * agar Supabase mengizinkan delete data lama dari frontend.
 */

const STORAGE_KEY = 'haimen_cleanup_bulan';

export function useAutoCleanup() {
  useEffect(() => {
    const runCleanup = async () => {
      const now = new Date();

      // Hanya jalankan pada tanggal 1
      if (now.getDate() !== 1) return;

      // Cek apakah sudah berjalan bulan ini (cegah dobel run)
      const bulanIni = format(now, 'yyyy-MM'); // e.g. "2026-05"
      const lastRun = localStorage.getItem(STORAGE_KEY);
      if (lastRun === bulanIni) return;

      // Hitung cutoff: tanggal 1 dari 3 bulan yang lalu
      // Contoh: bulan ini = Mei 2026 → cutoff = 1 Feb 2026
      const cutoffDate = startOfMonth(subMonths(now, 3));
      const cutoffStr = format(cutoffDate, 'yyyy-MM-dd');

      console.log(
        `[AutoCleanup] Menghapus data absensi sebelum ${cutoffStr} (${format(cutoffDate, 'MMMM yyyy')})...`
      );

      const { error, count } = await supabase
        .from('transaksi_absensi')
        .delete({ count: 'exact' })
        .lt('tanggal', cutoffStr);

      if (error) {
        // Jangan tampilkan error ke user — silent fail, pg_cron akan handle
        console.warn('[AutoCleanup] Gagal (akan dicoba ulang pg_cron):', error.message);
        return;
      }

      // Tandai sudah berjalan bulan ini
      localStorage.setItem(STORAGE_KEY, bulanIni);
      console.log(
        `[AutoCleanup] ✅ Berhasil menghapus ${count ?? 0} baris data sebelum ${cutoffStr}.`
      );
    };

    runCleanup();
  }, []); // Hanya saat mount pertama kali
}
