-- Versao 4: cifras com transposicao de tom.
-- Aplicar primeiro no HML; producao somente apos aprovacao.
begin;

create table if not exists public.cifras (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  cantor text,
  tom_original text,
  bpm integer check (bpm is null or (bpm > 0 and bpm < 400)),
  conteudo jsonb not null default '{"secoes":[]}'::jsonb,
  texto_original text,
  fonte text not null default 'texto' check (fonte in ('texto', 'pdf', 'manual')),
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cifra_liberacoes (
  cifra_id uuid not null references public.cifras(id) on delete cascade,
  aluno_id uuid not null references public.perfis(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (cifra_id, aluno_id)
);

create index if not exists cifras_ativo_idx on public.cifras (ativo, created_at desc);
create index if not exists cifra_liberacoes_aluno_idx on public.cifra_liberacoes (aluno_id);

alter table public.cifras enable row level security;
alter table public.cifra_liberacoes enable row level security;

drop policy if exists cifras_admin_all on public.cifras;
create policy cifras_admin_all on public.cifras
  for all to authenticated
  using (public.eh_admin())
  with check (public.eh_admin());

drop policy if exists cifras_aluno_select on public.cifras;
create policy cifras_aluno_select on public.cifras
  for select to authenticated
  using (
    ativo = true
    and exists (
      select 1 from public.cifra_liberacoes l
      where l.cifra_id = cifras.id and l.aluno_id = auth.uid()
    )
  );

drop policy if exists cifra_liberacoes_admin_all on public.cifra_liberacoes;
create policy cifra_liberacoes_admin_all on public.cifra_liberacoes
  for all to authenticated
  using (public.eh_admin())
  with check (public.eh_admin());

drop policy if exists cifra_liberacoes_aluno_select on public.cifra_liberacoes;
create policy cifra_liberacoes_aluno_select on public.cifra_liberacoes
  for select to authenticated
  using (aluno_id = auth.uid());

grant select, insert, update, delete on public.cifras to authenticated;
grant select, insert, update, delete on public.cifra_liberacoes to authenticated;

commit;
notify pgrst, 'reload schema';
