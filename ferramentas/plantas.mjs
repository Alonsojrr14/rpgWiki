import { pathToFileURL } from 'node:url';
import { carregar } from './carregar.mjs';
import { gerar } from './gerar.mjs';

const A = carregar();
const chao = A.chao();
const { embaixo, arquivos } = gerar(A);
for (const r of A.REINOS) {
    const texto = arquivos[`gerado/ruas/${A.slug(r.nome)}.js`];
    (A.PLANTA_DE ||= {})[A.slug(r.nome)] = JSON.parse(texto.slice(texto.indexOf('] = ') + 4, texto.lastIndexOf(';')));
}
const ponto = (rs, id) => A.TERRITORIOS.reinos[rs].locais[id];
const aguas = embaixo.marcos.filter(m => m.embaixo && /^Lago|água/.test(m.especie));

export const localidades = [
    ...A.REINOS.flatMap(r => r.assentamentos.map((a, i) => { const rs = A.slug(r.nome), id = A.slug(a.nome); return { chave: `local/${rs}/${id}`, rs, id, nome: a.nome, onde: 'locais', xy: ponto(rs, id), capital: !i }; })),
    ...embaixo.cidades.flatMap(c => [c, ...c.vilas].map(v => ({ chave: v.chave, rs: c.reino, id: v.chave.split('/')[1], nome: v.nome, onde: 'baixo', xy: ponto(c.reino, v.local || A.slug(A.REINOS.find(r => A.slug(r.nome) === c.reino).assentamentos[0].nome)), baixo: true })))
];

export function contexto(l) {
    const saidas = localidades.filter(o => o !== l && Boolean(o.baixo) === Boolean(l.baixo))
        .map(o => ({ chave: o.chave, nome: o.nome, xy: o.xy, d: Math.hypot(o.xy[0] - l.xy[0], o.xy[1] - l.xy[1]), rumo: Math.atan2(o.xy[1] - l.xy[1], o.xy[0] - l.xy[0]) })).sort((a, b) => a.d - b.d).slice(0, 7);
    if (!l.baixo) A.viagensDeCima(chao, l.xy, saidas.map(s => s.xy), 'pe').forEach((v, i) => { saidas[i].agua = /barco/.test(v.como); });
    const doReino = A.PLANTA_DE[l.rs];
    return A.contextoDaPlanta({ ...doReino[l.onde][l.id], nomes: doReino.nomes, chave: l.chave }, { chao, xy: l.xy, saidas, baixo: Boolean(l.baixo), capital: Boolean(l.capital), aguas: l.baixo ? aguas : [] });
}

export function conferir(l) {
    const ctx = contexto(l), p = A.planta(ctx), erros = [];
    const fora = q => !q || !q.every(Number.isFinite) || Math.max(...q.map(Math.abs)) > p.L;
    const postos = p.pinos.filter(x => !x.comum);
    if (postos.length !== ctx.lugares.length) erros.push(`${ctx.lugares.length} lugares e ${postos.length} pinos`);
    if (new Set(p.pinos.map(x => x.id)).size !== p.pinos.length) erros.push('pinos com o mesmo endereço');
    for (const x of p.pinos) if (fora(x.p)) erros.push(`${x.nome} fora da folha`);
    for (const s of p.saidas) if (fora(s.p)) erros.push(`saída para ${s.nome} fora da folha`);
    for (const [nome] of ctx.ruas) if (!p.vias.some(v => v.nome === nome)) erros.push(`rua sem traçado: ${nome}`);
    for (const [nome] of p.casas.length > 200 ? ctx.bairros : []) if (!p.bairros.some(b => b.nome === nome)) erros.push(`bairro sem chão: ${nome}`);
    if (p.casas.length < Math.min(6, ctx.pop / 10)) erros.push(`${p.casas.length} casas para ${ctx.pop} pessoas`);
    const dentro = p.pinos.filter(x => !x.fora);
    for (const x of dentro.slice(1, 10)) if (!A.trajetoNaPlanta(p, dentro[0], x)) erros.push(`sem caminho até ${x.nome}`);
    return { planta: p, erros };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const [de = 0, ate = localidades.length] = process.argv.slice(2).map(Number);
    let ruins = 0;
    for (const l of localidades.slice(de, ate)) {
        const { erros } = conferir(l);
        if (erros.length) { ruins++; console.error(`${l.chave}: ${erros.join('; ')}`); }
    }
    console.log(`${localidades.slice(de, ate).length} plantas, ${ruins} com problema`);
    process.exitCode = ruins ? 1 : 0;
}
