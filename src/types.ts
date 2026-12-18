export type AssetStatus =
  | 'unchecked'
  | 'normal'
  | 'damaged'
  | 'repair'
  | 'lost'
  | 'disposal';

export interface Asset {
  asset_no: string;
  tag_number: string;
  loc: string;
  div: string;
  cat: string;
  detail: string;
  date_in_service: string;
  cost: number;
  nbv: number;
  units_assign: number;
  life_year: number;
  distribution_id: string;
  lob: string;
  channel: string;
  // Fields managed by custodian
  sub_location: string;
  status: AssetStatus;
  notes: string;
  photo_urls: string[];
  updated_at: string;
  updated_by: string;
}

export interface ImportLog {
  id?: string;
  filename: string;
  total_rows: number;
  new_count: number;
  updated_count: number;
  imported_by: string;
  imported_at: string;
}

export const STATUS_META: Record<
  AssetStatus,
  { label: string; short: string; bg: string; text: string; border: string; dot: string }
> = {
  unchecked: {
    label: 'ยังไม่ตรวจ',
    short: 'ยังไม่ตรวจ',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-200',
    dot: 'bg-slate-400',
  },
  normal: {
    label: 'ปกติ (ใช้งานได้)',
    short: 'ปกติ',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
  },
  damaged: {
    label: 'ชำรุด',
    short: 'ชำรุด',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
  },
  repair: {
    label: 'รอซ่อม / กำลังซ่อม',
    short: 'รอซ่อม',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
  },
  lost: {
    label: 'สูญหาย / หาไม่พบ',
    short: 'สูญหาย',
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200',
    dot: 'bg-purple-500',
  },
  disposal: {
    label: 'รอจำหน่าย / ตัดบัญชี',
    short: 'รอจำหน่าย',
    bg: 'bg-orange-50',
    text: 'text-orange-700',
    border: 'border-orange-200',
    dot: 'bg-orange-500',
  },
};

export const STATUS_OPTIONS: AssetStatus[] = [
  'unchecked',
  'normal',
  'damaged',
  'repair',
  'lost',
  'disposal',
];
