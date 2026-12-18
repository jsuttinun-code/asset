import React from 'react';
import { Camera } from 'lucide-react';
import { Asset, STATUS_META } from '../types';

interface AssetTableProps {
  assets: Asset[];
  onSelect: (asset: Asset) => void;
}

export const AssetTable: React.FC<AssetTableProps> = ({ assets, onSelect }) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <th className="py-3 px-3 w-16 text-center">รูป</th>
              <th className="py-3 px-3 whitespace-nowrap">Asset No.</th>
              <th className="py-3 px-3 whitespace-nowrap">Tag Number</th>
              <th className="py-3 px-3 min-w-[220px]">รายละเอียด (Detail)</th>
              <th className="py-3 px-3 whitespace-nowrap">แผนก (Div)</th>
              <th className="py-3 px-3 whitespace-nowrap">จุดติดตั้งย่อย</th>
              <th className="py-3 px-3 whitespace-nowrap">สถานะ</th>
              <th className="py-3 px-3 whitespace-nowrap text-right">NBV</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {assets.map((asset) => {
              const statusMeta = STATUS_META[asset.status] || STATUS_META.unchecked;
              const thumb = asset.photo_urls[0];
              return (
                <tr
                  key={asset.asset_no}
                  onClick={() => onSelect(asset)}
                  className="hover:bg-indigo-50/40 cursor-pointer transition"
                >
                  <td className="py-2 px-3">
                    <div className="w-11 h-11 rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center mx-auto border border-slate-200">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={asset.asset_no}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Camera className="w-4 h-4 text-slate-300" />
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 font-mono font-semibold text-indigo-700 whitespace-nowrap">
                    {asset.asset_no}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-xs font-mono">
                    {asset.tag_number ? (
                      <span className="text-slate-600">{asset.tag_number}</span>
                    ) : (
                      <span className="text-rose-500 font-sans">ไม่มี Tag</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-slate-800 max-w-xs truncate">
                    {asset.detail}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                    {asset.div}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-slate-600 max-w-[160px] truncate">
                    {asset.sub_location || <span className="text-slate-300">-</span>}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${statusMeta.bg} ${statusMeta.text} ${statusMeta.border}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                      {statusMeta.short}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-xs font-mono text-right text-slate-600 whitespace-nowrap">
                    {asset.nbv.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
