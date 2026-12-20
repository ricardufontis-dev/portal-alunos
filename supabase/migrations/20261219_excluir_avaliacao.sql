-- Versao 006 correcao: professor pode excluir avaliacao inteira (tentativas)
-- HML usa eh_admin(); producao usa is_admin(). Aplicar a variante do ambiente.
drop policy if exists tentativas_delete_admin on public.tentativas;
create policy tentativas_delete_admin on public.tentativas
  for delete to authenticated
  using (eh_admin());
