import assert from "node:assert/strict";
import {
  calcularResultado,
  formatarResultadoTentativa,
  pontosParaAprovar,
} from "../src/lib/pontuacao.ts";

for (let acertos = 0; acertos <= 6; acertos += 1) {
  const resultado = calcularResultado(acertos, 10);
  assert.equal(resultado.pontos, acertos);
  assert.equal(resultado.aprovado, false);
  assert.equal(resultado.faixa, "motivacao");
}

for (let acertos = 7; acertos <= 9; acertos += 1) {
  const resultado = calcularResultado(acertos, 10);
  assert.equal(resultado.pontos, acertos);
  assert.equal(resultado.aprovado, true);
  assert.equal(resultado.faixa, "aprovado");
}

const perfeito10 = calcularResultado(10, 10);
assert.equal(perfeito10.percentual, 100);
assert.equal(perfeito10.faixa, "perfeito");
assert.match(perfeito10.mensagem, /acertou tudo: 10 de 10/);

assert.equal(pontosParaAprovar(10), 7);
assert.equal(pontosParaAprovar(20), 14);
assert.equal(calcularResultado(13, 20).aprovado, false);
assert.equal(calcularResultado(14, 20).percentual, 70);
assert.equal(calcularResultado(14, 20).aprovado, true);
assert.equal(calcularResultado(18, 20).faixa, "aprovado");
assert.equal(calcularResultado(20, 20).faixa, "perfeito");

assert.equal(
  formatarResultadoTentativa({
    nota_final: 8,
    acertos: 8,
    total_questoes: 10,
    percentual: 80,
    regra_pontuacao: "pontos_por_questao",
  }),
  "8 de 10 pontos • 80%"
);
assert.equal(
  formatarResultadoTentativa({ nota_final: 13.3 }),
  "13,3 / 20,0 (regra anterior)"
);

console.log("test-pontuacao: OK");
