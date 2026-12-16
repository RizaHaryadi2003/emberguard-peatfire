-- Simpan satu soal beserta keempat pilihannya dalam SATU transaksi, dipanggil
-- panel admin (app/admin/(panel)/soal/actions.ts).
--
-- Mengapa fungsi: lewat REST, soal dan pilihan adalah dua permintaan (dua
-- transaksi). Bila yang kedua gagal, soal tersimpan setengah. Di sini semua
-- batasan tertunda (empat pilihan, slot unik) diperiksa sekali di akhir.
--
-- replace_slot: soal lain yang menempati (bagian, peran, slot) yang sama
-- dipindah ke bank dalam transaksi yang sama. Dipakai untuk menukar soal
-- kuis utama tanpa jumlahnya sempat kurang dari 10.
--
-- security invoker: berjalan sebagai pemanggil, jadi RLS tetap berlaku;
-- is_admin() diperiksa lagi supaya pesannya jelas.
create function public.save_question(q jsonb, opts jsonb, is_new boolean, replace_slot boolean default false)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  qid text := q->>'id';
  q_part text := q->>'part_id';
  q_role public.quiz_role := (q->>'role')::public.quiz_role;
  q_slot smallint := (q->>'slot')::smallint;
  displaced text;
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang boleh menyimpan soal' using errcode = '42501';
  end if;
  if jsonb_typeof(opts) <> 'array' or jsonb_array_length(opts) <> 4 then
    raise exception 'Soal harus punya tepat 4 pilihan' using errcode = '22023';
  end if;

  if replace_slot and q_role <> 'bank' then
    update public.quiz_questions set role = 'bank', slot = null
    where part_id = q_part and role = q_role and slot = q_slot and id <> qid
    returning id into displaced;
  end if;

  if is_new then
    insert into public.quiz_questions (
      id, part_id, role, slot, process, module_key, answer,
      concept_id, concept_en, stem_id, stem_en, core_id, core_en,
      takeaway_id, takeaway_en, act_id, act_en, source_note, status
    ) values (
      qid, q_part, q_role, q_slot, (q->>'process')::public.quiz_process, q->>'module_key', (q->>'answer')::smallint,
      q->>'concept_id', q->>'concept_en', q->>'stem_id', q->>'stem_en', q->>'core_id', q->>'core_en',
      q->>'takeaway_id', q->>'takeaway_en', q->>'act_id', q->>'act_en', coalesce(q->>'source_note', ''),
      (q->>'status')::public.quiz_status
    );
  else
    update public.quiz_questions set
      part_id = q_part, role = q_role, slot = q_slot,
      process = (q->>'process')::public.quiz_process, module_key = q->>'module_key', answer = (q->>'answer')::smallint,
      concept_id = q->>'concept_id', concept_en = q->>'concept_en', stem_id = q->>'stem_id', stem_en = q->>'stem_en',
      core_id = q->>'core_id', core_en = q->>'core_en', takeaway_id = q->>'takeaway_id', takeaway_en = q->>'takeaway_en',
      act_id = q->>'act_id', act_en = q->>'act_en', source_note = coalesce(q->>'source_note', ''),
      status = (q->>'status')::public.quiz_status
    where id = qid;
    if not found then
      raise exception 'Soal % tidak ada', qid using errcode = 'P0002';
    end if;
  end if;

  delete from public.quiz_options where question_id = qid;
  insert into public.quiz_options (question_id, position, text_id, text_en, note_id, note_en)
  select qid, (o->>'position')::smallint, coalesce(o->>'text_id', ''), coalesce(o->>'text_en', ''),
         nullif(btrim(o->>'note_id'), ''), nullif(btrim(o->>'note_en'), '')
  from jsonb_array_elements(opts) as o;

  return displaced;
end;
$$;

revoke all on function public.save_question(jsonb, jsonb, boolean, boolean) from public, anon;
grant execute on function public.save_question(jsonb, jsonb, boolean, boolean) to authenticated;
