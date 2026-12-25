import { test } from 'node:test';
import assert from 'node:assert/strict';
import { carregar, existe, ler } from '../ferramentas/carregar.mjs';
import { gerar } from '../ferramentas/gerar.mjs';

const A = carregar();
const D = A.DESENHO_DOS_PLANOS;
const planos = A.PLANOS.flatMap(g => g.planos);
const texto = ler('livros/apendice-planos.md');

test('todo plano do mapa tem texto no apêndice, com o mesmo nome', () => {
    const secoes = new Map(A.secoes(texto).map(s => [s.id, s.texto]));
    for (const [id, , nome] of planos) {
        assert.equal(secoes.get(id), nome, id);
        assert.ok(A.trecho(texto, id).length > 60, `${id}: texto curto demais`);
    }
});

test('o desenho e a lista de planos falam das mesmas coisas', () => {
    const ordenar = l => [...l].sort();
    const grupo = nome => A.PLANOS.find(g => g.grupo === nome).planos;
    assert.deepEqual(ordenar(D.infernos.map(i => i[0])), ordenar(grupo('Os nove infernos').map(p => p[0])));
    assert.deepEqual(ordenar(D.moradas.map(m => `deus/${m[0]}`)), ordenar(planos.filter(p => p[3]?.startsWith('deus/')).map(p => p[3])));
    assert.deepEqual(ordenar(new Set(D.mundos.map(m => m[0]).filter(m => m !== 'aedros'))), ordenar(grupo('As terras perdidas').map(p => p[4])));
});

test('os mundos não se tocam: entre eles não havia passagem', () => {
    D.mundos.forEach(([a, x, y, r], i) => D.mundos.slice(i + 1).forEach(([b, x2, y2, r2]) =>
        assert.ok(Math.hypot(x - x2, y - y2) > r + r2, `${a} encosta em ${b}`)));
});

test('os verbetes ligados aos planos existem, e as pinturas também', () => {
    const { principal, locais } = gerar(A);
    const chaves = new Set([...principal, ...locais].map(v => v.i));
    for (const [id, , , verbete] of planos) if (verbete) assert.ok(chaves.has(verbete), `${id}: ${verbete}`);
    for (const f of ['roda', 'mundos', 'aedros']) assert.ok(existe(`assets/planos/${f}.webp`), f);
});

test('mapa dos planos em 3D: mora no Beta, tem cena para tudo o que está no desenho, e não encosta no mapa de sempre', () => {
    const cena = ler('js/planos3d-cena.js'), obras = ler('js/planos3d-obras.js'), pagina = ler('planos-3d.html');
    assert.match(ler('js/casca.js'), /'planos-3d\.html', 'planos-3d'/);
    assert.doesNotMatch(ler('planos.html'), /planos3d|planos-3d|tres\.js/);
    for (const [deus] of D.moradas) assert.match(obras, new RegExp(`\\n\\s+${deus}\\(\\) \\{`), `${deus} sem cena`);
    for (const [mundo] of D.mundos) assert.match(cena, new RegExp(`\\b${mundo}: \\d`), `${mundo} sem pintura`);
    for (const [id, , nome] of A.PLANOS.find(g => g.grupo === 'Os nove infernos').planos) assert.ok(obras.includes(`// ${nome}:`), `${id} sem cena`);
    for (const [id] of planos) if (!D.infernos.some(i => i[0] === id) && !planos.find(p => p[0] === id)[3]?.startsWith('deus/') && !A.PLANOS.find(g => g.perdidas).planos.some(p => p[0] === id)) assert.ok(cena.includes(`'${id}'`), `${id} sem lugar`);
    for (const [, f] of pagina.matchAll(/(?:src|href)="((?:js|css|dados|gerado|assets)\/[^"]+)"/g)) assert.ok(existe(f), f);
    const pecas = ler('ferramentas/tres.mjs');
    for (const [, peca] of (cena + obras).matchAll(/\bT\.([A-Z]\w+)/g)) assert.match(pecas, new RegExp(`\\b${peca}\\b`), `${peca} não está em tres.js`);
});
