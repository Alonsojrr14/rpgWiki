(async function () {
    const A = window.Aedros;
    const raiz = document.querySelector('main');
    const pedido = new URLSearchParams(location.search).get('livro');
    const obra = A.ACERVO.find(o => o.pdf && A.slug(o.titulo) === pedido);
    if (!obra) {
        raiz.innerHTML = '<div class="vazio"><h1>Este livro não está no Acervo</h1><p>O endereço pode ter mudado.</p><a class="botao forte" href="acervo.html">Ver o Acervo</a></div>';
        return;
    }
    const pasta = obra.pdf.replace(/\.pdf$/, '');
    document.title = `${obra.titulo} | Aedros`;
    raiz.innerHTML = `${A.trilha([['Acervo', 'acervo.html'], [obra.titulo]])}
        <header class="ler-capa"><h1>${A.esc(obra.titulo)}</h1><p>Por ${A.esc(obra.autoria)}</p></header>
        <div class="folhas"><p class="carregando">Abrindo o livro…</p></div>`;
    const folhas = raiz.querySelector('.folhas');
    let paginas;
    try {
        paginas = JSON.parse(await A.buscarTexto(`${pasta}/paginas.json`));
    } catch {
        folhas.innerHTML = '<div class="vazio"><h2>O livro não carregou</h2><p>Verifique a conexão e recarregue a página.</p></div>';
        return;
    }
    folhas.innerHTML = paginas.map((p, i) => `<figure class="folha" id="p${i + 1}">
        <img src="${pasta}/${String(i + 1).padStart(2, '0')}.webp" width="${p.largura}" height="${p.altura}" alt="Página ${i + 1}" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async">
        ${p.texto ? `<figcaption class="so-leitor">${A.esc(p.texto)}</figcaption>` : ''}</figure>`).join('');
    raiz.insertAdjacentHTML('beforeend', `<nav class="vira" aria-label="Páginas">
        <button type="button" data-passo="-1" aria-label="Página anterior">${A.icone('anterior')}</button>
        <span role="status"></span>
        <button type="button" data-passo="1" aria-label="Próxima página">${A.icone('proxima')}</button></nav>`);
    A.visitar(obra.titulo, `ler.html?livro=${pedido}`, 'documento');

    const nav = raiz.querySelector('.vira');
    const todas = [...folhas.children];
    let atual = 0;
    function contar(n) {
        atual = n;
        nav.querySelector('span').textContent = `${n + 1} de ${todas.length}`;
        nav.querySelector('[data-passo="-1"]').disabled = n === 0;
        nav.querySelector('[data-passo="1"]').disabled = n === todas.length - 1;
    }
    const virar = passo => todas[atual + passo]?.scrollIntoView({ block: 'start' });
    nav.onclick = e => { const b = e.target.closest('button'); if (b) virar(+b.dataset.passo); };
    document.addEventListener('keydown', e => {
        if (document.querySelector('dialog[open]') || document.activeElement.matches('input')) return;
        if (e.key === 'ArrowRight') virar(1);
        if (e.key === 'ArrowLeft') virar(-1);
    });
    const observador = new IntersectionObserver(entradas => {
        for (const e of entradas) if (e.isIntersecting) contar(todas.indexOf(e.target));
    }, { rootMargin: '-45% 0px -50% 0px' });
    todas.forEach(f => observador.observe(f));
    contar(0);
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
})();
