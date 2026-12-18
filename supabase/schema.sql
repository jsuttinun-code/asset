-- =====================================================================
-- CP Axtra Asset Manager (010 : Udon Thani)
-- Supabase Schema & Storage Setup
-- วิธีใช้: เปิด Supabase Dashboard -> SQL Editor -> Paste -> Run
-- =====================================================================

-- 1. สร้างตารางเก็บข้อมูลสินทรัพย์ (assets)
create table if not exists public.assets (
  asset_no text primary key,
  tag_number text default '',
  loc text default '',
  div text default '',
  cat text default '',
  detail text default '',
  date_in_service text default '',
  cost numeric(14, 2) default 0,
  nbv numeric(14, 2) default 0,
  units_assign integer default 1,
  life_year numeric(6, 2) default 0,
  distribution_id text default '',
  lob text default '',
  channel text default '',
  -- ฟิลด์สำหรับผู้ดูแลสินทรัพย์
  sub_location text default '',
  status text default 'unchecked'
    check (status in ('unchecked', 'normal', 'damaged', 'repair', 'lost', 'disposal')),
  notes text default '',
  photo_urls jsonb default '[]'::jsonb,
  updated_at timestamptz default now(),
  updated_by text default ''
);

-- Index เพื่อให้ค้นหาและกรอง 4,000+ รายการได้ไว
create index if not exists idx_assets_div on public.assets (div);
create index if not exists idx_assets_cat on public.assets (cat);
create index if not exists idx_assets_status on public.assets (status);
create index if not exists idx_assets_tag_number on public.assets (tag_number);

-- 2. สร้างตารางเก็บประวัติการ Import Excel (import_logs)
create table if not exists public.import_logs (
  id uuid primary key default gen_random_uuid(),
  filename text not null,
  total_rows integer not null default 0,
  new_count integer not null default 0,
  updated_count integer not null default 0,
  imported_by text default '',
  imported_at timestamptz default now()
);

-- 3. เปิด Row Level Security (RLS) และสร้าง Policy สำหรับทีม (ใช้ร่วมกับ Team PIN หน้าเว็บ)
-- หมายเหตุ: หากต้องการแยกสิทธิ์ระดับ User ในอนาคต สามารถปรับเป็น Supabase Auth ได้
alter table public.assets enable row level security;
alter table public.import_logs enable row level security;

drop policy if exists "Allow anon read assets" on public.assets;
drop policy if exists "Allow anon insert assets" on public.assets;
drop policy if exists "Allow anon update assets" on public.assets;
drop policy if exists "Allow anon delete assets" on public.assets;

create policy "Allow anon read assets" on public.assets for select using (true);
create policy "Allow anon insert assets" on public.assets for insert with check (true);
create policy "Allow anon update assets" on public.assets for update using (true) with check (true);
create policy "Allow anon delete assets" on public.assets for delete using (true);

drop policy if exists "Allow anon read import_logs" on public.import_logs;
drop policy if exists "Allow anon insert import_logs" on public.import_logs;

create policy "Allow anon read import_logs" on public.import_logs for select using (true);
create policy "Allow anon insert import_logs" on public.import_logs for insert with check (true);

-- 4. สร้าง Storage Bucket สำหรับเก็บรูปถ่ายสินทรัพย์ (asset-photos)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'asset-photos',
  'asset-photos',
  true,
  10485760, -- 10 MB per file (แอปจะบีบอัดเหลือ ~150-350 KB อัตโนมัติก่อนอัปโหลด)
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic']
)
on conflict (id) do nothing;

drop policy if exists "Public read asset photos" on storage.objects;
drop policy if exists "Anon upload asset photos" on storage.objects;
drop policy if exists "Anon update asset photos" on storage.objects;
drop policy if exists "Anon delete asset photos" on storage.objects;

create policy "Public read asset photos"
  on storage.objects for select
  using (bucket_id = 'asset-photos');

create policy "Anon upload asset photos"
  on storage.objects for insert
  with check (bucket_id = 'asset-photos');

create policy "Anon update asset photos"
  on storage.objects for update
  using (bucket_id = 'asset-photos');

create policy "Anon delete asset photos"
  on storage.objects for delete
  using (bucket_id = 'asset-photos');
