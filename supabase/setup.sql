create table if not exists public.paintings (
  id uuid primary key default gen_random_uuid(),
  title text,
  description text,
  image text not null,
  likes integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.paintings alter column title drop not null;
alter table public.paintings alter column description drop not null;

alter table public.paintings enable row level security;

grant select on table public.paintings to anon, authenticated;
grant insert, update, delete on table public.paintings to authenticated;
grant update on table public.paintings to anon;

drop policy if exists "Public paintings are viewable" on public.paintings;
create policy "Public paintings are viewable"
  on public.paintings for select
  using (true);

drop policy if exists "Authenticated artists can add paintings" on public.paintings;
create policy "Authenticated artists can add paintings"
  on public.paintings for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated artists can update paintings" on public.paintings;
create policy "Authenticated artists can update paintings"
  on public.paintings for update
  to authenticated
  using (true);

drop policy if exists "Authenticated artists can delete paintings" on public.paintings;
create policy "Authenticated artists can delete paintings"
  on public.paintings for delete
  to authenticated
  using (true);

drop policy if exists "Public visitors can like paintings" on public.paintings;
create policy "Public visitors can like paintings"
  on public.paintings for update
  to anon
  using (true)
  with check (true);

insert into storage.buckets (id, name, public)
values ('paintings', 'paintings', true)
on conflict (id) do nothing;

drop policy if exists "Public paintings are readable" on storage.objects;
create policy "Public paintings are readable"
  on storage.objects for select
  using (bucket_id = 'paintings');

drop policy if exists "Authenticated artists can upload paintings" on storage.objects;
create policy "Authenticated artists can upload paintings"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'paintings');

drop policy if exists "Authenticated artists can delete painting files" on storage.objects;
create policy "Authenticated artists can delete painting files"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'paintings');
