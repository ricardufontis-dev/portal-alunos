-- Versao 11.08 itens 1 e 2: progresso do aluno + marcador do professor.
-- Aplicar ANTES ou logo apos o deploy da 11.08; sem ela o app degrada
-- (progresso vazio, sem quebrar). Nao aplicar sem aprovacao do Ricardo.
begin;

create or replace function public.eh_equipe() returns boolean
language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.perfis
    where id = auth.uid() and role in ('admin', 'professor')
  );
$$;

create table if not exists public.progresso_aulas (
  aluno_id uuid not null references public.perfis(id) on delete cascade,
  aula_id text not null,
  origem text not null default 'aluno' check (origem in ('aluno', 'professor')),
  concluida boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (aluno_id, aula_id, origem)
);

create index if not exists progresso_aulas_aluno_idx
  on public.progresso_aulas (aluno_id, origem);

alter table public.progresso_aulas enable row level security;

-- Aluno: le e marca/desmarca somente o proprio progresso (origem aluno).
drop policy if exists progresso_aluno_select on public.progresso_aulas;
create policy progresso_aluno_select on public.progresso_aulas
  for select to authenticated
  using (aluno_id = auth.uid() or public.eh_equipe());

drop policy if exists progresso_aluno_insert on public.progresso_aulas;
create policy progresso_aluno_insert on public.progresso_aulas
  for insert to authenticated
  with check (
    (aluno_id = auth.uid() and origem = 'aluno')
    or (public.eh_equipe() and origem = 'professor')
  );

drop policy if exists progresso_aluno_update on public.progresso_aulas;
create policy progresso_aluno_update on public.progresso_aulas
  for update to authenticated
  using (
    (aluno_id = auth.uid() and origem = 'aluno')
    or (public.eh_equipe() and origem = 'professor')
  )
  with check (
    (aluno_id = auth.uid() and origem = 'aluno')
    or (public.eh_equipe() and origem = 'professor')
  );

drop policy if exists progresso_aluno_delete on public.progresso_aulas;
create policy progresso_aluno_delete on public.progresso_aulas
  for delete to authenticated
  using (
    (aluno_id = auth.uid() and origem = 'aluno')
    or (public.eh_equipe() and origem = 'professor')
  );

grant select, insert, update, delete on public.progresso_aulas to authenticated;

commit;
