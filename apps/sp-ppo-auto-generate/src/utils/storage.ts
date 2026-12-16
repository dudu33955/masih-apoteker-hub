import { DEFAULT_MASTER_OBAT, DEFAULT_SETTINGS, MASTER_OBAT_API_URL } from '../constants/defaults';
import { AppSettings, MasterObatItem, ScannedPage } from '../types/sp';

const STORAGE_KEYS = {
  MASTER_OBAT: 'mpi_sp_master_obat_v1',
  SETTINGS: 'mpi_sp_settings_v1',
  CUSTOM_LOGO: 'mpi_sp_custom_logo_v1',
  LOCAL_DRAFT_PAGES: 'mpi_sp_local_draft_pages_v1',
  LOCAL_DRAFT_FILENAME: 'mpi_sp_local_draft_filename_v1'
};

// =========================================================================
// PENYIMPANAN LOCAL (Settings, Logo, dan Draft Scan SP)
// =========================================================================
export function loadSettingsFromLocal(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // Abaikan jika gagal membaca localStorage
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettingsToLocal(settings: AppSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // Abaikan error kuota
  }
}

export function loadCustomLogoFromLocal(): string {
  try {
    return localStorage.getItem(STORAGE_KEYS.CUSTOM_LOGO) || '';
  } catch {
    return '';
  }
}

export function saveCustomLogoToLocal(dataUrl: string): boolean {
  try {
    if (!dataUrl) {
      localStorage.removeItem(STORAGE_KEYS.CUSTOM_LOGO);
    } else {
      localStorage.setItem(STORAGE_KEYS.CUSTOM_LOGO, dataUrl);
    }
    return true;
  } catch {
    return false;
  }
}

export function loadDraftPagesFromLocal(): { pages: ScannedPage[]; fileName: string } {
  try {
    const rawPages = localStorage.getItem(STORAGE_KEYS.LOCAL_DRAFT_PAGES);
    const fileName = localStorage.getItem(STORAGE_KEYS.LOCAL_DRAFT_FILENAME) || '';
    if (rawPages) {
      const parsed = JSON.parse(rawPages);
      if (Array.isArray(parsed)) {
        return { pages: parsed, fileName };
      }
    }
  } catch {
    // Abaikan jika rusak
  }
  return { pages: [], fileName: '' };
}

export function saveDraftPagesToLocal(pages: ScannedPage[], fileName: string): void {
  try {
    localStorage.setItem(STORAGE_KEYS.LOCAL_DRAFT_PAGES, JSON.stringify(pages));
    localStorage.setItem(STORAGE_KEYS.LOCAL_DRAFT_FILENAME, fileName);
  } catch {
    // Abaikan error kuota
  }
}

export function clearDraftPagesFromLocal(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.LOCAL_DRAFT_PAGES);
    localStorage.removeItem(STORAGE_KEYS.LOCAL_DRAFT_FILENAME);
  } catch {
    // Abaikan
  }
}

// =========================================================================
// PENYIMPANAN ONLINE + CACHE LOKAL KHUSUS MASTER OBAT
// =========================================================================
export function loadMasterCacheFromLocal(): MasterObatItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MASTER_OBAT);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback ke default
  }
  return [...DEFAULT_MASTER_OBAT];
}

export function saveMasterCacheToLocal(items: MasterObatItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.MASTER_OBAT, JSON.stringify(items));
  } catch {
    // Abaikan error kuota
  }
}

export async function fetchMasterFromCloud(): Promise<{ ok: boolean; items: MasterObatItem[]; error?: string }> {
  try {
    const res = await fetch(MASTER_OBAT_API_URL, { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    const rawRows = Array.isArray(data.items) ? data.items : [];
    const mapped: MasterObatItem[] = rawRows.map((r: Record<string, unknown>) => ({
      namaObat: String(r.nama_obat || '').trim(),
      zatAktif: String(r.zat_aktif || '').trim(),
      bentukSediaan: String(r.bentuk_sediaan || '-').trim(),
      satuan: String(r.satuan || 'Box').trim()
    }));
    return { ok: true, items: mapped };
  } catch (err) {
    return {
      ok: false,
      items: [],
      error: err instanceof Error ? err.message : 'Gagal terhubung ke server'
    };
  }
}

export async function pushMasterToCloud(items: MasterObatItem[]): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(MASTER_OBAT_API_URL, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: items.map((m) => ({
          nama_obat: m.namaObat,
          zat_aktif: m.zatAktif,
          bentuk_sediaan: m.bentukSediaan,
          satuan: m.satuan
        }))
      })
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal mengirim data ke server'
    };
  }
}
