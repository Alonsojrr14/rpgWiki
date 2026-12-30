import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { RAIZ, existe, ler } from '../ferramentas/carregar.mjs';

const w = { console };
w.window = w;
vm.createContext(w);
for (const f of ['js/nucleo.js', 'js/dentro-quais.js', 'js/dentro-pecas.js', 'js/dentro-salas.js', 'js/dentro-feitas.js', 'gerado/mapa-reinos.js', 'gerado/interiores.js', ...readdirSync(`${RAIZ}/gerado/ruas`).map(f => `gerado/ruas/${f}`)]) vm.runInContext(ler(f), w, { filename: f });
const A = w.Aedros;
const semBolsa = Object.keys(A.SALAS_ANEXAS);
for (const f of ['js/bolsa-quais.js', 'js/bolsa-salas.js', 'js/bolsa-tesouros.js']) vm.runInContext(ler(f), w, { filename: f });

const comSala = Object.entries(A.PLANTA_DE).flatMap(([r, p]) => Object.entries(p.locais).flatMap(([c, l]) => (l.lugares || []).map(x => {
    const caminho = `${r}/${c}/${x.id}`, sala = A.salaDe(caminho, x, l.tipo);
    return sala && { caminho, lugar: x, sala, eixo: A.MAPA_REINOS.reinos[r].eixo };
}))).filter(Boolean);
// Duas de cada tipo, e sempre as feitas à mão.
const anexas = Object.entries(A.SALAS_ANEXAS).map(([caminho, sala]) => ({ caminho, lugar: { nome: sala.nome }, sala, eixo: 'Capital' }));
const vistas = {}, amostra = [...comSala, ...anexas].filter(x => A.SALAS_FEITAS.includes(x.caminho) || A.SALAS_ANEXAS[x.caminho] || (vistas[x.sala.sala] = (vistas[x.sala.sala] || 0) + 1) <= 2)
    .map(x => ({ ...x, b: A.erguerSala(x.sala, x.caminho, x.lugar, x.eixo, 'x') }));

test('por dentro: a lista de portas é a mesma que o mapa oferece', () => {
    assert.deepEqual(Array.from(A.interiores, x => x[0]).sort(), comSala.map(x => x.caminho).sort());
    for (const c of A.SALAS_FEITAS) assert.ok(comSala.some(x => x.caminho === c), `${c} sem porta`);
});

test('por dentro: toda sala se ergue com medida certa e tem alguém ou algo para ver', () => {
    assert.ok(amostra.length > 20);
    for (const { caminho, b } of amostra) {
        for (const m of Object.values(b.malhas)) assert.ok(m.pos.every(Number.isFinite) && m.nor.every(Number.isFinite), `${caminho} com ponto perdido`);
        assert.ok(b.pontos.length > 0, `${caminho} sem nada para tocar`);
        assert.ok(b.luzes.length > 0 && b.luzes.length <= 6, `${caminho} com ${b.luzes.length} luzes`);
        assert.ok(b.luzes.filter(l => l.sombra).length <= 1, `${caminho} com sombra demais`);
        assert.ok(b.malhas.fixo.pos.length / 3 < 120000, `${caminho} pesado demais`);
    }
});

test('por dentro: dá para ir da porta a cada ponto', () => {
    for (const { caminho, b } of amostra) for (const p of b.pontos) {
        const f = b.andar.rota(b.entrada, p.de).at(-1) || b.entrada;
        assert.ok(Math.hypot(f[0] - p.de[0], f[1] - p.de[1]) < .6, `${caminho}: não se chega a ${p.nome}`);
    }
});

test('por dentro: porta que leva a outra sala leva a uma que existe', () => {
    const portas = amostra.flatMap(({ caminho, b }) => [...b.pontos.filter(p => p.vai).map(p => p.vai[0]), ...b.segredos.map(s => s.vai)].map(v => [caminho, v.split('&')[0]]));
    for (const [de, para] of portas) assert.ok(A.salaDe(para, {}, ''), `${de} abre para ${para}`);
    for (const c of Object.keys(A.SALAS_ANEXAS)) assert.ok(portas.some(([, para]) => para === c), `ninguém chega a ${c}`);
    // O quarto de Emma se alcança pelas galerias do pátio, não pelo salão.
    assert.deepEqual(portas.filter(([, para]) => para.endsWith('quarto-de-emma')).map(([de]) => de.split('/').pop()), ['patio']);
});

test('bolsa de Marceline: só se entra tocando nela', () => {
    const taverna = 'surass/surass/taverna-espadas-e-javalis', b = amostra.find(x => x.caminho === taverna).b, dentro = Object.keys(A.SALAS_ANEXAS).filter(c => A.SALAS_ANEXAS[c].segredo);
    assert.equal(dentro.length, 19);
    // Sem o arquivo da bolsa, nenhuma sala, porta ou ponto fala dela.
    assert.ok(!semBolsa.some(c => c.includes('/bolsa')) && !A.interiores.some(x => x[0].includes('/bolsa')));
    assert.ok(!b.pontos.some(p => /bolsa|marceline/i.test(`${p.id} ${p.nome} ${p.texto} ${p.vai || ''}`)), 'a taverna entrega o segredo');
    assert.equal(amostra.flatMap(x => x.b.segredos).length, 1);
    assert.equal(b.segredos[0].vai, A.BOLSA);
    const js = ler('js/pagina-por-dentro.js');
    assert.ok(js.indexOf("getItem('aedros:bolsa')") < js.indexOf("A.script('js/bolsa-quais.js')"), 'a lista carrega sem a chave');
    for (const f of ['por-dentro.html', 'js/pagina-mapa-3d.js', 'js/casca.js', 'gerado/indice.js', 'gerado/interiores.js']) if (existe(f)) assert.ok(!/bolsa-quais|javalis\/bolsa/.test(ler(f)), `${f} aponta para a bolsa`);
    // Quem sai de um quarto volta para a porta dele.
    for (const c of dentro) { const [para, em] = (A.SALAS_ANEXAS[c].para || taverna).split('&em='); if (em) { const p = amostra.find(x => x.caminho === para).b.pontos.find(p => p.id === em); assert.ok(p?.volta, `${c}: ${em} não recebe quem volta`); } }
    assert.equal(A.TESOUROS_SAGRADOS.length, 7);
});

test('por dentro: peças fechadas olham para fora', () => {
    const pecas = { caixa: b => b.caixa(1, 1, 1, '#ffffff'), bola: b => b.bola(1, '#ffffff', 0, 0, 0), rolo: b => b.rolo(1, 1, '#ffffff', 0) };
    for (const [nome, faz] of Object.entries(pecas)) {
        const b = A.obraDeDentro('prova');
        faz(b);
        const { pos, idx } = b.malhas.fixo, v = i => pos.slice(i * 3, i * 3 + 3);
        let volume = 0;
        for (let i = 0; i < idx.length; i += 3) { const [p, q, r] = [v(idx[i]), v(idx[i + 1]), v(idx[i + 2])]; volume += p[0] * (q[1] * r[2] - q[2] * r[1]) + p[1] * (q[2] * r[0] - q[0] * r[2]) + p[2] * (q[0] * r[1] - q[1] * r[0]); }
        assert.ok(volume > 0, `${nome} do avesso`);
    }
});

test('por dentro: a página carrega só arquivos que existem', () => {
    const html = ler('por-dentro.html'), js = ler('js/pagina-por-dentro.js');
    for (const [, f] of html.matchAll(/(?:src|href)="([^"#?:]+\.(?:js|css|html))"/g)) assert.ok(existe(f), `${f} não existe`);
    for (const [, f] of js.matchAll(/'((?:js|dados|gerado|assets)\/[\w/-]+\.js)'/g)) assert.ok(existe(f), `${f} não existe`);
    assert.match(ler('js/casca.js'), /'por-dentro\.html'/);
});

test('modelos prontos: tudo o que as páginas pedem existe e abre', async () => {
    const { gunzipSync } = await import('node:zlib'), P = `${RAIZ}/assets/modelos`, w = {};
    w.window = w;
    const c = vm.createContext(Object.assign(w, { console, TextDecoder }));
    for (const f of ['js/nucleo.js', 'js/modelos.js']) vm.runInContext(ler(f), c);
    const M = {}, real = JSON.parse(readFileSync(`${P}/real.json`, 'utf8')), soltos = d => readdirSync(`${P}/${d}`).filter(n => n.endsWith('.gz')).map(n => `${d}/${n.slice(0, -3)}`);
    for (const f of ['moveis', 'natureza', 'vila', 'gente', 'mapa', ...soltos('real'), ...soltos('gente')]) {
        const b = gunzipSync(readFileSync(`${P}/${f}.gz`));
        const q = M[f] = w.Aedros.lerModelos(f, b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
        for (const [nome, m] of Object.entries(q.modelos)) for (const [pele, o] of m.m || []) {
            const peles = f.startsWith('real/') ? real.peles : f.startsWith('gente/') ? M.gente.peles : q.peles;
            if (pele === 'pele') { assert.ok(M.gente.peles['pele-m-1']); continue; }
            assert.ok(peles[pele], `${nome}: falta a pele ${pele}`);
            if (/^(pelo|bigode)$/.test(pele)) continue; // cor pronta em cada ponto, sem foto
            assert.ok(existsSync(`${P}/${pele}.webp`), `${pele}.webp`);
            if (peles[pele].normal) assert.ok(existsSync(`${P}/${pele}-n.webp`), `${pele}-n.webp`);
            const malha = q.malha(o);
            assert.ok(malha.pos.every(Number.isFinite) && malha.idx.every(i => i < malha.n), `${nome}: malha quebrada`);
        }
    }
    // Cada peça que o índice promete tem arquivo, e cada peça que as salas pedem está no índice.
    for (const n of Object.keys(real.modelos)) assert.ok(M[`real/${n}`], `falta real/${n}.gz`);
    for (const n of Object.keys(M.gente.modelos)) assert.ok(M[`gente/${n}`], `falta gente/${n}.gz`);
    for (const [, n] of ['js/dentro-mobilia.js', 'js/dentro-feitas.js', 'js/dentro-salas.js', 'js/bolsa-salas.js', 'js/bolsa-tesouros.js'].map(ler).join('\n').matchAll(/(?:modelo|objeto)\((?:b, )?'([a-z][a-z0-9_-]*)'/g)) assert.ok(real.modelos[n], `escaneado ${n} não existe`);
    const usados = ['js/dentro-mobilia.js', 'js/dentro-feitas.js', 'js/bolsa-salas.js', 'js/bolsa-tesouros.js', 'js/dentro-gente.js'].map(ler).join('\n');
    for (const [, n] of usados.matchAll(/'([A-Z][A-Za-z]+(?:_[A-Za-z0-9]+)+)'/g)) assert.ok(M.moveis.modelos[n] || M.natureza.modelos[n] || M.vila.modelos[n], `modelo ${n} não existe`);
    for (const [, n] of ler('js/dentro-gente.js').matchAll(/\['([a-z-]+)', '[a-z-]+'(?:, [\d.]+)?\]/g)) if (n !== 'martelo' || M.gente.clipes[n]) assert.ok(M.gente.clipes[n], `movimento ${n} não existe`);
    assert.ok(readFileSync(`${P}/CREDITOS.md`, 'utf8').includes('CC0'));
});
