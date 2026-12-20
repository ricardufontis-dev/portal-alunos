export type LinhaCompassos = {
  tipo: "compassos";
  compassos: string[][];
  textoOriginal?: string;
};

export type LinhaLetra = {
  tipo: "letra";
  letra: string;
  acordes: { acorde: string; posicao: number }[];
};

export type LinhaTexto = {
  tipo: "texto";
  texto: string;
};

export type LinhaCifra = LinhaCompassos | LinhaLetra | LinhaTexto;

export interface SecaoCifra {
  nome: string;
  linhas: LinhaCifra[];
}

export interface ConteudoCifra {
  secoes: SecaoCifra[];
}

export interface Cifra {
  id: string;
  titulo: string;
  cantor: string | null;
  tom_original: string | null;
  bpm: number | null;
  conteudo: ConteudoCifra;
  texto_original: string | null;
  fonte: "texto" | "pdf" | "manual";
  ativo: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Setlist {
  id: string;
  nome: string;
  destino: "professor" | "aluno";
  aluno_id: string | null;
  ativo: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface SetlistCifra {
  setlist_id: string;
  cifra_id: string;
  ordem: number;
}

export function normalizarBusca(valor: string): string {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export interface CifraAnalisada {
  titulo: string;
  cantor: string;
  tomOriginal: string;
  bpm: number | null;
  conteudo: ConteudoCifra;
  avisos: string[];
}

const NOTAS_SUSTENIDO = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const NOTAS_BEMOL = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const BASE_NOTA: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export const TONS_DISPONIVEIS = [
  "C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B",
];

function indiceNota(nota: string): number | null {
  const m = nota.trim().match(/^([A-G])(#|b)?$/);
  if (!m) return null;
  let valor = BASE_NOTA[m[1]];
  if (m[2] === "#") valor += 1;
  if (m[2] === "b") valor -= 1;
  return ((valor % 12) + 12) % 12;
}

export function ehAcorde(tokenBruto: string): boolean {
  const token = tokenBruto.trim().replace(/^[([{]+|[)\]},.;:]+$/g, "");
  const m = token.match(/^([A-G])(#|b)?([^/]*)(?:\/([A-G])(#|b)?)?$/);
  if (!m) return false;
  const sufixo = m[3] || "";
  if (!sufixo) return true;
  return /^(m(?!aj)|maj|min|dim|aug|sus|add|\d|°|ø|\+|-)/.test(sufixo) &&
    /^[a-zA-Z0-9()#b+\-°ø]*$/.test(sufixo);
}

function transporNota(nota: string, semitons: number, preferirBemol: boolean): string {
  const indice = indiceNota(nota);
  if (indice === null) return nota;
  const novo = (((indice + semitons) % 12) + 12) % 12;
  return (preferirBemol ? NOTAS_BEMOL : NOTAS_SUSTENIDO)[novo];
}

export function transporAcorde(
  acorde: string,
  semitons: number,
  preferirBemol = false
): string {
  if (!semitons) return acorde;
  const m = acorde.trim().match(/^([A-G](?:#|b)?)([^/]*)(?:\/([A-G](?:#|b)?))?$/);
  if (!m || !ehAcorde(acorde)) return acorde;
  const raiz = transporNota(m[1], semitons, preferirBemol);
  const baixo = m[3] ? `/${transporNota(m[3], semitons, preferirBemol)}` : "";
  return `${raiz}${m[2] || ""}${baixo}`;
}

export function transporTom(
  tom: string | null | undefined,
  semitons: number,
  preferirBemol = false
): string {
  if (!tom) return "";
  const m = tom.trim().match(/^([A-G](?:#|b)?)(m)?$/);
  if (!m) return tom;
  return `${transporNota(m[1], semitons, preferirBemol)}${m[2] || ""}`;
}

export function semitonsEntreTons(origem: string, destino: string): number {
  const a = indiceNota(origem.replace(/m$/, ""));
  const b = indiceNota(destino.replace(/m$/, ""));
  if (a === null || b === null) return 0;
  let delta = b - a;
  if (delta > 6) delta -= 12;
  if (delta < -6) delta += 12;
  return delta;
}

export function tomPrefereBemol(tom: string | null | undefined): boolean {
  if (!tom) return false;
  return /b/.test(tom) || ["F", "Fm", "Dm", "Gm", "Cm"].includes(tom.trim());
}

export function transporConteudo(
  conteudo: ConteudoCifra,
  semitons: number,
  preferirBemol = false
): ConteudoCifra {
  if (!semitons) return conteudo;
  return {
    secoes: conteudo.secoes.map((secao) => ({
      ...secao,
      linhas: secao.linhas.map((linha) => {
        if (linha.tipo === "compassos") {
          return {
            tipo: "compassos" as const,
            compassos: linha.compassos.map((compasso) =>
              compasso.map((acorde) => transporAcorde(acorde, semitons, preferirBemol))
            ),
            textoOriginal: linha.textoOriginal
              ? linha.textoOriginal.replace(/\S+/g, (token) => {
                  const limpo = token.replace(/^[|:]+|[|:]+$/g, "");
                  return limpo && ehAcorde(limpo) ? token.replace(limpo, transporAcorde(limpo, semitons, preferirBemol)) : token;
                })
              : undefined,
          };
        }
        if (linha.tipo === "letra") {
          return {
            ...linha,
            acordes: linha.acordes.map((item) => ({
              ...item,
              acorde: transporAcorde(item.acorde, semitons, preferirBemol),
            })),
          };
        }
        return linha;
      }),
    })),
  };
}

const REGEX_SECAO =
  /^(parte\s*[a-z0-9]+|refr[aã]o|pr[eé][-\s]?refr[aã]o|verso\s*\d*|estrofe\s*\d*|ponte|intro(?:du[cç][aã]o)?|final|coro|solo|interl[uú]dio|break|tag|ministra[cç][aã]o|in[ií]cio|cifra)\s*:?\s*$/i;

function limparLinha(linha: string): string {
  return linha.replace(/\u00a0/g, " ").replace(/\s+$/g, "");
}

function extrairMetadados(linha: string, resultado: CifraAnalisada): string {
  let restante = linha;
  const bpm = restante.match(/\bbpm\s*[-:=]?\s*(\d{2,3})\b/i);
  if (bpm) {
    resultado.bpm = Number(bpm[1]);
    restante = restante.replace(bpm[0], " ");
  }
  const tom = restante.match(/\btom\s*[-:=]?\s*([A-G](?:#|b)?m?)\b/i);
  if (tom) {
    resultado.tomOriginal = tom[1];
    restante = restante.replace(tom[0], " ");
  }
  const cantor = restante.match(/\b(?:cantor|artista|int[eé]rprete)\s*[-:=]\s*(.+)$/i);
  if (cantor) {
    resultado.cantor = cantor[1].trim();
    restante = restante.replace(cantor[0], " ");
  }
  return restante.replace(/\s{2,}/g, " ").trim();
}

function tokensComPosicao(linha: string): { token: string; posicao: number }[] {
  const tokens: { token: string; posicao: number }[] = [];
  const regex = /\S+/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(linha))) tokens.push({ token: m[0], posicao: m.index });
  return tokens;
}

function linhaSoAcordes(linha: string): { token: string; posicao: number }[] | null {
  const tokens = tokensComPosicao(linha.trim());
  if (!tokens.length) return null;
  const acordes = tokens.filter((t) => ehAcorde(t.token));
  if (acordes.length !== tokens.length) return null;
  if (tokens.length === 1 && /^[A-G]$/.test(tokens[0].token)) return null;
  return tokens;
}

function analisarLinhaCompassos(
  linha: string,
  avisos: string[]
): LinhaCompassos | null {
  if (!linha.includes("|")) return null;
  const partes = linha.split("|").map((p) => p.trim());
  const compassos: string[][] = [];
  for (const parte of partes) {
    if (!parte) continue;
    const tokens = parte.split(/\s+/).filter(Boolean);
    const acordes: string[] = [];
    for (const token of tokens) {
      if (ehAcorde(token) || ["%", "%:", "…", "...", ":", ":|", "|:"].includes(token)) acordes.push(token);
      else avisos.push(`Trecho não reconhecido como acorde: "${token}"`);
    }
    if (acordes.length) compassos.push(acordes);
  }
  return compassos.length ? { tipo: "compassos", compassos, textoOriginal: linha.trim() } : null;
}

export function analisarTextoCifra(
  textoBruto: string,
  opcoes: { somenteCorpo?: boolean } = {}
): CifraAnalisada {
  const resultado: CifraAnalisada = {
    titulo: "",
    cantor: "",
    tomOriginal: "",
    bpm: null,
    conteudo: { secoes: [] },
    avisos: [],
  };
  const linhas = textoBruto.replace(/\r\n?/g, "\n").split("\n").map(limparLinha);
  let secaoAtual: SecaoCifra | null = null;
  const garantirSecao = () => {
    if (!secaoAtual) {
      secaoAtual = { nome: "Início", linhas: [] };
      resultado.conteudo.secoes.push(secaoAtual);
    }
    return secaoAtual;
  };

  for (let i = 0; i < linhas.length; i++) {
    const bruta = linhas[i];
    const aparada = bruta.trim();
    if (!aparada) continue;

    const semMetadados = extrairMetadados(aparada, resultado);
    if (!semMetadados) continue;

    if (!opcoes.somenteCorpo && !resultado.titulo && !REGEX_SECAO.test(semMetadados) && !semMetadados.includes("|") && !linhaSoAcordes(semMetadados)) {
      const partesTitulo = semMetadados.split(/\s+-\s+/);
      resultado.titulo = partesTitulo[0].trim();
      if (partesTitulo.length > 1 && !resultado.cantor) {
        resultado.cantor = partesTitulo.slice(1).join(" - ").trim();
      }
      continue;
    }

    if (
      !opcoes.somenteCorpo &&
      resultado.titulo &&
      !resultado.cantor &&
      !secaoAtual &&
      !REGEX_SECAO.test(semMetadados) &&
      !semMetadados.includes("|") &&
      !linhaSoAcordes(semMetadados) &&
      semMetadados.length <= 60 &&
      i < 4
    ) {
      resultado.cantor = semMetadados;
      continue;
    }

    if (REGEX_SECAO.test(semMetadados)) {
      secaoAtual = { nome: semMetadados.replace(/:$/, ""), linhas: [] };
      resultado.conteudo.secoes.push(secaoAtual);
      continue;
    }

    const rotuloComCifra = semMetadados.match(/^((?:verso|pr[eé][-\s]?refr[aã]o|refr[aã]o|ponte|intro(?:du[cç][aã]o)?|final|coro|solo|interl[uú]dio|tag)(?:\s*\d+)?\s*[–—-]\s*".*?")\s*(\|.*)$/i);
    if (rotuloComCifra) {
      secaoAtual = { nome: rotuloComCifra[1].trim(), linhas: [] };
      resultado.conteudo.secoes.push(secaoAtual);
      const linhaRotulo = analisarLinhaCompassos(rotuloComCifra[2], resultado.avisos);
      if (linhaRotulo) secaoAtual.linhas.push(linhaRotulo);
      continue;
    }
    const prefixoSecao = semMetadados.match(/^(refr[aã]o|pr[eé][-\s]?refr[aã]o|ponte|intro(?:du[cç][aã]o)?|verso\s*\d*|final|coro|solo|interl[uú]dio|tag)\s*:\s*(\|.*)$/i);
    if (prefixoSecao) {
      secaoAtual = { nome: prefixoSecao[1], linhas: [] };
      resultado.conteudo.secoes.push(secaoAtual);
      const linhaPrefixo = analisarLinhaCompassos(prefixoSecao[2], resultado.avisos);
      if (linhaPrefixo) secaoAtual.linhas.push(linhaPrefixo);
      continue;
    }
    const compassos = analisarLinhaCompassos(semMetadados, resultado.avisos);
    if (compassos) {
      garantirSecao().linhas.push(compassos);
      continue;
    }

    const acordes = linhaSoAcordes(bruta);
    if (acordes) {
      const proxima = linhas[i + 1]?.trim() || "";
      const proximaEhLetra =
        proxima &&
        !REGEX_SECAO.test(proxima) &&
        !proxima.includes("|") &&
        !linhaSoAcordes(proxima);
      if (proximaEhLetra) {
        garantirSecao().linhas.push({
          tipo: "letra",
          letra: linhas[i + 1].replace(/\s+$/g, ""),
          acordes: acordes.map((t) => ({ acorde: t.token, posicao: t.posicao })),
        });
        i++;
      } else {
        garantirSecao().linhas.push({
          tipo: "compassos",
          compassos: acordes.map((t) => [t.token]),
        });
      }
      continue;
    }

    garantirSecao().linhas.push({ tipo: "letra", letra: aparada, acordes: [] });
  }

  resultado.conteudo.secoes = resultado.conteudo.secoes.filter(
    (s) => s.linhas.length > 0
  );
  if (!resultado.titulo) resultado.titulo = "Cifra sem título";
  if (!resultado.conteudo.secoes.length) {
    resultado.avisos.push("Nenhuma seção ou compasso foi reconhecido. Confira o texto colado.");
  }
  return resultado;
}

export function conteudoParaTexto(conteudo: ConteudoCifra): string {
  return conteudo.secoes
    .map((secao) => {
      const linhas = secao.linhas.map((linha) => {
        if (linha.tipo === "compassos") {
          return linha.textoOriginal || `| ${linha.compassos.map((c) => c.join(" ")).join(" | ")} |`;
        }
        if (linha.tipo === "letra") {
          if (!linha.acordes.length) return linha.letra;
          let linhaAcordes = "";
          for (const item of [...linha.acordes].sort((a, b) => a.posicao - b.posicao)) {
            if (linhaAcordes.length < item.posicao) {
              linhaAcordes += " ".repeat(item.posicao - linhaAcordes.length);
            } else if (linhaAcordes.length > 0) {
              linhaAcordes += " ";
            }
            linhaAcordes += item.acorde;
          }
          return `${linhaAcordes}\n${linha.letra}`;
        }
        return linha.texto;
      });
      return /^(in[ií]cio|cifra)$/i.test(secao.nome.trim()) ? linhas.join("\n") : `${secao.nome}\n${linhas.join("\n")}`;
    })
    .join("\n\n");
}
