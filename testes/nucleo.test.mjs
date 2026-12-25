import { readdirSync } from 'node:fs';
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
    assert.equal(principal.filter(v => ['local', 'lugar', 'gente'].includes(v.t)).length + locais.filter(v => v.t !== 'baixo' && v.t !== 'relevo').length, total);
});

test('cada reino tem a sua cidade embaixo, e ela aparece na busca e no mapa', () => {
    assert.equal(new Set(embaixo.cidades.map(c => c.reino)).size, 26);
    for (const c of embaixo.cidades) assert.equal(A.procurar(c.nome, { tipos: ['baixo'] })[0].i, c.chave);
    assert.equal(A.url('baixo/mare-cega'), 'mapa.html?nivel=subterraneo&cidade=mare-cega');
    assert.ok(embaixo.cidades.flatMap(c => c.vilas).every(v => v.existe && v.texto));
});

test('busca sem filtro põe a cidade de baixo e o relevo pelo nome exato', () => {
    const tipos = ['reino', 'local', 'lugar', 'gente', 'baixo', 'relevo'];
    for (const c of embaixo.cidades) assert.equal(A.procurar(c.nome, { tipos })[0].n, c.nome);
    for (const m of embaixo.marcos) assert.equal(A.procurar(m.nome, { tipos })[0].n, m.nome);
});

test('relevo de cima e de baixo apontam um para o outro', () => {
    const marcos = new Map(embaixo.marcos.map(m => [m.chave, m]));
    for (const m of embaixo.marcos) {
        assert.ok(m.xy[0] > 0 && m.xy[0] < A.MAPA.largura && m.xy[1] > 0 && m.xy[1] < A.MAPA.altura, m.nome);
        if (m.par) {
            assert.equal(marcos.get(m.par).par, m.chave, m.nome);
            assert.notEqual(Boolean(marcos.get(m.par).embaixo), Boolean(m.embaixo), m.nome);
        } else assert.ok(m.embaixo, `${m.nome} não tem par`);
    }
    assert.equal(A.url('relevo/o-grande-vao'), 'mapa.html?relevo=o-grande-vao');
    assert.equal(A.url('caminho/a-espinha'), 'mapa.html?caminho=a-espinha');
});

test('todo lugar que abre no mapa tem descrição', () => {
    const vilas = embaixo.cidades.flatMap(c => c.vilas);
    assert.equal(vilas.length, 50);
    for (const v of vilas) assert.ok(v.texto.length >= 100 && v.vive && v.costume && v.procurar.startsWith('**') && v.populacao, v.nome);
    for (const m of embaixo.marcos) assert.ok(m.texto.length >= 60 && m.onde, m.nome);
    for (const c of embaixo.cidades) assert.ok(c.entrada.length >= 100 && c.origem, c.nome);
    for (const c of embaixo.caminhos) assert.ok(c.texto, c.nome);
    for (const r of A.REINOS) for (const a of r.assentamentos) assert.ok(a.fundacao && a.regiao && a.economia && a.cultura, a.nome);
});

const linhasDaTabela = (livro, colunas) => [...ler(livro).matchAll(new RegExp(`^\\| \\*\\*(.+?)\\*\\* \\|${' (.+?) \\|'.repeat(colunas)}$`, 'gm'))].map(m => m.slice(1));

test('distância de cada trecho dos caminhos de baixo é a mesma no mapa e no livro', () => {
    const linhas = new Map(linhasDaTabela('livros/apendice-mundo-de-baixo.md', 3).map(([nome, ...resto]) => [nome, resto]));
    for (const c of embaixo.caminhos) {
        const kms = [...A.trechosDoCaminho(c.nome)];
        const cidades = c.reinos.map(r => embaixo.cidades.find(x => x.reino === r).nome);
        const total = kms.reduce((a, b) => a + b, 0);
        const viagem = A.viagemPeloCaminho(c, total, 'pe');
        assert.deepEqual(linhas.get(c.nome), [kms.map((km, i) => `${cidades[i]} a ${cidades[i + 1]}, ${A.distancia(km)}`).join('; '), A.distancia(total), `${A.duracao(viagem)} ${viagem.como}`], c.nome);
    }
});

test('o tamanho de Aedros é um pouco maior que o do Brasil', () => {
    const chao = A.chao();
    assert.equal(chao.casas.length, chao.largura * chao.altura);
    const terra = chao.casas.filter(Boolean).length * (chao.celula * A.VIAGEM.kmPorUnidade) ** 2;
    assert.ok(terra > 8_510_000 && terra < 9_500_000, `${Math.round(terra)} km²`);
});

test('tempo e distância saem em palavras', () => {
    const dias = n => A.duracao({ horas: n * 8, dias: n });
    assert.deepEqual([.02, .05, .125, .5, 1, 1.5, 2, 26.4, 95, 140].map(dias), ['10 minutos', '25 minutos', '1 hora', '4 horas', '1 dia', '1 dia e meio', '2 dias', '26 dias', '3 meses', '4 meses e meio']);
    assert.deepEqual([.4, 14.2, 187, 3978, 12345].map(A.distancia), ['1 km', '14 km', '185 km', '3.980 km', '12.350 km']);
});

test('viagem: a pé é o padrão, a serra atrasa, água pede barco e voar vai em linha reta', () => {
    const [largura, altura, celula] = [60, 20, 4];
    const tipos = ['agua', 'plano', 'mata', 'serra', 'neve', 'areia'];
    const feito = tipo => ({ largura, altura, celula, tipos, casas: Uint8Array.from({ length: largura * altura }, (_, i) => tipos.indexOf(tipo(i % largura))) });
    const canal = feito(x => x >= 30 && x < 40 ? 'agua' : 'plano');
    const { kmPorUnidade: km, curvas, superficie } = A.VIAGEM;
    const ate = (id, chao = canal) => A.viagensDeCima(chao, [20, 40], [[110, 40], [220, 40]], id);
    const perto = (a, b) => assert.ok(Math.abs(a / b - 1) < .06, `${a} longe de ${b}`);
    const [margem, outroLado] = ate('pe');
    perto(margem.km, 90 * km * curvas.superficie);
    perto(margem.dias, 90 * km * curvas.superficie / 32);
    assert.equal(margem.como, 'a pé');
    perto(outroLado.dias, 160 * km * curvas.superficie / 32 + 40 * km / 160);
    assert.equal(outroLado.como, 'a pé e de barco');
    perto(ate('cavalo')[0].dias, margem.dias * 32 / 63);
    assert.equal(ate('cavalo')[1].como, 'a cavalo e de barco');
    perto(ate('voando')[1].dias, 200 * km / 350);
    assert.equal(ate('barco')[0].como, 'a pé, sem barco até lá');
    assert.equal(ate('barco')[1].como, 'de barco e a pé');
    perto(ate('pe', feito(() => 'serra'))[0].dias, margem.dias * 2);
    const mapa = (a, b) => A.viagensDeCima(A.chao(), A.MAPA.reinos[a], [A.MAPA.reinos[b]], 'pe')[0].como;
    for (const [a, b] of [['surass', 'gawic'], ['ager', 'zigwa'], ['salar', 'edimos'], ['montehara', 'kahayopan'], ['rysengard', 'zigwa']]) assert.equal(mapa(a, b), 'a pé', `${a} a ${b}`);
    for (const [a, b] of [['montehara', 'vaxtz'], ['hikaan', 'eilimoor'], ['lasthope', 'thalassa'], ['potamis', 'kahayopan'], ['von-born', 'haubergeron']]) assert.equal(mapa(a, b), 'a pé e de barco', `${a} a ${b}`);
    for (const nivel of ['superficie', 'subterraneo']) assert.equal(A.VIAGEM[nivel][0].id, 'pe');
    assert.ok(superficie.every(m => m.nota.startsWith(`${m.kmh * m.horas} km por dia`)));
});

test('os caminhos de baixo respeitam o rio e as passagens estreitas', () => {
    const ir = (nome, id) => A.contarViagem(A.viagemPeloCaminho(embaixo.caminhos.find(c => c.nome === nome), 280, id));
    assert.equal(ir('A Espinha', 'pe'), '280 km, 10 dias a pé');
    assert.equal(ir('A Espinha', 'cavalo'), '280 km, 8 dias de boi de sela');
    assert.equal(ir('O Rio Mudo', 'voando'), '280 km, 4 dias de barco');
    assert.equal(ir('A Escada do Céu', 'carroca'), '280 km, 10 dias só a pé');
});

test('as velocidades dos livros são as do mapa', () => {
    for (const [nivel, livro] of [['superficie', 'livros/apendice-relevo.md'], ['subterraneo', 'livros/apendice-mundo-de-baixo.md']]) {
        const linhas = linhasDaTabela(livro, 3).filter(l => /^[\d,]+ km$/.test(l[1])).map(l => l.slice(0, 3));
        assert.deepEqual(linhas, [...A.VIAGEM[nivel]].map(m => [m.nome, `${String(m.kmh).replace('.', ',')} km`, `${m.kmh * m.horas} km`]), livro);
    }
});

test('toda localidade tem ponto no mapa, dentro da caixa do reino', () => {
    for (const [slug, r] of Object.entries(A.TERRITORIOS.reinos)) {
        const [a, b, c, d] = r.caixa;
        for (const [nome, [x, y]] of Object.entries(r.locais)) assert.ok(x >= a && x <= c && y >= b && y <= d, `${slug}/${nome}`);
    }
});

test('nenhuma página usa componente pronto do navegador', () => {
    const arquivos = [...readdirSync('.').filter(f => f.endsWith('.html')), ...readdirSync('js').map(f => `js/${f}`)];
    const proibido = /<(select|textarea|datalist|progress|meter|iframe|embed|object|video|audio)\b|type="(?!text|hidden|checkbox|button|submit|font|image)[a-z]+"|\stitle="|<path[^>]*><title>|\b(alert|confirm|prompt)\(|href="[^"?]*\.(pdf|md)"/;
    for (const f of arquivos) assert.doesNotMatch(ler(f), proibido, f);
    for (const f of arquivos.filter(f => f.endsWith('.html'))) assert.match(ler(f), /js\/controles\.js/, f);
});

test('cerca de código vira árvore, com a nota separada do nome', () => {
    const { html } = A.markdown('```\n├── a.js   # Nota\n│   └── b\n```\n\nfim');
    assert.equal(html, '<pre tabindex="0">├──\u2007a.js <small>Nota</small>\n│\u2007\u2007\u2007└──\u2007b</pre>\n<p>fim</p>');
});

test('aviso sai sem a marca que o transforma em emoji', () => {
    assert.ok(!A.linhaMd('⚠\uFE0F fonte').includes('\uFE0F') && !A.esc('⚠\uFE0F').includes('\uFE0F'));
});

test('cada livro do Acervo tem as páginas prontas para o leitor', () => {
    for (const o of A.ACERVO.filter(o => o.pdf)) {
        const pasta = o.pdf.replace(/\.pdf$/, '');
        const paginas = JSON.parse(ler(`${pasta}/paginas.json`));
        assert.equal(readdirSync(pasta).filter(f => f.endsWith('.webp')).length, paginas.length, o.titulo);
    }
});

test('material só do mestre não entra nos arquivos publicados', () => {
    assert.ok(ler('.gitignore').includes('campanha-nova-geracao/'));
    assert.ok(!A.DOCS.flatMap(g => g.items).some(d => d.file.includes('campanha-nova-geracao')));
});
