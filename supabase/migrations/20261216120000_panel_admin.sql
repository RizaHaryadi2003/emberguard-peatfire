-- ============================================================================
--  Panel admin Emberguard: soal kuis dan susunan modul
--  Rancangan: docs/md/admin/rancangan-panel-admin.md (bagian 1 dan 5)
--
--  Isi awal (22 soal dan susunan 13 modul) TIDAK ada di sini; diisi oleh
--  scripts/seed-konten.ts dari config yang ada. Baris admin juga tidak ada di
--  sini, supaya email tidak masuk repo: diisi sekali lewat SQL editor.
-- ============================================================================

-- ---------------------------------------------------------------------------
--  Jenis data
-- ---------------------------------------------------------------------------

create type public.quiz_role as enum ('utama', 'cek', 'bank');
create type public.quiz_status as enum ('draf', 'terbit', 'arsip');
create type public.quiz_process as enum ('Memahami', 'Menerapkan', 'Menganalisis', 'Mengevaluasi');

-- ---------------------------------------------------------------------------
--  Admin
-- ---------------------------------------------------------------------------

-- Akun yang boleh mengubah isi. Akun Supabase Auth tanpa baris di sini hanya
-- bisa membaca seperti pengunjung.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Dipakai semua kebijakan RLS. security definer supaya bisa membaca `admins`
-- walau pemanggil tidak punya hak atas tabel itu.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

-- ---------------------------------------------------------------------------
--  Susunan modul
-- ---------------------------------------------------------------------------

create table public.parts (
  -- Sama dengan PartKey di kode (gambut, kering, api, dampak, mencegah).
  id text primary key,
  position smallint not null,
  visible boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  -- deferrable: dua bagian bisa bertukar urutan dalam satu transaksi.
  constraint parts_position_unique unique (position) deferrable initially deferred
);

create table public.modules (
  -- Sama dengan ModuleKey di kode. Alamat halaman milik kode (MODULE_REGISTRY).
  key text primary key,
  part_id text not null references public.parts (id) on update cascade,
  position smallint not null,
  visible boolean not null default true,
  coming_soon boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  constraint modules_position_unique unique (part_id, position) deferrable initially deferred
);

-- ---------------------------------------------------------------------------
--  Soal kuis
-- ---------------------------------------------------------------------------

create table public.quiz_questions (
  id text primary key check (id ~ '^[A-Z]-[A-Z0-9-]+$'),
  part_id text not null references public.parts (id) on update cascade,
  role public.quiz_role not null default 'bank',
  slot smallint,
  process public.quiz_process not null,
  module_key text not null references public.modules (key) on update cascade,
  -- Satu-satunya kunci jawaban, berlaku untuk kedua bahasa (0 = A).
  answer smallint not null check (answer between 0 and 3),
  concept_id text not null default '',
  concept_en text not null default '',
  stem_id text not null default '',
  stem_en text not null default '',
  core_id text not null default '',
  core_en text not null default '',
  takeaway_id text not null default '',
  takeaway_en text not null default '',
  act_id text not null default '',
  act_en text not null default '',
  -- Jejak acuan (acuan-kuis §8 "Lacak"); tidak tampil di situs.
  source_note text not null default '',
  status public.quiz_status not null default 'draf',
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,

  -- Bank tanpa slot; soal utama hanya slot 1 atau 2 (Bab III: 2 per bagian).
  constraint quiz_slot_by_role check (
    (role = 'bank' and slot is null)
    or (role = 'utama' and slot in (1, 2))
    or (role = 'cek' and slot >= 1)
  ),
  -- Satu slot per (bagian, peran). Slot NULL (bank) tidak saling bentrok.
  constraint quiz_slot_unique unique (part_id, role, slot) deferrable initially deferred,
  -- Soal terbit wajib lengkap di kedua bahasa.
  constraint quiz_published_complete check (
    status <> 'terbit' or (
      btrim(concept_id) <> '' and btrim(concept_en) <> ''
      and btrim(stem_id) <> '' and btrim(stem_en) <> ''
      and btrim(core_id) <> '' and btrim(core_en) <> ''
      and btrim(takeaway_id) <> '' and btrim(takeaway_en) <> ''
      and btrim(act_id) <> '' and btrim(act_en) <> ''
    )
  )
);

create index quiz_questions_part_role on public.quiz_questions (part_id, role, status);
create index quiz_questions_module on public.quiz_questions (module_key);

create table public.quiz_options (
  question_id text not null references public.quiz_questions (id) on delete cascade on update cascade,
  -- 0–3 = A–D: paling banyak empat pilihan.
  position smallint not null check (position between 0 and 3),
  text_id text not null default '',
  text_en text not null default '',
  -- Pembahasan pengecoh. Kosong pada kunci.
  note_id text,
  note_en text,
  primary key (question_id, position)
);

-- ---------------------------------------------------------------------------
--  Jejak perubahan: siapa terakhir mengubah dan kapan
-- ---------------------------------------------------------------------------

create function public.set_audit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  -- NULL bila diubah lewat kunci rahasia (skrip seed), bukan lewat panel.
  new.updated_by := (select auth.uid());
  return new;
end;
$$;

create trigger parts_audit before insert or update on public.parts
  for each row execute function public.set_audit();
create trigger modules_audit before insert or update on public.modules
  for each row execute function public.set_audit();
create trigger quiz_questions_audit before insert or update on public.quiz_questions
  for each row execute function public.set_audit();

-- Mengubah pilihan ikut memperbarui jejak soal induknya.
create function public.touch_question()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.quiz_questions set updated_at = now()
  where id = coalesce(new.question_id, old.question_id);
  return null;
end;
$$;

create trigger quiz_options_touch after insert or update or delete on public.quiz_options
  for each row execute function public.touch_question();

-- ---------------------------------------------------------------------------
--  Soal terbit: tepat empat pilihan, lengkap di kedua bahasa, catatan benar
--  Diperiksa di akhir transaksi, supaya soal dan pilihannya bisa disimpan
--  bersama-sama.
-- ---------------------------------------------------------------------------

create function public.check_published_question()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  qid text;
  q record;
  n int;
  bad int;
begin
  if tg_table_name = 'quiz_options' then
    qid := coalesce(new.question_id, old.question_id);
  else
    qid := coalesce(new.id, old.id);
  end if;

  select id, answer, status into q from public.quiz_questions where id = qid;
  if not found or q.status <> 'terbit' then
    return null;
  end if;

  select count(*) into n from public.quiz_options where question_id = qid;
  if n <> 4 then
    raise exception 'Soal % terbit harus punya tepat 4 pilihan (sekarang %)', qid, n;
  end if;

  select count(*) into bad from public.quiz_options o
  where o.question_id = qid and (
    btrim(o.text_id) = '' or btrim(o.text_en) = ''
    -- Kunci tanpa catatan pengecoh; pengecoh wajib punya catatan di kedua bahasa.
    or (o.position = q.answer and (coalesce(btrim(o.note_id), '') <> '' or coalesce(btrim(o.note_en), '') <> ''))
    or (o.position <> q.answer and (coalesce(btrim(o.note_id), '') = '' or coalesce(btrim(o.note_en), '') = ''))
  );
  if bad > 0 then
    raise exception 'Soal % terbit: teks pilihan kosong, atau catatan kunci/pengecoh tidak sesuai', qid;
  end if;
  return null;
end;
$$;

create constraint trigger quiz_questions_published
  after insert or update on public.quiz_questions
  deferrable initially deferred
  for each row execute function public.check_published_question();

create constraint trigger quiz_options_published
  after insert or update or delete on public.quiz_options
  deferrable initially deferred
  for each row execute function public.check_published_question();

-- ---------------------------------------------------------------------------
--  Hak akses dan RLS
--  Pengunjung (anon) hanya membaca yang terbit; hanya admin yang mengubah.
-- ---------------------------------------------------------------------------

alter table public.admins enable row level security;
alter table public.parts enable row level security;
alter table public.modules enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_options enable row level security;

revoke all on public.admins, public.parts, public.modules, public.quiz_questions, public.quiz_options from anon, authenticated;
grant select on public.parts, public.modules, public.quiz_questions, public.quiz_options to anon, authenticated;
grant insert, update, delete on public.parts, public.modules, public.quiz_questions, public.quiz_options to authenticated;
grant select on public.admins to authenticated;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- admins: akun hanya melihat barisnya sendiri; tidak ada tulis lewat API.
create policy "admin melihat dirinya" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

-- parts dan modules: semua boleh membaca, hanya admin yang mengubah.
create policy "semua membaca bagian" on public.parts
  for select to anon, authenticated using (true);
create policy "admin menambah bagian" on public.parts
  for insert to authenticated with check ((select public.is_admin()));
create policy "admin mengubah bagian" on public.parts
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin menghapus bagian" on public.parts
  for delete to authenticated using ((select public.is_admin()));

create policy "semua membaca modul" on public.modules
  for select to anon, authenticated using (true);
create policy "admin menambah modul" on public.modules
  for insert to authenticated with check ((select public.is_admin()));
create policy "admin mengubah modul" on public.modules
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin menghapus modul" on public.modules
  for delete to authenticated using ((select public.is_admin()));

-- quiz_questions: pengunjung hanya soal terbit; admin semua. Hapus hanya draf.
create policy "membaca soal terbit, admin semua" on public.quiz_questions
  for select to anon, authenticated using (status = 'terbit' or (select public.is_admin()));
create policy "admin menambah soal" on public.quiz_questions
  for insert to authenticated with check ((select public.is_admin()));
create policy "admin mengubah soal" on public.quiz_questions
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin menghapus soal draf" on public.quiz_questions
  for delete to authenticated using ((select public.is_admin()) and status = 'draf');

-- quiz_options: mengikuti soal induknya.
create policy "membaca pilihan soal terbit, admin semua" on public.quiz_options
  for select to anon, authenticated using (
    (select public.is_admin())
    or exists (select 1 from public.quiz_questions q where q.id = question_id and q.status = 'terbit')
  );
create policy "admin menambah pilihan" on public.quiz_options
  for insert to authenticated with check ((select public.is_admin()));
create policy "admin mengubah pilihan" on public.quiz_options
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin menghapus pilihan" on public.quiz_options
  for delete to authenticated using ((select public.is_admin()));
