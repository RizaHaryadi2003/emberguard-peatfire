-- Simpan seluruh susunan bagian dan modul dalam SATU transaksi, dipanggil
-- panel admin (/admin/modul). Posisi unik bersifat DEFERRABLE, jadi dua modul
-- bisa bertukar tempat tanpa bentrok di tengah jalan.
--
-- Modul di kode yang belum punya baris ditambahkan (upsert). Baris yang tidak
-- disebut dibiarkan apa adanya; situs mengabaikan kunci yang tidak dikenal kode.
create function public.save_layout(parts jsonb, modules jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang boleh mengubah susunan modul' using errcode = '42501';
  end if;
  if jsonb_typeof(parts) <> 'array' or jsonb_typeof(modules) <> 'array' then
    raise exception 'Susunan tidak sah' using errcode = '22023';
  end if;

  insert into public.parts (id, position, visible)
  select x->>'id', (x->>'position')::smallint, (x->>'visible')::boolean
  from jsonb_array_elements(parts) as x
  on conflict (id) do update set position = excluded.position, visible = excluded.visible;

  insert into public.modules (key, part_id, position, visible, coming_soon)
  select x->>'key', x->>'part_id', (x->>'position')::smallint, (x->>'visible')::boolean, (x->>'coming_soon')::boolean
  from jsonb_array_elements(modules) as x
  on conflict (key) do update set
    part_id = excluded.part_id, position = excluded.position,
    visible = excluded.visible, coming_soon = excluded.coming_soon;
end;
$$;

revoke all on function public.save_layout(jsonb, jsonb) from public, anon;
grant execute on function public.save_layout(jsonb, jsonb) to authenticated;
