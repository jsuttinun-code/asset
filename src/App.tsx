import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Database,
  Loader2,
  AlertCircle,
  Info,
} from 'lucide-react';
import { Asset } from './types';
import { fetchAllAssets, isSupabaseConfigured } from './lib/supabase';
import { PinGate } from './components/PinGate';
import { Header } from './components/Header';
import { StatsBar } from './components/StatsBar';
import { FilterBar, FilterState } from './components/FilterBar';
import { AssetCard } from './components/AssetCard';
import { AssetTable } from './components/AssetTable';
import { AssetModal } from './components/AssetModal';
import { ImportExportModal } from './components/ImportExportModal';

const TEAM_PIN = (import.meta.env.VITE_TEAM_PIN as string | undefined)?.trim() || '1234';
const AUTH_KEY = 'asset_udon_unlocked';
const PAGE_SIZE = 48;

const DEFAULT_FILTERS: FilterState = {
  search: '',
  div: 'all',
  cat: 'all',
  status: 'all',
  photo: 'all',
  tag: 'all',
};

export function App() {
  const [unlocked, setUnlocked] = useState(
    () =>
      localStorage.getItem(AUTH_KEY) === 'true' ||
      sessionStorage.getItem(AUTH_KEY) === 'true'
  );
  const [staffName, setStaffName] = useState(
    () => localStorage.getItem('asset_staff_name') || ''
  );

  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [page, setPage] = useState(1);

  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [showImportExport, setShowImportExport] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      if (isSupabaseConfigured) {
        const rows = await fetchAllAssets();
        setAssets(rows);
      } else {
        const res = await fetch('/data/seed-assets.json');
        if (!res.ok) throw new Error('ไม่พบไฟล์ข้อมูลตั้งต้น');
        const rows = (await res.json()) as Asset[];
        setAssets(rows);
      }
    } catch (err) {
      console.error(err);
      setLoadError(
        err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลสินทรัพย์ได้'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (unlocked) {
      loadData();
    }
  }, [unlocked, loadData]);

  const handleUnlock = (remember: boolean, name: string) => {
    if (remember) {
      localStorage.setItem(AUTH_KEY, 'true');
    } else {
      sessionStorage.setItem(AUTH_KEY, 'true');
    }
    setStaffName(name);
    setUnlocked(true);
  };

  const handleLock = () => {
    localStorage.removeItem(AUTH_KEY);
    sessionStorage.removeItem(AUTH_KEY);
    setUnlocked(false);
  };

  const divisions = useMemo(() => {
    const set = new Set<string>();
    for (const a of assets) if (a.div) set.add(a.div);
    return Array.from(set).sort();
  }, [assets]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const a of assets) if (a.cat) set.add(a.cat);
    return Array.from(set).sort();
  }, [assets]);

  const filteredAssets = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return assets.filter((a) => {
      if (filters.div !== 'all' && a.div !== filters.div) return false;
      if (filters.cat !== 'all' && a.cat !== filters.cat) return false;

      if (filters.status === 'issue') {
        if (a.status !== 'damaged' && a.status !== 'repair') return false;
      } else if (filters.status === 'lost_or_disposal') {
        if (a.status !== 'lost' && a.status !== 'disposal') return false;
      } else if (filters.status !== 'all' && a.status !== filters.status) {
        return false;
      }

      if (filters.photo === 'with' && a.photo_urls.length === 0) return false;
      if (filters.photo === 'without' && a.photo_urls.length > 0) return false;

      if (filters.tag === 'with' && !a.tag_number) return false;
      if (filters.tag === 'without' && Boolean(a.tag_number)) return false;

      if (q) {
        const hay = `${a.asset_no} ${a.tag_number} ${a.detail} ${a.div} ${a.sub_location} ${a.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [assets, filters]);

  const totalPages = Math.max(1, Math.ceil(filteredAssets.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedAssets = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredAssets.slice(start, start + PAGE_SIZE);
  }, [filteredAssets, safePage]);

  const handleFilterChange = (next: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...next }));
    setPage(1);
  };

  const handleQuickFilter = (
    preset: 'all' | 'has_photo' | 'normal' | 'issue' | 'lost' | 'no_tag'
  ) => {
    const next: FilterState = { ...DEFAULT_FILTERS };
    if (preset === 'has_photo') next.photo = 'with';
    if (preset === 'normal') next.status = 'normal';
    if (preset === 'issue') next.status = 'issue';
    if (preset === 'lost') next.status = 'lost_or_disposal';
    if (preset === 'no_tag') next.tag = 'without';
    setFilters(next);
    setPage(1);
  };

  const handleAssetSaved = (updated: Asset) => {
    setAssets((prev) =>
      prev.map((item) => (item.asset_no === updated.asset_no ? updated : item))
    );
    setSelectedAsset(updated);
  };

  if (!unlocked) {
    return <PinGate expectedPin={TEAM_PIN} onUnlock={handleUnlock} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header
        isCloud={isSupabaseConfigured}
        loading={loading}
        staffName={staffName}
        onRefresh={loadData}
        onOpenImportExport={() => setShowImportExport(true)}
        onLock={handleLock}
      />

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 space-y-4 flex-1">
        {!isSupabaseConfigured && (
          <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-xs sm:text-sm text-amber-900">
            <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>กำลังใช้งานโหมดทดลอง (Local Preview):</strong> แสดงข้อมูลจริง 4,021 รายการจากไฟล์ตั้งต้น การแก้ไขและอัปโหลดรูปจะเก็บชั่วคราวบนหน้าจอนี้เท่านั้น หากต้องการแชร์ข้อมูลและรูปภาพร่วมกันทั้งทีมบน Cloud ให้ตั้งค่า <code className="font-mono bg-amber-100 px-1 rounded">VITE_SUPABASE_URL</code> และ <code className="font-mono bg-amber-100 px-1 rounded">VITE_SUPABASE_ANON_KEY</code> ตามขั้นตอนในไฟล์ <code className="font-mono bg-amber-100 px-1 rounded">README.md</code>
            </div>
          </div>
        )}

        {loadError && (
          <div className="flex items-center gap-2.5 bg-rose-50 border border-rose-200 rounded-2xl px-4 py-3 text-sm text-rose-700">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        <StatsBar assets={assets} onQuickFilter={handleQuickFilter} />

        <FilterBar
          filters={filters}
          divisions={divisions}
          categories={categories}
          viewMode={viewMode}
          filteredCount={filteredAssets.length}
          totalCount={assets.length}
          onChange={handleFilterChange}
          onReset={() => {
            setFilters(DEFAULT_FILTERS);
            setPage(1);
          }}
          onViewModeChange={setViewMode}
        />

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
            <p className="text-sm font-medium">กำลังโหลดข้อมูลสินทรัพย์...</p>
          </div>
        ) : assets.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 py-16 px-4 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
              <Database className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-slate-900">ยังไม่มีข้อมูลสินทรัพย์ใน Supabase</h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              กดปุ่มด้านล่างเพื่อนำเข้าไฟล์ Excel หรือกด &ldquo;นำเข้าข้อมูลตั้งต้น (4,021 รายการ)&rdquo; ครั้งแรกเพียงคลิกเดียว
            </p>
            <button
              onClick={() => setShowImportExport(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition shadow-sm"
            >
              นำเข้าข้อมูลสินทรัพย์
            </button>
          </div>
        ) : pagedAssets.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 py-16 text-center text-slate-500">
            <p className="text-sm font-medium">ไม่พบรายการที่ตรงกับเงื่อนไขการค้นหา</p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {pagedAssets.map((asset) => (
              <AssetCard
                key={asset.asset_no}
                asset={asset}
                onSelect={setSelectedAsset}
              />
            ))}
          </div>
        ) : (
          <AssetTable assets={pagedAssets} onSelect={setSelectedAsset} />
        )}

        {/* Pagination */}
        {!loading && filteredAssets.length > PAGE_SIZE && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 px-4 py-3 text-sm">
            <span className="text-xs sm:text-sm text-slate-500">
              หน้า <strong className="text-slate-900">{safePage}</strong> จาก{' '}
              <strong className="text-slate-900">{totalPages}</strong> (แสดง{' '}
              {((safePage - 1) * PAGE_SIZE + 1).toLocaleString('th-TH')} -{' '}
              {Math.min(safePage * PAGE_SIZE, filteredAssets.length).toLocaleString('th-TH')} จาก{' '}
              {filteredAssets.length.toLocaleString('th-TH')} รายการ)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={safePage <= 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 disabled:opacity-40 text-xs sm:text-sm font-medium transition"
              >
                <ChevronLeft className="w-4 h-4" />
                ก่อนหน้า
              </button>
              <button
                disabled={safePage >= totalPages}
                onClick={() => {
                  setPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 disabled:opacity-40 text-xs sm:text-sm font-medium transition"
              >
                ถัดไป
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </main>

      <footer className="py-4 text-center text-xs text-slate-400">
        ระบบผู้ดูแลสินทรัพย์ • CP Axtra สาขา 010 : Udon Thani
      </footer>

      {selectedAsset && (
        <AssetModal
          asset={selectedAsset}
          staffName={staffName}
          isCloud={isSupabaseConfigured}
          onClose={() => setSelectedAsset(null)}
          onSaved={handleAssetSaved}
        />
      )}

      {showImportExport && (
        <ImportExportModal
          existingAssets={assets}
          filteredAssets={filteredAssets}
          staffName={staffName}
          isCloud={isSupabaseConfigured}
          onClose={() => setShowImportExport(false)}
          onImported={(merged) => setAssets(merged)}
        />
      )}
    </div>
  );
}

export default App;
