import React, { useState, useEffect } from 'react';
import { Save, Clock, User, ChevronDown, CheckCircle, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import type { Karyawan, TransaksiAbsensi, StatusKehadiran } from '../types';
import SearchableDropdown from './SearchableDropdown';
import { format } from 'date-fns';

interface AbsensiFormProps {
  karyawanList: Karyawan[];
  onSuccess: () => void;
  editData?: TransaksiAbsensi | null;
  onCancelEdit?: () => void;
}

const STATUS_OPTIONS: { value: StatusKehadiran; label: string; color: string }[] = [
  { value: 'Hadir', label: '✅ Hadir', color: 'text-emerald-600' },
  { value: 'Sakit', label: '🤒 Sakit', color: 'text-amber-600' },
  { value: 'Cuti', label: '🏖️ Cuti', color: 'text-blue-600' },
  { value: 'Izin', label: '📋 Izin', color: 'text-purple-600' },
];

type AlertType = { type: 'success' | 'error'; message: string } | null;

const AbsensiForm: React.FC<AbsensiFormProps> = ({
  karyawanList,
  onSuccess,
  editData,
  onCancelEdit,
}) => {
  const [selectedKaryawan, setSelectedKaryawan] = useState<Karyawan | null>(null);
  const [jamMasuk, setJamMasuk] = useState('');
  const [jamKeluar, setJamKeluar] = useState('');
  const [status, setStatus] = useState<StatusKehadiran>('Hadir');
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<AlertType>(null);
  const isEditing = !!editData;

  // Pre-fill form when editing
  useEffect(() => {
    if (editData) {
      const karyawan = karyawanList.find((k) => k.id === editData.karyawan_id) || null;
      setSelectedKaryawan(karyawan);
      setJamMasuk(editData.jam_masuk?.slice(0, 5) || '');
      setJamKeluar(editData.jam_keluar?.slice(0, 5) || '');
      setStatus((editData.status as StatusKehadiran) || 'Hadir');
    } else {
      resetForm();
    }
  }, [editData, karyawanList]);

  const resetForm = () => {
    setSelectedKaryawan(null);
    setJamMasuk('');
    setJamKeluar('');
    setStatus('Hadir');
  };

  const showAlert = (type: 'success' | 'error', message: string) => {
    setAlert({ type, message });
    setTimeout(() => setAlert(null), 4000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedKaryawan) {
      showAlert('error', 'Pilih nama karyawan terlebih dahulu.');
      return;
    }
    if (!status) {
      showAlert('error', 'Pilih status kehadiran.');
      return;
    }

    // Auto-set status Hadir if jam masuk is filled
    const effectiveStatus = jamMasuk ? 'Hadir' : status;

    setLoading(true);
    const today = format(new Date(), 'yyyy-MM-dd');

    try {
      if (isEditing && editData) {
        // UPDATE
        const { error } = await supabase
          .from('transaksi_absensi')
          .update({
            jam_masuk: jamMasuk || null,
            jam_keluar: jamKeluar || null,
            status: effectiveStatus,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editData.id);

        if (error) throw error;
        showAlert('success', `Data ${selectedKaryawan.nama} berhasil diperbarui.`);
      } else {
        // Check if already absen today
        const { data: existing } = await supabase
          .from('transaksi_absensi')
          .select('id')
          .eq('karyawan_id', selectedKaryawan.id)
          .eq('tanggal', today)
          .maybeSingle();

        if (existing) {
          // UPDATE existing
          const { error } = await supabase
            .from('transaksi_absensi')
            .update({
              jam_masuk: jamMasuk || null,
              jam_keluar: jamKeluar || null,
              status: effectiveStatus,
              updated_at: new Date().toISOString(),
            })
            .eq('id', existing.id);
          if (error) throw error;
          showAlert('success', `Absensi ${selectedKaryawan.nama} telah diperbarui.`);
        } else {
          // INSERT new
          const { error } = await supabase
            .from('transaksi_absensi')
            .insert({
              karyawan_id: selectedKaryawan.id,
              tanggal: today,
              jam_masuk: jamMasuk || null,
              jam_keluar: jamKeluar || null,
              status: effectiveStatus,
              updated_at: new Date().toISOString(),
            });
          if (error) throw error;
          showAlert('success', `Absensi ${selectedKaryawan.nama} berhasil disimpan!`);
        }
      }

      onSuccess();
      if (!isEditing) resetForm();
      if (isEditing && onCancelEdit) onCancelEdit();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan.';
      showAlert('error', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card animate-fade-in">
      {/* Card Header */}
      <div className="card-header">
        <div className="flex items-center justify-center w-7 h-7 bg-navy-100 rounded-lg">
          {isEditing ? (
            <Clock size={15} className="text-navy-600" />
          ) : (
            <User size={15} className="text-navy-600" />
          )}
        </div>
        <div>
          <h2 className="text-sm font-bold text-navy-800">
            {isEditing ? 'Edit Data Absensi' : 'Form Entri Absensi'}
          </h2>
          <p className="text-xs text-slate-500">
            {isEditing
              ? `Memperbarui absensi: ${editData?.master_karyawan?.nama}`
              : format(new Date(), 'EEEE, dd MMMM yyyy')}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {/* Alert */}
        {alert && (
          <div
            className={`flex items-start gap-3 p-3 rounded-xl text-sm animate-slide-up ${
              alert.type === 'success'
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : 'bg-red-50 border border-red-200 text-red-800'
            }`}
          >
            {alert.type === 'success' ? (
              <CheckCircle size={16} className="flex-shrink-0 mt-0.5 text-emerald-500" />
            ) : (
              <AlertCircle size={16} className="flex-shrink-0 mt-0.5 text-red-500" />
            )}
            <span>{alert.message}</span>
          </div>
        )}

        {/* Nama Karyawan */}
        <div>
          <label className="form-label">
            <User size={11} className="inline mb-0.5 mr-1" />
            Nama Karyawan
          </label>
          <SearchableDropdown
            karyawanList={karyawanList}
            value={selectedKaryawan}
            onChange={setSelectedKaryawan}
            disabled={isEditing}
          />
        </div>

        {/* Jam Input Row */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="jam-masuk" className="form-label">
              <Clock size={11} className="inline mb-0.5 mr-1" />
              Jam Masuk
            </label>
            <input
              id="jam-masuk"
              type="time"
              value={jamMasuk}
              onChange={(e) => setJamMasuk(e.target.value)}
              className="form-input"
              placeholder="HH:MM"
            />
          </div>
          <div>
            <label htmlFor="jam-keluar" className="form-label">
              <Clock size={11} className="inline mb-0.5 mr-1" />
              Jam Keluar
            </label>
            <input
              id="jam-keluar"
              type="time"
              value={jamKeluar}
              onChange={(e) => setJamKeluar(e.target.value)}
              className="form-input"
              placeholder="HH:MM"
            />
          </div>
        </div>

        {/* Status */}
        <div>
          <label htmlFor="status-kehadiran" className="form-label">
            <ChevronDown size={11} className="inline mb-0.5 mr-1" />
            Status Kehadiran
          </label>
          <select
            id="status-kehadiran"
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusKehadiran)}
            className="form-input cursor-pointer"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {jamMasuk && (
            <p className="mt-1 text-xs text-slate-500 italic">
              * Status akan otomatis menjadi "Hadir" karena jam masuk diisi.
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className={`flex gap-2 pt-1 ${isEditing ? 'flex-row' : ''}`}>
          <button
            type="submit"
            disabled={loading}
            id="btn-simpan-absensi"
            className="btn-primary flex-1"
          >
            {loading ? (
              <span className="spinner" />
            ) : (
              <Save size={16} />
            )}
            {loading ? 'Menyimpan...' : isEditing ? 'Simpan Perubahan' : 'Simpan Kehadiran'}
          </button>
          {isEditing && onCancelEdit && (
            <button
              type="button"
              onClick={onCancelEdit}
              id="btn-batal-edit"
              className="btn-outline border-slate-300 text-slate-600 hover:border-slate-400 px-4"
            >
              Batal
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default AbsensiForm;
