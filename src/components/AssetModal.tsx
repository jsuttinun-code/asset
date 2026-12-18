import React, { useState, useRef } from 'react';
import {
  X,
  Camera,
  Upload,
  Trash2,
  Save,
  Loader2,
  MapPin,
  Tag,
  Calendar,
  Building2,
  Maximize2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { Asset, AssetStatus, STATUS_META, STATUS_OPTIONS } from '../types';
import { compressImage } from '../lib/image';
import {
  uploadAssetPhoto,
  deleteAssetPhotoFromStorage,
  updateAssetFields,
} from '../lib/supabase';

interface AssetModalProps {
  asset: Asset;
  staffName: string;
  isCloud: boolean;
  onClose: () => void;
  onSaved: (updated: Asset) => void;
}

export const AssetModal: React.FC<AssetModalProps> = ({
  asset,
  staffName,
  isCloud,
  onClose,
  onSaved,
}) => {
  const [status, setStatus] = useState<AssetStatus>(asset.status);
  const [subLocation, setSubLocation] = useState(asset.sub_location);
  const [notes, setNotes] = useState(asset.notes);
  const [photoUrls, setPhotoUrls] = useState<string[]>(asset.photo_urls);
  const [editorName, setEditorName] = useState(staffName || asset.updated_by || '');

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploading(true);
    setMessage(null);

    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const { blob, ext } = await compressImage(file, 1280, 0.8);
        const url = await uploadAssetPhoto(asset.asset_no, blob, ext);
        uploaded.push(url);
      }
      setPhotoUrls((prev) => [...prev, ...uploaded]);
      setMessage({
        type: 'success',
        text: `อัปโหลดรูปภาพแล้ว ${uploaded.length} รูป (อย่าลืมกดบันทึกการเปลี่ยนแปลง)`,
      });
    } catch (err) {
      console.error(err);
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'อัปโหลดรูปภาพไม่สำเร็จ',
      });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleRemovePhoto = async (url: string) => {
    setPhotoUrls((prev) => prev.filter((u) => u !== url));
    try {
      if (isCloud) {
        await deleteAssetPhotoFromStorage(url);
      }
    } catch (err) {
      console.warn('Delete photo warning:', err);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);

    try {
      const cleanEditor = editorName.trim();
      if (cleanEditor) localStorage.setItem('asset_staff_name', cleanEditor);

      const updatedAt = await updateAssetFields(asset.asset_no, {
        status,
        sub_location: subLocation.trim(),
        notes: notes.trim(),
        photo_urls: photoUrls,
        updated_by: cleanEditor,
      });

      const updated: Asset = {
        ...asset,
        status,
        sub_location: subLocation.trim(),
        notes: notes.trim(),
        photo_urls: photoUrls,
        updated_by: cleanEditor,
        updated_at: updatedAt,
      };
      onSaved(updated);
      setMessage({ type: 'success', text: 'บันทึกข้อมูลเรียบร้อยแล้ว' });
    } catch (err) {
      console.error(err);
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'บันทึกข้อมูลไม่สำเร็จ',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-3xl max-h-[92vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 bg-slate-50">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-md">
                Asset #{asset.asset_no}
              </span>
              <span className="text-xs font-medium text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                Cat. {asset.cat}
              </span>
              {asset.tag_number ? (
                <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                  <Tag className="w-3 h-3" />
                  {asset.tag_number}
                </span>
              ) : (
                <span className="text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md">
                  ไม่มี Tag Number
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
              {asset.detail}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-200 text-slate-500 transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto p-5 space-y-6 flex-1">
          {/* Photos section */}
          <section>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Camera className="w-4 h-4 text-indigo-600" />
                รูปภาพสินทรัพย์ ({photoUrls.length})
              </h3>
              <div className="flex items-center gap-2">
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => cameraInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition disabled:opacity-50"
                >
                  {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                  ถ่ายรูป
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 transition disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  เลือกไฟล์รูป
                </button>
              </div>
            </div>

            {photoUrls.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {photoUrls.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="relative group aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100"
                  >
                    <img
                      src={url}
                      alt={`รูปที่ ${idx + 1}`}
                      className="w-full h-full object-cover cursor-pointer"
                      onClick={() => setLightboxUrl(url)}
                    />
                    <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/20 transition pointer-events-none" />
                    <button
                      type="button"
                      onClick={() => setLightboxUrl(url)}
                      className="absolute bottom-2 left-2 p-1.5 rounded-lg bg-slate-900/65 text-white hover:bg-slate-900 transition"
                      title="ดูรูปขยาย"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(url)}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-rose-600/90 text-white hover:bg-rose-700 transition"
                      title="ลบรูป"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center text-slate-400">
                <Camera className="w-8 h-8 mx-auto mb-2 stroke-[1.5]" />
                <p className="text-sm font-medium text-slate-500">ยังไม่มีรูปถ่ายของสินทรัพย์นี้</p>
                <p className="text-xs mt-0.5">กด &ldquo;ถ่ายรูป&rdquo; หรือ &ldquo;เลือกไฟล์รูป&rdquo; เพื่อแนบภาพ (ระบบจะย่อขนาดให้อัตโนมัติ)</p>
              </div>
            )}
          </section>

          {/* Status & Location Form */}
          <section className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-slate-800 mb-2">สถานะสินทรัพย์</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {STATUS_OPTIONS.map((opt) => {
                  const meta = STATUS_META[opt];
                  const active = status === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setStatus(opt)}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition ${
                        active
                          ? `${meta.bg} ${meta.text} ${meta.border} ring-2 ring-indigo-500/40`
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${meta.dot}`} />
                      <span className="truncate">{meta.short}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1.5">
                  ตำแหน่งติดตั้งย่อย / จุดที่พบ
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={subLocation}
                    onChange={(e) => setSubLocation(e.target.value)}
                    placeholder="เช่น โซนอาหารสด ตู้แช่ที่ 2, ห้อง IT ชั้น 2"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1.5">
                  ชื่อผู้ตรวจ / ผู้แก้ไข
                </label>
                <input
                  type="text"
                  value={editorName}
                  onChange={(e) => setEditorName(e.target.value)}
                  placeholder="ระบุชื่อผู้บันทึก"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-800 mb-1.5">
                หมายเหตุ / อาการชำรุด
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="บันทึกข้อมูลเพิ่มเติม เช่น สภาพภายนอก, เลขใบแจ้งซ่อม, ผู้รับผิดชอบ..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm resize-none"
              />
            </div>
          </section>

          {/* Master Info Metadata */}
          <section className="bg-slate-50 rounded-2xl border border-slate-200 p-4">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
              ข้อมูลจากทะเบียนหลัก (Asset Master)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3 text-xs">
              <div>
                <span className="text-slate-400 block">สาขา (Loc)</span>
                <span className="font-medium text-slate-800 flex items-center gap-1 mt-0.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  {asset.loc || '-'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">แผนก (Div)</span>
                <span className="font-medium text-slate-800 mt-0.5 block">{asset.div || '-'}</span>
              </div>
              <div>
                <span className="text-slate-400 block">วันที่เริ่มใช้</span>
                <span className="font-medium text-slate-800 flex items-center gap-1 mt-0.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {asset.date_in_service || '-'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">ราคาทุน (Cost)</span>
                <span className="font-mono font-medium text-slate-800 mt-0.5 block">
                  {asset.cost.toLocaleString('th-TH', { minimumFractionDigits: 2 })} บาท
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">มูลค่าทางบัญชี (NBV)</span>
                <span className="font-mono font-medium text-slate-800 mt-0.5 block">
                  {asset.nbv.toLocaleString('th-TH', { minimumFractionDigits: 2 })} บาท
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">จำนวน (Units) / อายุ (ปี)</span>
                <span className="font-medium text-slate-800 mt-0.5 block">
                  {asset.units_assign} หน่วย / {asset.life_year} ปี
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">LOB / Channel</span>
                <span className="font-medium text-slate-800 mt-0.5 block">
                  {asset.lob} • {asset.channel}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Distribution ID</span>
                <span className="font-mono font-medium text-slate-800 mt-0.5 block">
                  {asset.distribution_id || '-'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">อัปเดตล่าสุด</span>
                <span className="font-medium text-slate-800 mt-0.5 block">
                  {asset.updated_at
                    ? `${new Date(asset.updated_at).toLocaleString('th-TH')}${asset.updated_by ? ` (${asset.updated_by})` : ''}`
                    : 'ยังไม่มีการแก้ไข'}
                </span>
              </div>
            </div>
          </section>

          {message && (
            <div
              className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm border ${
                message.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              {message.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{message.text}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-sm font-medium transition"
          >
            ปิด
          </button>
          <button
            type="button"
            disabled={saving || uploading}
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition shadow-sm disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            บันทึกการเปลี่ยนแปลง
          </button>
        </div>
      </div>

      {/* Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxUrl(null);
          }}
        >
          <button
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxUrl}
            alt="ภาพขยาย"
            className="max-w-full max-h-[90vh] object-contain rounded-lg"
          />
        </div>
      )}
    </div>
  );
};
