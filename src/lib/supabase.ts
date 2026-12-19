import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Asset, ImportLog } from '../types';

const supabaseUrl = (
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ||
  (import.meta.env.NEXT_PUBLIC_SUPABASE_URL as string | undefined) ||
  ''
).trim();
const supabaseAnonKey = (
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  (import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string | undefined) ||
  (import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  ''
).trim();

export const isSupabaseConfigured =
  Boolean(supabaseUrl) &&
  Boolean(supabaseAnonKey) &&
  !supabaseUrl.includes('YOUR_PROJECT_REF') &&
  !supabaseAnonKey.includes('YOUR_SUPABASE_ANON_KEY');

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

const BUCKET_NAME = 'asset-photos';
const PAGE_SIZE = 1000;

/**
 * ดึงข้อมูลสินทรัพย์ทั้งหมดจาก Supabase แบบแบ่งหน้า (รองรับ 4,000+ รายการ)
 */
export async function fetchAllAssets(): Promise<Asset[]> {
  if (!supabase) return [];

  const all: Asset[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from('assets')
      .select('*')
      .order('asset_no', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;
    if (!data || data.length === 0) break;

    for (const row of data) {
      all.push({
        asset_no: String(row.asset_no ?? ''),
        tag_number: String(row.tag_number ?? ''),
        loc: String(row.loc ?? ''),
        div: String(row.div ?? ''),
        cat: String(row.cat ?? ''),
        detail: String(row.detail ?? ''),
        date_in_service: String(row.date_in_service ?? ''),
        cost: Number(row.cost ?? 0),
        nbv: Number(row.nbv ?? 0),
        units_assign: Number(row.units_assign ?? 1),
        life_year: Number(row.life_year ?? 0),
        distribution_id: String(row.distribution_id ?? ''),
        lob: String(row.lob ?? ''),
        channel: String(row.channel ?? ''),
        sub_location: String(row.sub_location ?? ''),
        status: (row.status || 'unchecked') as Asset['status'],
        notes: String(row.notes ?? ''),
        photo_urls: Array.isArray(row.photo_urls) ? row.photo_urls : [],
        updated_at: row.updated_at ? String(row.updated_at) : '',
        updated_by: String(row.updated_by ?? ''),
      });
    }

    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return all;
}

/**
 * อัปเดตข้อมูลที่ผู้ดูแลแก้ไข (สถานะ, ตำแหน่งย่อย, หมายเหตุ, รูปภาพ)
 */
export async function updateAssetFields(
  assetNo: string,
  patch: Pick<Asset, 'sub_location' | 'status' | 'notes' | 'photo_urls' | 'updated_by'>
): Promise<string> {
  const now = new Date().toISOString();
  if (!supabase) return now;

  const { error } = await supabase
    .from('assets')
    .update({
      ...patch,
      updated_at: now,
    })
    .eq('asset_no', assetNo);

  if (error) throw error;
  return now;
}

/**
 * อัปโหลดรูปภาพไปยัง Supabase Storage (Bucket: asset-photos)
 */
export async function uploadAssetPhoto(assetNo: string, blob: Blob, ext = 'jpg'): Promise<string> {
  if (!supabase) {
    // Fallback สำหรับโหมดทดลอง (Local Preview): แปลงเป็น Data URL ชั่วคราว
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
      reader.readAsDataURL(blob);
    });
  }

  const safeAssetNo = assetNo.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filePath = `${safeAssetNo}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, blob, {
      contentType: blob.type || 'image/jpeg',
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);
  return data.publicUrl;
}

/**
 * ลบรูปภาพออกจาก Supabase Storage
 */
export async function deleteAssetPhotoFromStorage(photoUrl: string): Promise<void> {
  if (!supabase || !photoUrl.includes(`/storage/v1/object/public/${BUCKET_NAME}/`)) return;

  const marker = `/storage/v1/object/public/${BUCKET_NAME}/`;
  const idx = photoUrl.indexOf(marker);
  if (idx === -1) return;

  const storagePath = decodeURIComponent(photoUrl.slice(idx + marker.length));
  await supabase.storage.from(BUCKET_NAME).remove([storagePath]);
}

/**
 * นำเข้า/อัปเดตข้อมูลสินทรัพย์เป็นชุด (Chunked Upsert)
 * โดยรักษา status, sub_location, notes, photo_urls เดิมไว้สำหรับ Asset No. ที่มีอยู่แล้ว
 */
export async function batchUpsertAssets(
  rows: Asset[],
  onProgress?: (done: number, total: number) => void
): Promise<void> {
  if (!supabase) return;

  const chunkSize = 200;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize).map((item) => ({
      asset_no: item.asset_no,
      tag_number: item.tag_number,
      loc: item.loc,
      div: item.div,
      cat: item.cat,
      detail: item.detail,
      date_in_service: item.date_in_service,
      cost: item.cost,
      nbv: item.nbv,
      units_assign: item.units_assign,
      life_year: item.life_year,
      distribution_id: item.distribution_id,
      lob: item.lob,
      channel: item.channel,
      sub_location: item.sub_location,
      status: item.status,
      notes: item.notes,
      photo_urls: item.photo_urls,
      updated_at: item.updated_at || new Date().toISOString(),
      updated_by: item.updated_by || '',
    }));

    const { error } = await supabase.from('assets').upsert(chunk, {
      onConflict: 'asset_no',
    });

    if (error) throw error;
    onProgress?.(Math.min(i + chunkSize, rows.length), rows.length);
  }
}

export async function addImportLog(log: Omit<ImportLog, 'id' | 'imported_at'>): Promise<void> {
  if (!supabase) return;
  await supabase.from('import_logs').insert({
    ...log,
    imported_at: new Date().toISOString(),
  });
}

export async function fetchImportLogs(): Promise<ImportLog[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('import_logs')
    .select('*')
    .order('imported_at', { ascending: false })
    .limit(10);

  if (error || !data) return [];
  return data as ImportLog[];
}
