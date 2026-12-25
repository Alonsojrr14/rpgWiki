(function () {
    const A = window.Aedros;
    const VAZIO = { r: [], d: [], e: [], l: [], v: [], n: 0 };

    const agrupar = (lista, chaveDe) => {
        const m = new Map();
        for (const x of lista) m.set(chaveDe(x), [...(m.get(chaveDe(x)) || []), x]);
        return m;
    };
    const secao = (id, titulo, html) => html ? `<section id="${id}"><h2>${titulo}</h2>${html}</section>` : '';

    function relacoes(lig) {
        const itens = lig.r.map(([outro, papel]) => ({ papel, v: A.porChave().get(outro) })).filter(r => r.v);
        return itens.length ? `<ul class="lacos">${itens.map(r =>
            `<li data-tipo="${r.v.t}">${A.emblema(r.v, 'pequena')}<span><b>${A.link(r.v.i)}</b><small>${A.esc(r.papel)}</small></span></li>`).join('')}</ul>` : '';
    }

    function cronologia(lig, chave) {
        const eras = agrupar(lig.e, x => x[0]);
        return [...eras].map(([id, ocorridos]) => {
            const era = A.CRONOLOGIA.find(e => A.slug(e.title) === id);
            return `<details class="dobra"${eras.size === 1 ? ' open' : ''}><summary>${A.esc(A.nomeDaEra(era))} (${ocorridos.length})</summary><ul class="lista-ref">${ocorridos.map(([, n]) => {
                const [quando, texto] = era.events[n];
                return `<li><a class="papel" href="timeline.html#${id}-${n + 1}">${A.esc(quando.replace(/:$/, ''))}</a><span>${A.ligarNomes(A.esc(texto), chave)}</span></li>`;
            }).join('')}</ul></details>`;
        }).join('');
    }

    function livros(lig) {
        return [...agrupar(lig.d, x => x[0])].map(([n, secoes]) => {
            const [arquivo, titulo] = A.ligacoes.docs[n];
            return `<details class="dobra"><summary>${A.esc(titulo)} (${secoes.length})</summary><ul class="lista-solta">${secoes.map(([, id, t]) =>
                `<li><a href="${A.urlDoc(arquivo, id)}">${A.esc(t)}</a></li>`).join('')}</ul></details>`;
        }).join('');
    }

    function reinos(lig) {
        if (!lig.l.length) return '';
        return `<ul class="lista-solta">${lig.l.map(([k, nome, onde]) => `<li><a href="${A.url(k)}">${A.esc(nome)}</a><small>${A.esc(onde)}</small></li>`).join('')}</ul>
            ${lig.n > lig.l.length ? `<p class="origem">Mostrando ${lig.l.length} de ${lig.n} menções nos reinos.</p>` : ''}`;
    }

    A.secoesLigadas = chave => {
        const lig = A.ligacoes.de[chave] || VAZIO;
        const vizinhos = lig.v.map(k => A.porChave().get(k)).filter(Boolean);
        return secao('relacoes', 'Relações', relacoes(lig)) +
            secao('cronologia', 'Na linha do tempo', cronologia(lig, chave)) +
            secao('livros', 'Nos livros', livros(lig)) +
            secao('reinos', 'Pelos reinos', reinos(lig)) +
            secao('vizinhos', 'Leia também', vizinhos.length ? `<ul class="cartoes">${vizinhos.map(A.cartao).join('')}</ul>` : '');
    };
})();
