import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from './lib/supabaseClient';
import type { Karyawan, TransaksiAbsensi } from './types';
import { format } from 'date-fns';
import Header from './components/Header';
import AbsensiForm from './components/AbsensiForm';
import TabelAbsensi from './components/TabelAbsensi';
import ExportLaporan from './components/ExportLaporan';
import { useAutoCleanup } from './hooks/useAutoCleanup';

const App: React.FC = () => {
  // Auto-cleanup: hapus data > 3 bulan setiap tanggal 1 bulan baru
  useAutoCleanup();

  const [karyawanList, setKaryawanList] = useState<Karyawan[]>([]);
  const [absensiList, setAbsensiList] = useState<TransaksiAbsensi[]>([]);
  const [loadingKaryawan, setLoadingKaryawan] = useState(true);
  const [loadingAbsensi, setLoadingAbsensi] = useState(true);
  const [editData, setEditData] = useState<TransaksiAbsensi | null>(null);

  // selectedDate default = hari ini, tidak bisa pilih masa depan
  const today = format(new Date(), 'yyyy-MM-dd');
  const [selectedDate, setSelectedDate] = useState(today);
  const isToday = selectedDate === today;

  // Fetch master karyawan once
  useEffect(() => {
    const fetchKaryawan = async () => {
      const { data, error } = await supabase
        .from('master_karyawan')
        .select('*')
        .order('nama', { ascending: true });
      if (!error && data) setKaryawanList(data);
      setLoadingKaryawan(false);
    };
    fetchKaryawan();
  }, []);

  // Fetch absensi untuk tanggal yang dipilih
  const fetchAbsensi = useCallback(async () => {
    setLoadingAbsensi(true);
    const { data, error } = await supabase
      .from('transaksi_absensi')
      .select('*, master_karyawan(id, nama, created_at)')
      .eq('tanggal', selectedDate)
      .order('updated_at', { ascending: false });
    if (!error && data) setAbsensiList(data as TransaksiAbsensi[]);
    setLoadingAbsensi(false);
  }, [selectedDate]);

  useEffect(() => {
    fetchAbsensi();
  }, [fetchAbsensi]);

  // Realtime subscription — hanya aktif saat melihat hari ini
  useEffect(() => {
    if (!isToday) return; // Tidak perlu realtime untuk hari lampau

    const channel = supabase
      .channel(`absensi-realtime-${selectedDate}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'transaksi_absensi',
          filter: `tanggal=eq.${selectedDate}`,
        },
        () => {
          fetchAbsensi();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchAbsensi, selectedDate, isToday]);

  const handleDateChange = (date: string) => {
    // Cegah memilih tanggal masa depan
    if (date > today) return;
    setSelectedDate(date);
    setEditData(null); // Reset edit mode saat ganti hari
  };

  const handleEditStart = (item: TransaksiAbsensi) => {
    // Hanya izinkan edit di hari ini
    if (!isToday) return;
    const withKaryawan = {
      ...item,
      master_karyawan: karyawanList.find((k) => k.id === item.karyawan_id) || item.master_karyawan,
    };
    setEditData(withKaryawan);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditData(null);
  };

  if (loadingKaryawan) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 shadow-lg"
            style={{ background: 'linear-gradient(135deg, #1e2470, #3b4feb)' }}
          >
            <div
              className="w-7 h-7 border-3 border-white/30 border-t-white rounded-full animate-spin"
              style={{ borderWidth: '3px' }}
            />
          </div>
          <p className="text-slate-500 text-sm">Memuat sistem absensi...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-100">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Left Column: Form + Export */}
          <div className="lg:col-span-2 space-y-5">
            <AbsensiForm
              karyawanList={karyawanList}
              onSuccess={fetchAbsensi}
              editData={editData}
              onCancelEdit={handleCancelEdit}
            />
            <ExportLaporan karyawanList={karyawanList} />
          </div>

          {/* Right Column: Tabel dinamis */}
          <div className="lg:col-span-3">
            <TabelAbsensi
              absensiList={absensiList}
              karyawanList={karyawanList}
              loading={loadingAbsensi}
              onEdit={handleEditStart}
              onRefresh={fetchAbsensi}
              selectedDate={selectedDate}
              onDateChange={handleDateChange}
              today={today}
            />
          </div>
        </div>

        <footer className="mt-10 text-center text-xs text-slate-400 py-4">
          <p>© 2025 PT Haimen · Sistem Absensi Mandiri Terbuka · Data bersifat transparan dan dapat diakses semua karyawan.</p>
        </footer>
      </main>
    </div>
  );
};

export default App;
