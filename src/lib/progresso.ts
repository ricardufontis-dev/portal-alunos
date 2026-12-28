// Progresso do aluno (11.08 itens 1 e 2).
// Tabela public.progresso_aulas: uma linha por aula marcada.
// origem "aluno" = check do próprio aluno; origem "professor" = marcador
// "expliquei até aqui" do professor (uma linha por aluno).
// Sem a migration aplicada, as consultas falham e a UI degrada para
// progresso vazio sem quebrar (ver page.tsx/admin).

export interface LinhaProgresso {
  aluno_id: string;
  aula_id: string;
  origem: "aluno" | "professor";
  concluida: boolean;
  updated_at?: string;
}

export type StatusModulo = "pendente" | "em progresso" | "concluída";

export function statusDoModulo(
  idsDoModulo: string[],
  concluidas: ReadonlySet<string> | string[]
): StatusModulo {
  const conjunto = concluidas instanceof Set ? concluidas : new Set(concluidas);
  const feitas = idsDoModulo.filter((id) => conjunto.has(id)).length;
  if (feitas === 0) return "pendente";
  if (feitas >= idsDoModulo.length) return "concluída";
  return "em progresso";
}

// Última aula concluída na ordem do curso (idsOrdenados), ou null.
export function ultimaAulaConcluida(
  idsOrdenados: string[],
  concluidas: ReadonlySet<string> | string[]
): string | null {
  const conjunto = concluidas instanceof Set ? concluidas : new Set(concluidas);
  let ultima: string | null = null;
  for (const id of idsOrdenados) {
    if (conjunto.has(id)) ultima = id;
  }
  return ultima;
}

export function concluidasDoAluno(
  linhas: LinhaProgresso[],
  alunoId: string
): Set<string> {
  return new Set(
    linhas
      .filter((l) => l.aluno_id === alunoId && l.origem === "aluno" && l.concluida)
      .map((l) => l.aula_id)
  );
}

export function marcadorProfessor(
  linhas: LinhaProgresso[],
  alunoId: string
): string | null {
  const linha = linhas.find(
    (l) => l.aluno_id === alunoId && l.origem === "professor" && l.concluida
  );
  return linha ? linha.aula_id : null;
}
