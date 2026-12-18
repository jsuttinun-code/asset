import React from 'react';
import {
  Layers,
  Camera,
  CheckCircle2,
  AlertTriangle,
  SearchX,
  Tag,
} from 'lucide-react';
import { Asset } from '../types';

interface StatsBarProps {
  assets: Asset[];
  onQuickFilter: (preset: 'all' | 'has_photo' | 'normal' | 'issue' | 'lost' | 'no_tag') => void;
}

export const StatsBar: React.FC<StatsBarProps> = ({ assets, onQuickFilter }) => {
  const total = assets.length;
  const hasPhoto = assets.filter((a) => a.photo_urls.length > 0).length;
  const normal = assets.filter((a) => a.status === 'normal').length;
  const issue = assets.filter((a) => a.status === 'damaged' || a.status === 'repair').length;
  const lost = assets.filter((a) => a.status === 'lost' || a.status === 'disposal').length;
  const noTag = assets.filter((a) => !a.tag_number).length;

  const cards = [
    {
      label: 'ทั้งหมด',
      value: total,
      icon: Layers,
      color: 'text-indigo-600 bg-indigo-50',
      sub: 'รายการ',
      preset: 'all' as const,
    },
    {
      label: 'มีรูปถ่ายแล้ว',
      value: hasPhoto,
      icon: Camera,
      color: 'text-sky-600 bg-sky-50',
      sub: total > 0 ? `${((hasPhoto / total) * 100).toFixed(1)}%` : '0%',
      preset: 'has_photo' as const,
    },
    {
      label: 'สถานะปกติ',
      value: normal,
      icon: CheckCircle2,
      color: 'text-emerald-600 bg-emerald-50',
      sub: 'รายการ',
      preset: 'normal' as const,
    },
    {
      label: 'ชำรุด / รอซ่อม',
      value: issue,
      icon: AlertTriangle,
      color: 'text-amber-600 bg-amber-50',
      sub: 'รายการ',
      preset: 'issue' as const,
    },
    {
      label: 'สูญหาย / จำหน่าย',
      value: lost,
      icon: SearchX,
      color: 'text-purple-600 bg-purple-50',
      sub: 'รายการ',
      preset: 'lost' as const,
    },
    {
      label: 'ไม่มี Tag Number',
      value: noTag,
      icon: Tag,
      color: 'text-rose-600 bg-rose-50',
      sub: 'รายการ',
      preset: 'no_tag' as const,
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.label}
            onClick={() => onQuickFilter(card.preset)}
            className="text-left bg-white rounded-2xl border border-slate-200 p-3.5 hover:border-indigo-300 hover:shadow-sm transition group"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-500 truncate">
                {card.label}
              </span>
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${card.color}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-bold text-slate-900 group-hover:text-indigo-700 transition">
                {card.value.toLocaleString('th-TH')}
              </span>
              <span className="text-[11px] text-slate-400">{card.sub}</span>
            </div>
          </button>
        );
      })}
    </div>
  );
};
