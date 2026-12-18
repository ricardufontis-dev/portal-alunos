-- Pontuacao nova: 1 ponto por questao, aprovacao a partir de 70%.
-- Tentativas antigas permanecem sem os campos novos e continuam na regra 0-20.
-- Aplicar primeiro no HML; producao somente apos aprovacao.
begin;

alter table public.tentativas
  add column if not exists acertos integer,
  add column if not exists total_questoes integer,
  add column if not exists percentual numeric(5,2),
  add column if not exists regra_pontuacao text;

alter table public.tentativas
  drop constraint if exists tentativas_pontuacao_por_questao_check;

alter table public.tentativas
  add constraint tentativas_pontuacao_por_questao_check check (
    regra_pontuacao is null
    or (
      regra_pontuacao = 'pontos_por_questao'
      and acertos is not null
      and total_questoes is not null
      and percentual is not null
      and total_questoes > 0
      and acertos >= 0
      and acertos <= total_questoes
      and percentual >= 0
      and percentual <= 100
    )
  );

create or replace function public.submeter_teste(p_respostas jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_liberado boolean;
  v_questoes_ids bigint[];
  v_avaliacao_atual int;
  v_titulo_avaliacao text;
  v_qtd_tentativas int;
  v_ja_aprovado boolean;
  v_total_questoes int := 0;
  v_acertos int := 0;
  v_percentual numeric := 0;
  v_aprovado boolean := false;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select teste_liberado into v_liberado
  from public.perfis where id = v_uid;

  if coalesce(v_liberado, false) = false then
    raise exception 'Nenhuma avaliação liberada no momento.';
  end if;

  select questoes_ids, avaliacao_atual, titulo_avaliacao
  into v_questoes_ids, v_avaliacao_atual, v_titulo_avaliacao
  from public.provas_alunos where aluno_id = v_uid;

  if v_questoes_ids is null or array_length(v_questoes_ids, 1) is null then
    raise exception 'Nenhuma questão foi selecionada para esta avaliação.';
  end if;

  select count(*), coalesce(bool_or(aprovado), false)
  into v_qtd_tentativas, v_ja_aprovado
  from public.tentativas
  where aluno_id = v_uid and avaliacao_numero = v_avaliacao_atual;

  if v_ja_aprovado then
    raise exception 'Você já foi aprovado nesta avaliação.';
  end if;

  if v_qtd_tentativas >= 4 then
    raise exception 'Você já atingiu o limite máximo de 4 tentativas nesta avaliação.';
  end if;

  select
    count(*)::int,
    coalesce(sum(case
      when upper(trim(coalesce(p_respostas ->> id::text, ''))) = upper(trim(correta))
      then 1 else 0 end), 0)::int
  into v_total_questoes, v_acertos
  from public.questoes
  where id = any(v_questoes_ids);

  if v_total_questoes <= 0 then
    raise exception 'Nenhuma questão foi selecionada para esta avaliação.';
  end if;

  v_percentual := round((v_acertos::numeric / v_total_questoes::numeric) * 100, 2);
  v_aprovado := (v_acertos * 100 >= v_total_questoes * 70);

  insert into public.tentativas (
    aluno_id,
    avaliacao_numero,
    titulo_avaliacao,
    numero_tentativa,
    respostas,
    nota_final,
    aprovado,
    acertos,
    total_questoes,
    percentual,
    regra_pontuacao
  )
  values (
    v_uid,
    v_avaliacao_atual,
    v_titulo_avaliacao,
    v_qtd_tentativas + 1,
    p_respostas,
    v_acertos,
    v_aprovado,
    v_acertos,
    v_total_questoes,
    v_percentual,
    'pontos_por_questao'
  );

  return jsonb_build_object(
    'avaliacao_numero', v_avaliacao_atual,
    'titulo_avaliacao', v_titulo_avaliacao,
    'numero_tentativa', v_qtd_tentativas + 1,
    'nota_final', v_acertos,
    'acertos', v_acertos,
    'total_questoes', v_total_questoes,
    'percentual', v_percentual,
    'regra_pontuacao', 'pontos_por_questao',
    'aprovado', v_aprovado,
    'tentativas_restantes', greatest(0, 4 - (v_qtd_tentativas + 1))
  );
end;
$function$;

commit;
notify pgrst, 'reload schema';
