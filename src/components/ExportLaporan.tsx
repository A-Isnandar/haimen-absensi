import React, { useState } from 'react';
import {
  Download, FileText, FileSpreadsheet,
  Calendar, ChevronDown, Loader2,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import type { Karyawan } from '../types';
import {
  format, startOfWeek, endOfWeek, startOfMonth, endOfMonth,
  subMonths, startOfDay, parseISO,
} from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

interface ExportLaporanProps {
  karyawanList: Karyawan[];
}

type QuickSelect = 'today' | 'week' | 'month' | '3months' | 'custom';

type AbsensiRow = {
  master_karyawan: { nama: string } | null;
  tanggal: string;
  jam_masuk: string | null;
  jam_keluar: string | null;
  status: string | null;
};

type DataRowParsed = {
  nama: string;
  jamMasuk: string;
  jamKeluar: string;
  status: string;
};

type DateGroup = {
  tanggal: string;
  dateLabel: string;      // "Senin, 28 Juni 2026"
  dateShort: string;      // "28/06/2026"
  rows: DataRowParsed[];
};

// Helper: trigger browser download with explicit filename
const triggerDownload = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 150);
};

// Kelompokkan data per tanggal, urut tanggal ASC → nama A-Z
const groupByDate = (data: AbsensiRow[]): DateGroup[] => {
  const sorted = [...data].sort((a, b) => {
    const dateCmp = a.tanggal.localeCompare(b.tanggal);
    if (dateCmp !== 0) return dateCmp;
    const na = a.master_karyawan?.nama ?? '';
    const nb = b.master_karyawan?.nama ?? '';
    return na.localeCompare(nb, 'id', { sensitivity: 'base' });
  });

  const groups: DateGroup[] = [];
  const groupMap = new Map<string, DateGroup>();

  sorted.forEach((row) => {
    if (!groupMap.has(row.tanggal)) {
      const dateObj = parseISO(row.tanggal);
      const group: DateGroup = {
        tanggal: row.tanggal,
        dateLabel: format(dateObj, 'EEEE, dd MMMM yyyy', { locale: localeId }),
        dateShort: format(dateObj, 'dd/MM/yyyy'),
        rows: [],
      };
      groupMap.set(row.tanggal, group);
      groups.push(group);
    }
    groupMap.get(row.tanggal)!.rows.push({
      nama: row.master_karyawan?.nama ?? '—',
      jamMasuk: row.jam_masuk?.slice(0, 5) ?? '—',
      jamKeluar: row.jam_keluar?.slice(0, 5) ?? '—',
      status: row.status || 'Tanpa Keterangan',
    });
  });

  return groups;
};

// ─────────────────────────────────────────────────────────────────
const ExportLaporan: React.FC<ExportLaporanProps> = ({ karyawanList: _karyawanList }) => {
  const today = new Date();
  const [startDate, setStartDate] = useState(format(today, 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(today, 'yyyy-MM-dd'));
  const [quickSelect, setQuickSelect] = useState<QuickSelect>('today');
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [loadingXlsx, setLoadingXlsx] = useState(false);

  const setRange = (type: QuickSelect) => {
    setQuickSelect(type);
    const now = new Date();
    switch (type) {
      case 'today':
        setStartDate(format(now, 'yyyy-MM-dd'));
        setEndDate(format(now, 'yyyy-MM-dd'));
        break;
      case 'week':
        setStartDate(format(startOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd'));
        setEndDate(format(endOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd'));
        break;
      case 'month':
        setStartDate(format(startOfMonth(now), 'yyyy-MM-dd'));
        setEndDate(format(endOfMonth(now), 'yyyy-MM-dd'));
        break;
      case '3months':
        setStartDate(format(startOfDay(subMonths(now, 3)), 'yyyy-MM-dd'));
        setEndDate(format(now, 'yyyy-MM-dd'));
        break;
      default:
        break;
    }
  };

  const fetchData = async (): Promise<AbsensiRow[]> => {
    const { data, error } = await supabase
      .from('transaksi_absensi')
      .select('tanggal, jam_masuk, jam_keluar, status, master_karyawan(nama)')
      .gte('tanggal', startDate)
      .lte('tanggal', endDate);
    if (error) throw error;
    return (data || []).map((row: any) => ({
      ...row,
      master_karyawan: Array.isArray(row.master_karyawan)
        ? row.master_karyawan[0] ?? null
        : row.master_karyawan ?? null,
    })) as AbsensiRow[];
  };

  // ── PDF Download ───────────────────────────────────────────────
  const handleDownloadPDF = async () => {
    setLoadingPdf(true);
    try {
      const raw = await fetchData();
      const groups = groupByDate(raw);

      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const periodeLabel = `${format(parseISO(startDate), 'dd MMMM yyyy', { locale: localeId })} s/d ${format(parseISO(endDate), 'dd MMMM yyyy', { locale: localeId })}`;

      // ── Navy header banner
      doc.setFillColor(30, 36, 112);
      doc.rect(0, 0, 297, 24, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('PT HAIMEN — LAPORAN REKAP ABSENSI', 14, 11);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`Periode: ${periodeLabel}`, 14, 19);
      doc.text(`Dicetak: ${format(today, 'dd/MM/yyyy HH:mm')}`, 240, 19);

      // ── Build body dengan date-separator rows
      // Kolom: No | Nama Karyawan | Jam Masuk | Jam Keluar | Status (5 kolom, tanggal di header baris)
      type AutoTableCell = { content: string; colSpan?: number; styles?: object };
      type AutoTableRow = (string | number | AutoTableCell)[];
      const body: AutoTableRow[] = [];

      let rowNo = 1;
      groups.forEach((group, groupIdx) => {
        // Separator: satu baris penuh = label tanggal
        const isFirst = groupIdx === 0;
        body.push([
          {
            content: `  ${group.dateLabel.toUpperCase()}`,
            colSpan: 6,
            styles: {
              fillColor: isFirst ? [40, 50, 171] : [55, 65, 181],
              textColor: [255, 255, 255],
              fontStyle: 'bold',
              fontSize: 9,
              halign: 'left',
              cellPadding: { top: 5, bottom: 5, left: 8, right: 6 },
            },
          },
        ]);

        // Baris data untuk tanggal ini
        group.rows.forEach((row) => {
          body.push([rowNo++, row.nama, group.dateShort, row.jamMasuk, row.jamKeluar, row.status]);
        });
      });

      autoTable(doc, {
        head: [['No', 'Nama Karyawan', 'Tanggal', 'Jam Masuk', 'Jam Keluar', 'Status']],
        body,
        startY: 30,
        styles: {
          fontSize: 9,
          cellPadding: 3,
          lineColor: [226, 232, 240],
          lineWidth: 0.3,
        },
        headStyles: {
          fillColor: [30, 36, 112],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          halign: 'center',
        },
        alternateRowStyles: { fillColor: [248, 250, 255] },
        columnStyles: {
          0: { halign: 'center', cellWidth: 10 },
          2: { halign: 'center', cellWidth: 22 },
          3: { halign: 'center', cellWidth: 22 },
          4: { halign: 'center', cellWidth: 22 },
          5: { halign: 'center', cellWidth: 26 },
        },
        // Reset alternating color on separator rows
        didParseCell: (data) => {
          if (
            data.cell.raw !== null &&
            typeof data.cell.raw === 'object' &&
            'colSpan' in (data.cell.raw as object)
          ) {
            const srcFill = (data.cell.raw as AutoTableCell).styles
              ? ((data.cell.raw as AutoTableCell).styles as { fillColor: number[] }).fillColor
              : undefined;
            if (Array.isArray(srcFill)) {
              const [r = 0, g = 0, b = 0] = srcFill;
              data.cell.styles.fillColor = [r, g, b];
            } else {
              data.cell.styles.fillColor = [40, 50, 171];
            }
          }
        },
        margin: { left: 14, right: 14 },
      });

      // ── Footer per halaman
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(7);
        doc.setTextColor(148, 163, 184);
        doc.text(
          `Sistem Absensi Mandiri Terbuka PT Haimen  |  Halaman ${i} dari ${pageCount}`,
          148.5, 208,
          { align: 'center' }
        );
      }

      const pdfBlob = doc.output('blob');
      triggerDownload(pdfBlob, `rekap-absensi-${startDate}-sd-${endDate}.pdf`);
    } catch (err) {
      alert('Gagal mengunduh PDF: ' + (err instanceof Error ? err.message : 'Kesalahan tidak diketahui'));
    } finally {
      setLoadingPdf(false);
    }
  };

  // ── Excel Download ─────────────────────────────────────────────
  const handleDownloadXLSX = async () => {
    setLoadingXlsx(true);
    try {
      const raw = await fetchData();
      const groups = groupByDate(raw);

      const periodeLabel = `${format(parseISO(startDate), 'dd MMMM yyyy', { locale: localeId })} s/d ${format(parseISO(endDate), 'dd MMMM yyyy', { locale: localeId })}`;

      const wsData: (string | number)[][] = [
        ['PT HAIMEN — LAPORAN REKAP ABSENSI'],
        [`Periode: ${periodeLabel}`],
        [`Dicetak: ${format(today, 'dd/MM/yyyy HH:mm')}`],
        [],
        ['No', 'Nama Karyawan', 'Tanggal', 'Jam Masuk', 'Jam Keluar', 'Status'],
      ];

      const merges: XLSX.Range[] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 5 } },
        { s: { r: 1, c: 0 }, e: { r: 1, c: 5 } },
        { s: { r: 2, c: 0 }, e: { r: 2, c: 5 } },
      ];

      // Baris ke-4 (index 4) = header kolom
      let currentRowIndex = 5; // mulai setelah header kolom

      let rowNo = 1;
      groups.forEach((group, groupIdx) => {
        // ── Baris separator tanggal
        wsData.push([`  ${group.dateLabel.toUpperCase()}`, '', '', '', '', '']);
        merges.push({
          s: { r: currentRowIndex, c: 0 },
          e: { r: currentRowIndex, c: 5 },
        });
        currentRowIndex++;

        // ── Baris data
        group.rows.forEach((row) => {
          wsData.push([rowNo++, row.nama, group.dateShort, row.jamMasuk, row.jamKeluar, row.status]);
          currentRowIndex++;
        });

        // ── Baris kosong antar kelompok (kecuali setelah grup terakhir)
        if (groupIdx < groups.length - 1) {
          wsData.push([]);
          currentRowIndex++;
        }
      });

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.aoa_to_sheet(wsData);

      ws['!cols'] = [
        { wch: 5 }, { wch: 28 }, { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 20 },
      ];
      ws['!merges'] = merges;

      XLSX.utils.book_append_sheet(wb, ws, 'Rekap Absensi');

      const wbArray = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
      const xlsxBlob = new Blob([wbArray], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      triggerDownload(xlsxBlob, `rekap-absensi-${startDate}-sd-${endDate}.xlsx`);
    } catch (err) {
      alert('Gagal mengekspor Excel: ' + (err instanceof Error ? err.message : 'Kesalahan tidak diketahui'));
    } finally {
      setLoadingXlsx(false);
    }
  };

  // ── UI ─────────────────────────────────────────────────────────
  const quickOptions: { id: QuickSelect; label: string }[] = [
    { id: 'today', label: 'Hari Ini' },
    { id: 'week', label: 'Minggu Ini' },
    { id: 'month', label: 'Bulan Ini' },
    { id: '3months', label: '3 Bulan' },
  ];

  return (
    <div className="card animate-fade-in">
      <div className="card-header">
        <div className="flex items-center justify-center w-7 h-7 bg-navy-100 rounded-lg">
          <Download size={15} className="text-navy-600" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-navy-800">Unduh Laporan</h2>
          <p className="text-xs text-slate-500">Pilih rentang tanggal &amp; format ekspor</p>
        </div>
      </div>

      <div className="p-5 space-y-4">
        {/* Quick Select */}
        <div>
          <label className="form-label">
            <Calendar size={11} className="inline mb-0.5 mr-1" />
            Pilih Cepat
          </label>
          <div className="flex flex-wrap gap-2">
            {quickOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                id={`quick-${opt.id}`}
                onClick={() => setRange(opt.id)}
                className={`quick-pill ${
                  quickSelect === opt.id ? 'quick-pill-active' : 'quick-pill-inactive'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Date Range */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="start-date" className="form-label">
              <Calendar size={11} className="inline mb-0.5 mr-1" />
              Dari Tanggal
            </label>
            <input
              id="start-date"
              type="date"
              value={startDate}
              onChange={(e) => { setStartDate(e.target.value); setQuickSelect('custom'); }}
              className="form-input"
            />
          </div>
          <div>
            <label htmlFor="end-date" className="form-label">
              <Calendar size={11} className="inline mb-0.5 mr-1" />
              Sampai Tanggal
            </label>
            <input
              id="end-date"
              type="date"
              value={endDate}
              onChange={(e) => { setEndDate(e.target.value); setQuickSelect('custom'); }}
              className="form-input"
            />
          </div>
        </div>

        {/* Period indicator */}
        <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
          <ChevronDown size={12} className="text-slate-400 rotate-90" />
          <span>
            Periode:{' '}
            <strong className="text-navy-700">
              {format(parseISO(startDate || format(today, 'yyyy-MM-dd')), 'dd MMM yyyy', { locale: localeId })}
            </strong>
            {' '}s/d{' '}
            <strong className="text-navy-700">
              {format(parseISO(endDate || format(today, 'yyyy-MM-dd')), 'dd MMM yyyy', { locale: localeId })}
            </strong>
          </span>
        </div>

        {/* Download Buttons */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            id="btn-download-pdf"
            onClick={handleDownloadPDF}
            disabled={loadingPdf || loadingXlsx}
            className="btn-primary text-sm"
            style={{ background: 'linear-gradient(135deg, #1e2470, #2832ab)' }}
          >
            {loadingPdf ? <Loader2 size={15} className="animate-spin" /> : <FileText size={15} />}
            {loadingPdf ? 'Memproses...' : 'Unduh PDF'}
          </button>
          <button
            type="button"
            id="btn-export-excel"
            onClick={handleDownloadXLSX}
            disabled={loadingPdf || loadingXlsx}
            className="btn-success text-sm"
          >
            {loadingXlsx ? <Loader2 size={15} className="animate-spin" /> : <FileSpreadsheet size={15} />}
            {loadingXlsx ? 'Memproses...' : 'Ekspor Excel'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExportLaporan;
