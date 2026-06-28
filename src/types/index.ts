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
  status: 'Hadir' | 'Sakit' | 'Cuti' | 'Izin' | '';
  updated_at: string;
  master_karyawan?: Karyawan;
};

export type StatusKehadiran = 'Hadir' | 'Sakit' | 'Cuti' | 'Izin' | '';
