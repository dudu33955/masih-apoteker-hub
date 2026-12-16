import { useCallback, useEffect, useState } from 'react';
import { Heart, Printer, X } from 'lucide-react';
import { MasterObatView } from './components/MasterObatView';
import { SettingsView } from './components/SettingsView';
import { WorkspaceView } from './components/WorkspaceView';
import { DEFAULT_MASTER_OBAT, DEFAULT_SETTINGS } from './constants/defaults';
import { AppSettings, CloudSyncStatus, MasterObatItem, SPCategoryKey, ScannedPage, ToastMessage } from './types/sp';
import { angkaKeTerbilang, buildDemoSamplePages, parsePdfAsrFile } from './utils/spParser';
import {
  clearDraftPagesFromLocal,
  fetchMasterFromCloud,
  loadCustomLogoFromLocal,
  loadDraftPagesFromLocal,
  loadMasterCacheFromLocal,
  loadSettingsFromLocal,
  pushMasterToCloud,
  saveCustomLogoToLocal,
  saveDraftPagesToLocal,
  saveMasterCacheToLocal,
  saveSettingsToLocal
} from './utils/storage';

type MainTab = 'preview' | 'master' | 'settings';

export default function App() {
  const [activeTab, setActiveTab] = useState<MainTab>('preview');
  const [masterObatList, setMasterObatList] = useState<MasterObatItem[]>(() => loadMasterCacheFromLocal());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettingsFromLocal());
  const [customLogoDataUrl, setCustomLogoDataUrl] = useState<string>(() => loadCustomLogoFromLocal());

  const initialDraft = loadDraftPagesFromLocal();
  const [scannedPages, setScannedPages] = useState<ScannedPage[]>(initialDraft.pages);
  const [uploadedFileName, setUploadedFileName] = useState<string>(initialDraft.fileName);
  const [activePageIndex, setActivePageIndex] = useState<number>(() =>
    initialDraft.pages.findIndex((p) => !p.skipped)
  );

  const [isParsingPdf, setIsParsingPdf] = useState(false);
  const [parseProgressText, setParseProgressText] = useState('');
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>({
    state: 'idle',
    itemCount: masterObatList.length,
    lastCheckedAt: null,
    message: 'Memeriksa Master Obat online...'
  });

  const notify = useCallback((message: string, type: ToastMessage['type'] = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const syncMasterFromCloud = useCallback(
    async (showFeedback = false) => {
      setCloudStatus((prev) => ({
        ...prev,
        state: 'syncing',
        message: 'Menyinkronkan Master Obat dengan server...'
      }));

      const result = await fetchMasterFromCloud();
      const nowStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

      if (result.ok) {
        if (result.items.length > 0) {
          setMasterObatList(result.items);
          saveMasterCacheToLocal(result.items);
          setCloudStatus({
            state: 'online',
            itemCount: result.items.length,
            lastCheckedAt: nowStr,
            message: `Tersimpan online (${result.items.length} item di server)`
          });
          if (showFeedback) {
            notify(`Master Obat sinkron (${result.items.length} item dari server).`, 'success');
          }
        } else {
          // Jika server kosong, unggah daftar lokal saat ini ke server
          const localItems = loadMasterCacheFromLocal();
          const pushRes = await pushMasterToCloud(localItems);
          setCloudStatus({
            state: pushRes.ok ? 'online' : 'offline',
            itemCount: localItems.length,
            lastCheckedAt: nowStr,
            message: pushRes.ok
              ? `Tersimpan online (${localItems.length} item diunggah)`
              : 'Menggunakan cache lokal (gagal unggah ke server)'
          });
        }
      } else {
        setCloudStatus((prev) => ({
          state: 'offline',
          itemCount: prev.itemCount,
          lastCheckedAt: nowStr,
          message: 'Mode lokal (server cloud tidak terjangkau)'
        }));
        if (showFeedback) {
          notify('Gagal terhubung ke server online. Menggunakan cache lokal.', 'warning');
        }
      }
    },
    [notify]
  );

  // Sync awal + otomatis saat tab browser aktif kembali
  useEffect(() => {
    syncMasterFromCloud(false);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncMasterFromCloud(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [syncMasterFromCloud]);

  useEffect(() => {
    if (!showSupportModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowSupportModal(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showSupportModal]);

  // Simpan draft SP secara lokal setiap berubah
  useEffect(() => {
    if (scannedPages.length > 0) {
      saveDraftPagesToLocal(scannedPages, uploadedFileName);
    }
  }, [scannedPages, uploadedFileName]);

  const persistMasterAndSync = async (nextList: MasterObatItem[], successMsg: string) => {
    setMasterObatList(nextList);
    saveMasterCacheToLocal(nextList);
    setCloudStatus((prev) => ({
      ...prev,
      state: 'syncing',
      itemCount: nextList.length,
      message: 'Menyimpan perubahan ke server online...'
    }));

    const pushRes = await pushMasterToCloud(nextList);
    const nowStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

    if (pushRes.ok) {
      setCloudStatus({
        state: 'online',
        itemCount: nextList.length,
        lastCheckedAt: nowStr,
        message: `Tersimpan online (${nextList.length} item di server)`
      });
      notify(successMsg, 'success');
    } else {
      setCloudStatus({
        state: 'offline',
        itemCount: nextList.length,
        lastCheckedAt: nowStr,
        message: 'Tersimpan lokal (gagal sync online)'
      });
      notify('Tersimpan di perangkat, namun gagal sinkronisasi ke server online.', 'warning');
    }
  };

  const handleUploadPdf = async (file: File) => {
    setIsParsingPdf(true);
    setParseProgressText(`Membaca ${file.name}...`);
    try {
      const pages = await parsePdfAsrFile(file, masterObatList, settings.kota, (curr, total) => {
        setParseProgressText(`Memindai halaman ${curr} dari ${total}...`);
      });
      const validCount = pages.filter((p) => !p.skipped).length;
      setScannedPages(pages);
      setUploadedFileName(file.name);
      setActivePageIndex(pages.findIndex((p) => !p.skipped));
      notify(`PDF "${file.name}" selesai diproses (${validCount} SP dibuat).`, 'success');
    } catch {
      notify('Gagal membaca file PDF ASR. Pastikan file PDF tidak rusak atau terenkripsi.', 'error');
    } finally {
      setIsParsingPdf(false);
      setParseProgressText('');
    }
  };

  const handleLoadDemo = () => {
    const pages = buildDemoSamplePages(masterObatList, settings.kota);
    setScannedPages(pages);
    setUploadedFileName('asr 14 12.pdf (Simulasi 7 Halaman)');
    setActivePageIndex(pages.findIndex((p) => !p.skipped));
    notify('Contoh ASR 14-12-2026 (7 halaman) berhasil dimuat.', 'success');
  };

  const handleClearDraft = () => {
    setScannedPages([]);
    setUploadedFileName('');
    setActivePageIndex(-1);
    clearDraftPagesFromLocal();
    notify('Draft Surat Pesanan lokal dibersihkan.', 'info');
  };

  const handleUpdatePageMeta = (pageIndex: number, field: 'noSP' | 'categoryKey' | 'tanggalSP', value: string) => {
    setScannedPages((prev) =>
      prev.map((page, idx) => {
        if (idx !== pageIndex) return page;
        if (field === 'categoryKey') {
          return { ...page, categoryKey: value as SPCategoryKey };
        }
        return { ...page, [field]: value };
      })
    );
  };

  const handleUpdateItemField = (
    pageIndex: number,
    itemIndex: number,
    field: 'namaObat' | 'zatAktif' | 'bentukSediaan' | 'satuan',
    value: string
  ) => {
    setScannedPages((prev) =>
      prev.map((page, pIdx) => {
        if (pIdx !== pageIndex) return page;
        const nextItems = page.items.map((it, iIdx) => (iIdx === itemIndex ? { ...it, [field]: value } : it));
        return { ...page, items: nextItems };
      })
    );
  };

  const handleUpdateItemQty = (pageIndex: number, itemIndex: number, qty: number) => {
    setScannedPages((prev) =>
      prev.map((page, pIdx) => {
        if (pIdx !== pageIndex) return page;
        const nextItems = page.items.map((it, iIdx) =>
          iIdx === itemIndex ? { ...it, jumlah: qty, terbilang: angkaKeTerbilang(qty) } : it
        );
        return { ...page, items: nextItems };
      })
    );
  };

  const handleApplyMasterToItem = (pageIndex: number, itemIndex: number, master: MasterObatItem) => {
    setScannedPages((prev) =>
      prev.map((page, pIdx) => {
        if (pIdx !== pageIndex) return page;
        const nextItems = page.items.map((it, iIdx) =>
          iIdx === itemIndex
            ? {
                ...it,
                zatAktif: master.zatAktif,
                bentukSediaan: master.bentukSediaan,
                satuan: master.satuan,
                matchedMasterName: master.namaObat,
                matchScore: 100
              }
            : it
        );
        return { ...page, items: nextItems };
      })
    );
  };

  const handleAddManualItem = (pageIndex: number) => {
    setScannedPages((prev) =>
      prev.map((page, pIdx) => {
        if (pIdx !== pageIndex) return page;
        return {
          ...page,
          items: [
            ...page.items,
            {
              id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              namaObat: 'Nama Obat Baru',
              zatAktif: '-',
              bentukSediaan: '-',
              satuan: 'Box',
              jumlah: 1,
              terbilang: 'SATU',
              matchScore: 100,
              matchedMasterName: '-'
            }
          ]
        };
      })
    );
  };

  const handleRemoveItem = (pageIndex: number, itemIndex: number) => {
    setScannedPages((prev) =>
      prev.map((page, pIdx) => {
        if (pIdx !== pageIndex) return page;
        return {
          ...page,
          items: page.items.filter((_, iIdx) => iIdx !== itemIndex)
        };
      })
    );
  };

  const handleChangeSetting = (field: keyof AppSettings, value: string) => {
    setSettings((prev) => {
      const next = { ...prev, [field]: value };
      saveSettingsToLocal(next);
      return next;
    });
  };

  const handleSaveSettings = () => {
    saveSettingsToLocal(settings);
    notify('Data Apoteker & PBF tersimpan secara lokal.', 'success');
  };

  const handleResetSettings = () => {
    const reset = { ...DEFAULT_SETTINGS };
    setSettings(reset);
    saveSettingsToLocal(reset);
    notify('Data Apoteker & PBF dikembalikan ke default Cabang Kediri.', 'info');
  };

  const handleUploadLogo = (file: File) => {
    if (!file.type.startsWith('image/')) {
      notify('Pilih file gambar logo berformat PNG, JPG, atau WebP.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result;
      if (typeof result !== 'string') return;
      setCustomLogoDataUrl(result);
      const saved = saveCustomLogoToLocal(result);
      notify(
        saved
          ? 'Logo kustom MPI tersimpan di perangkat ini.'
          : 'Logo terpasang untuk sesi ini (ukuran file cukup besar untuk penyimpanan lokal).',
        saved ? 'success' : 'warning'
      );
    };
    reader.readAsDataURL(file);
  };

  const handleResetLogo = () => {
    setCustomLogoDataUrl('');
    saveCustomLogoToLocal('');
    notify('Logo dikembalikan ke logo vektor bawaan MPI.', 'info');
  };

  const handlePrint = () => {
    const validCount = scannedPages.filter((p) => !p.skipped).length;
    if (validCount === 0) {
      notify('Belum ada Surat Pesanan yang siap dicetak.', 'warning');
      return;
    }
    window.print();
  };

  const validSpCount = scannedPages.filter((p) => !p.skipped).length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Toast Notifications */}
      <div className="no-print fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        {toasts.map((t) => {
          const styleMap = {
            success: 'bg-emerald-900 text-emerald-50 border-emerald-700',
            error: 'bg-rose-900 text-rose-50 border-rose-700',
            warning: 'bg-amber-900 text-amber-50 border-amber-700',
            info: 'bg-slate-900 text-slate-50 border-slate-700'
          };
          return (
            <div
              key={t.id}
              className={`px-4 py-3 rounded-lg border shadow-md text-xs font-semibold ${styleMap[t.type]}`}
            >
              {t.message}
            </div>
          );
        })}
      </div>

      {/* Top Navigation Bar (3-Zone Contract) */}
      <header className="no-print bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 min-h-14 py-2 flex flex-wrap md:flex-nowrap items-center justify-between gap-3 md:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            SP Generator MPI
          </button>

          <nav className="flex items-center gap-6 text-xs sm:text-sm font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'preview'
                  ? 'text-blue-900 font-semibold border-b-2 border-blue-900'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Buat &amp; Cetak SP
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('master')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors tabular-nums ${
                activeTab === 'master'
                  ? 'text-blue-900 font-semibold border-b-2 border-blue-900'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Master Obat ({masterObatList.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'settings'
                  ? 'text-blue-900 font-semibold border-b-2 border-blue-900'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Data Apoteker &amp; PBF
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowSupportModal(true)}
              className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Heart className="w-3.5 h-3.5" />
              Support Creator
            </button>

            <button
              type="button"
              onClick={handlePrint}
              disabled={validSpCount === 0}
              className="px-4 py-2 rounded-lg bg-blue-900 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak SP ({validSpCount})
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      {activeTab === 'preview' && (
        <WorkspaceView
          scannedPages={scannedPages}
          activePageIndex={activePageIndex}
          uploadedFileName={uploadedFileName}
          isParsingPdf={isParsingPdf}
          parseProgressText={parseProgressText}
          masterObatList={masterObatList}
          settings={settings}
          customLogoDataUrl={customLogoDataUrl}
          onUploadPdf={handleUploadPdf}
          onLoadDemo={handleLoadDemo}
          onClearDraft={handleClearDraft}
          onSelectPage={setActivePageIndex}
          onUpdatePageMeta={handleUpdatePageMeta}
          onUpdateItemField={handleUpdateItemField}
          onUpdateItemQty={handleUpdateItemQty}
          onApplyMasterToItem={handleApplyMasterToItem}
          onAddManualItem={handleAddManualItem}
          onRemoveItem={handleRemoveItem}
          onPrint={handlePrint}
        />
      )}

      {activeTab === 'master' && (
        <MasterObatView
          masterObatList={masterObatList}
          cloudStatus={cloudStatus}
          onSyncCloud={() => syncMasterFromCloud(true)}
          onAddMaster={(item) =>
            persistMasterAndSync([item, ...masterObatList], `Obat "${item.namaObat}" ditambahkan ke Master Online.`)
          }
          onEditMaster={(index, field, value) => {
            const nextList = masterObatList.map((m, idx) => (idx === index ? { ...m, [field]: value } : m));
            persistMasterAndSync(nextList, 'Perubahan Master Obat disimpan ke server online.');
          }}
          onDeleteMaster={(index) => {
            const target = masterObatList[index];
            const nextList = masterObatList.filter((_, idx) => idx !== index);
            persistMasterAndSync(
              nextList,
              target ? `"${target.namaObat}" dihapus dari Master Online.` : 'Item dihapus dari Master Online.'
            );
          }}
          onReplaceAllMaster={(items, sourceLabel) =>
            persistMasterAndSync(items, `${sourceLabel} berhasil disinkronkan ke server online.`)
          }
          onResetDefault={() =>
            persistMasterAndSync([...DEFAULT_MASTER_OBAT], 'Master Obat dikembalikan ke 70 item default & disinkronkan.')
          }
          onNotify={notify}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsView
          settings={settings}
          customLogoDataUrl={customLogoDataUrl}
          onChangeSetting={handleChangeSetting}
          onSaveSettings={handleSaveSettings}
          onResetSettings={handleResetSettings}
          onUploadLogo={handleUploadLogo}
          onResetLogo={handleResetLogo}
        />
      )}

      {/* Support Creator Modal (QRIS tanpa warna biru) */}
      {showSupportModal && (
        <div
          className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setShowSupportModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="support-modal-title"
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-sm w-full p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h2 id="support-modal-title" className="text-base font-bold text-slate-900">
                  Support Creator
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Dukung pengembangan aplikasi via QRIS
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSupportModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 bg-white rounded-lg border border-slate-200 p-3 flex flex-col items-center">
              <img
                src="/assets/qris-support.png"
                alt="QRIS Support Creator - MASIH APOTEKER"
                referrerPolicy="no-referrer"
                className="w-full max-w-[280px] h-auto object-contain rounded"
              />
            </div>

            <div className="mt-3 text-center text-xs text-slate-500">
              Scan menggunakan e-wallet atau mobile banking apa saja.
            </div>
          </div>
        </div>
      )}

      {/* Quiet Footer */}
      <footer className="no-print bg-white border-t border-slate-200 mt-auto py-3 px-4 sm:px-6 text-xs text-slate-500">
        <div className="max-w-[1600px] mx-auto flex items-center justify-end">
          <span>Apt. Muhamad Andriyanto Firdaus, S.Farm</span>
        </div>
      </footer>
    </div>
  );
}
