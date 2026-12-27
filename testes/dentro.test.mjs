import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readdirSync } from 'node:fs';
import { RAIZ, existe, ler } from '../ferramentas/carregar.mjs';

const w = { console };
w.window = w;
vm.createContext(w);
for (const f of ['js/nucleo.js', 'js/dentro-quais.js', 'js/dentro-pecas.js', 'js/dentro-salas.js', 'js/dentro-feitas.js', 'gerado/mapa-reinos.js', 'gerado/interiores.js', ...readdirSync(`${RAIZ}/gerado/ruas`).map(f => `gerado/ruas/${f}`)]) vm.runInContext(ler(f), w, { filename: f });
const A = w.Aedros;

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
    const portas = amostra.flatMap(({ caminho, b }) => b.pontos.filter(p => p.vai).map(p => [caminho, p.vai[0]]));
    for (const [de, para] of portas) assert.ok(A.salaDe(para, {}, ''), `${de} abre para ${para}`);
    for (const c of Object.keys(A.SALAS_ANEXAS)) assert.ok(portas.some(([, para]) => para === c), `ninguém chega a ${c}`);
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
