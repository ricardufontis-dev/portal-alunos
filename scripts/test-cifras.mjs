import assert from "node:assert/strict";
import {
  analisarTextoCifra,
  conteudoParaTexto,
  transporAcorde,
  transporConteudo,
} from "../src/lib/cifras.ts";

const texto = `MARAVILHOSA GRACA Tom -A Bpm 142
parte A
| A | G#m | E | D |
Parte B
refrao
| A | E | D | F#m|`;

const cifra = analisarTextoCifra(texto);
assert.equal(cifra.titulo, "MARAVILHOSA GRACA");
assert.equal(cifra.tomOriginal, "A");
assert.equal(cifra.bpm, 142);
assert.equal(cifra.conteudo.secoes.length, 2);
assert.deepEqual(cifra.conteudo.secoes[0].linhas[0].compassos, [["A"], ["G#m"], ["E"], ["D"]]);

const emG = transporConteudo(cifra.conteudo, -2);
assert.deepEqual(emG.secoes[0].linhas[0].compassos, [["G"], ["F#m"], ["D"], ["C"]]);
assert.deepEqual(emG.secoes[1].linhas[0].compassos, [["G"], ["D"], ["C"], ["Em"]]);

assert.equal(transporAcorde("A/C#", -2), "G/B");
assert.equal(transporAcorde("Bm7", 2), "C#m7");
assert.equal(transporAcorde("E7(9)", 1, true), "F7(9)");
assert.equal(transporAcorde("Bb7M", 2, true), "C7M");

const comLetra = analisarTextoCifra(`CANCAO TESTE
Cantor Exemplo
Tom: G
Verso
G              D
Letra que fica intacta
Refrão
| G | C | D |`);
assert.equal(comLetra.cantor, "Cantor Exemplo");
assert.equal(comLetra.bpm, null);
const linhaLetra = comLetra.conteudo.secoes[0].linhas[0];
assert.equal(linhaLetra.tipo, "letra");
assert.equal(linhaLetra.letra, "Letra que fica intacta");
const letraTransposta = transporConteudo(comLetra.conteudo, 2).secoes[0].linhas[0];
assert.equal(letraTransposta.letra, "Letra que fica intacta");
assert.deepEqual(letraTransposta.acordes.map((a) => a.acorde), ["A", "E"]);
assert.match(conteudoParaTexto(comLetra.conteudo), /\| G \| C \| D \|/);

const barrasComLetra = analisarTextoCifra(`TESTE SEM BPM
Tom C
Parte A
| C | G | Am | F |
Linha de letra de teste para validar`);
assert.equal(barrasComLetra.bpm, null);
const corpoReanalisado = analisarTextoCifra(
  conteudoParaTexto(barrasComLetra.conteudo),
  { somenteCorpo: true }
);
assert.equal(corpoReanalisado.conteudo.secoes[0].linhas[1].tipo, "letra");
assert.equal(
  corpoReanalisado.conteudo.secoes[0].linhas[1].letra,
  "Linha de letra de teste para validar"
);

console.log("test-cifras: OK");

// --- 11.08 item 6: seletor de tom (B -> menos = Bb, nunca C) ---
import { TONS_DISPONIVEIS, semitonsEntreTons, transporTom } from "../src/lib/cifras.ts";
assert.equal(transporTom("B", -1), "Bb", "B menos meio tom deve ser Bb");
assert.equal(transporTom("B", 1), "C");
assert.equal(transporTom("C", -1), "B");
for (const tom of TONS_DISPONIVEIS) {
  for (const passo of [-1, 1]) {
    const destino = transporTom(tom, passo);
    assert.ok(TONS_DISPONIVEIS.includes(destino), `${tom} ${passo} -> ${destino} fora do seletor`);
    assert.equal(semitonsEntreTons(tom, destino), passo, `${tom} -> ${destino}`);
  }
}
// ciclo completo subindo e descendo volta ao tom inicial
let tomAtual = "B";
for (let i = 0; i < 12; i++) tomAtual = transporTom(tomAtual, 1);
assert.equal(tomAtual, "B");
for (let i = 0; i < 12; i++) tomAtual = transporTom(tomAtual, -1);
assert.equal(tomAtual, "B");
assert.equal(transporTom("Bm", -1), "Bbm");

// --- 11.08 item 7: graus/Nashville ---
import { ehGrau, grauParaAcorde, converterGrausConteudo } from "../src/lib/cifras.ts";
const graus = analisarTextoCifra(`ME AMA
Tom: B
| 1 | 4 | 5 | 4* |`);
assert.deepEqual(graus.avisos, []);
assert.deepEqual(graus.conteudo.secoes[0].linhas[0].compassos, [["1"], ["4"], ["5"], ["4*"]]);
assert.equal(ehGrau("6m"), true);
assert.equal(ehGrau("2m7"), true);
assert.equal(ehGrau("7dim"), true);
assert.equal(ehGrau("b7"), true);
assert.equal(ehGrau("8"), false);
assert.equal(grauParaAcorde("1", "B"), "B");
assert.equal(grauParaAcorde("4", "B"), "E");
assert.equal(grauParaAcorde("5", "B"), "F#");
assert.equal(grauParaAcorde("6m", "C"), "Am");
assert.equal(grauParaAcorde("2m7", "C"), "Dm7");
assert.equal(grauParaAcorde("7dim", "C"), "Bdim");
assert.equal(grauParaAcorde("4*", "C"), "F*");
assert.equal(grauParaAcorde("1", "Bb"), "Bb");
const grausEmBb = converterGrausConteudo(graus.conteudo, "Bb");
assert.deepEqual(grausEmBb.secoes[0].linhas[0].compassos, [["1 (Bb)"], ["4 (Eb)"], ["5 (F)"], ["4* (Eb*)"]]);
console.log("test-cifras 11.08 itens 6/7: OK");
