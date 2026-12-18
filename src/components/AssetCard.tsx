import React from 'react';
import { Camera, MapPin, Tag, Images } from 'lucide-react';
import { Asset, STATUS_META } from '../types';

interface AssetCardProps {
  asset: Asset;
  onSelect: (asset: Asset) => void;
}

export const AssetCard: React.FC<AssetCardProps> = ({ asset, onSelect }) => {
  const statusMeta = STATUS_META[asset.status] || STATUS_META.unchecked;
  const coverPhoto = asset.photo_urls[0];

  return (
    <button
      type="button"
      onClick={() => onSelect(asset)}
      className="text-left bg-white rounded-2xl border border-slate-200 overflow-hidden hover:border-indigo-400 hover:shadow-md transition flex flex-col group"
    >
      {/* Photo area */}
      <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden">
        {coverPhoto ? (
          <img
            src={coverPhoto}
            alt={asset.detail || asset.asset_no}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-1.5">
            <Camera className="w-8 h-8 stroke-[1.5]" />
            <span className="text-[11px] font-medium">ยังไม่มีรูปถ่าย</span>
          </div>
        )}

        {/* Status badge */}
        <span
          className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full border backdrop-blur-sm bg-white/90 ${statusMeta.text} ${statusMeta.border}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
          {statusMeta.short}
        </span>

        {/* Photo count badge */}
        {asset.photo_urls.length > 1 && (
          <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-900/70 text-white backdrop-blur-sm">
            <Images className="w-3 h-3" />
            {asset.photo_urls.length}
          </span>
        )}
      </div>

      {/* Info area */}
      <div className="p-3.5 flex flex-col gap-1.5 flex-1">
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
          <span className="font-mono font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
            #{asset.asset_no}
          </span>
          <span className="font-medium text-slate-400">Cat. {asset.cat}</span>
        </div>

        <h3 className="text-sm font-semibold text-slate-900 line-clamp-2 leading-snug min-h-[2.5rem]">
          {asset.detail || '(ไม่มีชื่อรายละเอียด)'}
        </h3>

        <div className="mt-auto pt-2 border-t border-slate-100 space-y-1 text-xs text-slate-500">
          <div className="flex items-center gap-1.5 truncate">
            <Tag className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            <span className={`truncate font-mono ${asset.tag_number ? '' : 'text-rose-500 font-sans'}`}>
              {asset.tag_number || 'ไม่มี Tag Number'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            <span className="truncate">
              {asset.sub_location || asset.div || asset.loc}
            </span>
          </div>
        </div>
      </div>
    </button>
  );
};
