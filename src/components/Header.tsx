import React from 'react';
import {
  Package,
  Cloud,
  HardDrive,
  FileSpreadsheet,
  RefreshCw,
  LogOut,
  User,
} from 'lucide-react';

interface HeaderProps {
  isCloud: boolean;
  loading: boolean;
  staffName: string;
  onRefresh: () => void;
  onOpenImportExport: () => void;
  onLock: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  isCloud,
  loading,
  staffName,
  onRefresh,
  onOpenImportExport,
  onLock,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Package className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-slate-900 text-base sm:text-lg truncate">
                ผู้ดูแลสินทรัพย์
              </h1>
              {isCloud ? (
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <Cloud className="w-3 h-3" />
                  Supabase Cloud
                </span>
              ) : (
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                  <HardDrive className="w-3 h-3" />
                  โหมดทดลอง (Local)
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 truncate">
              010010 010 : Udon Thani
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {staffName && (
            <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-600 bg-slate-100 px-2.5 py-1.5 rounded-lg">
              <User className="w-3.5 h-3.5 text-slate-500" />
              <span>{staffName}</span>
            </div>
          )}

          <button
            onClick={onOpenImportExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition shadow-sm"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span className="hidden sm:inline">นำเข้า / ส่งออก Excel</span>
            <span className="sm:hidden">Excel</span>
          </button>

          <button
            onClick={onRefresh}
            disabled={loading}
            title="รีเฟรชข้อมูล"
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={onLock}
            title="ล็อกหน้าจอ"
            className="p-2 rounded-xl border border-slate-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-slate-600 transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
