import { SP_CATEGORY_CONFIG } from '../constants/defaults';
import { AppSettings, ScannedPage } from '../types/sp';
import { MpiLogo } from './MpiLogo';

interface SPSheetProps {
  sp: ScannedPage;
  settings: AppSettings;
  customLogoDataUrl: string;
}

export function SPSheet({ sp, settings, customLogoDataUrl }: SPSheetProps) {
  const categoryKey = sp.categoryKey || 'PREKURSOR';
  const cat = SP_CATEGORY_CONFIG[categoryKey];

  const docCodeByCategory = {
    PREKURSOR: settings.kodeFormPrekursor || 'F/CBG/045-03',
    OOT: settings.kodeFormOOT || 'F/CBG/068-02',
    PSIKOTROPIKA: settings.kodeFormPsikotropika || 'F/CBG/002-04'
  };

  const topRightDocCode = docCodeByCategory[categoryKey] || settings.kodeForm || 'F/CBG/045-03';

  return (
    <div id={`sp-sheet-page-${sp.pageNum}`} className="a4-sheet">
      {/* Header: Logo MPI Kiri Atas & Kode Form Kanan Atas */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <MpiLogo customLogoDataUrl={customLogoDataUrl} />
        </div>
        <div style={{ fontSize: '9pt', fontWeight: 700, color: '#000000', paddingTop: '2px', whiteSpace: 'nowrap' }}>
          {topRightDocCode}
        </div>
      </div>

      {/* Judul Surat Pesanan & Nomor SP */}
      <div style={{ textAlign: 'center', marginTop: '4px', marginBottom: '18px' }}>
        <div
          style={{
            fontSize: '11pt',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.2px',
            color: '#000000'
          }}
        >
          {cat.documentTitle}
        </div>
        <div style={{ fontSize: '10pt', fontWeight: 700, marginTop: '3px', color: '#000000' }}>
          Nomor SP : {sp.noSP}
        </div>
      </div>

      {/* Bagian 1: Identitas Pemesan (Apoteker) */}
      <div style={{ fontSize: '9.8pt', lineHeight: 1.45, marginBottom: '12px' }}>
        <div style={{ marginBottom: '3px' }}>Yang bertanda tangan di bawah ini:</div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9.8pt' }}>
          <tbody>
            <tr>
              <td style={{ width: '125px', padding: '1.5px 0', verticalAlign: 'top' }}>Nama</td>
              <td style={{ width: '12px', padding: '1.5px 0', verticalAlign: 'top' }}>:</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>{settings.apotekerNama}</td>
            </tr>
            <tr>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>Jabatan</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>:</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>{settings.jabatan}</td>
            </tr>
            <tr>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>Nomor SIKA</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>:</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>{settings.sika}</td>
            </tr>
            <tr>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>No Telp</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>:</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>{settings.telpApoteker}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Bagian 2: Tujuan PBF (Kantor Pusat) */}
      <div style={{ fontSize: '9.8pt', lineHeight: 1.45, marginBottom: '12px' }}>
        <div style={{ marginBottom: '3px' }}>Mengajukan pesanan obat mengandung {cat.jenisTitle} kepada:</div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9.8pt' }}>
          <tbody>
            <tr>
              <td style={{ width: '125px', padding: '1.5px 0', verticalAlign: 'top' }}>Nama PBF</td>
              <td style={{ width: '12px', padding: '1.5px 0', verticalAlign: 'top' }}>:</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>{settings.pusatNama}</td>
            </tr>
            <tr>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>Alamat</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>:</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>{settings.pusatAlamat}</td>
            </tr>
            <tr>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>Telpon</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>:</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>{settings.pusatTelp}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Bagian 3: Tabel Item Pesanan */}
      <div style={{ fontSize: '9.8pt', marginBottom: '4px' }}>
        Jenis obat mengandung {cat.jenisTitle} yang dipesan adalah
      </div>

      <table className="sp-table">
        <colgroup>
          <col style={{ width: '5%' }} />
          <col style={{ width: '19%' }} />
          <col style={{ width: '18%' }} />
          <col style={{ width: '16%' }} />
          <col style={{ width: '12%' }} />
          <col style={{ width: '8%' }} />
          <col style={{ width: '22%' }} />
        </colgroup>
        <thead>
          <tr>
            <th>No.</th>
            <th>{cat.namaObatColumnHeader}</th>
            <th>{cat.zatAktifColumnHeader}</th>
            <th>Bentuk dan Kekuatan Sediaan</th>
            <th>Satuan</th>
            <th>Jumlah</th>
            <th>Terbilang</th>
          </tr>
        </thead>
        <tbody>
          {sp.items.map((item, idx) => (
            <tr key={item.id || idx}>
              <td style={{ textAlign: 'center' }}>{idx + 1}</td>
              <td style={{ textAlign: 'left' }}>{item.namaObat}</td>
              <td style={{ textAlign: 'left' }}>{item.zatAktif}</td>
              <td style={{ textAlign: 'left' }}>{item.bentukSediaan}</td>
              <td style={{ textAlign: 'left' }}>{item.satuan}</td>
              <td style={{ textAlign: 'center' }}>{item.jumlah}</td>
              <td style={{ textAlign: 'left' }}>{item.terbilang}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Bagian 4: Kebutuhan PBF Cabang */}
      <div style={{ fontSize: '9.8pt', lineHeight: 1.45, marginTop: '10px' }}>
        <div style={{ marginBottom: '3px' }}>{cat.kalimatPenutup}</div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9.8pt' }}>
          <tbody>
            <tr>
              <td style={{ width: '145px', padding: '1.5px 0', verticalAlign: 'top' }}>Nama PBF</td>
              <td style={{ width: '12px', padding: '1.5px 0', verticalAlign: 'top' }}>:</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>{settings.cabangNama}</td>
            </tr>
            <tr>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }} colSpan={3}>
                Alamat Lengkap
              </td>
            </tr>
            <tr>
              <td style={{ padding: '1.5px 0 1.5px 14px', verticalAlign: 'top' }}>- Kantor</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>:</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>{settings.cabangKantor}</td>
            </tr>
            <tr>
              <td style={{ padding: '1.5px 0 1.5px 14px', verticalAlign: 'top' }}>- Gudang</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>:</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>{settings.cabangGudang}</td>
            </tr>
            <tr>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>Nomor Ijin PBF</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>:</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>{settings.izinPbf}</td>
            </tr>
            <tr>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>No. Sertifikat CDOB</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>:</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>{settings.cdob}</td>
            </tr>
            <tr>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>Masa Berlaku</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>:</td>
              <td style={{ padding: '1.5px 0', verticalAlign: 'top' }}>{settings.masaBerlaku}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Bagian 5: Blok Tanda Tangan Kanan Bawah */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '26px', paddingRight: '12px' }}>
        <div style={{ textAlign: 'center', fontSize: '9.8pt', lineHeight: 1.4, minWidth: '230px' }}>
          <div>{sp.tanggalSP}</div>
          <div>Pemesan,</div>
          <div style={{ height: '64px' }} />
          <div style={{ textDecoration: 'underline', fontWeight: 400 }}>({settings.apotekerTtd})</div>
          <div style={{ marginTop: '2px' }}>{settings.sika}</div>
        </div>
      </div>
    </div>
  );
}
