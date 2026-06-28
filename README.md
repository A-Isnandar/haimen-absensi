# 📋 Sistem Absensi Mandiri Terbuka — PT Haimen

Aplikasi web ringan untuk rekap absensi karyawan **tanpa login**, berbasis React + TypeScript + Supabase. Menggantikan sistem rekap manual di grup WhatsApp dengan solusi yang transparan, real-time, dan dapat digunakan langsung dari browser.

![Tech Stack](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-BaaS-3ECF8E?logo=supabase&logoColor=white)

---

## ✨ Fitur Utama

| Fitur | Keterangan |
|-------|------------|
| 🔍 **Searchable Dropdown** | Cari nama dari 34+ karyawan secara instan |
| ⚡ **Real-time Sync** | Tabel auto-refresh via Supabase Realtime |
| 🔁 **Smart Upsert** | Submit dua kali = update otomatis, tidak duplikat |
| ✏️ **Inline Edit** | Edit jam/status langsung dari tabel rekap |
| 📊 **Statistik Live** | Counter Hadir / Tidak Hadir / Belum Absen |
| 📄 **Export PDF** | Laporan berbranding PT Haimen, multi-halaman |
| 📊 **Export Excel** | Unduh `.xlsx` langsung dari browser |
| 📅 **Date Range Filter** | Custom range + Quick Select (Hari Ini, Minggu Ini, dll.) |
| 📱 **Mobile-First** | Tombol min 44px, responsif penuh |
| 🎨 **UI Premium** | Tema Navy + Emerald, Inter font, micro-animations |

---

## 🛠️ Tech Stack

- **Frontend:** React 19, TypeScript, Vite 5
- **Styling:** Tailwind CSS v3, Inter (Google Fonts)
- **Backend:** Supabase (PostgreSQL + Realtime + REST API)
- **Icons:** lucide-react
- **PDF:** jsPDF + jspdf-autotable
- **Excel:** xlsx (SheetJS)
- **Tanggal:** date-fns

---

## 🗄️ Skema Database (Supabase)

### `master_karyawan`
| Kolom | Tipe | Keterangan |
|-------|------|------------|
| `id` | int8 | Primary Key |
| `nama` | text | Unik, nama karyawan |
| `created_at` | timestamptz | — |

### `transaksi_absensi`
| Kolom | Tipe | Keterangan |
|-------|------|------------|
| `id` | int8 | Primary Key |
| `karyawan_id` | int8 | FK → `master_karyawan.id` |
| `tanggal` | date | Tanggal absensi |
| `jam_masuk` | time | Jam masuk (nullable) |
| `jam_keluar` | time | Jam keluar (nullable) |
| `status` | varchar | `Hadir` / `Sakit` / `Cuti` / `Izin` |
| `updated_at` | timestamptz | Timestamp terakhir diperbarui |

---

## 🚀 Cara Menjalankan

### 1. Clone / Download Project

```bash
cd "d:\Ario's project\haimen-absensi"
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Konfigurasi Environment

Edit file `.env` di root project:

```env
VITE_SUPABASE_URL=https://pqjhqpfcyzugjxhaazoi.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_RDbihRSvSR5rz2DDYQ3N6Q_48ie2Nsd
```

> 💡 URL dan key dapat ditemukan di: **Supabase Dashboard → Project Settings → API**

### 4. Jalankan Development Server

```bash
npm run dev
```

Buka browser: **[http://localhost:5173](http://localhost:5173)**

---

## 📁 Struktur Project

```
haimen-absensi/
├── public/
├── src/
│   ├── components/
│   │   ├── Header.tsx              # Navbar + branding PT Haimen
│   │   ├── AbsensiForm.tsx         # Form entri + mode edit
│   │   ├── SearchableDropdown.tsx  # Combobox karyawan
│   │   ├── TabelAbsensi.tsx        # Tabel real-time + stats
│   │   └── ExportLaporan.tsx       # Download PDF & Excel
│   ├── lib/
│   │   └── supabaseClient.ts       # Inisialisasi Supabase
│   ├── types/
│   │   └── index.ts                # Shared TypeScript types
│   ├── App.tsx                     # Root: layout + state management
│   ├── main.tsx                    # Entry point
│   └── index.css                   # Design system + Tailwind
├── .env                            # Credentials (jangan di-commit!)
├── .env.example                    # Template credentials
├── tailwind.config.js
├── vite.config.ts
└── index.html                      # SEO meta tags, lang="id"
```

---

## 🎨 Design System

| Token | Nilai |
|-------|-------|
| Primary (Navy) | `#1e2470` → `#3b4feb` |
| Success (Emerald) | `#059669` → `#10b981` |
| Neutral | Slate gray |
| Font | Inter (Google Fonts) |
| Radius | `rounded-xl` / `rounded-2xl` |
| Shadow | Custom `shadow-card` |

---

## 📖 Alur Penggunaan

1. **Pilih nama** dari dropdown searchable (ketik untuk filter)
2. **Isi jam masuk** (dan jam keluar jika mau rapel sekaligus)
3. **Pilih status**: Hadir / Sakit / Cuti / Izin
4. Klik **"Simpan Kehadiran"** — tabel langsung ter-refresh
5. Untuk edit: klik tombol **Edit** di baris tabel, form akan prefill otomatis
6. Untuk laporan: pilih rentang tanggal → klik **"Unduh PDF"** atau **"Ekspor Excel"**

---

## 🔒 Keamanan

- Aplikasi menggunakan **Publishable Key** (aman untuk client-side)
- **Jangan pernah** memasukkan `sb_secret_...` ke dalam kode frontend
- File `.env` sudah ditambahkan ke `.gitignore`
- Akses terbuka (no-login) sesuai desain: data bersifat transparan untuk semua karyawan

---

## 📦 Build Production

```bash
npm run build
```

Output di folder `dist/` siap deploy ke Vercel, Netlify, atau server statis manapun.

---

*Dibuat untuk PT Haimen · Sistem Absensi Mandiri Terbuka*
