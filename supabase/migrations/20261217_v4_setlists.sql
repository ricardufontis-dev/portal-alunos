-- Versao 4: Repertorio com setlists para professor e aluno.
-- Aplicar primeiro no HML; producao somente apos aprovacao.
begin;

create table if not exists public.setlists (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  destino text not null default 'professor'
    check (destino in ('professor', 'aluno')),
  aluno_id uuid references public.perfis(id) on delete cascade,
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint setlists_destino_aluno_check check (
    (destino = 'professor' and aluno_id is null)
    or (destino = 'aluno' and aluno_id is not null)
  )
);

create table if not exists public.setlist_cifras (
  setlist_id uuid not null references public.setlists(id) on delete cascade,
  cifra_id uuid not null references public.cifras(id) on delete cascade,
  ordem integer not null check (ordem > 0),
  created_at timestamptz not null default now(),
  primary key (setlist_id, cifra_id),
  unique (setlist_id, ordem)
);

create index if not exists setlists_aluno_idx
  on public.setlists (aluno_id, ativo, updated_at desc);
create index if not exists setlists_destino_idx
  on public.setlists (destino, ativo, updated_at desc);
create index if not exists setlist_cifras_cifra_idx
  on public.setlist_cifras (cifra_id);
create index if not exists setlist_cifras_ordem_idx
  on public.setlist_cifras (setlist_id, ordem);

alter table public.setlists enable row level security;
alter table public.setlist_cifras enable row level security;

drop policy if exists setlists_admin_all on public.setlists;
create policy setlists_admin_all on public.setlists
  for all to authenticated
  using (public.eh_admin())
  with check (public.eh_admin());

drop policy if exists setlists_aluno_select on public.setlists;
create policy setlists_aluno_select on public.setlists
  for select to authenticated
  using (
    ativo = true
    and destino = 'aluno'
    and aluno_id = auth.uid()
  );

drop policy if exists setlist_cifras_admin_all on public.setlist_cifras;
create policy setlist_cifras_admin_all on public.setlist_cifras
  for all to authenticated
  using (public.eh_admin())
  with check (public.eh_admin());

drop policy if exists setlist_cifras_aluno_select on public.setlist_cifras;
create policy setlist_cifras_aluno_select on public.setlist_cifras
  for select to authenticated
  using (
    exists (
      select 1
      from public.setlists s
      where s.id = setlist_cifras.setlist_id
        and s.ativo = true
        and s.destino = 'aluno'
        and s.aluno_id = auth.uid()
    )
  );

-- Aluno le cifra liberada individualmente ou incluida em setlist destinada a ele.
drop policy if exists cifras_aluno_select on public.cifras;
create policy cifras_aluno_select on public.cifras
  for select to authenticated
  using (
    ativo = true
    and (
      exists (
        select 1 from public.cifra_liberacoes l
        where l.cifra_id = cifras.id and l.aluno_id = auth.uid()
      )
      or exists (
        select 1
        from public.setlist_cifras sc
        join public.setlists s on s.id = sc.setlist_id
        where sc.cifra_id = cifras.id
          and s.ativo = true
          and s.destino = 'aluno'
          and s.aluno_id = auth.uid()
      )
    )
  );

grant select, insert, update, delete on public.setlists to authenticated;
grant select, insert, update, delete on public.setlist_cifras to authenticated;

commit;
notify pgrst, 'reload schema';
