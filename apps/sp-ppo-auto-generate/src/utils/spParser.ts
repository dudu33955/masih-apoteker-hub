import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { MasterObatItem, SPCategoryKey, SPItem, ScannedPage } from '../types/sp';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfTextItemLike {
  str?: string;
  transform: number[];
}

interface ParsedRow {
  y: number;
  cells: { x: number; str: string }[];
}

function createId(): string {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function normalizeDrugText(str: string): string {
  return String(str || '')
    .toLowerCase()
    .replace(/\b(tab|tablet)\b/g, 'tablet')
    .replace(/\b(kap|kaplet)\b/g, 'kaplet')
    .replace(/\b(syr|sirup|syrup)\b/g, 'sirup')
    .replace(/\b(inj|injeksi)\b/g, 'injeksi')
    .replace(/(\d+)[,.](\d+)/g, '$1,$2')
    .replace(/[^a-z0-9,]+/g, ' ')
    .trim();
}

function extractDosageNumbers(str: string): string[] {
  const matches = String(str || '').match(/\d+(?:[.,]\d+)?/g) || [];
  return matches.map((m) => m.replace(',', '.'));
}

function levenshteinSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  const dist = dp[m][n];
  return Math.max(0, 1 - dist / Math.max(m, n));
}

export function findBestMasterMatch(
  asrDrugName: string,
  masterObatList: MasterObatItem[]
): { master: MasterObatItem | null; score: number } {
  if (!masterObatList.length) return { master: null, score: 0 };

  const normQuery = normalizeDrugText(asrDrugName);
  const queryDosages = extractDosageNumbers(asrDrugName);

  let bestMaster: MasterObatItem | null = null;
  let bestScore = 0;

  for (const master of masterObatList) {
    const normMaster = normalizeDrugText(master.namaObat);
    const masterDosages = extractDosageNumbers(`${master.namaObat} ${master.bentukSediaan} ${master.zatAktif}`);

    let score = levenshteinSimilarity(normQuery, normMaster) * 100;

    if (normMaster.includes(normQuery) || normQuery.includes(normMaster)) {
      score = Math.max(score, 85);
    }

    if (queryDosages.length > 0 && masterDosages.length > 0) {
      const hasExactDose = queryDosages.some((qd) => masterDosages.includes(qd));
      if (hasExactDose) {
        score = Math.min(100, score + 15);
      } else {
        score = Math.max(0, score - 25);
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestMaster = master;
    }
  }

  return {
    master: bestMaster,
    score: Math.round(bestScore)
  };
}

export function formatTanggalSP(rawDateStr: string, kota = 'Kediri'): string {
  const bulanList = [
    'JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI',
    'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'
  ];

  if (!rawDateStr) {
    const now = new Date();
    return `${kota}, ${now.getDate()} ${bulanList[now.getMonth()]} ${now.getFullYear()}`;
  }

  const monthMap: Record<string, string> = {
    january: 'JANUARI', jan: 'JANUARI', januari: 'JANUARI',
    february: 'FEBRUARI', feb: 'FEBRUARI', februari: 'FEBRUARI',
    march: 'MARET', mar: 'MARET', maret: 'MARET',
    april: 'APRIL', apr: 'APRIL',
    may: 'MEI', mei: 'MEI',
    june: 'JUNI', jun: 'JUNI', juni: 'JUNI',
    july: 'JULI', jul: 'JULI', juli: 'JULI',
    august: 'AGUSTUS', aug: 'AGUSTUS', agustus: 'AGUSTUS',
    september: 'SEPTEMBER', sep: 'SEPTEMBER', sept: 'SEPTEMBER',
    october: 'OKTOBER', oct: 'OKTOBER', oktober: 'OKTOBER',
    november: 'NOVEMBER', nov: 'NOVEMBER',
    december: 'DESEMBER', dec: 'DESEMBER', desember: 'DESEMBER', des: 'DESEMBER'
  };

  const cleaned = rawDateStr.trim().replace(/\s+/g, '-');
  const parts = cleaned.split(/[-/]/);
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10);
    const monthRaw = parts[1].toLowerCase();
    let monthLabel = monthMap[monthRaw];
    if (!monthLabel && /^\d{1,2}$/.test(monthRaw)) {
      const mIdx = parseInt(monthRaw, 10) - 1;
      if (mIdx >= 0 && mIdx < 12) {
        monthLabel = bulanList[mIdx];
      }
    }
    const year = parts[2].length === 2 ? `20${parts[2]}` : parts[2];
    if (!isNaN(day) && monthLabel && year) {
      return `${kota}, ${day} ${monthLabel} ${year}`;
    }
  }

  return `${kota}, ${rawDateStr.toUpperCase()}`;
}

export function angkaKeTerbilang(num: number): string {
  const n = Math.floor(Number(num) || 0);
  if (n === 0) return 'NOL';

  const satuan = ['', 'SATU', 'DUA', 'TIGA', 'EMPAT', 'LIMA', 'ENAM', 'TUJUH', 'DELAPAN', 'SEMBILAN'];

  const terbilangRatusan = (val: number): string => {
    let hasil = '';
    const ratus = Math.floor(val / 100);
    const sisa = val % 100;

    if (ratus === 1) {
      hasil += 'SERATUS ';
    } else if (ratus > 1) {
      hasil += `${satuan[ratus]} RATUS `;
    }

    if (sisa < 10) {
      if (sisa > 0) hasil += `${satuan[sisa]} `;
    } else if (sisa === 10) {
      hasil += 'SEPULUH ';
    } else if (sisa === 11) {
      hasil += 'SEBELAS ';
    } else if (sisa < 20) {
      hasil += `${satuan[sisa - 10]} BELAS `;
    } else {
      const puluh = Math.floor(sisa / 10);
      const ones = sisa % 10;
      hasil += `${satuan[puluh]} PULUH `;
      if (ones > 0) hasil += `${satuan[ones]} `;
    }

    return hasil.trim();
  };

  let result = '';
  let rem = n;

  if (rem >= 1000000000) {
    const milyar = Math.floor(rem / 1000000000);
    result += `${terbilangRatusan(milyar)} MILYAR `;
    rem %= 1000000000;
  }
  if (rem >= 1000000) {
    const juta = Math.floor(rem / 1000000);
    result += `${terbilangRatusan(juta)} JUTA `;
    rem %= 1000000;
  }
  if (rem >= 1000) {
    const ribu = Math.floor(rem / 1000);
    result += ribu === 1 ? 'SERIBU ' : `${terbilangRatusan(ribu)} RIBU `;
    rem %= 1000;
  }
  if (rem > 0) {
    result += terbilangRatusan(rem);
  }

  return result.trim();
}

function parseIndoNumber(str: string): number {
  if (!str) return NaN;
  const cleaned = str.replace(/[^0-9]/g, '');
  return cleaned ? parseInt(cleaned, 10) : NaN;
}

function extractItemsFromTableRows(rows: ParsedRow[], masterObatList: MasterObatItem[]): SPItem[] {
  let headerIdx = -1;
  let footerIdx = rows.length;

  for (let i = 0; i < rows.length; i++) {
    const line = rows[i].cells.map((c) => c.str).join(' ');
    if (/PRODUK/i.test(line) && (/UOM/i.test(line) || /QTY/i.test(line) || /HNA/i.test(line))) {
      headerIdx = i;
    }
    if (headerIdx !== -1 && i > headerIdx && (/Terbilang\s*:/i.test(line) || /Total\s*ASR/i.test(line))) {
      footerIdx = i;
      break;
    }
  }

  const items: SPItem[] = [];
  if (headerIdx === -1) return items;

  const uomList = ['BOX', 'FLS', 'BTL', 'BOTOL', 'TUBE', 'STRIP', 'AMP', 'VIAL', 'PCS', 'PACK', 'KTK'];

  for (let i = headerIdx + 1; i < footerIdx; i++) {
    const cells = rows[i].cells;

    let uomCellIdx = -1;
    for (let c = 0; c < cells.length; c++) {
      const tokenUpper = cells[c].str.toUpperCase().trim();
      if (uomList.includes(tokenUpper)) {
        uomCellIdx = c;
        break;
      }
    }

    if (uomCellIdx === -1) continue;

    const leftParts = cells.slice(0, uomCellIdx).map((c) => c.str.trim());
    const filteredNameParts: string[] = [];

    leftParts.forEach((part) => {
      const subTokens = part.split(/\s+/);
      subTokens.forEach((tok) => {
        if (/^\d{1,2}$/.test(tok) && filteredNameParts.length === 0) return;
        if (/^(?:10|0)[A-Z]\d{4}$/i.test(tok)) return;
        filteredNameParts.push(tok);
      });
    });

    const namaObatASR = filteredNameParts.join(' ').trim();
    if (!namaObatASR) continue;

    const rightNumbers: number[] = [];
    cells.slice(uomCellIdx + 1).forEach((c) => {
      const parts = c.str.trim().split(/\s+/);
      parts.forEach((p) => {
        const val = parseIndoNumber(p);
        if (!isNaN(val)) rightNumbers.push(val);
      });
    });

    let qtyASR = 1;
    if (rightNumbers.length >= 3) {
      const hna = rightNumbers[1];
      const lastVal = rightNumbers[rightNumbers.length - 1];
      const secondLastVal = rightNumbers[rightNumbers.length - 2];

      if (hna > 0 && secondLastVal * hna === lastVal) {
        qtyASR = secondLastVal;
      } else {
        let foundMathMatch = false;
        for (let k = rightNumbers.length - 2; k >= 2; k--) {
          if (rightNumbers[k] * hna === lastVal && rightNumbers[k] > 0) {
            qtyASR = rightNumbers[k];
            foundMathMatch = true;
            break;
          }
        }
        if (!foundMathMatch) {
          qtyASR = secondLastVal > 0 ? secondLastVal : 1;
        }
      }
    }

    const matchResult = findBestMasterMatch(namaObatASR, masterObatList);
    const matchedMaster = matchResult.master;

    items.push({
      id: createId(),
      namaObat: namaObatASR,
      zatAktif: matchedMaster ? matchedMaster.zatAktif : '',
      bentukSediaan: matchedMaster ? matchedMaster.bentukSediaan : '',
      satuan: matchedMaster ? matchedMaster.satuan : '',
      jumlah: qtyASR,
      terbilang: angkaKeTerbilang(qtyASR),
      matchScore: matchResult.score,
      matchedMasterName: matchedMaster ? matchedMaster.namaObat : '-'
    });
  }

  return items;
}

export function parseAsrPageFromTextItems(
  items: PdfTextItemLike[],
  pageNum: number,
  masterObatList: MasterObatItem[],
  kota: string
): ScannedPage {
  const rows: ParsedRow[] = [];
  const sortedItems = [...items].sort((a, b) => {
    const yDiff = b.transform[5] - a.transform[5];
    if (Math.abs(yDiff) > 4.5) return yDiff;
    return a.transform[4] - b.transform[4];
  });

  sortedItems.forEach((item) => {
    const str = (item.str || '').trim();
    if (!str) return;
    const x = item.transform[4];
    const y = item.transform[5];

    let targetRow = rows.find((r) => Math.abs(r.y - y) <= 4.5);
    if (!targetRow) {
      targetRow = { y, cells: [] };
      rows.push(targetRow);
    }
    targetRow.cells.push({ x, str });
  });

  rows.forEach((r) => r.cells.sort((a, b) => a.x - b.x));

  const lineStrings = rows.map((r) => r.cells.map((c) => c.str).join(' '));
  const fullText = lineStrings.join('\n');

  let noASR = '';
  const noAsrMatch = fullText.match(/No\.?\s*ASR\s*:\s*([A-Za-z0-9\/\-\.]+)/i);
  if (noAsrMatch) {
    noASR = noAsrMatch[1].replace(/,+$/, '').trim();
  }

  let rawTypeASR = 'Tidak Diketahui';
  const typeMatch = fullText.match(/Type\s*ASR\s*:\s*([A-Za-z0-9\-\s]+?)(?:\n|Ratio|Header|Tanggal|$)/i);
  if (typeMatch) {
    rawTypeASR = typeMatch[1].replace(/:/g, '').trim();
  } else {
    const typeRowIdx = lineStrings.findIndex((l) => /Type\s*ASR/i.test(l));
    if (typeRowIdx !== -1) {
      const afterColon = lineStrings[typeRowIdx].split(':')[1];
      if (afterColon && afterColon.trim()) {
        rawTypeASR = afterColon.trim();
      } else if (lineStrings[typeRowIdx + 1]) {
        rawTypeASR = lineStrings[typeRowIdx + 1].replace(/:/g, '').trim();
      }
    }
  }

  const typeUpper = rawTypeASR.toUpperCase();
  let categoryKey: SPCategoryKey | null = null;
  if (typeUpper.includes('PREKURSOR')) {
    categoryKey = 'PREKURSOR';
  } else if (typeUpper.includes('OOT') || typeUpper.includes('OBAT-OBAT TERTENTU') || typeUpper.includes('OBAT OBAT TERTENTU')) {
    categoryKey = 'OOT';
  } else if (typeUpper.includes('OKT') || typeUpper.includes('PSIKOTROPIKA')) {
    categoryKey = 'PSIKOTROPIKA';
  }

  let rawTanggalASR = '';
  const tglMatch = fullText.match(
    /(\d{1,2}[\-\/\s](?:January|February|March|April|May|June|July|August|September|October|November|December|Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|\d{1,2})[\-\/\s]\d{2,4})/i
  );
  if (tglMatch) {
    rawTanggalASR = tglMatch[1].trim();
  }

  if (!categoryKey) {
    return {
      pageNum,
      skipped: true,
      rawTypeASR,
      categoryKey: null,
      noSP: noASR || `Halaman ${pageNum}`,
      noASR: noASR || `Halaman ${pageNum}`,
      rawTanggalASR,
      tanggalSP: '',
      items: []
    };
  }

  const extractedItems = extractItemsFromTableRows(rows, masterObatList);

  return {
    pageNum,
    skipped: false,
    rawTypeASR,
    categoryKey,
    noSP: noASR || `SP-HAL-${pageNum}`,
    rawTanggalASR,
    tanggalSP: formatTanggalSP(rawTanggalASR, kota),
    items: extractedItems
  };
}

export async function parsePdfAsrFile(
  file: File,
  masterObatList: MasterObatItem[],
  kota: string,
  onProgress?: (current: number, total: number) => void
): Promise<ScannedPage[]> {
  const arrayBuffer = await file.arrayBuffer();
  const pdfDoc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const totalPages = pdfDoc.numPages;
  const parsedPages: ScannedPage[] = [];

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    onProgress?.(pageNum, totalPages);
    const page = await pdfDoc.getPage(pageNum);
    const textContent = await page.getTextContent();
    const parsedPage = parseAsrPageFromTextItems(
      (textContent.items || []) as PdfTextItemLike[],
      pageNum,
      masterObatList,
      kota
    );
    parsedPages.push(parsedPage);
  }

  return parsedPages;
}

export function buildDemoSamplePages(masterObatList: MasterObatItem[], kota: string): ScannedPage[] {
  const demoRawPages = [
    {
      pageNum: 1,
      rawTypeASR: 'Prekursor',
      noASR: '051/DES-26/KDR/B',
      rawTanggalASR: '14-December-2026',
      rawItems: [{ nama: 'EFLIN SYRUP', qty: 15 }]
    },
    {
      pageNum: 2,
      rawTypeASR: 'OOT',
      noASR: '027/DES-26/KDR/C',
      rawTanggalASR: '14-December-2026',
      rawItems: [
        { nama: 'LAPISIV-T Tablet', qty: 80 },
        { nama: 'ANALTRAM KAPLET', qty: 220 }
      ]
    },
    {
      pageNum: 3,
      rawTypeASR: 'OOT',
      noASR: '028/DES-26/KDR/C',
      rawTanggalASR: '14-December-2026',
      rawItems: [{ nama: 'GOVOTIL TAB - 5 MG', qty: 32 }]
    },
    {
      pageNum: 4,
      rawTypeASR: 'Prekursor',
      noASR: '050/DES-26/KDR/B',
      rawTanggalASR: '14-December-2026',
      rawItems: [{ nama: 'LANOS DROPS', qty: 120 }]
    },
    {
      pageNum: 5,
      rawTypeASR: 'Prekursor',
      noASR: '052/DES-26/KDR/B',
      rawTanggalASR: '14-December-2026',
      rawItems: [{ nama: 'ALERFED TABLET', qty: 40 }]
    },
    {
      pageNum: 6,
      rawTypeASR: 'Prekursor',
      noASR: '053/DES-26/KDR/B',
      rawTanggalASR: '14-December-2026',
      rawItems: [{ nama: 'RHINOMAX', qty: 60 }]
    },
    {
      pageNum: 7,
      rawTypeASR: 'OKT',
      noASR: '025/DES-26/KDR/A',
      rawTanggalASR: '14-December-2026',
      rawItems: [
        { nama: 'ALGANAX TABLET 0 25', qty: 32 },
        { nama: 'ALGANAX TABLET 0 5', qty: 32 }
      ]
    }
  ];

  return demoRawPages.map((p) => {
    const typeUpper = p.rawTypeASR.toUpperCase();
    let categoryKey: SPCategoryKey | null = null;
    if (typeUpper.includes('PREKURSOR')) categoryKey = 'PREKURSOR';
    else if (typeUpper.includes('OOT')) categoryKey = 'OOT';
    else if (typeUpper.includes('OKT') || typeUpper.includes('PSIKOTROPIKA')) categoryKey = 'PSIKOTROPIKA';

    const items: SPItem[] = p.rawItems.map((ri) => {
      const matchResult = findBestMasterMatch(ri.nama, masterObatList);
      const m = matchResult.master;
      return {
        id: createId(),
        namaObat: ri.nama,
        zatAktif: m ? m.zatAktif : '',
        bentukSediaan: m ? m.bentukSediaan : '',
        satuan: m ? m.satuan : '',
        jumlah: ri.qty,
        terbilang: angkaKeTerbilang(ri.qty),
        matchScore: matchResult.score,
        matchedMasterName: m ? m.namaObat : '-'
      };
    });

    return {
      pageNum: p.pageNum,
      skipped: !categoryKey,
      rawTypeASR: p.rawTypeASR,
      categoryKey,
      noSP: p.noASR,
      rawTanggalASR: p.rawTanggalASR,
      tanggalSP: formatTanggalSP(p.rawTanggalASR, kota),
      items
    };
  });
}
