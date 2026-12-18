import React from 'react';
import {
  Search,
  LayoutGrid,
  List,
  RotateCcw,
} from 'lucide-react';
import { STATUS_META, STATUS_OPTIONS } from '../types';

export interface FilterState {
  search: string;
  div: string;
  cat: string;
  status: string;
  photo: 'all' | 'with' | 'without';
  tag: 'all' | 'with' | 'without';
}

interface FilterBarProps {
  filters: FilterState;
  divisions: string[];
  categories: string[];
  viewMode: 'grid' | 'table';
  filteredCount: number;
  totalCount: number;
  onChange: (next: Partial<FilterState>) => void;
  onReset: () => void;
  onViewModeChange: (mode: 'grid' | 'table') => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  divisions,
  categories,
  viewMode,
  filteredCount,
  totalCount,
  onChange,
  onReset,
  onViewModeChange,
}) => {
  const hasActiveFilter =
    Boolean(filters.search) ||
    filters.div !== 'all' ||
    filters.cat !== 'all' ||
    filters.status !== 'all' ||
    filters.photo !== 'all' ||
    filters.tag !== 'all';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ search: e.target.value })}
            placeholder="ค้นหา Asset No., Tag Number, ชื่อสินทรัพย์, หรือตำแหน่งย่อย..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm bg-slate-50 focus:bg-white transition"
          />
        </div>

        <div className="flex items-center gap-2 self-end md:self-auto">
          {hasActiveFilter && (
            <button
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 border border-slate-200 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              ล้างตัวกรอง
            </button>
          )}
          <div className="inline-flex rounded-xl border border-slate-200 p-1 bg-slate-50">
            <button
              onClick={() => onViewModeChange('grid')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                viewMode === 'grid'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              การ์ดรูป
            </button>
            <button
              onClick={() => onViewModeChange('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                viewMode === 'table'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              ตาราง
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        <select
          value={filters.div}
          onChange={(e) => onChange({ div: e.target.value })}
          className="text-xs sm:text-sm rounded-xl border border-slate-200 px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 truncate"
        >
          <option value="all">ทุกแผนก (Div)</option>
          {divisions.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          value={filters.cat}
          onChange={(e) => onChange({ cat: e.target.value })}
          className="text-xs sm:text-sm rounded-xl border border-slate-200 px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="all">ทุกหมวดหมู่ (Cat.)</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              Cat. {c}
            </option>
          ))}
        </select>

        <select
          value={filters.status}
          onChange={(e) => onChange({ status: e.target.value })}
          className="text-xs sm:text-sm rounded-xl border border-slate-200 px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="all">ทุกสถานะ</option>
          <option value="issue">ชำรุด / รอซ่อม</option>
          <option value="lost_or_disposal">สูญหาย / รอจำหน่าย</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {STATUS_META[s].label}
            </option>
          ))}
        </select>

        <select
          value={filters.photo}
          onChange={(e) => onChange({ photo: e.target.value as FilterState['photo'] })}
          className="text-xs sm:text-sm rounded-xl border border-slate-200 px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="all">รูปภาพ: ทั้งหมด</option>
          <option value="with">มีรูปถ่ายแล้ว</option>
          <option value="without">ยังไม่มีรูปถ่าย</option>
        </select>

        <select
          value={filters.tag}
          onChange={(e) => onChange({ tag: e.target.value as FilterState['tag'] })}
          className="text-xs sm:text-sm rounded-xl border border-slate-200 px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="all">Tag Number: ทั้งหมด</option>
          <option value="with">มี Tag Number</option>
          <option value="without">ไม่มี Tag Number</option>
        </select>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 pt-0.5">
        <span>
          พบ <strong className="text-slate-800">{filteredCount.toLocaleString('th-TH')}</strong> รายการ
          {filteredCount !== totalCount && (
            <> จากทั้งหมด {totalCount.toLocaleString('th-TH')} รายการ</>
          )}
        </span>
        <span className="hidden sm:inline">คลิกที่รายการเพื่อดูรายละเอียด แนบรูป หรือเปลี่ยนสถานะ</span>
      </div>
    </div>
  );
};
