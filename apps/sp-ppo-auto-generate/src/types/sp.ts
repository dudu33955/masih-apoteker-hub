export type SPCategoryKey = 'PREKURSOR' | 'OOT' | 'PSIKOTROPIKA';

export interface MasterObatItem {
  namaObat: string;
  zatAktif: string;
  bentukSediaan: string;
  satuan: string;
}

export interface AppSettings {
  kodeForm: string;
  kodeFormPrekursor: string;
  kodeFormOOT: string;
  kodeFormPsikotropika: string;
  kota: string;
  apotekerNama: string;
  apotekerTtd: string;
  jabatan: string;
  sika: string;
  telpApoteker: string;
  pusatNama: string;
  pusatAlamat: string;
  pusatTelp: string;
  cabangNama: string;
  cabangKantor: string;
  cabangGudang: string;
  izinPbf: string;
  cdob: string;
  masaBerlaku: string;
}

export interface SPItem {
  id: string;
  namaObat: string;
  zatAktif: string;
  bentukSediaan: string;
  satuan: string;
  jumlah: number;
  terbilang: string;
  matchScore: number;
  matchedMasterName: string;
}

export interface ScannedPage {
  pageNum: number;
  skipped: boolean;
  rawTypeASR: string;
  categoryKey: SPCategoryKey | null;
  noSP: string;
  noASR?: string;
  rawTanggalASR: string;
  tanggalSP: string;
  items: SPItem[];
}

export interface SPCategoryConfig {
  key: SPCategoryKey;
  labelShort: string;
  documentTitle: string;
  jenisTitle: string;
  namaObatColumnHeader: string;
  zatAktifColumnHeader: string;
  kalimatPenutup: string;
  accentTextClass: string;
}

export interface CloudSyncStatus {
  state: 'idle' | 'syncing' | 'online' | 'offline';
  itemCount: number;
  lastCheckedAt: string | null;
  message: string;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}
