(function () {
    const A = window.Aedros;

    const eixoDe = v => Object.keys(A.EIXOS).find(e => A.reinoDoEixo(e) === v.s) || '';

    A.emblema = (v, classe = '') => {
        const chave = v.i || v.chave;
        if (chave.startsWith('reino/')) {
            const reino = A.porChave().get(chave);
            return `<span class="brasao ${classe.replace('pequena', 'pequeno')}" data-eixo="${eixoDe(reino)}" aria-hidden="true">${A.simbolo(A.simboloDe(chave))}</span>`;
        }
        const retrato = v.retrato || (A.registro(chave) || {}).retrato;
        return `<span class="medalha ${classe}" aria-hidden="true">${retrato ? `<img src="${A.esc(retrato)}" alt="" loading="lazy">` : A.simbolo(A.simboloDe(chave))}</span>`;
    };

    A.cartao = v => {
        const reino = v.t === 'reino';
        return `<li class="cartao${reino ? ' paisagem' : ''}" data-tipo="${v.t}">
            ${reino ? `<div class="vista" style="background-image:url(${A.vista(v.i.split('/')[1])})"></div>` : ''}
            ${A.emblema(v)}
            <h3><a href="${v.url || A.url(v.i)}">${A.esc(v.n)}</a></h3>
            <p class="sub">${A.esc(v.s || A.TIPOS[v.t].nome)}</p>
            ${v.r ? `<p class="resumo">${A.esc(v.r)}</p>` : ''}
        </li>`;
    };

    A.capa = ({ trilha, fundo, emblema, selo, nome, epiteto, extra = '', tipo }) => `<header class="capa-verbete" data-tipo="${tipo}">
        <div class="fundo" style="background-image:url(${fundo})"></div>
        ${trilha}
        <div class="quem">${emblema}<div>
            <span class="selo-tipo">${selo}</span>
            <h1>${A.esc(nome)}</h1>
            ${epiteto ? `<p class="epiteto">${epiteto}</p>` : ''}${extra}
        </div></div>
    </header>`;

    A.catalogo = ({ alvo, itens, filtros = [], cartao = A.cartao, grupo = null, rotulo = ['verbete', 'verbetes'], busca = 'Filtrar por nome ou assunto' }) => {
        const params = new URLSearchParams(location.search);
        const estado = { q: params.get('q') || '' };
        const valores = f => [...new Set(itens.flatMap(v => f.valor(v)).filter(Boolean))]
            .sort(f.ordem ? (a, b) => f.ordem.indexOf(a) - f.ordem.indexOf(b) : (a, b) => a.localeCompare(b, 'pt'));
        const ativos = filtros.map(f => ({ ...f, opcoes: valores(f) })).filter(f => f.opcoes.length > 1);
        for (const f of ativos) estado[f.chave] = f.opcoes.find(o => A.slug(o) === params.get(f.chave)) || '';

        alvo.innerHTML = `
            <form class="filtros" role="search">
                <label class="campo largo">${A.esc(busca)}<input type="search" name="q" autocomplete="off" value="${A.esc(estado.q)}"></label>
                ${ativos.map(f => `<label class="campo">${A.esc(f.nome)}<select name="${f.chave}"><option value="">${A.esc(f.todos || 'Todos')}</option>${f.opcoes.map(o =>
                    `<option${o === estado[f.chave] ? ' selected' : ''}>${A.esc(o)}</option>`).join('')}</select></label>`).join('')}
            </form>
            <p class="contagem" role="status"></p>
            <div class="catalogo-lista"></div>`;
        const form = alvo.querySelector('form');
        const contagem = alvo.querySelector('.contagem');
        const lista = alvo.querySelector('.catalogo-lista');
        const texto = new Map(itens.map(v => [v, A.semAcento([v.n, ...(v.a || []), v.s, v.r, ...(v.g || [])].join(' '))]));
        const letraDe = v => { const c = A.semAcento(v.n)[0].toUpperCase(); return /[A-Z]/.test(c) ? c : '#'; };
        const ordemDoGrupo = grupo && grupo.ordem;

        function pintar() {
            const palavras = A.semAcento(estado.q).split(/\s+/).filter(Boolean);
            const vis = itens.filter(v => palavras.every(p => texto.get(v).includes(p)) &&
                ativos.every(f => !estado[f.chave] || f.valor(v).includes(estado[f.chave])));
            contagem.textContent = vis.length === itens.length ? A.plural(vis.length, ...rotulo) : `${vis.length} de ${A.plural(itens.length, ...rotulo)}`;
            const url = new URLSearchParams();
            if (estado.q) url.set('q', estado.q);
            for (const f of ativos) if (estado[f.chave]) url.set(f.chave, A.slug(estado[f.chave]));
            history.replaceState(null, '', `${location.pathname}${url.size ? `?${url}` : ''}${location.hash}`);
            if (!vis.length) {
                lista.innerHTML = '<div class="vazio"><h2>Nenhum verbete com esses filtros</h2><p>Troque a palavra ou limpe os filtros para ver tudo de novo.</p><button class="botao" type="button">Limpar filtros</button></div>';
                lista.querySelector('button').onclick = () => { form.reset(); for (const k in estado) estado[k] = ''; for (const c of form.elements) c.value = ''; pintar(); };
                return;
            }
            const grupos = new Map();
            for (const v of [...vis].sort((a, b) => a.n.localeCompare(b.n, 'pt'))) {
                const g = grupo ? grupo.valor(v) : letraDe(v);
                grupos.set(g, [...(grupos.get(g) || []), v]);
            }
            const nomes = [...grupos.keys()].sort(ordemDoGrupo ? (a, b) => ordemDoGrupo.indexOf(a) - ordemDoGrupo.indexOf(b) : (a, b) => a.localeCompare(b, 'pt'));
            const letras = grupo || itens.length < 40 ? '' : `<ul class="letras">${[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(l =>
                `<li>${grupos.has(l) ? `<a href="#letra-${l}">${l}</a>` : `<span>${l}</span>`}</li>`).join('')}</ul>`;
            lista.innerHTML = letras + nomes.map(g => grupo
                ? `<section class="grupo" id="${A.slug(g)}"><h2>${A.esc(g)}</h2><ul class="cartoes">${grupos.get(g).map(cartao).join('')}</ul></section>`
                : `<section class="grupo-letra" id="letra-${g}"><h2>${g}</h2><ul class="cartoes">${grupos.get(g).map(cartao).join('')}</ul></section>`).join('');
        }
        form.oninput = form.onchange = e => { estado[e.target.name] = e.target.value === form.elements[e.target.name].options?.[0].text ? '' : e.target.value; pintar(); };
        form.onsubmit = e => e.preventDefault();
        pintar();
    };
})();
