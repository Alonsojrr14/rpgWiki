(async function () {
    const A = window.Aedros;
    const TEXTO = 'livros/apendice-planos.md';
    const [pagina, tela, letras, painel, folha, espera, legenda] = ['mundo3d', 'tela', 'letras', 'painel', 'folha', 'espera', 'legenda'].map(id => document.getElementById(id));
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, estreito = matchMedia('(max-width: 62rem)');
    const leve = matchMedia('(pointer: coarse)').matches || (navigator.deviceMemory || 8) < 4;
    const TITULO = document.title;
    const falhar = (titulo, texto) => { espera.hidden = false; espera.innerHTML = `<h2>${titulo}</h2><p>${texto}</p><a class="botao forte" href="planos.html${location.search}">Abrir o mapa dos planos de sempre</a>`; espera.classList.add('erro'); espera.classList.remove('saiu'); pagina.classList.remove('pronto'); };

    try {
        await Promise.all(['assets/tres/tres.js', 'js/planos3d-obras.js', 'js/planos3d-cena.js'].map(A.script));
        await Promise.all([document.fonts.ready, A.script('js/modelos.js').then(() => A.trazerMapa()).catch(() => null)]);
    } catch { return falhar('O mapa não carregou', 'Verifique a conexão e recarregue a página.'); }
    // Deixa o "abrindo" aparecer antes da conta pesada.
    await new Promise(f => setTimeout(f, 30));
    const C = A.cenaDosPlanos({ tela, calmo, leve });
    if (!C) return falhar('Este aparelho não abre o mapa em 3D', 'O navegador está sem WebGL. O mapa dos planos de sempre tem as mesmas informações.');
    C.ao.perder = () => falhar('O mapa em 3D parou', 'O aparelho ficou sem memória de vídeo. Recarregue a página para continuar.');

    let era = 'unica', atual = '', nomes = true;
    const botaoDe = nome => document.querySelector(`[data-faz="${nome}"]`);

    // ---------- nomes sobre o desenho
    const letreiros = [...C.P.values()].filter(p => p.perto !== 0).map(p => {
        const el = document.createElement('span');
        el.className = `plaquinha${p.forte ? ' forte' : ''}${p.inf ? ' ao-lado' : ''}`;
        el.innerHTML = `<b>${A.esc(p.curto)}</b>`;
        letras.append(el);
        return { p, el, larg: el.offsetWidth, x: 0, y: 0, d: 0, z: 0, caixa: null };
    });
    let tapa = [], quadros = 0;
    C.ao.quadro = () => {
        const [w, h] = C.tamanho(), o = tela.getBoundingClientRect();
        if (quadros++ % 20 === 0) tapa = [...document.querySelectorAll('[data-tapa]')].map(e => e.getBoundingClientRect()).filter(r => r.width).map(r => [r.left - o.left - 4, r.top - o.top - 4, r.right - o.left + 4, r.bottom - o.top + 4]);
        const mostra = nomes && !C.descendo(), caixas = [...tapa];
        for (const l of letreiros) C.projetar(l.p, l);
        letreiros.sort((a, b) => (b.p.id === atual) - (a.p.id === atual) || !!b.p.forte - !!a.p.forte || a.d - b.d);
        for (const l of letreiros) {
            const { p, x, y } = l;
            let ver = mostra && l.z < 1 && x > -40 && x < w + 40 && y > 10 && y < h - 6 && (p.forte || l.d < p.perto * (estreito.matches ? 1.5 : 1)) && (!p.perdida || era === 'multiverso' && C.mostrando() > .8);
            if (ver) {
                const c = p.inf ? [x, y - 17, x + l.larg, y + 17] : [x - l.larg / 2 - 3, y - 36, x + l.larg / 2 + 3, y];
                if (p.inf && c[2] > w - 4 || caixas.some(q => q[0] < c[2] && q[2] > c[0] && q[1] < c[3] && q[3] > c[1])) ver = false;
                else { caixas.push(c); l.caixa = c; }
            }
            if (!ver) l.caixa = null;
            else l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(${p.inf ? '0,-50%' : '-50%,-100%'})`;
            l.el.classList.toggle('vista', ver);
            l.el.classList.toggle('ativo', p.id === atual);
        }
    };

    // ---------- toque e teclado
    const alvoEm = e => {
        const o = tela.getBoundingClientRect(), x = e.clientX - o.left, y = e.clientY - o.top;
        const l = letreiros.find(({ caixa: c }) => c && x >= c[0] - 3 && x <= c[2] + 3 && y >= c[1] - 4 && y <= c[3] + 4);
        return l ? l.p.id : C.noDesenho(x, y);
    };
    let toque = null, ultimo = 0;
    tela.addEventListener('pointerdown', e => { toque = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; });
    tela.addEventListener('pointerup', e => {
        const t = toque;
        toque = null;
        if (!t || !e.isPrimary || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 9 || performance.now() - t.t > 500) return;
        const id = alvoEm(e);
        if (id) abrir(id);
    });
    tela.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse' || e.buttons || performance.now() - ultimo < 60) return;
        ultimo = performance.now();
        tela.style.cursor = alvoEm(e) ? 'pointer' : '';
    });
    const TECLAS = { ArrowUp: () => C.andar(0, 1), ArrowDown: () => C.andar(0, -1), ArrowLeft: () => C.andar(-1, 0), ArrowRight: () => C.andar(1, 0), '+': () => C.zoom(.7), '=': () => C.zoom(.7), '-': () => C.zoom(1.4), 0: () => abrir(''), q: () => C.virar(-.4), e: () => C.virar(.4) };
    tela.addEventListener('keydown', e => {
        const f = TECLAS[e.key];
        if (!f || e.ctrlKey || e.metaKey || e.altKey) return;
        e.preventDefault();
        f();
    });
    addEventListener('keydown', e => { if (e.key === 'Escape' && C.descendo()) C.parar(); });

    // ---------- a folha do celular
    const puxador = document.getElementById('puxador');
    function abrirFolha(alta) { pagina.dataset.folha = alta ? 'alta' : 'baixa'; puxador.setAttribute('aria-expanded', alta); puxador.setAttribute('aria-label', alta ? 'Recolher o painel' : 'Abrir o painel'); ajustar(); }
    function ajustar() {
        if (C.descendo()) C.medir();
        else if (estreito.matches) C.medir(0, pagina.dataset.folha === 'alta' ? tela.clientHeight * .25 : 40);
        else C.medir(folha.offsetWidth + 16);
    }
    puxador.onclick = () => abrirFolha(pagina.dataset.folha !== 'alta');
    let puxou = 0;
    puxador.addEventListener('pointerdown', e => { puxou = e.clientY; puxador.setPointerCapture(e.pointerId); });
    puxador.addEventListener('pointerup', e => { const d = e.clientY - puxou; if (Math.abs(d) > 24) { abrirFolha(d < 0); puxador.addEventListener('click', v => v.stopImmediatePropagation(), { once: true, capture: true }); } });

    // ---------- o painel
    const RESUMO = {
        multiverso: ['Era do Multiverso', 'Muitas terras no centro, e nenhuma sabia das outras. Em volta delas, um só plano feérico, um só submundo e um só panteão, os mesmos para todas.'],
        unica: ['Realidade Única', 'Desde 1746 EC há um só plano material, Aedros. Os outros planos continuam onde estavam, porque nunca foram de um mundo só. As marcas em volta são de onde ficavam as outras terras.']
    };
    const EPOCA = { 'Na Era do Multiverso.': 'multiverso', 'Hoje.': 'unica' };
    const lerTexto = async id => { const t = A.trecho(await A.buscarTexto(TEXTO), id); if (t === null) throw new Error(id); return A.markdown(t, TEXTO).html; };
    const endereco = () => { const p = new URLSearchParams(); if (era === 'multiverso') p.set('era', era); if (atual) p.set('plano', atual); return p.size ? `?${p}` : ''; };
    const marcarEpoca = () => painel.querySelectorAll('[data-era-de]').forEach(p => p.classList.toggle('agora', p.dataset.eraDe === era));

    async function pintar() {
        pagina.dataset.era = era;
        document.querySelectorAll('.nivel button').forEach(b => b.setAttribute('aria-pressed', b.dataset.era === era));
        history.replaceState(null, '', location.pathname + endereco());
        const p = C.P.get(atual);
        document.title = p ? `${p.nome} no mapa dos planos em 3D | Aedros` : TITULO;
        painel.scrollTop = 0;
        if (!p) {
            painel.innerHTML = `<h2>${RESUMO[era][0]}</h2><p>${RESUMO[era][1]}</p>
                ${A.PLANOS.filter(g => era === 'multiverso' || !g.perdidas).map(g => `<h3>${g.grupo}</h3><ul class="lista-planos">${g.planos.map(([id, , nome]) => `<li><button type="button" data-plano="${id}">${A.esc(nome.replace(/, .*/, ''))}</button></li>`).join('')}</ul>`).join('')}
                <div class="acoes"><a class="botao" href="planos.html${endereco()}">Abrir o mapa desenhado</a><a class="botao" href="${A.urlDoc(TEXTO)}">Ler tudo sobre os planos</a></div>`;
            return;
        }
        const verbete = p.verb && A.porChave().get(p.verb);
        painel.innerHTML = `<button type="button" class="painel-volta" data-plano="">‹ Todos os planos</button>
            <h2>${A.esc(p.nome)}</h2><p class="painel-sub">${p.g}</p><div class="texto-plano"><p class="carregando">Abrindo o texto…</p></div>
            <div class="acoes">${verbete ? `<a class="botao" href="${A.url(p.verb)}">Abrir ${A.esc(verbete.n)}</a>` : ''}<a class="botao" href="planos.html${endereco()}">Ver no mapa desenhado</a><a class="botao" href="${A.urlDoc(TEXTO, p.id)}">Ver no apêndice</a></div>`;
        const corpo = painel.querySelector('.texto-plano');
        try {
            corpo.innerHTML = A.ligarNegritos(await lerTexto(p.id));
            // Link para outro plano abre aqui mesmo; o resto do apêndice abre no leitor.
            corpo.querySelectorAll('a[href^="#"]').forEach(a => { const id = a.hash.slice(1), aqui = C.P.has(id); if (aqui) a.dataset.plano = id; a.href = aqui ? `?plano=${id}` : A.urlDoc(TEXTO, id); });
            corpo.querySelectorAll('p > strong:first-child').forEach(s => { const de = EPOCA[s.textContent]; if (de) { s.parentElement.classList.add('de-uma-era'); s.parentElement.dataset.eraDe = de; } });
            marcarEpoca();
        } catch { corpo.innerHTML = '<p class="aviso">Este texto não carregou. Recarregue a página para tentar de novo.</p>'; }
    }
    function abrir(id, tempo) {
        C.parar();
        atual = C.P.has(id) ? id : '';
        if (C.P.get(atual)?.perdida && era !== 'multiverso') { era = 'multiverso'; C.mudarEra(era); }
        const lido = pintar();
        abrirFolha(estreito.matches ? Boolean(atual) : true);
        if (atual) C.abrir(atual, tempo); else C.geral(tempo);
        botoes();
        return lido;
    }
    function trocarEra(nova) {
        if (nova === era) return;
        era = nova;
        C.mudarEra(era);
        if (C.P.get(atual)?.perdida) return abrir('aedros-o-plano-material');
        if (atual === 'aedros-o-plano-material') return abrir(atual);
        return pintar();
    }
    document.querySelector('.nivel').onclick = e => { const b = e.target.closest('button'); if (b) trocarEra(b.dataset.era); };
    painel.addEventListener('click', e => { const b = e.target.closest('[data-plano]'); if (b && !e.ctrlKey && !e.metaKey) { e.preventDefault(); abrir(b.dataset.plano); painel.focus({ preventScroll: true }); } });
    for (const b of document.querySelectorAll('.mapa-zoom button')) { b.innerHTML = A.icone(b.dataset.zoom); b.onclick = () => ({ mais: () => C.zoom(.62), menos: () => C.zoom(1.6), tudo: () => abrir('') })[b.dataset.zoom](); }

    // ---------- girar, nomes e a descida pelo rio
    function botoes() {
        botaoDe('girar').setAttribute('aria-pressed', C.girando());
        botaoDe('nomes').setAttribute('aria-pressed', nomes);
        botaoDe('descer').setAttribute('aria-pressed', C.descendo());
        botaoDe('descer').textContent = C.descendo() ? 'Parar' : 'Descer o rio';
        pagina.classList.toggle('descendo', C.descendo());
    }
    botaoDe('girar').onclick = () => { C.girar(!C.girando()); botoes(); };
    botaoDe('nomes').onclick = () => { nomes = !nomes; botoes(); };
    botaoDe('descer').onclick = () => {
        if (C.descendo()) { C.parar(); return; }
        atual = '';
        pintar();
        C.descer();
        botoes();
        ajustar();
    };
    C.ao.parou = () => { legenda.hidden = true; botoes(); ajustar(); };
    C.ao.pegar = () => { pagina.classList.add('sabe'); botoes(); };
    // Na descida, a primeira frase de cada plano (as duas primeiras, se a primeira só diz o número do inferno).
    C.ao.trecho = async id => {
        const p = C.P.get(id);
        legenda.hidden = false;
        legenda.innerHTML = `<b>${A.esc(p.nome.replace(/, .*/, ''))}</b><span></span>`;
        const onde = legenda.querySelector('span');
        try {
            const d = document.createElement('div');
            d.innerHTML = await lerTexto(id);
            const frases = d.textContent.replace(/[✦◇]\s?/g, '').replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]/g) || [];
            onde.textContent = frases.slice(0, p.inf || id === 'o-submundo' || id === 'plano-das-sombras' ? 2 : 1).join('');
        } catch { onde.remove(); }
    };

    // ---------- começar
    const pedido = new URLSearchParams(location.search);
    if (pedido.get('era') === 'multiverso') { era = 'multiverso'; C.mudarEra(era, true); }
    abrirFolha(!estreito.matches);
    new ResizeObserver(ajustar).observe(tela);
    try { await C.comecar(); } catch { return falhar('O mapa não carregou', 'Verifique a conexão e recarregue a página.'); }
    A.planos3d = { C, abrir, trocarEra, estado: () => ({ era, atual, nomes }), letreiros };
    espera.classList.add('saiu');
    pagina.classList.add('pronto');
    setTimeout(() => { if (!espera.classList.contains('erro')) espera.hidden = true; }, 700);
    setTimeout(() => pagina.classList.add('sabe'), 11000);
    abrir(pedido.get('plano') || '', 3);
})();
