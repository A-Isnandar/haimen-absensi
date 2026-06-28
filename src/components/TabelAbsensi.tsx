import React, { useMemo } from 'react';
import {
  Edit2, Clock, Users, CheckCircle, XCircle, RefreshCw,
  ChevronLeft, ChevronRight, CalendarDays, History,
} from 'lucide-react';
import type { TransaksiAbsensi, Karyawan } from '../types';
import { format, parseISO, subDays, addDays, isToday as checkIsToday } from 'date-fns';
import { id as localeId } from 'date-fns/locale';

interface TabelAbsensiProps {
  absensiList: TransaksiAbsensi[];
  karyawanList: Karyawan[];
  loading: boolean;
  onEdit: (item: TransaksiAbsensi) => void;
  onRefresh: () => void;
  selectedDate: string;
  onDateChange: (date: string) => void;
  today: string;
}

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const map: Record<string, { cls: string; icon: string }> = {
    Hadir: { cls: 'badge-hadir', icon: '✅' },
    Sakit: { cls: 'badge-sakit', icon: '🤒' },
    Cuti: { cls: 'badge-cuti', icon: '🏖️' },
    Izin: { cls: 'badge-izin', icon: '📋' },
  };
  const def = map[status] || { cls: 'badge-kosong', icon: '—' };
  return (
    <span className={`badge ${def.cls}`}>
      <span>{def.icon}</span>
      <span>{status || 'Tanpa Keterangan'}</span>
    </span>
  );
};

const TabelAbsensi: React.FC<TabelAbsensiProps> = ({
  absensiList,
  karyawanList,
  loading,
  onEdit,
  onRefresh,
  selectedDate,
  onDateChange,
  today,
}) => {
  const isViewingToday = selectedDate === today;
  const selectedDateObj = parseISO(selectedDate);

  const canGoNext = selectedDate < today;
  const canGoPrev = true; // bisa mundur bebas (sampai batas data 3 bulan)

  const goToPrevDay = () => {
    onDateChange(format(subDays(selectedDateObj, 1), 'yyyy-MM-dd'));
  };

  const goToNextDay = () => {
    if (!canGoNext) return;
    onDateChange(format(addDays(selectedDateObj, 1), 'yyyy-MM-dd'));
  };

  const goToToday = () => {
    onDateChange(today);
  };

  // Tabel: yang sudah isi dulu, sisanya di bawah
  const fullRows = useMemo(() => {
    const absensiMap = new Map(absensiList.map((a) => [a.karyawan_id, a]));
    const filled: Array<{ karyawan: Karyawan; absensi: TransaksiAbsensi | null }> = [];
    const empty: Array<{ karyawan: Karyawan; absensi: TransaksiAbsensi | null }> = [];

    karyawanList.forEach((k) => {
      const absensi = absensiMap.get(k.id) || null;
      if (absensi) {
        filled.push({ karyawan: k, absensi });
      } else {
        empty.push({ karyawan: k, absensi: null });
      }
    });

    return [...filled, ...empty];
  }, [absensiList, karyawanList]);

  const hadir = absensiList.filter((a) => a.status === 'Hadir').length;
  const tidakHadir = absensiList.filter((a) => ['Sakit', 'Cuti', 'Izin'].includes(a.status)).length;
  const belumAbsen = karyawanList.length - absensiList.length;

  // Label hari yang ditampilkan
  const dateLabel = checkIsToday(selectedDateObj)
    ? 'Hari Ini'
    : format(selectedDateObj, 'EEEE, dd MMMM yyyy', { locale: localeId });

  return (
    <div className="card animate-fade-in flex flex-col">
      {/* ── Card Header ─────────────────────────────────── */}
      <div className="card-header flex-col gap-3 items-start sm:flex-row sm:items-center">
        {/* Judul */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="flex items-center justify-center w-7 h-7 bg-navy-100 rounded-lg flex-shrink-0">
            {isViewingToday ? (
              <Users size={15} className="text-navy-600" />
            ) : (
              <History size={15} className="text-navy-600" />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-navy-800 truncate">
              {isViewingToday ? 'Rekap Absensi Hari Ini' : 'Rekap Absensi Historis'}
            </h2>
            <p className="text-xs text-slate-500 truncate">{dateLabel}</p>
          </div>
        </div>

        {/* Navigasi tanggal */}
        <div className="flex items-center gap-1.5 w-full sm:w-auto">
          {/* Tombol hari sebelumnya */}
          <button
            onClick={goToPrevDay}
            disabled={loading}
            id="btn-prev-day"
            className="btn-ghost text-slate-600 hover:bg-navy-50 hover:text-navy-700 border border-slate-200"
            title="Hari sebelumnya"
          >
            <ChevronLeft size={15} />
          </button>

          {/* Date picker */}
          <div className="relative flex-1 sm:flex-none">
            <input
              type="date"
              value={selectedDate}
              max={today}
              onChange={(e) => e.target.value && onDateChange(e.target.value)}
              id="tabel-date-picker"
              className="form-input text-xs font-semibold text-navy-800 cursor-pointer pr-8 text-center"
              style={{ minHeight: '36px', paddingTop: '6px', paddingBottom: '6px' }}
            />
            <CalendarDays
              size={13}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
          </div>

          {/* Tombol hari berikutnya */}
          <button
            onClick={goToNextDay}
            disabled={!canGoNext || loading}
            id="btn-next-day"
            className={`btn-ghost border border-slate-200 ${
              canGoNext
                ? 'text-slate-600 hover:bg-navy-50 hover:text-navy-700'
                : 'text-slate-300 cursor-not-allowed'
            }`}
            title="Hari berikutnya"
          >
            <ChevronRight size={15} />
          </button>

          {/* Tombol Hari Ini (hanya muncul jika tidak di hari ini) */}
          {!isViewingToday && (
            <button
              onClick={goToToday}
              id="btn-goto-today"
              className="btn-ghost text-navy-600 hover:bg-navy-50 border border-navy-200 font-semibold whitespace-nowrap"
              title="Kembali ke hari ini"
            >
              Hari Ini
            </button>
          )}

          {/* Refresh (hanya di hari ini) */}
          {isViewingToday && (
            <button
              onClick={onRefresh}
              disabled={loading}
              id="btn-refresh-tabel"
              className="btn-ghost text-slate-500 hover:text-navy-600 hover:bg-navy-50 border border-slate-200"
              title="Refresh data"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
          )}
        </div>
      </div>

      {/* ── Live / Historis indicator ────────────────────── */}
      <div className={`px-4 py-2 flex items-center gap-2 text-xs font-medium border-b border-slate-100 ${
        isViewingToday ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
      }`}>
        <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
          isViewingToday ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'
        }`} />
        {isViewingToday
          ? 'Data real-time — Tombol Edit tersedia untuk karyawan yang belum pulang'
          : `Menampilkan rekap tanggal ${format(selectedDateObj, 'dd MMMM yyyy', { locale: localeId })} · Mode baca saja`}
      </div>

      {/* ── Statistik ───────────────────────────────────── */}
      <div className="grid grid-cols-3 divide-x divide-slate-100 border-b border-slate-100">
        <div className="py-3 px-4 text-center">
          <div className="flex items-center justify-center gap-1.5 mb-0.5">
            <CheckCircle size={13} className="text-emerald-500" />
            <span className="text-lg font-bold text-navy-800">{hadir}</span>
          </div>
          <p className="text-xs text-slate-500">Hadir</p>
        </div>
        <div className="py-3 px-4 text-center">
          <div className="flex items-center justify-center gap-1.5 mb-0.5">
            <XCircle size={13} className="text-amber-500" />
            <span className="text-lg font-bold text-navy-800">{tidakHadir}</span>
          </div>
          <p className="text-xs text-slate-500">Tidak Hadir</p>
        </div>
        <div className="py-3 px-4 text-center">
          <div className="flex items-center justify-center gap-1.5 mb-0.5">
            <Clock size={13} className="text-slate-400" />
            <span className="text-lg font-bold text-navy-800">{belumAbsen}</span>
          </div>
          <p className="text-xs text-slate-500">
            {isViewingToday ? 'Belum Absen' : 'Tanpa Data'}
          </p>
        </div>
      </div>

      {/* ── Tabel ───────────────────────────────────────── */}
      <div className="overflow-auto thin-scrollbar flex-1">
        {loading ? (
          <div className="py-16 text-center">
            <div className="inline-flex items-center gap-2 text-slate-500">
              <RefreshCw size={18} className="animate-spin text-navy-500" />
              <span className="text-sm">Memuat data...</span>
            </div>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100">
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">#</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Nama</th>
                <th className="text-center px-3 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider hidden sm:table-cell">Masuk</th>
                <th className="text-center px-3 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider hidden sm:table-cell">Pulang</th>
                <th className="text-center px-3 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                {isViewingToday && (
                  <th className="text-center px-3 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Aksi</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {fullRows.map(({ karyawan, absensi }, idx) => (
                <tr
                  key={karyawan.id}
                  className={`table-row-hover ${!absensi ? 'opacity-55' : ''}`}
                >
                  <td className="px-4 py-3 text-slate-400 text-xs font-mono">{idx + 1}</td>
                  <td className="px-4 py-3">
                    <span className={`font-medium ${absensi ? 'text-slate-800' : 'text-slate-400'}`}>
                      {karyawan.nama}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-center hidden sm:table-cell">
                    {absensi?.jam_masuk ? (
                      <span className="font-mono text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg">
                        {absensi.jam_masuk.slice(0, 5)}
                      </span>
                    ) : (
                      <span className="text-slate-300 text-xs">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-center hidden sm:table-cell">
                    {absensi?.jam_keluar ? (
                      <span className="font-mono text-xs font-semibold text-navy-700 bg-navy-50 px-2 py-1 rounded-lg">
                        {absensi.jam_keluar.slice(0, 5)}
                      </span>
                    ) : (
                      <span className="text-slate-300 text-xs">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-center">
                    <StatusBadge status={absensi?.status || ''} />
                  </td>
                  {isViewingToday && (
                    <td className="px-3 py-3 text-center">
                      {absensi ? (
                        <button
                          onClick={() => onEdit(absensi)}
                          id={`btn-edit-${karyawan.id}`}
                          className="btn-ghost text-navy-600 hover:bg-navy-50 border border-navy-200 hover:border-navy-400"
                          title="Edit absensi"
                        >
                          <Edit2 size={13} />
                          <span className="hidden sm:inline">Edit</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-300 px-2">—</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {!loading && fullRows.length === 0 && (
          <div className="py-16 text-center">
            <CalendarDays size={32} className="mx-auto mb-3 text-slate-300" />
            <p className="text-sm text-slate-400">Tidak ada data absensi pada tanggal ini.</p>
          </div>
        )}
      </div>

      <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
        <span>{absensiList.length} dari {karyawanList.length} karyawan telah mengisi</span>
        <span>{format(selectedDateObj, 'dd/MM/yyyy')}</span>
      </div>
    </div>
  );
};

export default TabelAbsensi;
