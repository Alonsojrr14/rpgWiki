(async function () {
    const A = window.Aedros;
    const FONTES = {
        personagem: ['dados/personagens.js'], deus: ['dados/deuses.js'], organizacao: ['dados/organizacoes.js'],
        item: ['dados/itens.js', 'dados/shinjus.js'], criatura: ['dados/criaturas.js'], conceito: ['dados/conceitos.js']
    };
    const raiz = document.querySelector('main');
    const MUDARAM = { 'personagem/aa-wolff': 'personagem/alasther' };
    const pedido = new URLSearchParams(location.search).get('id') || '';
    const chave = MUDARAM[pedido] || pedido;
    if (chave !== pedido) history.replaceState(null, '', A.url(chave));
    const tipo = chave.split('/')[0];

    const naoAchei = () => {
        document.title = 'Verbete não encontrado | Aedros';
        raiz.innerHTML = `<div class="vazio"><h1>Este verbete não existe</h1>
            <p>O endereço pode ter mudado. Procure pelo nome ou volte ao índice.</p>
            <button class="botao forte" type="button">Buscar em Aedros</button> <a class="botao" href="indice.html">Índice de A a Z</a></div>`;
        raiz.querySelector('button').onclick = () => A.abrirBusca();
    };
    if (!FONTES[tipo]) return naoAchei();

    raiz.innerHTML = '<p class="carregando">Abrindo o verbete…</p>';
    try {
        await Promise.all([...FONTES[tipo], 'gerado/ligacoes.js', 'dados/cronologia.js'].map(A.script));
    } catch {
        raiz.innerHTML = '<div class="vazio"><h1>O verbete não carregou</h1><p>Verifique a conexão e recarregue a página.</p></div>';
        return;
    }
    const v = A.registro(chave);
    if (!v) return naoAchei();

    const T = A.TIPOS[tipo];
    const md = texto => A.ligarNomes(A.linhaMd(texto), chave);
    const bloco = texto => A.ligarNomes(A.markdown(texto).html, chave);

    const ficha = (v.ficha || []).map(([rotulo, valor]) => `<div><dt>${A.esc(rotulo)}</dt><dd>${Array.isArray(valor)
        ? `<ul>${valor.map(x => `<li>${md(x)}</li>`).join('')}</ul>` : md(valor)}</dd></div>`).join('');

    const outrosNomes = (v.aliases || []).map(A.esc).join(', ');
    const fundo = v.reino ? A.vista(v.reino.split('/')[1]) : 'assets/mapa/superficie-p.webp';
    const etiquetas = (v.etiquetas || []).length ? `<ul class="etiquetas">${v.etiquetas.map(e => `<li><a href="indice.html?q=${encodeURIComponent(e)}">${A.esc(e)}</a></li>`).join('')}</ul>` : '';

    document.title = `${v.nome} | Aedros`;
    raiz.innerHTML = `
        <article data-tipo="${tipo}">
            ${A.capa({ trilha: A.trilha([[T.plural, T.pagina], [v.nome]]), fundo, emblema: A.emblema(v, 'grande'), selo: T.nome, nome: v.nome, epiteto: v.epiteto ? A.esc(v.epiteto) : '', extra: etiquetas, tipo })}
            <div class="verbete">
                <div class="verbete-corpo prosa">
                    <p class="abre">${md(v.resumo || '')}</p>
                    ${chave === 'organizacao/ordem-da-flor-de-lis' ? '<p><a class="botao" href="por-dentro.html?lugar=surass/koryng/entrada-da-flor-de-lis">Entrar na sede em 3D</a></p>' : ''}
                    ${v.texto ? bloco(Array.isArray(v.texto) ? v.texto.join('\n\n') : v.texto) : ''}
                    ${(v.trechos || []).map((t, i) => `<section class="trecho" data-i="${i}" id="trecho-${i + 1}"><h2>${A.esc(t.titulo || 'Nos livros')}</h2><p class="carregando">Abrindo o texto…</p></section>`).join('')}
                    ${A.secoesLigadas(chave)}
                </div>
                ${ficha || outrosNomes ? `<aside class="ficha" aria-label="Ficha de ${A.esc(v.nome)}">
                    <h2>Ficha</h2>
                    <dl>${outrosNomes ? `<div><dt>Outros nomes</dt><dd>${outrosNomes}</dd></div>` : ''}${ficha}</dl>
                </aside>` : ''}
            </div>
        </article>`;
    A.visitar(v.nome, A.url(chave), tipo);

    for (const el of raiz.querySelectorAll('.trecho')) {
        const t = v.trechos[+el.dataset.i];
        const alvo = el.querySelector('.carregando');
        const origem = (A.DOCS.flatMap(g => g.items).find(d => d.file === t.doc) || {}).title;
        A.buscarTexto(t.doc).then(texto => {
            const corpo = t.termo ? A.termo(texto, t.termo) : t.secao ? A.trecho(texto, t.secao) : texto.replace(/^#\s.*\n/, '');
            if (corpo === null) throw new Error(t.termo || t.secao);
            const html = t.simples
                ? corpo.split(/\r?\n/).filter(l => l.trim()).map(l => `<p>${A.esc(l.trim())}</p>`).join('')
                : A.markdown(corpo, t.doc).html.replace(/ id="[^"]*"/g, '');
            alvo.outerHTML = `${A.ligarNegritos(html, chave)}${origem ? `<p class="origem">De <a href="${A.urlDoc(t.doc, t.secao)}">${A.esc(origem)}</a>.</p>` : ''}`;
        }).catch(() => {
            alvo.outerHTML = `<p class="aviso">Este texto não carregou. ${origem ? `Leia direto em <a href="${A.urlDoc(t.doc, t.secao)}">${A.esc(origem)}</a>.` : 'Recarregue a página para tentar de novo.'}</p>`;
        });
    }
})();
