import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { RAIZ, carregar, existe, ler } from './carregar.mjs';

const TIPOS_CURADOS = ['personagem', 'deus', 'organizacao', 'item', 'criatura', 'conceito'];
const SEM_VARREDURA = new Set(['livros/apendice-reinos.md', 'livros/apendice-ruas.md']);
const LIMITE_LOCAIS = 24;

const limpar = md => md.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*`]/g, '').replace(/^✦\s*/, '').replace(/\s+/g, ' ').trim();
const cortar = (txt, n) => txt.length <= n ? txt : `${txt.slice(0, txt.lastIndexOf(' ', n - 1)).replace(/[,;:.]$/, '')}…`;
const escaparRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const emJs = (nome, valor) => `Aedros.${nome} = ${JSON.stringify(valor)};\n`;

function livroDasRuas(A, ruas) {
    const lista = l => l.map(([nome, nota]) => `- **${nome}**: ${nota}`).join('\n');
    const bloco = ({ nome, tipo, bairros = [], ruas: vias = [] }) => `### ${nome} · *${tipo}*\n\n${bairros.length ? `**Bairros**\n\n${lista(bairros)}\n\n` : ''}**Ruas**\n\n${lista(vias)}\n`;
    const lugar = l => `- **${l.nome}** *(${l.tipo})*: ${l.desc}${[['onde', 'Onde fica'], ['dono', 'Quem responde'], ['oferta', 'Oferta'], ['quando', 'Quando'], ['gancho', 'Gancho']].filter(([c]) => l[c]).map(([c, r]) => `\n  *${r}:* ${l[c]}`).join('')}`;
    const partes = A.REINOS.map(r => {
        const { locais, baixo } = ruas[A.slug(r.nome)];
        const embaixo = Object.values(baixo).map(v => `${bloco({ ...v, tipo: `${v.tipo} de baixo` })}${v.lugares.length ? `\n**Lugares**\n\n${v.lugares.map(lugar).join('\n')}\n` : ''}`);
        return `## ${r.nome}\n\n${[...Object.values(locais).map(bloco), ...embaixo].join('\n')}`;
    });
    return `# Apêndice: Ruas e Bairros\n\n✦ As ruas e os bairros com nome de cada localidade de Aedros, em cima e embaixo. A planta desenhada\nde cada uma está no [mapa](../mapa.html): escolha a localidade e toque em **Ver as ruas**. As lojas e os\nmarcos da superfície estão no [apêndice dos reinos](apendice-reinos.md); os do subterrâneo, aqui.\n\n${partes.join('\n')}`;
}

export function gerar(A = carregar()) {
    const documentos = A.DOCS.flatMap(g => g.items.map(d => ({ ...d, grupo: g.group })))
        .filter(d => existe(d.file)).map(d => ({ ...d, md: ler(d.file) }));
    const varridos = documentos.filter(d => !SEM_VARREDURA.has(d.file));
    const curados = TIPOS_CURADOS.flatMap(t => A.dados[t] || []);
    const territorio = A.territorio(A.REINOS);
    const embaixo = A.subterraneo(ler('livros/apendice-mundo-de-baixo.md'), ler('livros/apendice-relevo.md'), A.REINOS, A.MAPA.caminhosDeBaixo, A.RELEVO, A.ENTRADAS);
    const eras = A.CRONOLOGIA.map(e => ({ ...e, id: A.slug(e.title), nome: A.nomeDaEra(e) }));

    const principal = curados.map(v => ({
        i: v.chave, n: v.nome, t: v.tipo, s: v.epiteto, r: cortar(limpar(v.resumo || ''), 260),
        a: v.aliases, g: v.etiquetas
    }));
    for (const x of territorio.filter(x => x.tipo === 'reino')) {
        principal.push({ i: x.chave, n: x.reg.nome, t: 'reino', s: A.reinoDoEixo(x.reg.eixo), r: cortar(limpar(x.reg.resumo), 260) });
    }

    const contagem = new Map();
    for (const x of territorio) contagem.set(x.reg.nome, (contagem.get(x.reg.nome) || 0) + 1);
    const tomados = new Set(principal.flatMap(v => [v.n, ...(v.a || [])]));
    const todoTexto = varridos.map(d => d.md).join('\n');
    const locais = [];
    for (const x of territorio.filter(x => x.tipo !== 'reino')) {
        const v = {
            i: x.chave, n: x.reg.nome, t: x.tipo,
            s: x.tipo === 'local' ? `${x.reg.tipo} em ${x.reino.nome}`
                : `${x.tipo === 'gente' ? x.reg.papel : x.reg.tipo}, ${x.local.nome}${x.local.nome === x.reino.nome ? '' : ` (${x.reino.nome})`}`
        };
        const citado = contagem.get(v.n) === 1 && !tomados.has(v.n) && todoTexto.includes(`**${v.n}**`);
        if (citado) principal.push({ ...v, r: cortar(limpar(x.reg.fundacao || x.reg.desc || x.reg.sobre || ''), 260) });
        else locais.push(v);
    }
    for (const c of embaixo.cidades) {
        principal.push({ i: c.chave, n: c.nome, t: 'baixo', s: `Cidade sob ${c.sob}`, r: cortar(limpar(c.origem), 260) });
        for (const v of c.vilas) locais.push({ i: v.chave, n: v.nome, t: 'baixo', s: `Vila sob ${v.sob}, em ${c.sob}` });
    }
    const ruas = {};
    const CAMPOS_DO_LUGAR = ['nome', 'tipo', 'nivel', 'zona', 'onde', 'distancia', 'desc', 'dono', 'oferta', 'precos', 'quando', 'reputacao', 'rumor', 'gancho', 'segredo'];
    const enxuto = (l, id) => ({ id, ...Object.fromEntries(CAMPOS_DO_LUGAR.filter(c => l[c]).map(c => [c, l[c]])) });
    for (const x of territorio) {
        const rs = A.slug(x.reino.nome), feito = A.RUAS?.[rs] || { locais: {}, baixo: {}, nomes: [] };
        const doReino = ruas[rs] ||= { nomes: feito.nomes, locais: {}, baixo: {} };
        const id = x.chave.split('/')[2];
        if (x.tipo === 'local') doReino.locais[id] = { ...Object.fromEntries(['nome', 'tipo', 'regiao', 'populacao', 'economia', 'arquitetura'].map(c => [c, x.reg[c]])), ...feito.locais[id], lugares: [], gente: [] };
        if (x.tipo === 'lugar') doReino.locais[id].lugares.push(enxuto(x.reg, x.chave.split('/')[3]));
        if (x.tipo === 'gente') doReino.locais[id].gente.push([x.chave.split('/')[3], x.reg.nome, x.reg.papel]);
    }
    for (const c of embaixo.cidades) for (const v of [c, ...c.vilas]) {
        const id = v.chave.split('/')[1], feito = A.RUAS?.[c.reino]?.baixo[id] || {};
        const lugares = (feito.lugares || []).map((l, n, todos) => enxuto(l, A.slug(l.nome) + (todos.findIndex(o => o.nome === l.nome) < n ? `-${n}` : '')));
        ruas[c.reino].baixo[id] = { nome: v.nome, tipo: v.sob === c.sob && v === c ? 'Cidade' : 'Vila', populacao: v.populacao, economia: v.economia || v.vive, lugar: v.lugar || v.texto, ruas: feito.ruas, bairros: feito.bairros, lugares, gente: [] };
        for (const l of lugares) locais.push({ i: `${v.chave}/${l.id}`, n: l.nome, t: 'baixo', s: `${l.tipo} em ${v.nome}, embaixo` });
    }
    for (const m of embaixo.marcos) locais.push({ i: m.chave, n: m.nome, t: 'relevo', s: `${m.especie} ${m.onde}` });
    for (const c of embaixo.caminhos) locais.push({ i: c.chave, n: c.nome, t: 'relevo', s: 'Caminho do mundo de baixo' });
    for (const e of eras) principal.push({ i: `era/${e.id}`, n: e.nome, t: 'era', s: A.plural(e.events.length, 'acontecimento', 'acontecimentos') });
    for (const d of documentos) principal.push({ i: `documento/${A.slug(d.file.replace(/\.md$/, ''))}`, n: d.title, t: 'documento', s: d.grupo, url: A.urlDoc(d.file) });

    const nomes = new Map();
    const conflitos = [];
    const registroDe = new Map(curados.map(v => [v.chave, v]));
    for (const v of principal) {
        if (v.t === 'era' || v.t === 'documento') continue;
        const reg = registroDe.get(v.i);
        for (const n of (reg && reg.mencoes) || [v.n, ...(v.a || [])]) {
            if (nomes.has(n) && nomes.get(n) !== v.i) conflitos.push([n, nomes.get(n), v.i]);
            else nomes.set(n, v.i);
        }
    }
    const busca = new RegExp(`(?<![\\p{L}\\p{N}])(?:${[...nomes.keys()].sort((a, b) => b.length - a.length).map(escaparRegex).join('|')})(?![\\p{L}\\p{N}])`, 'gu');
    const citados = txt => new Set([...txt.matchAll(busca)].map(m => nomes.get(m[0])));

    const lig = {};
    const de = chave => lig[chave] ??= { r: [], d: [], e: [], l: [], n: 0, v: [] };
    for (const v of curados) for (const r of v.relacoes || []) {
        if (!de(v.chave).r.some(x => x[0] === r.com && x[1] === r.como)) de(v.chave).r.push([r.com, r.como]);
        if (r.inverso && !de(r.com).r.some(x => x[0] === v.chave)) de(r.com).r.push([v.chave, r.inverso]);
    }

    const juntos = new Map();
    const anotar = (conjunto, peso) => {
        const lista = [...conjunto];
        if (lista.length > 30) return;
        for (const a of lista) for (const b of lista) if (a !== b) {
            const m = juntos.get(a) || juntos.set(a, new Map()).get(a);
            m.set(b, (m.get(b) || 0) + peso / Math.sqrt(lista.length));
        }
    };
    varridos.forEach((d, n) => {
        const linhas = d.md.split('\n');
        const secoes = A.secoes(d.md).filter(s => s.nivel <= 3);
        secoes.forEach((s, k) => {
            const trecho = linhas.slice(s.linha, secoes[k + 1]?.linha).join('\n');
            const achados = citados(trecho);
            anotar(achados, 1);
            for (const chave of achados) de(chave).d.push([n, s.id, s.texto]);
        });
    });
    for (const e of eras) e.events.forEach(([quando, texto], n) => {
        const achados = citados(`${quando} ${texto}`);
        anotar(achados, 2);
        for (const chave of achados) de(chave).e.push([e.id, n]);
    });
    for (const x of territorio) {
        const { npcs, assentamentos, lugares, rotas, ...proprio } = x.reg;
        const achados = citados(Object.values(proprio).flat().filter(t => typeof t === 'string').join('\n'));
        achados.delete(x.chave);
        achados.delete(`reino/${A.slug(x.reino.nome)}`);
        for (const chave of achados) {
            const g = de(chave);
            g.n++;
            if (g.l.length < LIMITE_LOCAIS) g.l.push([x.chave, x.reg.nome, x.tipo === 'reino' ? 'Reino' : x.local && x.local.nome !== x.reino.nome ? `${x.local.nome}, ${x.reino.nome}` : x.reino.nome]);
        }
    }
    for (const [chave, g] of Object.entries(lig)) {
        const diretos = new Set(g.r.map(r => r[0]));
        g.v = [...(juntos.get(chave) || [])].filter(([k]) => !diretos.has(k)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10).map(x => x[0]);
    }

    const semMarca = txt => String(txt || '').replace(/[*✦]/g, '').trim();
    const paradas = (r, rota) => r.assentamentos.filter(a => rota.liga.includes(a.nome))
        .sort((a, b) => rota.liga.indexOf(a.nome) - rota.liga.indexOf(b.nome)).map(a => A.slug(a.nome));
    const mapaReinos = {
        reinos: Object.fromEntries(A.REINOS.map(r => [A.slug(r.nome), {
            eixo: r.eixo,
            deuses: semMarca(r.deuses).split(',').map(d => d.trim()),
            locais: Object.fromEntries(r.assentamentos.map(a => [A.slug(a.nome), [a.tipo, semMarca(a.fundacao || a.regiao), ...[a.regiao, a.populacao, a.economia, a.cultura].map(semMarca)]])),
            estradas: (r.rotas || []).map(t => [t.nome, paradas(r, t), /marítim|fluvial|barc|rota costeira/i.test(t.tipo)]).filter(([, l]) => l.length > 1)
        }])),
        rotas: A.LIGACOES.map(l => ({ nome: l.nome, tipo: l.tipo, agua: /^[^,]*? de barco/.test(l.duracao.replace(/ (a pé|de carroça|de carruagem|de trenó).*/, '')), pontas: l.pontas.map(p => [A.slug(p.reino), p.reino, A.slug(p.local)]) }))
    };

    // O que cada estrada tem de água: quantas pontes, e quanto se vai de barco. É o aviso da página dos reinos.
    const NUMERO = ['', 'uma ponte', 'duas pontes', 'três pontes', 'quatro pontes', 'cinco pontes', 'seis pontes'];
    const naAgua = trechos => {
        const p = trechos.filter(Boolean).flat(), pontes = p.filter(t => t.letra === 'p').length, barco = p.filter(t => 'bc'.includes(t.letra)).reduce((s, t) => s + A.comprimentoDe(t.p), 0);
        const texto = [NUMERO[pontes] ?? `${pontes} pontes`, barco > 1 && `barco por ${A.distancia(barco)}`].filter(Boolean).join(' e ');
        return texto && texto[0].toUpperCase() + texto.slice(1);
    };
    const pares = l => l.slice(1).map((p, i) => [l[i], p]);
    const travessias = Object.fromEntries([
        ...Object.entries(mapaReinos.reinos).flatMap(([rs, r]) => r.estradas.map(([nome, l, agua]) => [`${rs}/${nome}`, naAgua(pares(l).map(([a, b]) => A.estradaEntre(`${rs}/${a}`, `${rs}/${b}`, agua ? 'mar' : 'terra')))])),
        ...mapaReinos.rotas.map(({ nome, pontas }) => { const l = pontas.map(p => p[0]); return [nome, naAgua(l.slice(1).map(p => A.estrada('rotas', `${A.slug(nome)}:${l[0]}|${p}`)))]; })
    ].filter(([, texto]) => texto));

    return {
        conflitos, principal, locais, embaixo, ligacoes: lig,
        arquivos: {
            'gerado/indice.js': emJs('indice', principal),
            'gerado/indice-locais.js': emJs('indiceLocais', locais),
            'gerado/interiores.js': emJs('interiores', territorio.filter(x => x.tipo === 'lugar').map(x => [x.chave.slice(6), x]).filter(([c, x]) => A.salaDe(c, x.reg, x.local.tipo))
                .map(([c, x]) => [c, x.reg.nome, x.reg.tipo, x.local.nome])),
            'gerado/mapa-reinos.js': emJs('MAPA_REINOS', mapaReinos),
            'gerado/travessias.js': emJs('TRAVESSIAS', travessias),
            'gerado/subterraneo.js': emJs('SUBTERRANEO', { ...embaixo, descritos: undefined }),
            ...Object.fromEntries(Object.entries(ruas).map(([rs, v]) => [`gerado/ruas/${rs}.js`, `(Aedros.PLANTA_DE ||= {})['${rs}'] = ${JSON.stringify(v)};\n`])),
            'livros/apendice-ruas.md': livroDasRuas(A, ruas),
            'gerado/ligacoes.js': emJs('ligacoes', { docs: varridos.map(d => [d.file, d.title]), de: lig })
        }
    };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const { arquivos, conflitos, principal, locais } = gerar();
    mkdirSync(path.join(RAIZ, 'gerado/ruas'), { recursive: true });
    for (const [nome, texto] of Object.entries(arquivos)) {
        writeFileSync(path.join(RAIZ, nome), texto);
        console.log(`${nome}: ${(texto.length / 1024).toFixed(0)} KB`);
    }
    console.log(`${principal.length} verbetes principais, ${locais.length} lugares e habitantes`);
    for (const [nome, a, b] of conflitos) console.warn(`Nome repetido: "${nome}" em ${a} e ${b}`);
    if (conflitos.length) process.exitCode = 1;
}
