import { useMemo, useRef, useState } from 'react';
import { FileText, Plus, Printer, Trash2, Upload, ZoomIn } from 'lucide-react';
import { SP_CATEGORY_CONFIG } from '../constants/defaults';
import { AppSettings, MasterObatItem, SPCategoryKey, ScannedPage } from '../types/sp';
import { angkaKeTerbilang } from '../utils/spParser';
import { SPSheet } from './SPSheet';

interface WorkspaceViewProps {
  scannedPages: ScannedPage[];
  activePageIndex: number;
  uploadedFileName: string;
  isParsingPdf: boolean;
  parseProgressText: string;
  masterObatList: MasterObatItem[];
  settings: AppSettings;
  customLogoDataUrl: string;
  onUploadPdf: (file: File) => void;
  onLoadDemo: () => void;
  onClearDraft: () => void;
  onSelectPage: (index: number) => void;
  onUpdatePageMeta: (pageIndex: number, field: 'noSP' | 'categoryKey' | 'tanggalSP', value: string) => void;
  onUpdateItemField: (
    pageIndex: number,
    itemIndex: number,
    field: 'namaObat' | 'zatAktif' | 'bentukSediaan' | 'satuan',
    value: string
  ) => void;
  onUpdateItemQty: (pageIndex: number, itemIndex: number, qty: number) => void;
  onApplyMasterToItem: (pageIndex: number, itemIndex: number, master: MasterObatItem) => void;
  onAddManualItem: (pageIndex: number) => void;
  onRemoveItem: (pageIndex: number, itemIndex: number) => void;
  onPrint: () => void;
}

export function WorkspaceView({
  scannedPages,
  activePageIndex,
  uploadedFileName,
  isParsingPdf,
  parseProgressText,
  masterObatList,
  settings,
  customLogoDataUrl,
  onUploadPdf,
  onLoadDemo,
  onClearDraft,
  onSelectPage,
  onUpdatePageMeta,
  onUpdateItemField,
  onUpdateItemQty,
  onApplyMasterToItem,
  onAddManualItem,
  onRemoveItem,
  onPrint
}: WorkspaceViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [previewMode, setPreviewMode] = useState<'all' | 'single'>('all');
  const [zoomScale, setZoomScale] = useState<number>(0.85);
  const [pageFilter, setPageFilter] = useState<'valid' | 'all'>('valid');

  const validPages = useMemo(() => scannedPages.filter((p) => !p.skipped), [scannedPages]);
  const skippedCount = scannedPages.length - validPages.length;
  const activeSP =
    activePageIndex >= 0 && scannedPages[activePageIndex] && !scannedPages[activePageIndex].skipped
      ? scannedPages[activePageIndex]
      : null;

  const visibleSidebarPages = useMemo(() => {
    return scannedPages
      .map((page, index) => ({ page, index }))
      .filter((entry) => (pageFilter === 'valid' ? !entry.page.skipped : true));
  }, [scannedPages, pageFilter]);

  const sheetsToRender = useMemo(() => {
    if (previewMode === 'single' && activeSP) {
      return [activeSP];
    }
    return validPages;
  }, [previewMode, activeSP, validPages]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadPdf(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = Array.from(e.dataTransfer.files).find(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );
    if (file) {
      onUploadPdf(file);
    }
  };

  return (
    <div className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* PANEL KIRI: LANGKAH KERJA & EDITOR SP */}
      <aside className="no-print lg:col-span-5 xl:col-span-4 flex flex-col gap-5">
        {/* LANGKAH 1: UPLOAD FILE PDF ASR */}
        <section className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">01. Unggah PDF ASR</h2>
              <p className="text-xs text-slate-500 mt-0.5">Otomatis pisahkan Prekursor, OOT, dan Psikotropika</p>
            </div>
            <button
              type="button"
              onClick={onLoadDemo}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 underline underline-offset-2 whitespace-nowrap shrink-0"
            >
              Contoh 7 Hal
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={handleFileChange}
          />

          <div
            onClick={() => fileInputRef.current?.click()}
            onDragEnter={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsDragging(false);
            }}
            onDrop={handleDrop}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors ${
              isDragging
                ? 'border-blue-600 bg-blue-50'
                : 'border-slate-300 hover:border-blue-500 bg-slate-50/60 hover:bg-blue-50/40'
            }`}
          >
            <div className="w-10 h-10 rounded-lg bg-blue-900/10 text-blue-900 flex items-center justify-center mx-auto mb-2">
              <Upload className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              {isParsingPdf ? parseProgressText : 'Pilih atau seret file PDF ASR ke sini'}
            </p>
            <p className="text-xs text-slate-500 mt-1">Halaman obat reguler akan otomatis dilewati</p>
          </div>

          {uploadedFileName && (
            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <div className="font-semibold text-slate-800 truncate">{uploadedFileName}</div>
                <div className="text-slate-500 tabular-nums mt-0.5">
                  {validPages.length} SP dibuat · {skippedCount} halaman dilewati
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium whitespace-nowrap"
                >
                  Ganti PDF
                </button>
                <button
                  type="button"
                  onClick={onClearDraft}
                  title="Bersihkan draft lokal"
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* LANGKAH 2: DAFTAR HALAMAN / SURAT PESANAN */}
        {scannedPages.length > 0 && (
          <section className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">02. Pilih Surat Pesanan</h2>
                <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                  {validPages.length} SP siap cetak · {skippedCount} skip
                </p>
              </div>
              {skippedCount > 0 && (
                <div className="flex items-center p-0.5 bg-slate-100 rounded-lg text-xs">
                  <button
                    type="button"
                    onClick={() => setPageFilter('valid')}
                    className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap transition-colors ${
                      pageFilter === 'valid' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    SP ({validPages.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPageFilter('all')}
                    className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap transition-colors ${
                      pageFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Semua ({scannedPages.length})
                  </button>
                </div>
              )}
            </div>

            <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto -mx-1 px-1">
              {visibleSidebarPages.map(({ page, index }) => {
                if (page.skipped) {
                  return (
                    <div
                      key={page.pageNum}
                      className="py-2.5 px-2 flex items-center justify-between gap-2 text-xs text-slate-400"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-600 truncate">
                          Hal. {page.pageNum} · {page.noASR || page.noSP}
                        </div>
                        <div className="text-[11px]">Type ASR: {page.rawTypeASR} (Dilewati)</div>
                      </div>
                      <span className="text-[11px] font-medium text-slate-400 shrink-0">Skip</span>
                    </div>
                  );
                }

                const cat = SP_CATEGORY_CONFIG[page.categoryKey || 'PREKURSOR'];
                const isSelected = index === activePageIndex;
                return (
                  <button
                    key={page.pageNum}
                    type="button"
                    onClick={() => {
                      onSelectPage(index);
                      if (previewMode === 'all') {
                        const target = document.getElementById(`sp-sheet-page-${page.pageNum}`);
                        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }
                    }}
                    className={`w-full text-left py-2.5 px-2.5 rounded-lg transition-colors flex items-center justify-between gap-3 ${
                      isSelected ? 'bg-blue-50 text-blue-950' : 'hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold flex items-center gap-1.5 truncate">
                        <span className="tabular-nums text-slate-500">Hal. {page.pageNum}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num truncate">{page.noSP}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        {page.items.length} item obat · {page.rawTanggalASR || 'Tanggal hari ini'}
                      </div>
                    </div>
                    <span className={`text-xs font-semibold shrink-0 ${cat.accentTextClass}`}>{cat.labelShort}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* LANGKAH 3: EDITOR SP AKTIF */}
        {activeSP && (
          <section className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900">03. Edit Surat Pesanan</h2>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  Hal. {activeSP.pageNum} · {activeSP.noSP}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAddManualItem(activePageIndex)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Baris
              </button>
            </div>

            {/* Metadata SP */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4 mb-4 border-b border-slate-100 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nomor SP</label>
                <input
                  type="text"
                  value={activeSP.noSP}
                  onChange={(e) => onUpdatePageMeta(activePageIndex, 'noSP', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-num text-xs focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Jenis Surat Pesanan</label>
                <select
                  value={activeSP.categoryKey || 'PREKURSOR'}
                  onChange={(e) =>
                    onUpdatePageMeta(activePageIndex, 'categoryKey', e.target.value as SPCategoryKey)
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:outline-none focus:border-blue-600"
                >
                  <option value="PREKURSOR">Prekursor Farmasi</option>
                  <option value="OOT">Obat-Obat Tertentu (OOT)</option>
                  <option value="PSIKOTROPIKA">Psikotropika</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Kota & Tanggal Cetak SP</label>
                <input
                  type="text"
                  value={activeSP.tanggalSP}
                  onChange={(e) => onUpdatePageMeta(activePageIndex, 'tanggalSP', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            {/* Daftar Item Obat */}
            <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
              {activeSP.items.map((item, itemIdx) => {
                const matchTone =
                  item.matchScore >= 80
                    ? 'text-emerald-700'
                    : item.matchScore >= 50
                      ? 'text-amber-700'
                      : 'text-rose-700';

                return (
                  <div
                    key={item.id || itemIdx}
                    className="pb-4 border-b border-slate-100 last:border-b-0 last:pb-0 space-y-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">Obat #{itemIdx + 1}</span>
                        <span className="text-slate-300">·</span>
                        <span className={`font-semibold tabular-nums ${matchTone}`}>
                          {item.matchScore}% cocok Master
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(activePageIndex, itemIdx)}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded transition-colors"
                        title="Hapus baris obat"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Cocokkan Cepat dari Master Obat
                      </label>
                      <select
                        value={
                          masterObatList.findIndex((m) => m.namaObat === item.matchedMasterName) ?? -1
                        }
                        onChange={(e) => {
                          const idx = parseInt(e.target.value, 10);
                          if (!isNaN(idx) && idx >= 0 && masterObatList[idx]) {
                            onApplyMasterToItem(activePageIndex, itemIdx, masterObatList[idx]);
                          }
                        }}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-slate-50 text-xs focus:outline-none focus:border-blue-600"
                      >
                        <option value={-1}>-- Pilih dari Master Obat ({masterObatList.length}) --</option>
                        {masterObatList.map((m, mIdx) => (
                          <option key={`${m.namaObat}-${mIdx}`} value={mIdx}>
                            {m.namaObat} — {m.zatAktif} ({m.bentukSediaan})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="col-span-2">
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">Nama Obat di SP</label>
                        <input
                          type="text"
                          value={item.namaObat}
                          onChange={(e) => onUpdateItemField(activePageIndex, itemIdx, 'namaObat', e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">Jumlah</label>
                        <input
                          type="number"
                          min={1}
                          value={item.jumlah}
                          onChange={(e) =>
                            onUpdateItemQty(
                              activePageIndex,
                              itemIdx,
                              Math.max(0, parseInt(e.target.value, 10) || 0)
                            )
                          }
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono-num font-semibold text-center focus:outline-none focus:border-blue-600"
                        />
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-500">
                      Terbilang: <span className="font-semibold text-slate-700">{angkaKeTerbilang(item.jumlah)}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">Zat Aktif</label>
                        <input
                          type="text"
                          value={item.zatAktif}
                          onChange={(e) => onUpdateItemField(activePageIndex, itemIdx, 'zatAktif', e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">Bentuk/Kekuatan</label>
                        <input
                          type="text"
                          value={item.bentukSediaan}
                          onChange={(e) =>
                            onUpdateItemField(activePageIndex, itemIdx, 'bentukSediaan', e.target.value)
                          }
                          className="w-full px-2 py-1.5 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">Satuan</label>
                        <input
                          type="text"
                          value={item.satuan}
                          onChange={(e) => onUpdateItemField(activePageIndex, itemIdx, 'satuan', e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </aside>

      {/* PANEL KANAN: PRATINJAU DOKUMEN A4 */}
      <section className="lg:col-span-7 xl:col-span-8 flex flex-col">
        {/* Toolbar Kontrol Preview */}
        <div className="no-print bg-white rounded-xl border border-slate-200 px-4 py-2.5 mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-lg text-xs">
            <button
              type="button"
              onClick={() => setPreviewMode('all')}
              className={`px-3 py-1.5 rounded-md font-semibold whitespace-nowrap transition-colors ${
                previewMode === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua SP ({validPages.length})
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('single')}
              disabled={!activeSP}
              className={`px-3 py-1.5 rounded-md font-semibold whitespace-nowrap transition-colors disabled:opacity-50 ${
                previewMode === 'single' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hanya SP Terpilih
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-600">
              <ZoomIn className="w-3.5 h-3.5 text-slate-400" />
              <div className="flex items-center bg-slate-100 p-0.5 rounded-lg">
                {[0.7, 0.85, 1].map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setZoomScale(z)}
                    className={`px-2 py-1 rounded-md text-xs font-medium tabular-nums transition-colors ${
                      zoomScale === z ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {Math.round(z * 100)}%
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onPrint}
              disabled={validPages.length === 0}
              className="px-3.5 py-2 rounded-lg bg-blue-900 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak / PDF
            </button>
          </div>
        </div>

        {/* Empty State */}
        {validPages.length === 0 ? (
          <div className="no-print bg-white rounded-xl border border-slate-200 p-10 text-center flex flex-col items-center justify-center min-h-[540px]">
            <div className="w-14 h-14 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center mb-4">
              <FileText className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 text-balance">
              Unggah PDF ASR untuk Membuat Surat Pesanan Otomatis
            </h3>
            <p className="text-sm text-slate-500 max-w-md mt-2 leading-relaxed">
              Sistem akan membaca setiap halaman PDF ASR, menyaring <strong>Prekursor</strong>,{' '}
              <strong>Obat-Obat Tertentu (OOT)</strong>, serta <strong>Psikotropika</strong>, lalu mencocokkan zat
              aktif dan sediaannya dengan Master Obat online.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2.5 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold flex items-center gap-2 transition-colors"
              >
                <Upload className="w-4 h-4" />
                Pilih File PDF ASR
              </button>
              <button
                type="button"
                onClick={onLoadDemo}
                className="px-4 py-2.5 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-semibold transition-colors"
              >
                Coba Data Simulasi (7 Halaman)
              </button>
            </div>
          </div>
        ) : (
          <div id="print-area-wrapper" className="w-full overflow-x-auto pb-8">
            <div
              className="a4-zoom-wrapper mx-auto transition-transform duration-150"
              style={{
                transform: `scale(${zoomScale})`,
                transformOrigin: 'top center',
                width: '210mm',
                marginBottom: `${(zoomScale - 1) * sheetsToRender.length * 297}mm`
              }}
            >
              {sheetsToRender.map((sp) => (
                <SPSheet
                  key={`${sp.pageNum}-${sp.noSP}`}
                  sp={sp}
                  settings={settings}
                  customLogoDataUrl={customLogoDataUrl}
                />
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
