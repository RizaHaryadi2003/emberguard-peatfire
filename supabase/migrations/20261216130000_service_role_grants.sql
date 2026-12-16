-- Hak tabel untuk service_role (kunci rahasia), dipakai skrip seed di laptop
-- (scripts/konten.mts). Proyek Supabase baru tidak lagi memberi hak tabel
-- ke peran API secara otomatis, jadi hak ini ditulis sendiri, seperti hak
-- anon dan authenticated di migrasi panel_admin. service_role melewati RLS.
grant select, insert, update, delete on public.parts, public.modules, public.quiz_questions, public.quiz_options to service_role;
grant select, insert, delete on public.admins to service_role;
