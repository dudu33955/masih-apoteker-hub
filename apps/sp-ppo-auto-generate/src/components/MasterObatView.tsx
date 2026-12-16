import { useMemo, useRef, useState } from 'react';
import { Cloud, Download, Plus, RefreshCw, RotateCcw, Search, Trash2, Upload } from 'lucide-react';
import * as XLSX from 'xlsx';
import { CloudSyncStatus, MasterObatItem } from '../types/sp';

interface MasterObatViewProps {
  masterObatList: MasterObatItem[];
  cloudStatus: CloudSyncStatus;
  onSyncCloud: () => void;
  onAddMaster: (item: MasterObatItem) => void;
  onEditMaster: (index: number, field: keyof MasterObatItem, value: string) => void;
  onDeleteMaster: (index: number) => void;
  onReplaceAllMaster: (items: MasterObatItem[], sourceLabel: string) => void;
  onResetDefault: () => void;
  onNotify: (message: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

export function MasterObatView({
  masterObatList,
  cloudStatus,
  onSyncCloud,
  onAddMaster,
  onEditMaster,
  onDeleteMaster,
  onReplaceAllMaster,
  onResetDefault,
  onNotify
}: MasterObatViewProps) {
  const excelInputRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [newNama, setNewNama] = useState('');
  const [newZat, setNewZat] = useState('');
  const [newBentuk, setNewBentuk] = useState('');
  const [newSatuan, setNewSatuan] = useState('');

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return masterObatList
      .map((item, originalIndex) => ({ ...item, originalIndex }))
      .filter((item) => {
        if (!q) return true;
        return (
          item.namaObat.toLowerCase().includes(q) ||
          item.zatAktif.toLowerCase().includes(q) ||
          item.bentukSediaan.toLowerCase().includes(q) ||
          item.satuan.toLowerCase().includes(q)
        );
      });
  }, [masterObatList, searchQuery]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const namaObat = newNama.trim();
    const zatAktif = newZat.trim();
    if (!namaObat || !zatAktif) {
      onNotify('Nama Obat dan Zat Aktif wajib diisi.', 'warning');
      return;
    }
    onAddMaster({
      namaObat,
      zatAktif,
      bentukSediaan: newBentuk.trim() || '-',
      satuan: newSatuan.trim() || 'Box'
    });
    setNewNama('');
    setNewZat('');
    setNewBentuk('');
    setNewSatuan('');
  };

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const buffer = ev.target?.result;
        if (!(buffer instanceof ArrayBuffer)) return;
        const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: '' });

        const imported: MasterObatItem[] = [];
        rows.forEach((row) => {
          const keys = Object.keys(row);
          const kNama = keys.find((k) => /nama/i.test(k));
          const kZat = keys.find((k) => /zat|aktif/i.test(k));
          const kBentuk = keys.find((k) => /bentuk|kekuatan|sediaan/i.test(k));
          const kSatuan = keys.find((k) => /satuan|uom/i.test(k));

          const namaVal = kNama ? String(row[kNama]).trim() : '';
          const zatVal = kZat ? String(row[kZat]).trim() : '';

          if (namaVal && zatVal) {
            imported.push({
              namaObat: namaVal,
              zatAktif: zatVal,
              bentukSediaan: kBentuk ? String(row[kBentuk]).trim() || '-' : '-',
              satuan: kSatuan ? String(row[kSatuan]).trim() || 'Box' : 'Box'
            });
          }
        });

        if (imported.length === 0) {
          onNotify("Kolom 'Nama Obat' dan 'Zat Aktif' yang valid tidak ditemukan di file Excel.", 'error');
          return;
        }

        onReplaceAllMaster(imported, `Import ${imported.length} obat dari Excel`);
      } catch {
        onNotify('Gagal membaca file Excel Master Obat.', 'error');
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const handleExportExcel = () => {
    const wsData = masterObatList.map((m, idx) => ({
      'No.': idx + 1,
      'Nama Obat': m.namaObat,
      'Zat Aktif': m.zatAktif,
      'Bentuk dan Kekuatan Sediaan': m.bentukSediaan,
      Satuan: m.satuan
    }));
    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'PPO MASTER');
    XLSX.writeFile(wb, 'PPO_MASTER_OBAT_MPI.xlsx');
    onNotify('File Excel PPO_MASTER_OBAT_MPI.xlsx berhasil diunduh.', 'success');
  };

  const cloudTone =
    cloudStatus.state === 'online'
      ? 'text-emerald-700'
      : cloudStatus.state === 'syncing'
        ? 'text-blue-700'
        : cloudStatus.state === 'offline'
          ? 'text-amber-700'
          : 'text-slate-600';

  return (
    <div className="no-print flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6">
        {/* Header & Cloud Status */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Database Master Obat (PPO Master)</h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className={`inline-flex items-center gap-1.5 font-semibold ${cloudTone}`}>
                <Cloud className="w-3.5 h-3.5" />
                {cloudStatus.message}
              </span>
              {cloudStatus.lastCheckedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Dicek {cloudStatus.lastCheckedAt}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{masterObatList.length} item tersimpan</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSyncCloud}
              disabled={cloudStatus.state === 'syncing'}
              className="px-3.5 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${cloudStatus.state === 'syncing' ? 'animate-spin' : ''}`} />
              Sync Cloud
            </button>

            <input
              ref={excelInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleImportExcel}
            />
            <button
              type="button"
              onClick={() => excelInputRef.current?.click()}
              className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              Import Excel
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export Excel
            </button>

            <button
              type="button"
              onClick={onResetDefault}
              className="px-3.5 py-2 rounded-lg bg-white hover:bg-amber-50 text-amber-800 border border-amber-300 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset 70 Item
            </button>
          </div>
        </div>

        {/* Form Tambah Obat Baru */}
        <form
          onSubmit={handleAddSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 py-4 border-b border-slate-100"
        >
          <input
            type="text"
            value={newNama}
            onChange={(e) => setNewNama(e.target.value)}
            placeholder="Nama Obat (mis: Lanos Drops)"
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
          />
          <input
            type="text"
            value={newZat}
            onChange={(e) => setNewZat(e.target.value)}
            placeholder="Zat Aktif (mis: Pseudoefedrin HCl)"
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
          />
          <input
            type="text"
            value={newBentuk}
            onChange={(e) => setNewBentuk(e.target.value)}
            placeholder="Bentuk & Kekuatan (mis: 7,5 mg/0,8 ml)"
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
          />
          <input
            type="text"
            value={newSatuan}
            onChange={(e) => setNewSatuan(e.target.value)}
            placeholder="Satuan (mis: Botol/15 ml)"
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Obat
          </button>
        </form>

        {/* Pencarian */}
        <div className="py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama obat, zat aktif, atau sediaan..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            Menampilkan {filteredList.length} dari {masterObatList.length} item
          </span>
        </div>

        {/* Tabel Master Obat */}
        <div className="overflow-x-auto rounded-lg border border-slate-200 max-h-[540px] overflow-y-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 text-slate-700 sticky top-0 z-10 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 font-semibold w-12">No</th>
                <th className="py-2.5 px-3 font-semibold">Nama Obat</th>
                <th className="py-2.5 px-3 font-semibold">Zat Aktif</th>
                <th className="py-2.5 px-3 font-semibold">Bentuk & Kekuatan Sediaan</th>
                <th className="py-2.5 px-3 font-semibold w-40">Satuan</th>
                <th className="py-2.5 px-3 font-semibold text-center w-20">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredList.map((item, idx) => (
                <tr key={`${item.originalIndex}-${item.namaObat}`} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-1.5 px-3 text-slate-500 font-mono-num tabular-nums">{idx + 1}</td>
                  <td className="py-1.5 px-2 font-semibold text-slate-900">
                    <input
                      type="text"
                      defaultValue={item.namaObat}
                      onBlur={(e) => {
                        const val = e.target.value.trim();
                        if (val !== item.namaObat) {
                          onEditMaster(item.originalIndex, 'namaObat', val);
                        }
                      }}
                      className="w-full bg-transparent hover:bg-white focus:bg-white px-2 py-1 rounded border border-transparent focus:border-blue-500 focus:outline-none"
                    />
                  </td>
                  <td className="py-1.5 px-2 text-slate-700">
                    <input
                      type="text"
                      defaultValue={item.zatAktif}
                      onBlur={(e) => {
                        const val = e.target.value.trim();
                        if (val !== item.zatAktif) {
                          onEditMaster(item.originalIndex, 'zatAktif', val);
                        }
                      }}
                      className="w-full bg-transparent hover:bg-white focus:bg-white px-2 py-1 rounded border border-transparent focus:border-blue-500 focus:outline-none"
                    />
                  </td>
                  <td className="py-1.5 px-2 text-slate-700">
                    <input
                      type="text"
                      defaultValue={item.bentukSediaan}
                      onBlur={(e) => {
                        const val = e.target.value.trim();
                        if (val !== item.bentukSediaan) {
                          onEditMaster(item.originalIndex, 'bentukSediaan', val);
                        }
                      }}
                      className="w-full bg-transparent hover:bg-white focus:bg-white px-2 py-1 rounded border border-transparent focus:border-blue-500 focus:outline-none"
                    />
                  </td>
                  <td className="py-1.5 px-2 text-slate-700">
                    <input
                      type="text"
                      defaultValue={item.satuan}
                      onBlur={(e) => {
                        const val = e.target.value.trim();
                        if (val !== item.satuan) {
                          onEditMaster(item.originalIndex, 'satuan', val);
                        }
                      }}
                      className="w-full bg-transparent hover:bg-white focus:bg-white px-2 py-1 rounded border border-transparent focus:border-blue-500 focus:outline-none"
                    />
                  </td>
                  <td className="py-1.5 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => onDeleteMaster(item.originalIndex)}
                      title="Hapus item"
                      className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredList.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Tidak ada obat yang cocok dengan kata kunci &ldquo;{searchQuery}&rdquo;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
