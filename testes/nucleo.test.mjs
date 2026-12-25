import { test } from 'node:test';
import assert from 'node:assert/strict';
import { carregar, ler } from '../ferramentas/carregar.mjs';
import { gerar } from '../ferramentas/gerar.mjs';

const A = carregar();
const { principal, locais, ligacoes, embaixo } = gerar(A);
A.indice = principal;
A.indiceLocais = locais;

test('slug tira acento e pontuação', () => {
    assert.equal(A.slug('Q\'Zarafet & Örm, a deusa'), 'q-zarafet-orm-a-deusa');
});

test('markdown escapa HTML e recusa link com script', () => {
    const { html } = A.markdown('<img src=x onerror=alert(1)> [x](javascript:alert(1)) "a"');
    assert.ok(!html.includes('<img'));
    assert.ok(!/javascript:/i.test(html));
});

test('markdown leva links entre livros para o leitor, com âncora', () => {
    const { html } = A.markdown('[a](glossario.md#a-linhagem-de-arthur-heith-ao-panteao)', 'livros/livro-01-o-nada-e-o-panteao.md');
    assert.match(html, /livros\.html\?doc=livros%2Fglossario\.md#a-linhagem/);
});

test('README de cada pasta abre o índice da própria pasta', () => {
    assert.match(A.markdown('[a](README.md)', 'Livros - Deuses/orm.md').html, /Livros%20-%20Deuses%2FREADME\.md/);
});

test('títulos repetidos ganham ids diferentes e iguais aos de secoes()', () => {
    const md = '## A\n\n## A\n\n### B';
    assert.deepEqual([...A.markdown(md).titulos.map(t => t.id)], ['a', 'a-2', 'b']);
    assert.deepEqual([...A.secoes(md).map(t => t.id)], ['a', 'a-2', 'b']);
});

test('tabela, lista aninhada e citação', () => {
    const { html } = A.markdown('| a | b |\n|---|---|\n| 1 | **2** |\n\n- x\n  - y\n- z\n\n> q');
    assert.match(html, /<td><strong>2<\/strong><\/td>/);
    assert.match(html, /<li>x<ul><li>y<\/li><\/ul><\/li><li>z<\/li>/);
    assert.match(html, /<blockquote><p>q<\/p><\/blockquote>/);
});

test('trecho devolve só a seção pedida', () => {
    assert.equal(A.trecho('## A\num\n### B\ndois\n## C\ntrês', 'a'), 'um\n### B\ndois');
    assert.equal(A.trecho('## A', 'nada'), null);
});

test('busca ignora acento e põe o nome exato na frente', () => {
    assert.equal(A.procurar('orm')[0].i, 'deus/orm');
    assert.equal(A.procurar('vaxtz')[0].i, 'reino/vaxtz');
    assert.equal(A.procurar('dalila')[0].i, 'deus/desty');
    assert.equal(A.procurar('   ').length, 0);
    assert.ok(A.procurar('ferreiro', { tipos: ['gente'] }).every(v => v.t === 'gente'));
});

test('nomes viram link uma vez só e nunca dentro de outro link', () => {
    const html = A.ligarNomes('<p>Lecas e Lecas, <a href="#">Laxus</a></p>');
    assert.equal(html.match(/data-ref="deus\/lecas"/g).length, 1);
    assert.ok(!html.includes('data-ref="deus/laxus"'));
    assert.ok(!A.ligarNomes('Lecas', 'deus/lecas').includes('<a'));
});

test('relações aparecem dos dois lados', () => {
    assert.ok(ligacoes['deus/orm'].r.some(([k, papel]) => k === 'deus/desty' && papel === 'Filha'));
    assert.ok(ligacoes['deus/desty'].r.some(([k, papel]) => k === 'deus/orm' && papel === 'Mãe'));
});

test('são 26 reinos e nenhuma chave se repete', () => {
    assert.equal(principal.filter(v => v.t === 'reino').length, 26);
    const chaves = [...principal, ...locais].map(v => v.i);
    assert.equal(new Set(chaves).size, chaves.length);
});

test('todo lugar e habitante de locais.js entra no índice', () => {
    const total = A.REINOS.reduce((n, r) => n + r.lugares.length + r.assentamentos.length + r.assentamentos.reduce((m, a) => m + (a.npcs || []).length, 0), 0);
    assert.equal(principal.filter(v => ['local', 'lugar', 'gente'].includes(v.t)).length + locais.filter(v => v.t !== 'baixo').length, total);
});

test('cada reino tem a sua cidade embaixo, e ela aparece na busca e no mapa', () => {
    assert.equal(new Set(embaixo.cidades.map(c => c.reino)).size, 26);
    for (const c of embaixo.cidades) assert.equal(A.procurar(c.nome, { tipos: ['baixo'] })[0].i, c.chave);
    assert.equal(A.url('baixo/mare-cega'), 'mapa.html?nivel=subterraneo&cidade=mare-cega');
    assert.ok(embaixo.cidades.flatMap(c => c.vilas).every(v => v.existe && v.texto));
});

test('toda localidade tem ponto no mapa, dentro da caixa do reino', () => {
    for (const [slug, r] of Object.entries(A.TERRITORIOS.reinos)) {
        const [a, b, c, d] = r.caixa;
        for (const [nome, [x, y]] of Object.entries(r.locais)) assert.ok(x >= a && x <= c && y >= b && y <= d, `${slug}/${nome}`);
    }
});

test('material só do mestre não entra nos arquivos publicados', () => {
    assert.ok(ler('.gitignore').includes('campanha-nova-geracao/'));
    assert.ok(!A.DOCS.flatMap(g => g.items).some(d => d.file.includes('campanha-nova-geracao')));
});
