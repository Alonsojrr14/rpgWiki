import { test } from 'node:test';
import assert from 'node:assert/strict';
import { carregar, existe, ler } from '../ferramentas/carregar.mjs';
import { gerar } from '../ferramentas/gerar.mjs';

const A = carregar();
const D = A.DESENHO_DOS_PLANOS;
const planos = A.PLANOS.flatMap(g => g.planos);
const perdidas = A.PLANOS.filter(g => g.perdidas).flatMap(g => g.planos);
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
    assert.deepEqual(ordenar(D.moradas.map(m => `deus/${m[0]}`)), ordenar(planos.filter(p => p[3]?.startsWith('deus/') && p[0] !== 'a-casa-do-tear').map(p => p[3])));
    assert.match(ler('css/planos.css'), /\.p-trama \{[^}]*pointer-events: none/, 'o fio dos Caminhos não pode tapar o que está embaixo');
    // Desty mora fora da roda, e os Caminhos não são um lugar: passam por todos os domínios.
    const perto = ([x, y], raio) => D.caminhos.some(c => c.some(([a, b]) => Math.hypot(a - x, b - y) < raio));
    for (const [n, x, y] of D.moradas) assert.ok(perto([x, y], 130), `nenhum caminho passa por ${n}`);
    for (const [n, x, y, r] of D.infernos) assert.ok(perto([x, y], r + 60), `nenhum caminho passa por ${n}`);
    for (const [n, x, y] of [['fuga', ...D.fuga], ['casa', ...D.casa], ['aedros', 800, 900]]) assert.ok(perto([x, y], 60), `nenhum caminho passa por ${n}`);
    assert.deepEqual(ordenar(new Set(D.mundos.map(m => m[0]).filter(m => m !== 'aedros'))), ordenar(perdidas.map(p => p[4])));
});

test('as terras perdidas são muitas, e cada uma diz o que mudou e o que sobrou', () => {
    const comNome = perdidas.filter(p => p[4] !== 'outra');
    assert.ok(comNome.length >= 52);
    assert.equal(new Set(comNome.map(p => p[4])).size, comNome.length);
    const partes = ['**O que mudou.**', '**Como se vivia.**', '**Quem era quem.**', '**Como acabou.**', '*O que sobrou:*', '*Na mesa:*'];
    for (const [id] of comNome) {
        const t = A.trecho(texto, id), onde = partes.map(p => t.indexOf(p));
        assert.match(t, /^\s*✦/, id);
        assert.ok(onde.every((x, i) => x > (onde[i - 1] ?? 0)), `${id}: falta uma parte ou está fora de ordem`);
        assert.ok(t.length > 1700, `${id}: descrição curta`);
    }
});

test('cada plano comum diz como é, o que vale lá e como usar na mesa, e nada ficou em aberto', () => {
    const doMundo = new Set(perdidas.map(p => p[0]));
    for (const [id] of planos.filter(p => !doMundo.has(p[0]))) {
        const t = A.trecho(texto, id);
        assert.ok(t.length > 1300, `${id}: descrição curta`);
        for (const parte of ['**Como é', '**Hoje.**', '*Na mesa:*']) assert.ok(t.includes(parte), `${id}: falta ${parte}`);
    }
    for (const livro of ['apendice-planos', 'glossario', 'apendice-shinjus', 'livro-04-guerra-esquecida', 'livro-06-era-da-redencao', 'livro-07-saga-das-duplicatas']) assert.ok(!ler(`livros/${livro}.md`).includes('⚠'), `${livro}: ponto em aberto`);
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
    const pintor = ler('ferramentas/mapa/planos.py');
    for (const [mundo] of D.mundos) {
        const pintura = D.pinturas[mundo];
        if (!pintura) assert.match(cena, new RegExp(`\\b${mundo}: \\d`), `${mundo} sem pintura`);
        else for (const [onde, codigo] of [['3D', cena.includes(`${pintura[0]}: `)], ['normal', pintura[0] === 'liso' || pintor.includes(`'${pintura[0]}'`)]]) assert.ok(codigo, `${mundo}: ${pintura[0]} não existe no mapa ${onde}`);
    }
    for (const [id, , nome] of A.PLANOS.find(g => g.grupo === 'Os nove infernos').planos) assert.ok(obras.includes(`// ${nome}:`), `${id} sem cena`);
    for (const [id] of planos) if (!D.infernos.some(i => i[0] === id) && !planos.find(p => p[0] === id)[3]?.startsWith('deus/') && !perdidas.some(p => p[0] === id)) assert.ok(cena.includes(`'${id}'`), `${id} sem lugar`);
    for (const [, f] of pagina.matchAll(/(?:src|href)="((?:js|css|dados|gerado|assets)\/[^"]+)"/g)) assert.ok(existe(f), f);
    const pecas = ler('ferramentas/tres.mjs');
    for (const [, peca] of (cena + obras).matchAll(/\bT\.([A-Z]\w+)/g)) assert.match(pecas, new RegExp(`\\b${peca}\\b`), `${peca} não está em tres.js`);
});
