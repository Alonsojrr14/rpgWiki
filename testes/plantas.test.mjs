import assert from 'node:assert/strict';
import { test } from 'node:test';

import { carregar } from '../ferramentas/carregar.mjs';
import { conferir, localidades } from '../ferramentas/plantas.mjs';

const A = carregar();
const maiores = ['local/lasthope/lasthope', 'local/surass/surass', 'baixo/avesso'].map(c => localidades.find(l => l.chave === c));
const amostra = [...new Set([...maiores, ...localidades.filter((_, i) => i % 23 === 0)])];

test('toda localidade da amostra tem planta com ruas, lugares e caminhos', () => {
    assert.deepEqual(amostra.flatMap(l => conferir(l).erros.map(e => `${l.chave}: ${e}`)), []);
});

test('a mesma localidade gera sempre a mesma planta', () => {
    for (const l of [localidades[3], localidades.at(-1)]) {
        const [a, b] = [1, 2].map(() => { const { casas, vias, pinos } = conferir(l).planta; return JSON.stringify([casas.map(c => c.p), vias.map(v => v.linha), pinos.map(p => [p.id, p.p])]); });
        assert.equal(a, b);
    }
});

test('toda localidade tem posição própria no mapa', () => {
    const postos = localidades.filter(l => !l.baixo).map(l => { assert.ok(l.xy, `${l.chave} sem posição`); return `${l.xy.slice(0, 2)}`; });
    assert.equal(new Set(postos).size, postos.length);
});

test('a ilha segue a lua: inteira na cheia, nenhuma na nova', () => {
    const area = idade => Math.abs(A.geometria.area(A.contornoDaLua(idade, 1)));
    assert.equal(A.contornoDaLua(0, 1).length, 0);
    assert.ok(Math.abs(area(.5) - Math.PI) < .02);
    assert.ok(Math.abs(area(.25) - Math.PI / 2) < .02);
    assert.ok(area(.125) < area(.25) && area(.25) < area(.375));
    const meio = f => A.geometria.centro(A.contornoDaLua(f, 1))[0];
    assert.ok(meio(.2) < 0 && meio(.8) > 0, 'cresce pelo oeste e mingua pelo leste');
});

test('a fase desta noite vem do calendário da lua', () => {
    assert.equal(A.faseDaLua(A.idadeDaLua(new Date(Date.UTC(2000, 0, 6, 18, 14)))).id, 'nova');
    assert.equal(A.faseDaLua(A.idadeDaLua(new Date(Date.UTC(2025, 0, 13, 22, 27)))).id, 'cheia');
    assert.equal(A.faseDaLua(A.idadeDaLua(new Date(Date.UTC(2024, 3, 8, 18, 21)))).id, 'nova');
    assert.equal(A.LUA.fases.length, 8);
});
