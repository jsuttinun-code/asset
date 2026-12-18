import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Upload,
  Download,
  FileSpreadsheet,
  Database,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
} from 'lucide-react';
import { Asset, ImportLog } from '../types';
import { parseAssetExcel, exportAuditReport } from '../lib/excel';
import { batchUpsertAssets, addImportLog, fetchImportLogs } from '../lib/supabase';

interface ImportExportModalProps {
  existingAssets: Asset[];
  filteredAssets: Asset[];
  staffName: string;
  isCloud: boolean;
  onClose: () => void;
  onImported: (mergedAssets: Asset[]) => void;
}

interface PreviewState {
  filename: string;
  merged: Asset[];
  totalRows: number;
  newCount: number;
  updatedCount: number;
}

export const ImportExportModal: React.FC<ImportExportModalProps> = ({
  existingAssets,
  filteredAssets,
  staffName,
  isCloud,
  onClose,
  onImported,
}) => {
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [logs, setLogs] = useState<ImportLog[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isCloud) {
      fetchImportLogs().then(setLogs).catch(() => {});
    }
  }, [isCloud]);

  const mergeWithExisting = (incoming: Asset[], filename: string): PreviewState => {
    const existingMap = new Map(existingAssets.map((a) => [a.asset_no, a]));
    let newCount = 0;
    let updatedCount = 0;

    const merged = incoming.map((item) => {
      const prev = existingMap.get(item.asset_no);
      if (prev) {
        updatedCount++;
        return {
          ...item,
          // รักษาข้อมูลการตรวจนับและรูปภาพเดิมไว้
          sub_location: prev.sub_location,
          status: prev.status,
          notes: prev.notes,
          photo_urls: prev.photo_urls,
          updated_at: prev.updated_at,
          updated_by: prev.updated_by,
        };
      }
      newCount++;
      return item;
    });

    return {
      filename,
      merged,
      totalRows: incoming.length,
      newCount,
      updatedCount,
    };
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setParsing(true);
    setStatusMsg(null);
    setPreview(null);

    try {
      const result = await parseAssetExcel(file);
      const nextPreview = mergeWithExisting(result.assets, file.name);
      setPreview(nextPreview);
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'ไม่สามารถอ่านไฟล์ Excel ได้',
      });
    } finally {
      setParsing(false);
      e.target.value = '';
    }
  };

  const handleLoadSeedFile = async () => {
    setParsing(true);
    setStatusMsg(null);
    setPreview(null);

    try {
      const res = await fetch('/data/seed-assets.json');
      if (!res.ok) throw new Error('ไม่พบไฟล์ข้อมูลตั้งต้น seed-assets.json');
      const data = (await res.json()) as Asset[];
      setPreview(mergeWithExisting(data, 'Asset_Master-20261217.xls (ข้อมูลตั้งต้น)'));
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'โหลดข้อมูลตั้งต้นไม่สำเร็จ',
      });
    } finally {
      setParsing(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!preview) return;
    setImporting(true);
    setStatusMsg(null);
    setProgress({ done: 0, total: preview.merged.length });

    try {
      if (isCloud) {
        await batchUpsertAssets(preview.merged, (done, total) => {
          setProgress({ done, total });
        });
        await addImportLog({
          filename: preview.filename,
          total_rows: preview.totalRows,
          new_count: preview.newCount,
          updated_count: preview.updatedCount,
          imported_by: staffName || 'ทีมดูแลสินทรัพย์',
        });
        fetchImportLogs().then(setLogs).catch(() => {});
      }

      // รวมรายการเก่าที่ไม่ได้อยู่ในไฟล์ใหม่กลับเข้าไปด้วย เพื่อไม่ให้ข้อมูลหาย
      const incomingMap = new Map(preview.merged.map((a) => [a.asset_no, a]));
      const combined = [...preview.merged];
      for (const old of existingAssets) {
        if (!incomingMap.has(old.asset_no)) combined.push(old);
      }

      onImported(combined);
      setStatusMsg({
        type: 'success',
        text: `นำเข้าสำเร็จ ${preview.totalRows.toLocaleString('th-TH')} รายการ (เพิ่มใหม่ ${preview.newCount.toLocaleString('th-TH')} / อัปเดต ${preview.updatedCount.toLocaleString('th-TH')}) โดยรักษารูปและสถานะเดิมครบถ้วน`,
      });
      setPreview(null);
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'นำเข้าข้อมูลไม่สำเร็จ',
      });
    } finally {
      setImporting(false);
      setProgress(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-2xl max-h-[90vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">นำเข้า / ส่งออก Excel</h2>
              <p className="text-xs text-slate-500">
                อัปเดตทะเบียน CP Axtra (.xls / .xlsx) และออกรายงานสรุปการตรวจนับ
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-200 text-slate-500 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-6 flex-1">
          {/* Export section */}
          <section className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-bold text-emerald-900 flex items-center gap-2">
              <Download className="w-4 h-4 text-emerald-600" />
              ส่งออกรายงานสรุปการตรวจนับ (.xlsx)
            </h3>
            <p className="text-xs text-emerald-800/80">
              ไฟล์รายงานจะมี 3 แผ่นงาน: สรุปตามสถานะ, สรุปตามแผนก (Div), และรายละเอียดทุกรายการพร้อมลิงก์รูปถ่าย
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => exportAuditReport(existingAssets, 'Asset_Audit_ALL')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-medium transition shadow-sm"
              >
                <Download className="w-4 h-4" />
                ส่งออกทั้งหมด ({existingAssets.length.toLocaleString('th-TH')} รายการ)
              </button>
              {filteredAssets.length !== existingAssets.length && (
                <button
                  type="button"
                  onClick={() => exportAuditReport(filteredAssets, 'Asset_Audit_Filtered')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs sm:text-sm font-medium transition"
                >
                  <Download className="w-4 h-4" />
                  เฉพาะที่กรองอยู่ ({filteredAssets.length.toLocaleString('th-TH')} รายการ)
                </button>
              )}
            </div>
          </section>

          {/* Import section */}
          <section className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Upload className="w-4 h-4 text-indigo-600" />
              นำเข้า / อัปเดตไฟล์ Asset Master (.xls / .xlsx)
            </h3>
            <p className="text-xs text-slate-500">
              ระบบจะอ่านแถวหัวตารางของ CP Axtra ให้อัตโนมัติ และจะ <strong>เก็บรูปภาพ สถานะ ตำแหน่งย่อย และหมายเหตุเดิมไว้</strong> สำหรับ Asset No. ที่มีอยู่แล้ว
            </p>

            <input
              ref={fileRef}
              type="file"
              accept=".xls,.xlsx,.csv"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={parsing || importing}
                onClick={() => fileRef.current?.click()}
                className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-indigo-200 hover:border-indigo-400 bg-indigo-50/40 hover:bg-indigo-50 rounded-2xl p-5 transition disabled:opacity-50"
              >
                <Upload className="w-6 h-6 text-indigo-600" />
                <span className="text-sm font-semibold text-indigo-900">เลือกไฟล์ Excel ใหม่</span>
                <span className="text-[11px] text-slate-500">รองรับ .xls และ .xlsx</span>
              </button>

              <button
                type="button"
                disabled={parsing || importing}
                onClick={handleLoadSeedFile}
                className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-200 hover:border-indigo-400 bg-slate-50 hover:bg-indigo-50/40 rounded-2xl p-5 transition disabled:opacity-50"
              >
                <Database className="w-6 h-6 text-slate-600" />
                <span className="text-sm font-semibold text-slate-800">
                  นำเข้าข้อมูลตั้งต้น (4,021 รายการ)
                </span>
                <span className="text-[11px] text-slate-500">จาก Asset_Master-20261217.xls</span>
              </button>
            </div>

            {parsing && (
              <div className="flex items-center justify-center gap-2 py-4 text-sm text-indigo-600">
                <Loader2 className="w-4 h-4 animate-spin" />
                กำลังอ่านและตรวจสอบข้อมูลไฟล์...
              </div>
            )}

            {preview && (
              <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-indigo-600">พร้อมนำเข้าข้อมูล</p>
                    <p className="text-sm font-bold text-slate-900 truncate">{preview.filename}</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white rounded-xl p-2.5 border border-indigo-100">
                    <div className="text-lg font-bold text-slate-900">
                      {preview.totalRows.toLocaleString('th-TH')}
                    </div>
                    <div className="text-[11px] text-slate-500">ทั้งหมดในไฟล์</div>
                  </div>
                  <div className="bg-white rounded-xl p-2.5 border border-emerald-100">
                    <div className="text-lg font-bold text-emerald-600">
                      +{preview.newCount.toLocaleString('th-TH')}
                    </div>
                    <div className="text-[11px] text-slate-500">รายการใหม่</div>
                  </div>
                  <div className="bg-white rounded-xl p-2.5 border border-amber-100">
                    <div className="text-lg font-bold text-amber-600">
                      {preview.updatedCount.toLocaleString('th-TH')}
                    </div>
                    <div className="text-[11px] text-slate-500">อัปเดตข้อมูลเดิม</div>
                  </div>
                </div>

                {progress && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-indigo-700 font-medium">
                      <span>กำลังอัปโหลดขึ้น Supabase...</span>
                      <span>
                        {progress.done.toLocaleString('th-TH')} / {progress.total.toLocaleString('th-TH')}
                      </span>
                    </div>
                    <div className="h-2 bg-indigo-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 transition-all duration-200"
                        style={{ width: `${(progress.done / progress.total) * 100}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={importing}
                    onClick={() => setPreview(null)}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="button"
                    disabled={importing}
                    onClick={handleConfirmImport}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold transition disabled:opacity-50"
                  >
                    {importing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    ยืนยันการนำเข้า
                  </button>
                </div>
              </div>
            )}

            {statusMsg && (
              <div
                className={`flex items-start gap-2 px-4 py-3 rounded-xl text-xs sm:text-sm border ${
                  statusMsg.type === 'success'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}
              >
                {statusMsg.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{statusMsg.text}</span>
              </div>
            )}
          </section>

          {/* Import Logs */}
          {isCloud && logs.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                ประวัติการนำเข้าล่าสุด
              </h3>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
                {logs.map((log, i) => (
                  <div key={log.id || i} className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-white">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800 truncate">{log.filename}</p>
                      <p className="text-slate-400">
                        โดย {log.imported_by || '-'} • {new Date(log.imported_at).toLocaleString('th-TH')}
                      </p>
                    </div>
                    <div className="text-right shrink-0 text-slate-600">
                      <span className="font-semibold">{log.total_rows.toLocaleString('th-TH')}</span> รายการ
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
