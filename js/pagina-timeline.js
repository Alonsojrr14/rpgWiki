(function () {
    const A = window.Aedros;
    const alvo = document.getElementById('linha');
    const form = document.querySelector('.filtros');
    const contagem = document.querySelector('.contagem');
    const nav = document.querySelector('.eras-menu ul');
    const eras = A.CRONOLOGIA.map(e => ({ ...e, id: A.slug(e.title), nome: A.nomeDaEra(e) }));
    const params = new URLSearchParams(location.search);
    form.innerHTML = A.entrada({ nome: 'q', rotulo: 'Filtrar acontecimentos', valor: params.get('q') || '', dica: 'nome, lugar ou ano' });

    nav.innerHTML = eras.map(e => `<li><a href="#${e.id}">${A.esc(e.nome)}</a></li>`).join('');
    alvo.innerHTML = eras.map(e => {
        const [arquivo, secao] = e.livro.split('#');
        let anterior = '';
        return `<section class="era" id="${e.id}"><header><h2>${A.esc(e.nome)}</h2><a href="${A.urlDoc(arquivo, secao)}">Ler no livro</a></header><ol>${e.events.map(([quando, texto], n) => {
            const data = quando.replace(/:$/, '');
            const repete = data === anterior;
            anterior = data;
            return `<li id="${e.id}-${n + 1}"><a class="quando${repete ? ' repete' : ''}" href="#${e.id}-${n + 1}">${A.esc(data)}</a><p>${A.ligarNomes(A.esc(texto))}</p></li>`;
        }).join('')}</ol></section>`;
    }).join('');
    const itens = [...alvo.querySelectorAll('.era li')].map(el => ({ el, texto: A.semAcento(el.textContent) }));

    function filtrar() {
        const palavras = A.semAcento(form.q.value).split(/\s+/).filter(Boolean);
        let n = 0;
        for (const { el, texto } of itens) {
            el.hidden = !palavras.every(p => texto.includes(p));
            if (!el.hidden) n++;
        }
        for (const s of alvo.querySelectorAll('.era')) s.hidden = !s.querySelector('li:not([hidden])');
        contagem.textContent = palavras.length ? `${n} de ${A.plural(itens.length, 'acontecimento', 'acontecimentos')}` : A.plural(itens.length, 'acontecimento', 'acontecimentos');
        document.getElementById('sem-resultado').hidden = n > 0;
        const url = new URLSearchParams(form.q.value.trim() ? { q: form.q.value.trim() } : {});
        history.replaceState(null, '', `${location.pathname}${url.size ? `?${url}` : ''}${location.hash}`);
    }
    form.oninput = filtrar;
    form.onsubmit = e => e.preventDefault();
    filtrar();

    const observador = new IntersectionObserver(entradas => {
        for (const e of entradas) if (e.isIntersecting) {
            nav.querySelectorAll('a').forEach(a => a.toggleAttribute('aria-current', a.hash === `#${e.target.id}`));
        }
    }, { rootMargin: '-15% 0px -75% 0px' });
    alvo.querySelectorAll('.era').forEach(s => observador.observe(s));
    if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
})();
