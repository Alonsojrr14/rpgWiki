(async function () {
    const A = window.Aedros;
    const LIVRO = 'livros/livro-08-acervo.md';
    const alvo = document.getElementById('obras');
    alvo.innerHTML = A.ACERVO.map(o => `<article class="obra" id="${A.slug(o.titulo)}">
        <div class="capa" aria-hidden="true"><span>${A.esc(o.titulo)}</span><small>${A.esc(o.autoria)}</small></div>
        <div class="prosa"><h2>${A.esc(o.titulo)}</h2><p class="origem">Por ${A.esc(o.autoria)}</p><div class="texto"><p class="carregando">Abrindo a ficha…</p></div>
            ${o.citacao ? `<blockquote><p>${A.esc(o.citacao)}</p></blockquote>` : ''}
            ${o.pdf ? `<p><a class="botao forte" href="ler.html?livro=${A.slug(o.titulo)}">Ler o livro</a></p>` : '<p class="origem">O PDF deste livro ainda não foi publicado. A história de Zoe está inteira no <a href="verbete.html?id=personagem/zoe-hurt">verbete dela</a>.</p>'}</div>
    </article>`).join('');
    const textos = [...alvo.querySelectorAll('.texto')];
    try {
        const md = await A.buscarTexto(LIVRO);
        A.ACERVO.forEach((o, i) => {
            const corpo = A.trecho(md, o.secao).split('\n').slice(1).join('\n').replace(/^\*\*(Autor|Autora|Autoria|PDF).*$/gm, '');
            textos[i].innerHTML = A.ligarNegritos(A.markdown(corpo, LIVRO).html.replace(/ id="[^"]*"/g, ''));
        });
    } catch {
        textos.forEach(t => { t.innerHTML = `<p class="aviso">A ficha não carregou. Leia em <a href="${A.urlDoc(LIVRO)}">O Acervo</a>.</p>`; });
    }
    if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
})();
