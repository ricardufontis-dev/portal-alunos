export const REGRA_PONTUACAO_ATUAL = "pontos_por_questao";

export interface TentativaPontuacao {
  nota_final: number | string;
  aprovado?: boolean;
  acertos?: number | null;
  total_questoes?: number | null;
  percentual?: number | string | null;
  regra_pontuacao?: string | null;
}

export type FaixaResultado = "motivacao" | "aprovado" | "perfeito";

export interface ResultadoAvaliacao {
  acertos: number;
  total: number;
  pontos: number;
  percentual: number;
  aprovado: boolean;
  faixa: FaixaResultado;
  titulo: string;
  mensagem: string;
}

export function pontosParaAprovar(total: number): number {
  if (!Number.isFinite(total) || total <= 0) return 0;
  return Math.ceil(total * 0.7);
}

export function calcularResultado(
  acertosEntrada: number,
  totalEntrada: number
): ResultadoAvaliacao {
  const total = Math.max(0, Math.trunc(Number(totalEntrada) || 0));
  const acertos = Math.min(
    total,
    Math.max(0, Math.trunc(Number(acertosEntrada) || 0))
  );
  const percentual = total > 0 ? (acertos / total) * 100 : 0;
  const aprovado = total > 0 && acertos * 100 >= total * 70;
  const faixa: FaixaResultado =
    total > 0 && acertos === total
      ? "perfeito"
      : aprovado
        ? "aprovado"
        : "motivacao";

  if (faixa === "perfeito") {
    return {
      acertos,
      total,
      pontos: acertos,
      percentual,
      aprovado,
      faixa,
      titulo: "Uau! Super parabéns!",
      mensagem: `Você acertou tudo: ${acertos} de ${total}!`,
    };
  }

  if (faixa === "aprovado") {
    return {
      acertos,
      total,
      pontos: acertos,
      percentual,
      aprovado,
      faixa,
      titulo: "Parabéns!",
      mensagem: `Você acertou ${acertos} de ${total} e foi aprovado. Continue assim!`,
    };
  }

  return {
    acertos,
    total,
    pontos: acertos,
    percentual,
    aprovado,
    faixa,
    titulo: "Poxa, foi por pouco!",
    mensagem: `Você acertou apenas ${acertos} de ${total}. Não desista, revise a aula e tente novamente. Você consegue!`,
  };
}

export function tentativaUsaPontosPorQuestao(
  tentativa: TentativaPontuacao | null | undefined
): boolean {
  return Boolean(
    tentativa &&
      tentativa.regra_pontuacao === REGRA_PONTUACAO_ATUAL &&
      Number(tentativa.total_questoes) > 0
  );
}

export function formatarPercentual(
  percentual: number | string | null | undefined
): string {
  const valor = Number(percentual ?? 0);
  if (!Number.isFinite(valor)) return "0%";
  const arredondado = Math.round(valor * 10) / 10;
  return `${Number.isInteger(arredondado) ? arredondado.toFixed(0) : arredondado.toFixed(1).replace(".", ",")}%`;
}

export function formatarResultadoTentativa(
  tentativa: TentativaPontuacao | null | undefined
): string {
  if (!tentativa) return "Sem nota";

  if (tentativaUsaPontosPorQuestao(tentativa)) {
    const total = Number(tentativa.total_questoes);
    const acertos = Number(tentativa.acertos ?? tentativa.nota_final ?? 0);
    const percentual =
      tentativa.percentual ?? (total > 0 ? (acertos / total) * 100 : 0);
    return `${acertos} de ${total} pontos • ${formatarPercentual(percentual)}`;
  }

  const notaAntiga = Number(tentativa.nota_final ?? 0);
  const notaFormatada = Number.isFinite(notaAntiga)
    ? notaAntiga.toFixed(1).replace(".", ",")
    : "0,0";
  return `${notaFormatada} / 20,0 (regra anterior)`;
}
