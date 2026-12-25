(async function () {
    const A = window.Aedros;
    const raiz = document.querySelector('main');
    const todos = A.DOCS.flatMap(g => g.items.map(d => ({ ...d, grupo: g.group })));
    const pedido = new URLSearchParams(location.search).get('doc');
    const doc = todos.find(d => d.file === pedido);
    const INDICE = 'livros/README.md';

    const numerado = d => /^[IVX]+\. /.test(d.title);
    const estante = () => A.DOCS.map(g => `<section class="estante${g.items.some(numerado) ? ' numerada' : ''}"><h2>${A.esc(g.group)}</h2><ul>${g.items.filter(d => d.file !== INDICE).map(d => {
        const [numero, nome] = numerado(d) ? d.title.split(/\. (.*)/) : ['', d.title];
        return `<li>${g.items.some(numerado) ? `<b>${numero}</b>` : ''}<a href="${A.urlDoc(d.file)}">${A.esc(nome)}</a></li>`;
    }).join('')}</ul></section>`).join('');

    async function texto(arquivo, alvo) {
        try {
            const { html, titulos } = A.markdown(await A.buscarTexto(arquivo), arquivo);
            alvo.innerHTML = A.ligarNegritos(html);
            return titulos;
        } catch {
            alvo.innerHTML = `<div class="vazio"><h2>Este texto não carregou</h2><p>${location.protocol === 'file:'
                ? 'Aberto direto do disco, o navegador não deixa ler os livros. Rode <code>python -m http.server</code> na pasta e abra por <code>localhost</code>.'
                : 'Verifique a conexão e recarregue a página.'}</p></div>`;
            return [];
        }
    }

    if (!doc || doc.file === INDICE) {
        raiz.innerHTML = `<header class="abertura"><h1>Livros de Aedros</h1><p>A história do continente em ordem, em capítulos curtos, e os textos de consulta que a acompanham.</p></header>
            ${pedido && !doc ? `<p class="aviso">Não há livro no endereço “${A.esc(pedido)}”. Escolha um abaixo.</p>` : ''}
            <div class="estantes">${estante()}</div><article class="prosa indice-livros"></article>`;
        await texto(INDICE, raiz.querySelector('article'));
        raiz.querySelector('article h1')?.remove();
        if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
        return;
    }

    const irmaos = todos.filter(d => d.grupo === doc.grupo && !d.file.endsWith('README.md'));
    const k = irmaos.indexOf(doc);
    const vizinho = (d, rotulo) => d ? `<a href="${A.urlDoc(d.file)}"><small>${rotulo}</small>${A.esc(d.title)}</a>` : '<span></span>';
    document.title = `${doc.title} | Aedros`;
    raiz.innerHTML = `${A.trilha([['Livros', 'livros.html'], [doc.title]])}
        <div class="leitura"><div><article class="prosa"><p class="carregando">Abrindo o livro…</p></article>
            <nav class="vizinhos" aria-label="Outros livros">${vizinho(irmaos[k - 1], 'Anterior')}${vizinho(irmaos[k + 1], 'Próximo')}</nav></div>
            <nav class="sumario" aria-label="Neste livro" hidden></nav></div>`;
    A.visitar(doc.title, A.urlDoc(doc.file), 'documento');
    const titulos = await texto(doc.file, raiz.querySelector('article'));
    if (doc.file === 'livros/apendice-reinos.md') {
        raiz.querySelector('article').insertAdjacentHTML('afterbegin', '<p class="aviso">É o texto inteiro, para ler de uma vez. Para procurar um lugar, use <a href="locais.html">Reinos e lugares</a> ou o <a href="mapa.html">mapa</a>.</p>');
    }

    const h2 = titulos.filter(t => t.nivel === 2);
    const comH3 = titulos.filter(t => t.nivel === 3).length <= 24;
    const partes = titulos.filter(t => t.nivel === 2 || (comH3 && t.nivel === 3));
    const sumario = raiz.querySelector('.sumario');
    if (h2.length > 1) {
        const aberto = matchMedia('(min-width: 76rem)').matches;
        sumario.hidden = false;
        sumario.innerHTML = `<details${aberto ? ' open' : ''}><summary>Neste livro</summary><ul>${partes.map(t => `<li class="n${t.nivel}"><a href="#${t.id}">${A.esc(t.texto)}</a></li>`).join('')}</ul></details>`;
        const links = new Map([...sumario.querySelectorAll('a')].map(a => [a.hash.slice(1), a]));
        const observador = new IntersectionObserver(entradas => {
            for (const e of entradas) if (e.isIntersecting) {
                links.forEach((a, id) => a.toggleAttribute('aria-current', id === e.target.id));
                const a = links.get(e.target.id);
                if (aberto && a) sumario.scrollTop = a.offsetTop - sumario.clientHeight / 2;
            }
        }, { rootMargin: '-10% 0px -80% 0px' });
        for (const t of partes) observador.observe(document.getElementById(t.id));
    }
    if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
})();
