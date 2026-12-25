import { readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { RAIZ, carregar, existe, ler } from './carregar.mjs';
import { gerar } from './gerar.mjs';

const TIPOS_CURADOS = ['personagem', 'deus', 'organizacao', 'item', 'criatura', 'conceito'];

export function verificar() {
    const A = carregar();
    const problemas = [];
    const falha = (onde, texto) => problemas.push(`${onde}: ${texto}`);
    const { principal, locais, embaixo, conflitos, arquivos } = gerar(A);
    const chaves = new Set([...principal, ...locais].map(v => v.i));
    const textos = new Map();
    const texto = arquivo => textos.get(arquivo) ?? textos.set(arquivo, existe(arquivo) ? ler(arquivo) : null).get(arquivo);

    for (const [nome, a, b] of conflitos) falha(a, `o nome "${nome}" também está em ${b}`);

    for (const tipo of TIPOS_CURADOS) for (const v of A.dados[tipo] || []) {
        if (!v.id || v.id !== A.slug(v.id)) falha(v.chave, 'id ausente ou fora do padrão (letras minúsculas, números e hífen)');
        if (!v.nome) falha(v.chave, 'sem nome');
        if (!v.resumo) falha(v.chave, 'sem resumo');
        if (!v.epiteto) falha(v.chave, 'sem epiteto');
        if ((A.dados[tipo] || []).filter(x => x.id === v.id).length > 1) falha(v.chave, 'id repetido');
        if (/[\u2013\u2014]/.test(JSON.stringify(v))) falha(v.chave, 'travessão ou traço médio no texto');
        if (v.retrato && !existe(v.retrato)) falha(v.chave, `retrato não existe: ${v.retrato}`);
        for (const r of v.relacoes || []) {
            if (!chaves.has(r.com)) falha(v.chave, `relação com verbete que não existe: ${r.com}`);
            if (!r.como) falha(v.chave, `relação sem papel: ${r.com}`);
        }
        for (const t of v.trechos || []) {
            const md = texto(t.doc);
            if (md === null) falha(v.chave, `documento não existe: ${t.doc}`);
            else if (t.termo && A.termo(md, t.termo) === null) falha(v.chave, `termo não encontrado em ${t.doc}: ${t.termo}`);
            else if (t.secao && A.trecho(md, t.secao) === null) falha(v.chave, `seção não encontrada em ${t.doc}: ${t.secao}`);
        }
    }

    for (const d of A.DOCS.flatMap(g => g.items)) {
        const md = texto(d.file);
        if (md === null) { falha('dados/documentos.js', `arquivo não existe: ${d.file}`); continue; }
        const html = A.markdown(md, d.file).html;
        for (const [, href] of html.matchAll(/<a href="([^"]+)"/g)) {
            const alvo = href.replace(/&#38;|&amp;/g, '&');
            if (/^(https?:|mailto:)/.test(alvo)) continue;
            const interno = alvo.match(/^livros\.html\?doc=([^#]+)(?:#(.+))?$/);
            const arquivo = interno ? decodeURIComponent(interno[1]) : alvo.startsWith('#') ? d.file : decodeURIComponent(alvo.split(/[?#]/)[0]);
            const ancora = interno ? interno[2] : alvo.startsWith('#') ? alvo.slice(1) : null;
            if (!existe(arquivo)) falha(d.file, `link quebrado: ${alvo}`);
            else if (ancora && arquivo.endsWith('.md') && !A.secoes(texto(arquivo)).some(s => s.id === ancora)) falha(d.file, `âncora não existe: ${alvo}`);
        }
    }

    for (const pagina of readdirSync(RAIZ).filter(n => n.endsWith('.html'))) {
        const html = ler(pagina);
        const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
        for (const id of new Set(ids.filter((x, i) => ids.indexOf(x) !== i))) falha(pagina, `id repetido: ${id}`);
        for (const [, ref] of html.matchAll(/(?:href|src)="([^"#?]+)/g)) {
            if (!/^(https?:|mailto:|data:)/.test(ref) && !existe(decodeURIComponent(ref))) falha(pagina, `arquivo não existe: ${ref}`);
        }
        if (/lorem ipsum/i.test(html)) falha(pagina, 'texto de preenchimento');
    }

    const simbolos = [...[...chaves].filter(c => !/^(local|lugar|gente|era|documento|baixo|relevo|caminho)\//.test(c)).map(c => [c, A.SIMBOLOS[c]]), ...Object.entries(A.SIMBOLOS), ...[...A.SIMBOLO_DO_LUGAR, ...A.SIMBOLO_DO_SERVICO].map(([re, s]) => [String(re), s]), ...A.PLANTAS.categorias.map(c => [`categoria/${c.id}`, c.simbolo]),
        ...[...A.VIAGEM.superficie, ...A.VIAGEM.subterraneo].map(m => [`viagem/${m.id}`, m.simbolo])];
    for (const [chave, s] of simbolos) {
        if (!s) falha(chave, 'sem símbolo em dados/simbolos.js');
        else if (!existe(`assets/simbolos/${s.split('/')[1]}.svg`)) falha(chave, `símbolo não baixado: ${s} (rode "node ferramentas/simbolos.mjs")`);
    }

    const reinos = A.REINOS.map(r => [A.slug(r.nome), r]);
    for (const [slug, r] of reinos) {
        const t = A.TERRITORIOS.reinos[slug];
        if (!t) { falha(slug, 'sem território em dados/territorios.js'); continue; }
        const nomes = r.assentamentos.map(a => A.slug(a.nome));
        for (const n of nomes) if (!t.locais[n]) falha(`local/${slug}/${n}`, 'sem lugar no mapa: rode "python ferramentas/mapa/territorios.py"');
        for (const n of Object.keys(t.locais)) if (!nomes.includes(n)) falha('dados/territorios.js', `localidade que não existe mais: ${slug}/${n}`);
        for (const v of [A.vista(slug), A.vista(slug, true)]) if (!existe(v)) falha(slug, `vista não existe: ${v}`);
        const cidades = embaixo.cidades.filter(c => c.reino === slug);
        if (cidades.length !== 1) falha(slug, `deveria ter uma cidade espelho e tem ${cidades.length}`);
        for (const c of cidades) {
            for (const campo of ['populacao', 'origem', 'economia', 'costume', 'lugar', 'entrada']) if (!c[campo]) falha(c.chave, `sem ${campo}`);
            for (const v of c.vilas) if (!nomes.includes(v.local)) falha(v.chave, `fica sob uma localidade que não existe em ${r.nome}: ${v.sob}`);
        }
    }
    const nomesDeMarco = embaixo.marcos.map(m => m.chave);
    for (const n of nomesDeMarco.filter((n, k) => nomesDeMarco.indexOf(n) !== k)) falha(n, 'nome de relevo repetido em dados/relevo.js');
    const curta = (chave, texto, minimo) => { if ((texto || '').length < minimo) falha(chave, `descrição com menos de ${minimo} letras: "${texto || ''}"`); };
    for (const m of embaixo.marcos) curta(m.chave, m.texto, 60);
    for (const c of embaixo.caminhos) curta(c.chave, c.texto, 60);
    for (const c of embaixo.cidades) {
        curta(c.chave, c.origem, 60);
        curta(`entrada/${c.reino}`, c.entrada, 100);
        for (const v of c.vilas) {
            curta(v.chave, v.texto, 100);
            for (const k of ['populacao', 'vive', 'costume', 'procurar']) if (!v[k]) falha(v.chave, `falta o campo ${k}`);
        }
    }
    for (const r of A.REINOS) for (const a of r.assentamentos) curta(`${r.nome}/${a.nome}`, [a.fundacao, a.regiao, a.economia, a.cultura].join(' '), 100);
    for (const m of embaixo.marcos.filter(m => m.embaixo)) {
        const par = embaixo.marcos.find(x => x.chave === m.par);
        if (par && !m.onde.endsWith(par.nome)) falha(m.chave, `o apêndice diz "${m.onde}" e dados/relevo.js diz "${par.nome}"`);
    }
    for (const n of embaixo.descritos) if (!embaixo.marcos.some(m => m.nome === n)) falha(n, 'está no apêndice e falta em dados/relevo.js');
    for (const c of embaixo.cidades) if (!c.boca) falha(c.chave, 'entrada sem lugar no mapa: ponha em dados/relevo.js');
    for (const c of embaixo.caminhos) {
        if (A.TUNEIS[c.nome] && A.trechosDoCaminho(c.nome).length !== c.reinos.length - 1) falha(c.nome, 'o traçado em dados/tuneis.js precisa de um trecho por par de cidades');
        for (const n of c.passa) if (!embaixo.marcos.some(m => m.nome === n && m.embaixo)) falha(c.nome, `passa por um relevo que não existe: ${n}`);
        if (!c.texto) falha(c.nome, 'caminho de baixo sem texto no apêndice');
        if (!A.TUNEIS[c.nome]) falha(c.nome, 'túnel sem traçado em dados/tuneis.js');
    }

    const plantas = [...A.REINOS.flatMap(r => r.assentamentos.map(a => [r, 'locais', A.slug(a.nome)])),
        ...embaixo.cidades.flatMap(c => [c, ...c.vilas].map(v => [A.REINOS.find(r => A.slug(r.nome) === c.reino), 'baixo', v.chave.split('/')[1]]))];
    for (const [r, onde, id] of plantas) {
        const dono = `ruas/${A.slug(r.nome)}/${onde}/${id}`;
        const feito = A.RUAS[A.slug(r.nome)]?.[onde][id];
        if (!feito) { falha(dono, 'localidade sem ruas em dados/ruas'); continue; }
        const nomes = new Set([...feito.ruas, ...(feito.bairros || [])].map(([n]) => n));
        if (feito.ruas.length < 2) falha(dono, 'menos de duas ruas com nome');
        for (const [nome, nota] of [...feito.ruas, ...(feito.bairros || [])]) curta(`${dono}/${nome}`, nota, 30);
        for (const l of feito.lugares || []) {
            if (l.zona !== 'Arredores' && !nomes.has(l.onde)) falha(`${dono}/${l.nome}`, `fica em "${l.onde}", que não é rua nem bairro daqui`);
            curta(`${dono}/${l.nome}`, l.desc, 80);
        }
    }

    for (const [nome, conteudo] of Object.entries(arquivos)) {
        if (!existe(nome) || ler(nome) !== conteudo) falha(nome, 'desatualizado: rode "node ferramentas/gerar.mjs"');
    }
    return problemas;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const problemas = verificar();
    problemas.forEach(p => console.error(p));
    console.log(problemas.length ? `${problemas.length} problema(s)` : 'Tudo certo');
    process.exitCode = problemas.length ? 1 : 0;
}
