import assert from "node:assert/strict";
import {
  concluidasDoAluno,
  marcadorProfessor,
  statusDoModulo,
  ultimaAulaConcluida,
} from "../src/lib/progresso.ts";

const modulo = ["a1", "a2", "a3"];
assert.equal(statusDoModulo(modulo, []), "pendente");
assert.equal(statusDoModulo(modulo, ["a1"]), "em progresso");
assert.equal(statusDoModulo(modulo, ["a1", "a2", "a3"]), "concluída");
assert.equal(statusDoModulo(modulo, new Set(["a2"])), "em progresso");

assert.equal(ultimaAulaConcluida(modulo, []), null);
assert.equal(ultimaAulaConcluida(modulo, ["a1", "a3"]), "a3");

const linhas = [
  { aluno_id: "x", aula_id: "a1", origem: "aluno", concluida: true },
  { aluno_id: "x", aula_id: "a2", origem: "aluno", concluida: false },
  { aluno_id: "x", aula_id: "a3", origem: "professor", concluida: true },
  { aluno_id: "y", aula_id: "a1", origem: "aluno", concluida: true },
];
assert.deepEqual([...concluidasDoAluno(linhas, "x")], ["a1"]);
assert.equal(marcadorProfessor(linhas, "x"), "a3");
assert.equal(marcadorProfessor(linhas, "y"), null);

console.log("test-progresso: OK");
