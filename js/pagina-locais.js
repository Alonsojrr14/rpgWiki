(async function () {
    const A = window.Aedros;
    const raiz = document.querySelector('main');
    raiz.innerHTML = '<p class="carregando">Abrindo os reinos…</p>';
    try {
        await Promise.all(['locais.js', 'gerado/ligacoes.js', 'gerado/subterraneo.js', 'dados/cronologia.js', 'js/dentro-quais.js'].map(A.script));
        await Promise.allSettled(['dados/personagens.js', 'dados/organizacoes.js'].map(A.script));
    } catch {
        raiz.innerHTML = '<div class="vazio"><h1>Os reinos não carregaram</h1><p>Verifique a conexão e recarregue a página.</p></div>';
        return;
    }
    const territorio = A.territorio(REINOS);
    const porChave = new Map(territorio.map(x => [x.chave, x]));
    const reinos = territorio.filter(x => x.tipo === 'reino');
    const filhos = (tipo, prefixo) => territorio.filter(x => x.tipo === tipo && x.chave.startsWith(`${prefixo}/`));
    const slugReino = r => A.slug(r.nome);
    let aqui = null;
    const fmt = txt => A.ligarNomes(A.linhaMd(txt), aqui);

    const ESPECIAIS = { estradas: 'Estradas', saidas: 'Saídas', gente: 'Gente', ganchos: 'Ganchos' };
    const NIVEIS = ['Especial', 'Importante', 'Relevante', 'Comum'];
    const LINHAS_LUGAR = [['onde', 'Onde fica'], ['distancia', 'Distância'], ['dono', 'Quem responde'], ['oferta', 'Oferta'], ['precos', 'Preços'], ['quando', 'Quando'],
        ['reputacao', 'Reputação'], ['rumor', 'Dizem que'], ['gancho', 'Gancho'], ['segredo', 'Segredo']];
    const FICHA_LOCAL = [['populacao', 'População'], ['fundacao', 'Origem'], ['economia', 'Economia'], ['cultura', 'Cultura'],
        ['arquitetura', 'Arquitetura'], ['relacao', 'Relação com o reino'], ['mesa', 'Nas sessões'], ['gente', 'Gente daqui']];
    const TITULO = 'Reinos e lugares | Aedros';

    const pares = lista => lista.length ? `<dl class="pares">${lista.map(([r, v]) => `<div><dt>${r}</dt><dd>${fmt(v)}</dd></div>`).join('')}</dl>` : '';
    const comRotulo = (campos, reg) => pares(campos.filter(([c]) => reg[c]).map(([c, r]) => [r, reg[c]]));
    const idDe = chave => `v-${chave.split('/').pop()}`;

    function lugarHtml(x, onde = '') {
        const l = x.reg;
        return `<article class="lugar" data-tipo="lugar" data-nivel="${A.slug(l.nivel || '')}" id="${idDe(x.chave)}">
            <header><h4><a href="${A.url(x.chave)}">${A.esc(l.nome)}</a></h4><p>${A.esc(l.tipo)}${l.nivel && l.nivel !== 'Comum' ? ` <span class="nivel">${A.esc(l.nivel)}</span>` : ''}${onde}</p></header>
            <p>${fmt(l.desc)}</p>${comRotulo(LINHAS_LUGAR, l)}${A.salaDe(x.chave.slice(6), l, x.local.tipo) ? `<p class="entrar"><a class="botao" href="${A.urlDeDentro(x.chave.slice(6))}">Entrar em 3D</a></p>` : ''}</article>`;
    }
    function genteHtml(x, onde = '') {
        const n = x.reg;
        return `<article class="lugar" data-tipo="gente" id="${idDe(x.chave)}">
            <header><h4><a href="${A.url(x.chave)}">${A.esc(n.nome)}</a></h4><p>${A.esc(n.papel)}${onde}</p></header>
            ${n.sobre ? `<p>${fmt(n.sobre)}</p>` : ''}${pares([['Aparência', n.aparencia], ['Jeito', n.traco], ['Gancho', n.gancho]].filter(([, v]) => v))}</article>`;
    }
    const grade = (titulo, html) => html.length ? `<section><h3>${titulo} <small>${html.length}</small></h3><div class="lugares">${html.join('')}</div></section>` : '';

    const linkLocal = (r, nome) => {
        const chave = `local/${slugReino(r)}/${A.slug(nome)}`;
        return porChave.has(chave) ? `<a href="${A.url(chave)}">${A.esc(nome)}</a>` : `<span>${A.esc(nome)}</span>`;
    };
    function rotaHtml(r, rota) {
        const paradas = r.assentamentos.filter(a => rota.liga.includes(a.nome));
        return `<article class="rota"><header><h4>${A.esc(rota.nome)}</h4><p>${A.esc(rota.tipo)}</p></header>
            ${paradas.length > 1 ? `<p class="trilho">${paradas.map(a => linkLocal(r, a.nome)).join('')}</p>` : ''}
            <p>${fmt(rota.desc)}</p>${comRotulo([['liga', 'Liga'], ['agua', 'Na água'], ['perigo', 'Perigo']], { ...rota, agua: A.TRAVESSIAS[`${slugReino(r)}/${rota.nome}`] })}</article>`;
    }
    function saidaHtml(l) {
        return `<article class="rota"><header><h4>${A.esc(l.nome)}</h4><p>${A.esc(l.tipo)}</p></header>
            <p class="trilho">${l.pontas.map(p => `<span><small>${A.esc(p.reino)}</small>${linkLocal(REINOS.find(r => r.nome === p.reino), p.local)}</span>`).join('')}</p>
            <p>${fmt(l.desc)}</p>${comRotulo([['duracao', 'Viagem'], ['agua', 'Na água'], ['carga', 'O que circula'], ['perigo', 'Perigo']], { ...l, agua: A.TRAVESSIAS[l.nome] })}</article>`;
    }

    function menuDoReino(r, atual) {
        const rs = slugReino(r);
        const ligs = LIGACOES.filter(l => l.pontas.some(p => p.reino === r.nome));
        const item = (href, id, nome, sub) => `<li><a href="${href}"${id === atual ? ' aria-current="page"' : ''}>${A.esc(nome)}${sub ? ` <small>${A.esc(sub)}</small>` : ''}</a></li>`;
        const aba = (id, n) => n ? item(`locais.html?reino=${rs}&aba=${id}`, id, ESPECIAIS[id], String(n)) : '';
        return `<nav class="reino-menu" aria-label="Dentro de ${A.esc(r.nome)}">
            ${A.escolha({ nome: 'reino', id: 'troca-reino', rotulo: 'Reino', valor: rs, opcoes: [...REINOS].sort((a, b) => a.nome.localeCompare(b.nome, 'pt')).map(k => [slugReino(k), k.nome, A.emblema({ i: `reino/${slugReino(k)}` }, 'mini')]) })}
            <details${matchMedia('(min-width: 68rem)').matches ? ' open' : ''}><summary>Localidades e abas</summary><ul>
                ${item(`locais.html?reino=${rs}`, 'geral', 'Visão geral', '')}
                ${aba('gente', r.assentamentos.reduce((n, a) => n + (a.npcs || []).length, 0))}${aba('estradas', (r.rotas || []).length)}${aba('saidas', ligs.length)}${aba('ganchos', (r.ganchos || []).length)}
            </ul><h2>Localidades</h2><ul>${r.assentamentos.map(a => item(A.url(`local/${rs}/${A.slug(a.nome)}`), A.slug(a.nome), a.nome, a.tipo)).join('')}</ul></details></nav>`;
    }

    const cidadeSob = rs => A.SUBTERRANEO.cidades.find(c => c.reino === rs);
    function embaixoHtml(c, rs) {
        if (!c) return '';
        const cidade = cidadeSob(rs);
        const texto = c === cidade ? [c.lugar, c.entrada && `Entrada: ${c.entrada[0].toLowerCase()}${c.entrada.slice(1)}`].filter(Boolean) : [c.texto, `**Vive de:** ${c.vive}`, `**Costume:** ${c.costume}`, `**Quem procurar:** ${c.procurar}`];
        return `<section><h2>Embaixo</h2><div class="embaixo" style="background-image:url(${A.vista(rs, true)})"><h3>${A.esc(c.nome)}</h3>${texto.map(t => `<p>${fmt(t)}</p>`).join('')}
            <div class="acoes"><a class="botao" href="${A.url(c.chave)}">Ver no mapa de baixo</a><a class="botao" href="${A.urlDoc('livros/apendice-mundo-de-baixo.md', cidade.secao)}">Ler no livro</a></div></div></section>`;
    }

    function capaDe(x, local, aba) {
        const r = x.reg;
        const rs = slugReino(r);
        const trilha = A.trilha([['Reinos', 'locais.html'], [r.nome, A.url(x.chave)], ...(local ? [[local.reg.nome]] : aba ? [[ESPECIAIS[aba]]] : [])]);
        const mapa = url => `<p class="acoes-capa"><a class="botao" href="${url}">${A.icone('mapa')}Ver no mapa</a></p>`;
        const comum = { trilha, fundo: A.vista(rs), emblema: A.emblema({ i: x.chave }, 'grande') };
        if (local) return A.capa({ ...comum, selo: `${A.esc(local.reg.tipo)} de ${A.esc(r.nome)}`, nome: local.reg.nome, epiteto: local.reg.regiao ? fmt(local.reg.regiao) : '', extra: `<p class="acoes-capa"><a class="botao forte" href="${ruasNoMapa(local.chave)}">${A.simbolo('delapouite/trail')}Ver as ruas</a><a class="botao" href="mapa.html?reino=${rs}&em=${local.chave.split('/')[2]}">${A.icone('mapa')}Ver no mapa</a></p>`, tipo: 'local' });
        if (aba) return A.capa({ ...comum, selo: A.reinoDoEixo(r.eixo), nome: `${ESPECIAIS[aba]} de ${r.nome}`, tipo: 'reino' });
        return A.capa({ ...comum, selo: A.reinoDoEixo(r.eixo), nome: r.nome, epiteto: fmt(r.resumo), extra: mapa(`mapa.html?reino=${rs}`), tipo: 'reino' });
    }

    function paginaReino(x) {
        const r = x.reg;
        const rs = slugReino(r);
        const daqui = ['personagem', 'organizacao'].flatMap(t => (A.dados[t] || []).filter(v => v.reino === x.chave)).map(v => A.porChave().get(v.chave)).filter(Boolean);
        return `${pares([['Divindades', r.deuses], ['Governo', r.governo], ['Economia', r.economia], ['Gente e costume', r.povo]])}
            ${embaixoHtml(cidadeSob(rs), rs)}
            ${daqui.length ? `<section><h2>Quem marcou ${A.esc(r.nome)}</h2><ul class="cartoes">${daqui.map(A.cartao).join('')}</ul></section>` : ''}
            <section><h2>Localidades</h2><ul class="locais-lista">${r.assentamentos.map(a => `<li>${A.desenho(A.desenhoDoTipo(a.tipo))}<a class="nome" href="${A.url(`local/${rs}/${A.slug(a.nome)}`)}">${A.esc(a.nome)}</a><small>${A.esc(a.tipo)}, ${A.esc(a.populacao)}</small><p>${fmt(a.fundacao || a.regiao)}</p></li>`).join('')}</ul></section>
            ${A.secoesLigadas(x.chave)}`;
    }

    const ruasNoMapa = chave => { const [, rs, id] = chave.split('/'); return `mapa.html?reino=${rs}&em=${id}&ruas=sim`; };
    async function porRuas(chave) {
        const [, rs, id] = chave.split('/');
        const secao = raiz.querySelector('.ruas');
        await A.script(`gerado/ruas/${rs}.js`);
        const { ruas = [], bairros = [] } = A.PLANTA_DE[rs].locais[id];
        const lista = l => `<dl class="pares">${l.map(([nome, nota]) => `<div><dt>${A.esc(nome)}</dt><dd>${fmt(nota)}</dd></div>`).join('')}</dl>`;
        secao.innerHTML = `${bairros.length ? `<h3>Bairros <small>${bairros.length}</small></h3>${lista(bairros)}` : ''}<h3>Ruas <small>${ruas.length}</small></h3>${lista(ruas)}`;
        secao.hidden = !ruas.length;
    }

    function paginaLocal(x) {
        const a = x.reg;
        const r = x.reino;
        const prefixo = x.chave.split('/').slice(1).join('/');
        const lugares = filhos('lugar', `lugar/${prefixo}`).sort((p, q) => NIVEIS.indexOf(p.reg.nivel) - NIVEIS.indexOf(q.reg.nivel));
        const rotas = (r.rotas || []).filter(t => t.liga.includes(a.nome));
        const [, rs, id] = x.chave.split('/');
        return `${comRotulo(FICHA_LOCAL, a)}
            ${embaixoHtml(cidadeSob(rs).vilas.find(v => v.local === id), rs)}
            ${grade('Gente', filhos('gente', `gente/${prefixo}`).map(n => genteHtml(n)))}
            ${grade('No núcleo', lugares.filter(l => (l.reg.zona || 'Núcleo') === 'Núcleo').map(l => lugarHtml(l)))}
            ${grade('Arredores', lugares.filter(l => l.reg.zona === 'Arredores').map(l => lugarHtml(l)))}
            <section class="ruas" hidden></section>
            ${rotas.length ? `<section><h3>Como se chega <small>${rotas.length}</small></h3><div class="rotas">${rotas.map(t => rotaHtml(r, t)).join('')}</div></section>` : ''}
            ${A.ligacoes.de[x.chave] ? A.secoesLigadas(x.chave) : ''}`;
    }

    function paginaAba(r, aba) {
        const rs = slugReino(r);
        if (aba === 'estradas') return `<div class="rotas">${r.rotas.map(t => rotaHtml(r, t)).join('')}</div>`;
        if (aba === 'saidas') return `<div class="rotas">${LIGACOES.filter(l => l.pontas.some(p => p.reino === r.nome)).map(saidaHtml).join('')}</div>`;
        if (aba === 'gente') return `${r.assentamentos.map(a => grade(A.esc(a.nome), filhos('gente', `gente/${rs}/${A.slug(a.nome)}`).map(n => genteHtml(n)))).join('')}`;
        return `<ul class="ganchos">${r.ganchos.map(g => `<li>${fmt(g)}</li>`).join('')}</ul>`;
    }

    const contar = tipo => territorio.filter(x => x.tipo === tipo).length;
    const abertura = () => `<header class="abertura"><h1>Os 26 reinos de Aedros</h1>
        <p>${A.plural(contar('local'), 'localidade', 'localidades')}, ${A.plural(contar('lugar'), 'lugar', 'lugares')} e ${A.plural(contar('gente'), 'habitante', 'habitantes')} com nome, cada um dentro do seu reino. Cada reino tem também uma cidade espelho no <a href="mapa.html?nivel=subterraneo">mundo de baixo</a>.</p></header>`;
    const formBusca = q => `<form class="filtros busca-funda" role="search">${A.entrada({ nome: 'q', rotulo: 'Buscar no texto de todos os reinos', valor: q, dica: 'ofício, mercadoria, rumor, pessoa…' })}<button class="botao" type="submit">Buscar</button></form>`;

    const inicio = () => `${abertura()}${formBusca('')}${Object.entries(A.EIXOS).map(([e, nome]) => `<section class="grupo"><h2>${nome}</h2><ul class="cartoes">${reinos.filter(x => x.reg.eixo === e).map(x => {
        const v = A.porChave().get(x.chave);
        return A.cartao({ ...v, s: `${x.reg.assentamentos.length} localidades, ${x.reg.lugares.length} lugares` });
    }).join('')}</ul></section>`).join('')}`;

    let textoFundo;
    function achados(q) {
        textoFundo ||= territorio.filter(x => x.tipo === 'lugar' || x.tipo === 'gente').map(x => ({ x, t: A.semAcento(Object.values(x.reg).filter(v => typeof v === 'string').join(' ')) }));
        const palavras = A.semAcento(q).split(/\s+/).filter(Boolean);
        const lista = textoFundo.filter(o => palavras.every(p => o.t.includes(p))).map(o => o.x);
        const LIMITE = 60;
        const onde = x => `, <a href="${A.url(`local/${slugReino(x.reino)}/${A.slug(x.local.nome)}`)}">${A.esc(x.local.nome)}</a> em ${A.esc(x.reino.nome)}`;
        return `${abertura()}${formBusca(q)}<p class="contagem" role="status">${lista.length ? `${A.plural(lista.length, 'resultado', 'resultados')} para “${A.esc(q)}”${lista.length > LIMITE ? `, mostrando os ${LIMITE} primeiros` : ''}` : ''}</p>
            ${lista.length ? `<div class="lugares">${lista.slice(0, LIMITE).map(x => (x.tipo === 'gente' ? genteHtml : lugarHtml)(x, onde(x))).join('')}</div>`
                : `<div class="vazio"><h2>Nada com “${A.esc(q)}”</h2><p>Tente uma palavra só, ou parte dela.</p><a class="botao" href="locais.html">Ver os 26 reinos</a></div>`}`;
    }

    function pintar() {
        const p = new URLSearchParams(location.search);
        const antigo = decodeURIComponent(location.hash.slice(1).split('/')[0]);
        const doAntigo = !p.has('reino') && antigo && reinos.find(x => x.reg.nome === antigo);
        if (doAntigo) history.replaceState(null, '', A.url(doAntigo.chave));
        const rs = doAntigo ? doAntigo.chave.split('/')[1] : p.get('reino');
        const x = porChave.get(`reino/${rs}`);
        const q = (p.get('q') || '').trim();
        aqui = null;

        if (!x) {
            document.title = TITULO;
            raiz.innerHTML = (rs ? `<p class="aviso">Não existe reino com o endereço “${A.esc(rs)}”.</p>` : '') + (q ? achados(q) : inicio());
            return;
        }
        const r = x.reg;
        const local = p.has('em') ? porChave.get(`local/${rs}/${p.get('em')}`) : null;
        const aba = ESPECIAIS[p.get('aba')] ? p.get('aba') : null;
        aqui = (local || x).chave;
        const nome = local ? local.reg.nome : aba ? ESPECIAIS[aba] : null;
        document.title = `${local && nome !== r.nome ? `${nome}, ${r.nome}` : aba ? `${nome} de ${r.nome}` : r.nome} | Aedros`;
        raiz.innerHTML = `${capaDe(x, local, aba)}
            <div class="reino">${menuDoReino(r, local ? p.get('em') : aba || 'geral')}<div class="reino-corpo prosa">${local ? paginaLocal(local) : aba ? paginaAba(r, aba) : paginaReino(x)}</div></div>`;
        if (local) porRuas(local.chave).catch(() => {});
        document.getElementById('troca-reino').onchange = e => ir(`locais.html?reino=${e.target.value}`);
        A.visitar(nome || r.nome, local ? A.url(local.chave) : A.url(x.chave), local ? 'local' : 'reino');

        const alvo = p.has('ver') && document.getElementById(`v-${p.get('ver')}`);
        if (alvo) {
            alvo.classList.add('achado');
            requestAnimationFrame(() => alvo.scrollIntoView({ block: 'center' }));
        }
    }

    function ir(url) {
        history.pushState(null, '', url);
        pintar();
        if (!new URLSearchParams(location.search).has('ver')) scrollTo({ top: 0, behavior: 'instant' });
        raiz.focus({ preventScroll: true });
    }
    raiz.addEventListener('click', e => {
        const a = e.target.closest('a[href^="locais.html"]');
        if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
        e.preventDefault();
        ir(a.getAttribute('href'));
    });
    raiz.addEventListener('submit', e => {
        if (!e.target.matches('.busca-funda')) return;
        e.preventDefault();
        const q = e.target.q.value.trim();
        ir(`locais.html${q ? `?q=${encodeURIComponent(q)}` : ''}`);
        raiz.querySelector('.busca-funda input')?.focus();
    });
    addEventListener('popstate', pintar);
    pintar();
})();
