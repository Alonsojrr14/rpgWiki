(function () {
    const A = window.Aedros;
    const pagina = document.body.dataset.pagina;

    const MENU = [
        ['mapa.html', 'mapa', 'Mapa'],
        ['locais.html', 'locais', 'Reinos'],
        ['Quem e o quê', [
            ['personagens.html', 'personagens', 'tipo/personagem', 'Personagens'],
            ['deuses.html', 'deuses', 'tipo/deus', 'Panteão'],
            ['organizacoes.html', 'organizacoes', 'tipo/organizacao', 'Organizações'],
            ['bestiario.html', 'bestiario', 'tipo/criatura', 'Bestiário'],
            ['itens.html', 'itens', 'tipo/item', 'Itens e shinjus']
        ]],
        ['História', [
            ['timeline.html', 'timeline', 'tipo/era', 'Linha do tempo'],
            ['livros.html', 'livros', 'tipo/livro', 'Livros de Aedros'],
            ['livros.html?doc=LORE.md', 'lore', 'tipo/documento', 'LORE completo'],
            ['planos.html', 'planos', 'conceito/multiverso', 'Mapa dos planos'],
            ['conceitos.html', 'conceitos', 'tipo/conceito', 'Conceitos']
        ]],
        ['Arquivo', [
            ['acervo.html', 'acervo', 'tipo/acervo', 'Acervo'],
            ['sessoes.html', 'sessoes', 'tipo/sessao', 'Sessões'],
            ['indice.html', 'indice', 'tipo/indice', 'Índice de A a Z']
        ]],
        ['Beta', [
            ['mapa-3d.html', 'mapa-3d', 'tipo/mapa', 'Mapa em 3D'],
            ['planos-3d.html', 'planos-3d', 'conceito/multiverso', 'Planos em 3D'],
            ['por-dentro.html', 'por-dentro', 'tipo/local', 'Lugares por dentro']
        ]]
    ];

    const { guardar, ler } = A;
    const atual = pagina === 'livros' && new URLSearchParams(location.search).get('doc') === 'LORE.md' ? 'lore' : pagina;
    const aqui = id => id === atual ? ' aria-current="page"' : '';
    const itens = MENU.map(([href, id, nome]) => {
        if (typeof id === 'string') return `<li><a href="${href}"${aqui(id)}>${nome}</a></li>`;
        return `<li${id.some(([, k]) => k === atual) ? ' class="aqui"' : ''}><button type="button" aria-expanded="false">${href}</button><ul>${id.map(([url, k, simbolo, rotulo]) =>
            `<li><a href="${url}"${aqui(k)}>${A.simbolo(A.SIMBOLOS[simbolo])}${rotulo}</a></li>`).join('')}</ul></li>`;
    }).join('');

    const conteudo = document.querySelector('main');
    conteudo.id = conteudo.id || 'conteudo';
    conteudo.classList.add('pagina');
    conteudo.tabIndex = -1;

    document.body.insertAdjacentHTML('afterbegin', `
        <a class="pular" href="#${conteudo.id}">Pular para o conteúdo</a>
        <header class="topo">
            <button class="botao-topo abre-menu" type="button" aria-expanded="false" aria-controls="menu" aria-label="Abrir menu">${A.icone('menu')}</button>
            <a class="marca" href="index.html"><img src="assets/images/favicon.png" alt="" width="37" height="37">Aedros</a>
            <nav aria-label="Seções"><ul class="menu" id="menu">${itens}</ul></nav>
            <button class="botao-busca" type="button" aria-haspopup="dialog">${A.icone('lupa')}<span>Buscar em Aedros</span><kbd>/</kbd></button>
        </header>`);
    if (!['mapa', 'mapa-3d', 'planos-3d'].includes(pagina)) document.body.insertAdjacentHTML('beforeend', `
        <footer class="rodape">
            <p>Aedros, continente de RPG de mesa. ZeroByte.</p>
            <p><span aria-hidden="true">✦</span> marca o que foi escrito para preencher o mundo; o resto vem da mesa.</p>
            <p>Símbolos de <a href="https://game-icons.net">game-icons.net</a> (Lorc, Delapouite <a href="creditos.html">e outros</a>), <a href="https://creativecommons.org/licenses/by/3.0/deed.pt-br">CC BY 3.0</a>.</p>
        </footer>`);

    document.querySelector('.pular').onclick = e => { e.preventDefault(); conteudo.focus(); };

    const menu = document.getElementById('menu');
    const abreMenu = document.querySelector('.abre-menu');
    const emGaveta = matchMedia('(max-width: 72rem)');
    const suspensos = [...menu.querySelectorAll('button')];
    const abrirSuspenso = alvo => suspensos.forEach(b => b.setAttribute('aria-expanded', b === alvo));
    menu.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (b && !emGaveta.matches) abrirSuspenso(b.getAttribute('aria-expanded') === 'true' ? null : b);
    });
    document.addEventListener('click', e => { if (!menu.contains(e.target)) abrirSuspenso(null); });
    menu.addEventListener('focusout', e => { if (e.relatedTarget && !e.target.closest('li:has(> ul)')?.contains(e.relatedTarget)) abrirSuspenso(null); });

    function alternarMenu(abrir) {
        menu.classList.toggle('aberta', abrir);
        abreMenu.setAttribute('aria-expanded', abrir);
        document.querySelector('.veu')?.remove();
        if (abrir) {
            const veu = document.createElement('div');
            veu.className = 'veu';
            veu.onclick = () => alternarMenu(false);
            document.body.append(veu);
            menu.querySelector('a').focus();
        } else if (menu.contains(document.activeElement)) abreMenu.focus();
    }
    abreMenu.onclick = () => alternarMenu(!menu.classList.contains('aberta'));

    A.trilha = passos => `<nav class="trilha" aria-label="Você está aqui"><ol>${[['Início', 'index.html'], ...passos].map(([nome, href], i, t) =>
        `<li>${href && i < t.length - 1 ? `<a href="${href}">${A.esc(nome)}</a>` : `<span aria-current="page">${A.esc(nome)}</span>`}</li>`).join('')}</ol></nav>`;

    A.visitar = (titulo, url, tipo) => {
        const vistos = ler('aedros:vistos', []).filter(v => v.url !== url);
        guardar('aedros:vistos', [{ titulo, url, tipo }, ...vistos].slice(0, 12));
    };
    A.vistos = () => ler('aedros:vistos', []);

    const dialogo = document.createElement('dialog');
    dialogo.className = 'busca';
    dialogo.setAttribute('aria-label', 'Buscar em Aedros');
    dialogo.innerHTML = `
        <div class="busca-campo">${A.icone('lupa')}
            <span class="entrada"><input type="text" role="combobox" aria-expanded="true" aria-controls="busca-lista" aria-label="Buscar em Aedros" placeholder="Pessoa, lugar, shinju, ofício…" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="search"><button type="button" class="limpa" aria-label="Limpar"></button></span>
            <button class="botao-topo" type="button" aria-label="Fechar busca">${A.icone('fechar')}</button>
        </div>
        <div class="busca-abas" role="group" aria-label="Filtrar por tipo"></div>
        <ul class="busca-lista" id="busca-lista" role="listbox" aria-label="Resultados"></ul>
        <p class="so-leitor" role="status"></p>
        <div class="busca-pe"><span><kbd>↑</kbd> <kbd>↓</kbd> escolher</span><span><kbd>Enter</kbd> abrir</span><span><kbd>Esc</kbd> fechar</span></div>`;
    document.body.append(dialogo);
    const campo = dialogo.querySelector('input');
    const lista = dialogo.querySelector('.busca-lista');
    const abas = dialogo.querySelector('.busca-abas');
    const situacao = dialogo.querySelector('[role=status]');
    const GRUPOS = [
        ['', 'Tudo'], ['personagem', 'Personagens'], ['reino,local,lugar,baixo', 'Lugares'], ['gente', 'Habitantes'], ['item', 'Itens'],
        ['criatura', 'Criaturas'], ['deus', 'Deuses'], ['organizacao', 'Organizações'], ['era,conceito,documento', 'História']
    ];
    let filtro = '';
    let escolhido = -1;

    function preparar() {
        return Promise.all([
            A.indice ? null : A.script('gerado/indice.js'),
            A.indiceLocais ? null : A.script('gerado/indice-locais.js')
        ]);
    }

    const realcar = (nome, termo) => {
        const n = A.semAcento(nome);
        const k = n.length === nome.length && termo ? n.indexOf(termo) : -1;
        return k < 0 ? A.esc(nome) : `${A.esc(nome.slice(0, k))}<mark>${A.esc(nome.slice(k, k + termo.length))}</mark>${A.esc(nome.slice(k + termo.length))}`;
    };

    const opcao = (href, simbolo, tipo, nome, sub) => `<li role="option" aria-selected="false" data-tipo="${tipo}"><a href="${href}" tabindex="-1">${A.simbolo(simbolo)}<b>${nome}</b><small>${A.esc(sub)}</small></a></li>`;

    function mostrar() {
        const q = campo.value.trim();
        const termo = A.semAcento(q);
        if (!termo) {
            const vistos = A.vistos();
            lista.innerHTML = vistos.length
                ? `<li class="busca-rotulo" role="presentation">Vistos há pouco</li>${vistos.map(v => opcao(A.esc(v.url), A.simboloDe(v.tipo), v.tipo, A.esc(v.titulo), (A.TIPOS[v.tipo] || {}).nome || '')).join('')}`
                : '<li class="busca-rotulo" role="presentation">Digite um nome, um ofício ou um lugar</li>';
            situacao.textContent = '';
            return marcar(vistos.length ? 0 : -1);
        }
        const achados = A.procurar(q, { tipos: filtro ? filtro.split(',') : null, limite: 40 });
        lista.innerHTML = achados.length
            ? achados.map(v => opcao(v.url || A.url(v.i), A.simboloDe(v.i), v.t, realcar(v.n, termo), v.s || A.TIPOS[v.t].nome)).join('')
            : `<li class="vazio" role="presentation"><h2>Nada com “${A.esc(q)}”</h2>Tente parte do nome${filtro ? ' ou volte para “Tudo”' : ', sem se preocupar com acento'}.</li>`;
        situacao.textContent = A.plural(achados.length, 'resultado', 'resultados');
        marcar(achados.length ? 0 : -1);
    }

    function marcar(n) {
        const ops = [...lista.querySelectorAll('[role=option]')];
        escolhido = ops.length ? (n + ops.length) % ops.length : -1;
        ops.forEach((o, i) => { o.setAttribute('aria-selected', i === escolhido); o.id = `op-${i}`; });
        if (escolhido >= 0) {
            campo.setAttribute('aria-activedescendant', `op-${escolhido}`);
            ops[escolhido].scrollIntoView({ block: 'nearest' });
        } else campo.removeAttribute('aria-activedescendant');
    }

    function pintarAbas() {
        abas.innerHTML = GRUPOS.map(([v, nome]) => `<button type="button" data-v="${v}" aria-pressed="${v === filtro}">${nome}</button>`).join('');
    }
    abas.onclick = e => {
        const b = e.target.closest('button');
        if (!b) return;
        filtro = b.dataset.v;
        pintarAbas();
        mostrar();
        campo.focus();
    };

    A.abrirBusca = (texto = '') => {
        if (dialogo.open) return;
        pintarAbas();
        campo.value = texto;
        dialogo.showModal();
        campo.focus();
        lista.innerHTML = '<li class="busca-rotulo" role="presentation">Abrindo o índice…</li>';
        preparar().then(mostrar, () => {
            lista.innerHTML = '<li class="vazio" role="presentation"><h2>O índice não carregou</h2>Verifique a conexão e abra a busca de novo.</li>';
        });
    };
    document.querySelector('.botao-busca').onclick = () => A.abrirBusca();
    dialogo.querySelector('.busca-campo .botao-topo').onclick = () => dialogo.close();
    dialogo.onclick = e => { if (e.target === dialogo) dialogo.close(); };
    campo.oninput = () => { if (A.indice && A.indiceLocais) mostrar(); };
    campo.onkeydown = e => {
        if (e.key === 'ArrowDown') { e.preventDefault(); marcar(escolhido + 1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); marcar(escolhido - 1); }
        else if (e.key === 'Enter') { e.preventDefault(); lista.querySelector('[aria-selected=true] a')?.click(); }
    };
    lista.addEventListener('click', e => { if (e.target.closest('a')) dialogo.close(); });

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            if (menu.classList.contains('aberta')) alternarMenu(false);
            const aberto = suspensos.find(b => b.getAttribute('aria-expanded') === 'true');
            if (aberto && !emGaveta.matches) { abrirSuspenso(null); aberto.focus(); }
        }
        const digitando = document.activeElement.matches('input');
        if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !digitando && !e.ctrlKey && !e.metaKey)) {
            e.preventDefault();
            A.abrirBusca();
        }
    });

    let espiada;
    let espera;
    const fecharEspiada = () => { clearTimeout(espera); espiada?.remove(); espiada = null; };
    function abrirEspiada(alvo) {
        const v = A.porChave().get(alvo.dataset.ref);
        if (!v || !v.r) return;
        espiada = document.createElement('div');
        espiada.className = 'espiada';
        espiada.dataset.tipo = v.t;
        espiada.innerHTML = `${A.emblema(v, 'pequena')}<strong>${A.esc(v.n)}</strong><small>${A.esc(v.s || A.TIPOS[v.t].nome)}</small><p>${A.esc(v.r)}</p>`;
        document.body.append(espiada);
        const r = alvo.getBoundingClientRect();
        const c = espiada.getBoundingClientRect();
        const acima = r.bottom + c.height + 12 > innerHeight && r.top > c.height + 80;
        espiada.style.left = `${Math.max(16, Math.min(r.left, innerWidth - c.width - 16)) + scrollX}px`;
        espiada.style.top = `${(acima ? r.top - c.height - 8 : r.bottom + 8) + scrollY}px`;
    }
    if (matchMedia('(hover: hover)').matches) {
        document.addEventListener('mouseover', e => {
            const alvo = e.target.closest?.('[data-ref]');
            if (!alvo) return;
            fecharEspiada();
            espera = setTimeout(() => abrirEspiada(alvo), 220);
        });
        document.addEventListener('mouseout', e => { if (e.target.closest?.('[data-ref]')) fecharEspiada(); });
        document.addEventListener('scroll', fecharEspiada, { passive: true });
    }
})();
