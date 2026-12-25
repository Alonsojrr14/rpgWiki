import assert from 'node:assert/strict';
import { test } from 'node:test';

import { carregar } from '../ferramentas/carregar.mjs';
import { gerar } from '../ferramentas/gerar.mjs';
import { oQue } from '../ferramentas/mapa/estradas.mjs';

const A = carregar(), G = A.geometria;
const { arquivos, embaixo } = gerar(A);
const ler = nome => JSON.parse(arquivos[nome].replace(/^[^{]*/, '').replace(/;\s*$/, ''));
const D = ler('gerado/mapa-reinos.js');
const ponto = id => { const [r, l] = id.split('/'); return A.TERRITORIOS.reinos[r].locais[l].slice(0, 2); };

// Todo trecho com nome: as estradas de cada reino e as rotas entre reinos.
const trechos = [
    ...Object.entries(D.reinos).flatMap(([r, { estradas }]) => estradas.flatMap(([nome, paradas, agua]) => paradas.slice(1).map((p, i) => {
        const [de, ate] = [`${r}/${paradas[i]}`, `${r}/${p}`];
        return { nome: `${r}, ${nome}`, de, ate, agua, partes: A.estradaEntre(de, ate, agua ? 'mar' : 'terra') };
    }))),
    ...D.rotas.flatMap(({ nome, agua, pontas: [[a, , de], ...outras] }) => outras.map(([b, , ate]) => ({ nome, de: `${a}/${de}`, ate: `${b}/${ate}`, agua, partes: A.estrada('rotas', `${A.slug(nome)}:${a}|${b}`) })))
];
const tudo = [...trechos, ...Object.keys(A.ESTRADAS.terra).map(id => { const [de, ate] = id.split('|'); return { nome: id, de, ate, partes: A.estrada('terra', id) }; })];

test('toda estrada tem traçado, de uma ponta à outra', () => {
    assert.deepEqual(trechos.filter(t => !t.partes).map(t => t.nome), []);
    const soltas = tudo.filter(({ de, ate, partes }) => G.dist(partes[0].p[0], ponto(de)) > .2 || G.dist(partes.at(-1).p.at(-1), ponto(ate)) > .2 || partes.slice(1).some((t, i) => G.dist(t.p[0], partes[i].p.at(-1)) > .2));
    assert.deepEqual(soltas.map(t => t.nome), []);
});

test('estrada não anda sobre o mar, barco não anda em terra, e ponte é curta', () => {
    // Rente à margem o traço arredondado raspa a borda: só conta o que está errado para todo lado.
    const fundo = (p, tipo) => [[0, 0], [.3, 0], [-.3, 0], [0, .3], [0, -.3]].every(([a, b]) => oQue([p[0] + a, p[1] + b]) === tipo);
    const erros = tudo.flatMap(({ nome, partes }) => partes.flatMap(({ letra, p }) => {
        if (letra === 'c') return [];
        const fora = G.repartir(p, q => fundo(q, letra === 'b' ? 'terra' : 'mar'), .3).filter(t => t.tipo).map(t => G.comprimento(t.p));
        if (letra === 'p') return G.comprimento(p) > 5 ? [`${nome}: ponte de ${G.comprimento(p).toFixed(1)}`] : [];
        return fora.some(c => c > 1) ? [`${nome}: ${letra === 'b' ? 'barco em terra' : 'estrada na água'} por ${Math.max(...fora).toFixed(1)}`] : [];
    }));
    assert.deepEqual(erros, []);
});

test('o mapa mostra barco quando o texto diz que se vai de barco, e só então', () => {
    const temBarco = partes => partes.some(t => 'bc'.includes(t.letra));
    const duracao = new Map(A.LIGACOES.map(l => [l.nome, l.duracao]));
    const rotas = trechos.filter(t => duracao.has(t.nome) && t.partes && temBarco(t.partes) !== / de barco/.test(duracao.get(t.nome)));
    assert.deepEqual(rotas.map(t => `${t.nome}, ${t.de} a ${t.ate}`), []);
    for (const chave of Object.entries(A.TERRITORIOS.reinos).map(([r, v]) => `local/${r}/${Object.keys(v.locais)[1]}`)) for (const s of A.saidasDeCima(D.reinos, chave)) {
        const partes = A.estradaEntre(chave, s.chave);
        assert.equal(Boolean(partes) && temBarco(partes), s.agua, `${chave} a ${s.chave}`);
    }
});

test('embaixo, a estrada contorna o lago e só o Rio Mudo se navega', () => {
    const lagos = A.FUNDOS.lagos.map(v => v.flatMap((x, i) => i % 2 ? [] : [[x, v[i + 1]]]));
    for (const c of embaixo.caminhos) c.reinos.slice(1).forEach((r, i) => {
        const [de, ate] = [c.reinos[i], r].map(s => embaixo.cidades.find(x => x.reino === s).chave), tunel = A.tunelEntre(embaixo, de, ate);
        assert.ok(tunel, `${c.nome}, ${de} a ${ate}`);
        assert.equal(tunel.partes[0].letra === 'b', Boolean(tunel.caminho.agua), c.nome);
        if (!tunel.caminho.agua) assert.ok(!A.contornarLagos(tunel.partes[0].p).some(p => lagos.some(l => G.dentro(l, p))), `${c.nome} passa por dentro de um lago`);
    });
});
