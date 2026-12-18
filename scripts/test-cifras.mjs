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
