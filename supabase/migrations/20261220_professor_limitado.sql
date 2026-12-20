-- Versao 009: professor limitado (nao exclui). HML usa eh_admin(); producao usa is_admin().
create or replace function public.eh_equipe() returns boolean language sql security definer set search_path=public as $$
  select exists(select 1 from public.perfis where id=auth.uid() and role in ('admin','professor'));
$$;
-- cifras/setlists/liberacoes/questoes/provas: equipe le/cria/edita, so admin exclui
do $$
declare t text;
begin
  foreach t in array array['cifras','setlists','setlist_cifras','cifra_liberacoes','questoes','provas_alunos'] loop
    execute format('drop policy if exists %I on public.%I', t||'_admin_all', t);
    execute format('drop policy if exists %I on public.%I', t||'_equipe_select', t);
    execute format('create policy %I on public.%I for select using (public.eh_equipe())', t||'_equipe_select', t);
    execute format('drop policy if exists %I on public.%I', t||'_equipe_insert', t);
    execute format('create policy %I on public.%I for insert with check (public.eh_equipe())', t||'_equipe_insert', t);
    execute format('drop policy if exists %I on public.%I', t||'_equipe_update', t);
    execute format('create policy %I on public.%I for update using (public.eh_equipe()) with check (public.eh_equipe())', t||'_equipe_update', t);
    execute format('drop policy if exists %I on public.%I', t||'_admin_delete', t);
    execute format('create policy %I on public.%I for delete using (public.eh_admin())', t||'_admin_delete', t);
  end loop;
end $$;
drop policy if exists "Admin gerencia questoes" on public.questoes;
drop policy if exists questoes_admin on public.questoes;
drop policy if exists provas_admin_write on public.provas_alunos;
-- perfis: equipe ve/edita alunos; exclusao de aluno e por ativo=false no app, restrito na UI/RPC
drop policy if exists perfis_select on public.perfis;
create policy perfis_select on public.perfis for select using ((id=auth.uid()) or public.eh_equipe());
drop policy if exists perfis_update on public.perfis;
create policy perfis_update on public.perfis for update using ((id=auth.uid()) or public.eh_equipe());
drop policy if exists tentativas_select on public.tentativas;
create policy tentativas_select on public.tentativas for select using ((aluno_id=auth.uid()) or public.eh_equipe());
-- tentativas_delete_admin permanece: so admin exclui avaliacao/tentativas
