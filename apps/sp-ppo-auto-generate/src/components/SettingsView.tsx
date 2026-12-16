import { useRef } from 'react';
import { Check, HardDrive, RotateCcw, Upload } from 'lucide-react';
import { AppSettings } from '../types/sp';
import { MpiLogo } from './MpiLogo';

interface SettingsViewProps {
  settings: AppSettings;
  customLogoDataUrl: string;
  onChangeSetting: (field: keyof AppSettings, value: string) => void;
  onSaveSettings: () => void;
  onResetSettings: () => void;
  onUploadLogo: (file: File) => void;
  onResetLogo: () => void;
}

export function SettingsView({
  settings,
  customLogoDataUrl,
  onChangeSetting,
  onSaveSettings,
  onResetSettings,
  onUploadLogo,
  onResetLogo
}: SettingsViewProps) {
  const logoInputRef = useRef<HTMLInputElement>(null);

  const handleLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadLogo(file);
    }
    e.target.value = '';
  };

  return (
    <div className="no-print flex-1 max-w-[920px] w-full mx-auto px-4 sm:px-6 py-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 mb-6 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Data Apoteker, PBF &amp; Format Dokumen</h2>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-slate-400" />
              Disimpan lokal di perangkat ini (hanya Master Obat yang tersimpan online).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetSettings}
              className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Default
            </button>
            <button
              type="button"
              onClick={onSaveSettings}
              className="px-4 py-2 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              Simpan Perubahan
            </button>
          </div>
        </div>

        <div className="space-y-6 text-xs">
          {/* Kode Form */}
          <section>
            <h3 className="text-sm font-bold text-slate-900 mb-3">Kode Dokumen Pojok Kanan Atas</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kode Form Prekursor Farmasi</label>
                <input
                  type="text"
                  value={settings.kodeFormPrekursor}
                  onChange={(e) => onChangeSetting('kodeFormPrekursor', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-num focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kode Form Obat-Obat Tertentu (OOT)</label>
                <input
                  type="text"
                  value={settings.kodeFormOOT}
                  onChange={(e) => onChangeSetting('kodeFormOOT', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-num focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kode Form Psikotropika</label>
                <input
                  type="text"
                  value={settings.kodeFormPsikotropika}
                  onChange={(e) => onChangeSetting('kodeFormPsikotropika', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-num focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kota Penerbitan SP</label>
                <input
                  type="text"
                  value={settings.kota}
                  onChange={(e) => onChangeSetting('kota', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
          </section>

          {/* Logo MPI */}
          <section className="pt-5 border-t border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Logo Surat Pesanan</h3>
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-4">
                <div className="h-14 px-3 bg-white rounded-lg border border-slate-200 flex items-center justify-center">
                  <MpiLogo customLogoDataUrl={customLogoDataUrl} thumbnail />
                </div>
                <div>
                  <div className="font-semibold text-slate-900">Logo Header Kiri Atas</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {customLogoDataUrl ? 'Menggunakan gambar logo kustom tersimpan' : 'Menggunakan logo vektor resmi MPI bawaan'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleLogoFile}
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-800 text-white font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Ganti Logo
                </button>
                {customLogoDataUrl && (
                  <button
                    type="button"
                    onClick={onResetLogo}
                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold transition-colors"
                  >
                    Gunakan Bawaan
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Data Apoteker */}
          <section className="pt-5 border-t border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Data Apoteker Penanggung Jawab</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap Apoteker (Header)</label>
                <input
                  type="text"
                  value={settings.apotekerNama}
                  onChange={(e) => onChangeSetting('apotekerNama', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Apoteker (Tanda Tangan)</label>
                <input
                  type="text"
                  value={settings.apotekerTtd}
                  onChange={(e) => onChangeSetting('apotekerTtd', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Jabatan</label>
                <input
                  type="text"
                  value={settings.jabatan}
                  onChange={(e) => onChangeSetting('jabatan', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nomor SIKA / SIP-SIK</label>
                <input
                  type="text"
                  value={settings.sika}
                  onChange={(e) => onChangeSetting('sika', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-num focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">No. Telp Apoteker</label>
                <input
                  type="text"
                  value={settings.telpApoteker}
                  onChange={(e) => onChangeSetting('telpApoteker', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-num focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
          </section>

          {/* Data PBF Tujuan */}
          <section className="pt-5 border-t border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Data PBF Tujuan (Kantor Pusat)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama PBF Tujuan</label>
                <input
                  type="text"
                  value={settings.pusatNama}
                  onChange={(e) => onChangeSetting('pusatNama', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Telpon Kantor Pusat</label>
                <input
                  type="text"
                  value={settings.pusatTelp}
                  onChange={(e) => onChangeSetting('pusatTelp', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-num focus:outline-none focus:border-blue-600"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Alamat Kantor Pusat</label>
                <input
                  type="text"
                  value={settings.pusatAlamat}
                  onChange={(e) => onChangeSetting('pusatAlamat', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
          </section>

          {/* Data PBF Pemesan */}
          <section className="pt-5 border-t border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Data PBF Pemesan (Cabang)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Nama PBF Cabang</label>
                <input
                  type="text"
                  value={settings.cabangNama}
                  onChange={(e) => onChangeSetting('cabangNama', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Alamat Kantor Cabang</label>
                <input
                  type="text"
                  value={settings.cabangKantor}
                  onChange={(e) => onChangeSetting('cabangKantor', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Alamat Gudang Cabang</label>
                <input
                  type="text"
                  value={settings.cabangGudang}
                  onChange={(e) => onChangeSetting('cabangGudang', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nomor Ijin PBF</label>
                <input
                  type="text"
                  value={settings.izinPbf}
                  onChange={(e) => onChangeSetting('izinPbf', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-num focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">No. Sertifikat CDOB</label>
                <input
                  type="text"
                  value={settings.cdob}
                  onChange={(e) => onChangeSetting('cdob', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-num focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Masa Berlaku CDOB</label>
                <input
                  type="text"
                  value={settings.masaBerlaku}
                  onChange={(e) => onChangeSetting('masaBerlaku', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
