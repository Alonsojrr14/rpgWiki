import assert from 'node:assert/strict';
import { test } from 'node:test';

import { carregar } from '../ferramentas/carregar.mjs';

const A = carregar();
const chao = A.chao();
const NUMEROS = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const DEZENAS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta'];
const extenso = n => n < 20 ? NUMEROS[n] : DEZENAS[Math.floor(n / 10)] + (n % 10 ? ` e ${NUMEROS[n % 10]}` : '');
const ESCRITO = /((?:[a-zê]+ e )?[a-zê]+ (?:horas?|dias?|m[eê]s(?:es)?)(?: e meio)?) (a pé|de carroça|de barco|a cavalo|de carruagem)( e de barco| e a pé)?/i;
const MODO = { 'a pé': 'pe', 'de carroça': 'carroca', 'de barco': 'barco', 'a cavalo': 'cavalo', 'de carruagem': 'carruagem', 'de trenó': 'cavalo' };

const ponto = (reino, local) => A.TERRITORIOS.reinos[A.slug(reino)].locais[A.slug(local)];
const contado = v => `${A.duracao(v)} ${v.como}`;
const porExtenso = v => contado(v).replace(/^\d+/, n => extenso(Number(n)));
const viagem = (de, para, modo) => A.viagensDeCima(chao, de, [para], modo)[0];
const capitais = new Map(A.REINOS.map(r => [r.assentamentos[0].nome, ponto(r.nome, r.assentamentos[0].nome)]));

test('o tempo escrito nas rotas entre reinos é o que o mapa calcula', () => {
    const errados = A.LIGACOES.flatMap(({ nome, duracao, pontas: [de, ...ate] }) => {
        const [, dito] = duracao.match(/ (a pé|de carroça|de barco|de carruagem|de trenó)/);
        const viagens = A.viagensDeCima(chao, ponto(de.reino, de.local), ate.map(p => ponto(p.reino, p.local)), MODO[dito]).sort((a, b) => a.dias - b.dias);
        const longa = contado(viagens.at(-1)).replace('a cavalo', dito === 'de trenó' ? dito : 'a cavalo');
        const certo = viagens.length > 1 ? `de ${A.duracao(viagens[0]).replace(/ dias?$/, '')} a ${longa}` : longa;
        return duracao.split(', ')[0] === certo ? [] : [`${nome}: ${duracao}, e seria ${certo}`];
    });
    assert.deepEqual([...errados], []);
});

test('o tempo escrito nas estradas de cada reino é o que o mapa calcula', () => {
    let conferidos = 0;
    const errados = A.REINOS.flatMap(r => (r.rotas || []).flatMap(({ nome, liga, desc }) => {
        const dito = desc.match(ESCRITO);
        if (!dito) return [];
        const citados = [...r.assentamentos.map(a => [a.nome, ponto(r.nome, a.nome)]), ...capitais].filter(([n, xy], i, todos) => xy && `${nome} ${liga} ${desc}`.includes(n) && todos.findIndex(([m]) => m === n) === i).map(([, xy]) => xy);
        const certos = citados.flatMap((de, i) => A.viagensDeCima(chao, de, citados.filter((_, j) => j !== i), MODO[dito[2]]).map(porExtenso));
        conferidos++;
        return certos.includes(dito[0].toLowerCase()) ? [] : [`${r.nome}, ${nome}: ${dito[0]}, e seria ${[...new Set(certos)].join(' ou ')}`];
    }));
    assert.deepEqual([...errados], []);
    assert.ok(conferidos >= 45, `só ${conferidos} estradas com tempo escrito`);
});

test('a distância escrita na região de cada localidade é a que o mapa calcula', () => {
    let conferidos = 0;
    const locais = A.REINOS.flatMap(r => r.assentamentos.map(a => ({ reino: r.nome, nome: a.nome }))).sort((a, b) => b.nome.length - a.nome.length);
    const errados = A.REINOS.flatMap(r => {
        const [capital, ...outros] = r.assentamentos;
        return outros.flatMap(a => [...a.regiao.matchAll(new RegExp(ESCRITO, 'gi'))].flatMap(dito => {
            const resto = a.regiao.slice(dito.index + dito[0].length).replace(/^ d[aeo]s? /, '');
            const citados = locais.filter(l => l.nome !== a.nome && resto.startsWith(l.nome));
            const vizinho = citados.find(l => resto.startsWith(`${l.nome}, em ${l.reino}`)) || citados.find(l => l.reino === r.nome);
            const certo = porExtenso(viagem(vizinho ? ponto(vizinho.reino, vizinho.nome) : ponto(r.nome, capital.nome), ponto(r.nome, a.nome), MODO[dito[2].toLowerCase()]));
            conferidos++;
            return dito[0].toLowerCase() === certo ? [] : [`${a.nome}: ${dito[0]}, e seria ${certo}`];
        }));
    });
    assert.deepEqual([...errados], []);
    assert.ok(conferidos >= 65, `só ${conferidos} localidades com distância escrita`);
});
