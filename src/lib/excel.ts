import * as XLSX from 'xlsx';
import { Asset, STATUS_META, STATUS_OPTIONS } from '../types';

function cleanStr(val: unknown): string {
  if (val === null || val === undefined) return '';
  const s = String(val).trim();
  if (s.endsWith('.0') && /^\d+$/.test(s.slice(0, -2))) {
    return s.slice(0, -2);
  }
  return s;
}

function cleanNum(val: unknown): number {
  if (val === null || val === undefined || val === '') return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? Number(val.toFixed(2)) : 0;
  const s = String(val).replace(/,/g, '').trim();
  const n = Number(s);
  return Number.isFinite(n) ? Number(n.toFixed(2)) : 0;
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export interface ParsedExcelResult {
  assets: Asset[];
  headerRowIndex: number;
  sheetName: string;
}

/**
 * อ่านไฟล์ .xls / .xlsx รูปแบบ CP Axtra Asset Master
 * ระบบจะค้นหาแถว Header อัตโนมัติ (แถวที่มี Asset No. และ Detail)
 */
export async function parseAssetExcel(file: File): Promise<ParsedExcelResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });

  const sheetName =
    workbook.SheetNames.find((n) => n.toLowerCase().includes('asset')) || workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) throw new Error('ไม่พบ Sheet ในไฟล์ Excel นี้');

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    raw: true,
  });

  // หาแถว Header ใน 20 แถวแรก
  let headerRowIndex = -1;
  for (let i = 0; i < Math.min(20, matrix.length); i++) {
    const row = matrix[i] || [];
    const normalized = row.map((cell) => normalizeHeader(cleanStr(cell)));
    if (normalized.includes('assetno') && normalized.includes('detail')) {
      headerRowIndex = i;
      break;
    }
  }

  if (headerRowIndex === -1) {
    throw new Error('ไม่พบคอลัมน์ "Asset No." และ "Detail" ในไฟล์ Excel กรุณาตรวจสอบรูปแบบไฟล์');
  }

  const headers = (matrix[headerRowIndex] || []).map((h) => normalizeHeader(cleanStr(h)));
  const colIdx = (aliases: string[]) => {
    for (const a of aliases) {
      const idx = headers.indexOf(normalizeHeader(a));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const idxAssetNo = colIdx(['Asset No.', 'assetno', 'asset_no']);
  const idxTag = colIdx(['Tag Number', 'tagnumber', 'tag_number']);
  const idxLoc = colIdx(['Loc', 'location']);
  const idxDiv = colIdx(['Div', 'division']);
  const idxCat = colIdx(['Cat.', 'cat', 'category']);
  const idxDetail = colIdx(['Detail', 'description', 'name']);
  const idxDate = colIdx(['Date in Service', 'dateinservice']);
  const idxCost = colIdx(['Cost']);
  const idxNbv = colIdx(['NBV']);
  const idxUnits = colIdx(['Units Assign', 'unitsassign', 'units']);
  const idxLife = colIdx(['Life (year)', 'lifeyear', 'life']);
  const idxDist = colIdx(['Distribution ID', 'distributionid']);
  const idxLob = colIdx(['LOB']);
  const idxChannel = colIdx(['Channel']);

  const parsed: Asset[] = [];
  const seen = new Set<string>();

  for (let r = headerRowIndex + 1; r < matrix.length; r++) {
    const row = matrix[r];
    if (!row || row.length === 0) continue;

    const assetNo = idxAssetNo >= 0 ? cleanStr(row[idxAssetNo]) : '';
    if (!assetNo || seen.has(assetNo)) continue;
    seen.add(assetNo);

    const rawCat = idxCat >= 0 ? cleanStr(row[idxCat]) : '';
    const cat = /^\d+$/.test(rawCat) ? rawCat.padStart(3, '0') : rawCat;

    parsed.push({
      asset_no: assetNo,
      tag_number: idxTag >= 0 ? cleanStr(row[idxTag]) : '',
      loc: idxLoc >= 0 ? cleanStr(row[idxLoc]) : '',
      div: idxDiv >= 0 ? cleanStr(row[idxDiv]) : '',
      cat,
      detail: idxDetail >= 0 ? cleanStr(row[idxDetail]) : '',
      date_in_service: idxDate >= 0 ? cleanStr(row[idxDate]) : '',
      cost: idxCost >= 0 ? cleanNum(row[idxCost]) : 0,
      nbv: idxNbv >= 0 ? cleanNum(row[idxNbv]) : 0,
      units_assign: idxUnits >= 0 ? Math.max(1, Math.round(cleanNum(row[idxUnits]))) : 1,
      life_year: idxLife >= 0 ? cleanNum(row[idxLife]) : 0,
      distribution_id: idxDist >= 0 ? cleanStr(row[idxDist]) : '',
      lob: idxLob >= 0 ? cleanStr(row[idxLob]) : '',
      channel: idxChannel >= 0 ? cleanStr(row[idxChannel]) : '',
      sub_location: '',
      status: 'unchecked',
      notes: '',
      photo_urls: [],
      updated_at: '',
      updated_by: '',
    });
  }

  return { assets: parsed, headerRowIndex: headerRowIndex + 1, sheetName };
}

/**
 * ส่งออกรายงานสรุปการตรวจนับเป็นไฟล์ Excel (.xlsx) 2 แผ่นงาน: Summary และ Asset_Audit
 */
export function exportAuditReport(assets: Asset[], filenamePrefix = 'Asset_Audit_UdonThani') {
  const statusRows = STATUS_OPTIONS.map((key) => {
    const items = assets.filter((a) => a.status === key);
    return {
      สถานะ: STATUS_META[key].label,
      จำนวนรายการ: items.length,
      มีรูปถ่ายแล้ว: items.filter((a) => a.photo_urls.length > 0).length,
      'มูลค่า Cost รวม (บาท)': Number(items.reduce((s, a) => s + a.cost, 0).toFixed(2)),
      'มูลค่า NBV รวม (บาท)': Number(items.reduce((s, a) => s + a.nbv, 0).toFixed(2)),
    };
  });

  const divMap = new Map<string, Asset[]>();
  for (const a of assets) {
    const key = a.div || 'ไม่ระบุแผนก';
    if (!divMap.has(key)) divMap.set(key, []);
    divMap.get(key)!.push(a);
  }
  const divRows = Array.from(divMap.entries())
    .sort((a, b) => b[1].length - a[1].length)
    .map(([div, items]) => ({
      'แผนก (Div)': div,
      ทั้งหมด: items.length,
      มีรูปถ่าย: items.filter((a) => a.photo_urls.length > 0).length,
      ปกติ: items.filter((a) => a.status === 'normal').length,
      ชำรุด: items.filter((a) => a.status === 'damaged').length,
      รอซ่อม: items.filter((a) => a.status === 'repair').length,
      สูญหาย: items.filter((a) => a.status === 'lost').length,
      รอจำหน่าย: items.filter((a) => a.status === 'disposal').length,
      ยังไม่ตรวจ: items.filter((a) => a.status === 'unchecked').length,
    }));

  const detailRows = assets.map((a, idx) => ({
    No: idx + 1,
    'Asset No.': a.asset_no,
    'Tag Number': a.tag_number,
    สถานะ: STATUS_META[a.status]?.label || a.status,
    ตำแหน่งติดตั้งย่อย: a.sub_location,
    หมายเหตุ: a.notes,
    จำนวนรูป: a.photo_urls.length,
    ลิงก์รูปภาพ: a.photo_urls.join('\n'),
    Detail: a.detail,
    Div: a.div,
    'Cat.': a.cat,
    Loc: a.loc,
    'Date in Service': a.date_in_service,
    Cost: a.cost,
    NBV: a.nbv,
    'Units Assign': a.units_assign,
    'Life (year)': a.life_year,
    LOB: a.lob,
    Channel: a.channel,
    ผู้แก้ไขล่าสุด: a.updated_by,
    อัปเดตล่าสุด: a.updated_at ? new Date(a.updated_at).toLocaleString('th-TH') : '',
  }));

  const wb = XLSX.utils.book_new();
  const wsSummaryStatus = XLSX.utils.json_to_sheet(statusRows);
  wsSummaryStatus['!cols'] = [
    { wch: 24 },
    { wch: 14 },
    { wch: 14 },
    { wch: 22 },
    { wch: 22 },
  ];
  XLSX.utils.book_append_sheet(wb, wsSummaryStatus, 'Summary_Status');

  const wsSummaryDiv = XLSX.utils.json_to_sheet(divRows);
  wsSummaryDiv['!cols'] = [
    { wch: 30 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 12 },
    { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, wsSummaryDiv, 'Summary_Division');

  const wsDetail = XLSX.utils.json_to_sheet(detailRows);
  wsDetail['!cols'] = [
    { wch: 6 },
    { wch: 12 },
    { wch: 16 },
    { wch: 18 },
    { wch: 24 },
    { wch: 28 },
    { wch: 10 },
    { wch: 40 },
    { wch: 45 },
    { wch: 28 },
    { wch: 8 },
    { wch: 24 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 10 },
    { wch: 10 },
    { wch: 18 },
    { wch: 16 },
    { wch: 16 },
    { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(wb, wsDetail, 'Asset_Audit');

  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `${filenamePrefix}_${stamp}.xlsx`);
}
