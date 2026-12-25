(function () {
    const A = window.Aedros;
    const D = A.DESENHO_DOS_PLANOS;
    const R = D.raios;
    const [LARGURA, ALTURA, CX, CY] = [1600, 2300, 800, 900];
    const TEXTO = 'livros/apendice-planos.md';
    const mundo = document.getElementById('mundo');
    const quadro = document.getElementById('roda');
    const painel = document.getElementById('painel');
    const estreito = matchMedia('(max-width: 62rem)');
    const calmo = matchMedia('(prefers-reduced-motion: reduce)');

    const planos = new Map(A.PLANOS.flatMap(g => g.planos.map(([id, curto, nome, verbete, desenho]) => [id, { id, curto, nome, verbete, desenho, perdida: !!g.perdidas }])));
    const daMorada = new Map([...planos.values()].filter(p => p.verbete?.startsWith('deus/')).map(p => [p.verbete.split('/')[1], p]));

    // ---------- onde fica cada um: centro e raio, para voar até lá e recortar a capa
    const onde = {
        'aedros-o-plano-material': [CX, CY, R.material], 'plano-feerico': [CX, CY - 200, 150], 'plano-das-sombras': [CX, CY + 200, 150], 'plano-etereo': [CX - 245, CY, 90],
        'plano-da-agua': [CX, CY - 340, 120], 'plano-da-terra': [CX + 340, CY, 120], 'plano-do-fogo': [CX, CY + 340, 120], 'plano-do-ar': [CX - 340, CY, 120],
        'lagrimas-de-orm': [CX, 1240, 160], 'plano-de-caronte': [...D.caronte.slice(0, 2), 80], 'plano-astral': [CX + 431, CY - 431, 170],
        'ponto-de-fuga': [D.fuga[0], D.fuga[1], 110], 'a-casa-do-tear': [D.casa[0], D.casa[1], 130], 'os-caminhos': [CX, 1150, 900], 'o-nada': [190, 250, 180]
    };
    for (const [deus, x, y] of D.moradas) onde[daMorada.get(deus).id] = [x, y, R.morada * (deus === 'orm' ? 1.35 : 1.15)];
    for (const [id, x, y, rx] of D.infernos) onde[id] = [x, y, rx];
    for (const p of planos.values()) if (p.perdida) {
        const [, x, y, r] = D.mundos.find(m => m[0] === p.desenho);
        onde[p.id] = p.desenho === 'outra' ? [CX, CY, R.material] : [x, y, r * 1.5];
    }

    // ---------- o desenho
    const polar = (r, graus) => { const a = graus * Math.PI / 180; return `${(CX + r * Math.cos(a)).toFixed(1)} ${(CY + r * Math.sin(a)).toFixed(1)}`; };
    const setor = (r0, r1, de, ate) => `M${polar(r1, de)}A${r1} ${r1} 0 0 1 ${polar(r1, ate)}L${polar(r0, ate)}A${r0} ${r0} 0 0 0 ${polar(r0, de)}z`;
    const alvo = (id, forma) => forma.replace('/>', ` class="p-alvo" data-plano="${id}"/>`);
    const circulo = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
    const nome = (x, y, texto, classe = '') => `<text class="p-nome ${classe}" x="${x}" y="${y}" dy=".35em">${A.esc(texto)}</text>`;
    const embaixo = (x, y, linhas) => `<text class="p-nome" x="${x}" y="${y}"><tspan x="${x}" dy=".95em">${A.esc(linhas[0])}</tspan><tspan class="p-nome menor p-perto" x="${x}" dy="1.15em">${A.esc(linhas[1])}</tspan></text>`;
    const [e0, e1] = R.elementos;
    const [m0, m1] = R.espelhos;
    const noAnel = (graus, texto, classe) => { const [x, y] = polar((e0 + e1) / 2, graus).split(' '); return nome(x, y, texto, classe); };
    // Uma linha macia pelos pontos: cada ponto puxa a curva, e ela passa pelo meio de dois em dois.
    const macia = p => `M${p[0].join(' ')}` + p.slice(1, -1).map((q, i) => `Q${q.join(' ')} ${(q[0] + p[i + 2][0]) / 2} ${(q[1] + p[i + 2][1]) / 2}`).join('') + `L${p.at(-1).join(' ')}`;
    const rio = `M${D.rio.map(p => p.join(' ')).join('L')}`;
    const emMundos = D.mundos.filter(m => m[0] !== 'aedros');
    const deDesenho = new Map([...planos.values()].filter(p => p.perdida).map(p => [p.desenho, p]));
    const lado = R.material * 2;

    quadro.innerHTML = `<svg aria-hidden="true" focusable="false">
        <image href="assets/planos/roda.webp" width="${LARGURA}" height="${ALTURA}" preserveAspectRatio="none"/>
        ${alvo('o-nada', `<rect width="${LARGURA}" height="${ALTURA}"/>`)}
        ${alvo('plano-astral', circulo(CX, CY, R.orla))}
        ${alvo('plano-da-agua', `<path d="${setor(e0, e1, -135, -45)}"/>`)}${alvo('plano-da-terra', `<path d="${setor(e0, e1, -45, 45)}"/>`)}
        ${alvo('plano-do-fogo', `<path d="${setor(e0, e1, 45, 135)}"/>`)}${alvo('plano-do-ar', `<path d="${setor(e0, e1, 135, 225)}"/>`)}
        ${alvo('plano-etereo', circulo(CX, CY, e0 - 6))}
        ${alvo('plano-feerico', `<path d="${setor(m0, m1, -164, -16)}"/>`)}${alvo('plano-das-sombras', `<path d="${setor(m0, m1, 16, 164)}"/>`)}
        <g class="p-era" data-de="multiverso"><image href="assets/planos/mundos.webp" x="${CX - R.material}" y="${CY - R.material}" width="${lado}" height="${lado}"/>
            ${alvo('as-outras', circulo(CX, CY, R.material))}${alvo('aedros-o-plano-material', circulo(CX, CY, D.mundos[0][3]))}
            ${emMundos.map(([d, x, y, r]) => alvo(deDesenho.get(d).id, circulo(x, y, r))).join('')}</g>
        <g class="p-era" data-de="unica"><image href="assets/planos/aedros.webp" x="${CX - R.material}" y="${CY - R.material}" width="${lado}" height="${lado}"/>
            ${alvo('aedros-o-plano-material', circulo(CX, CY, R.material))}</g>
        ${alvo('os-caminhos', `<path d="${D.caminhos.map(macia).join('')}"/>`).replace('p-alvo', 'p-alvo p-fio p-trama')}
        ${alvo('lagrimas-de-orm', `<path d="${rio}"/>`).replace('p-alvo', 'p-alvo p-fio')}
        ${alvo('plano-de-caronte', circulo(D.caronte[0], D.caronte[1], D.caronte[2] + 6))}
        ${D.moradas.map(([deus, x, y]) => alvo(daMorada.get(deus).id, circulo(x, y, R.morada * (deus === 'orm' ? 1.18 : 1)))).join('')}
        ${D.infernos.map(([id, x, y, rx]) => alvo(id, `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * .2}"/>`)).join('')}
        ${alvo('ponto-de-fuga', circulo(D.fuga[0], D.fuga[1], D.fuga[2] + 8))}
        ${alvo('a-casa-do-tear', circulo(D.casa[0], D.casa[1], D.casa[2] + 6))}
        ${nome(CX, CY - 240, 'Feérico')}${nome(CX, CY + 240, 'Sombras')}${nome(CX - 243, CY, 'Etéreo', 'menor p-perto')}
        ${noAnel(-90, 'Água')}${noAnel(0, 'Terra')}${noAnel(98, 'Fogo')}${noAnel(180, 'Ar')}
        ${noAnel(-45, 'Lodo', 'menor p-perto')}${noAnel(45, 'Magma', 'menor p-perto')}${noAnel(135, 'Cinza', 'menor p-perto')}${noAnel(-135, 'Gelo', 'menor p-perto')}
        ${nome(CX + 431, CY - 431, 'Astral')}${nome(190, 250, 'O Nada', 'menor')}
        ${nome(762, 1336, 'Lágrimas de Örm', 'menor dir p-perto')}${nome(D.caronte[0] + 14, D.caronte[1] + 56, 'Caronte', 'menor')}
        ${D.moradas.map(([deus, x, y]) => { const p = daMorada.get(deus); return embaixo(x, y + R.morada * (deus === 'orm' ? 1.18 : 1), [p.curto, p.nome]); }).join('')}
        ${D.infernos.map(([id, x, y, rx]) => nome(x + rx + 16, y + 6, planos.get(id).nome, 'esq')).join('')}
        ${nome(D.fuga[0] + D.fuga[2] + 24, D.fuga[1], 'Ponto de Fuga', 'esq')}${nome(D.casa[0], D.casa[1] + D.casa[2] + 24, 'Desty')}${nome(400, 1790, 'Os Caminhos', 'p-abre').replace('<text', '<text data-plano="os-caminhos"')}
        <g class="p-era" data-de="unica">${nome(CX, CY + R.aedros + 32, 'Aedros', 'grande')}</g>
        <g class="p-era" data-de="multiverso">${nome(CX, CY + D.mundos[0][3] + 6, 'Aedros', 'p-perto')}
            ${emMundos.filter(m => m[0] !== 'outra').map(([d, x, y, r]) => nome(x, y + r + 4, deDesenho.get(d).curto, `terra ${r > 20 ? 'p-junto' : r > 15 ? 'p-colado' : 'p-rente'}`)).join('')}</g>
    </svg>`;
    const svg = quadro.querySelector('svg');

    // ---------- a câmera
    const camera = { x: CX, y: ALTURA / 2, s: .4 };
    let voo = 0;
    let minimo = .1;
    const tamanho = () => [quadro.clientWidth || 1, quadro.clientHeight || 1];
    const coberto = () => estreito.matches ? 0 : painel.parentElement.offsetWidth + 16;

    function aplicar() {
        const [w, h] = tamanho();
        camera.s = Math.min(6, Math.max(minimo, camera.s));
        camera.x = Math.min(LARGURA, Math.max(0, camera.x));
        camera.y = Math.min(ALTURA, Math.max(0, camera.y));
        svg.setAttribute('viewBox', `${camera.x - w / 2 / camera.s} ${camera.y - h / 2 / camera.s} ${w / camera.s} ${h / camera.s}`);
        svg.style.setProperty('--f', (Math.min(24, Math.max(12, 24 * camera.s)) / camera.s).toFixed(2));
        quadro.classList.toggle('perto', camera.s > .62);
        // Quanto menor a terra, mais de perto é preciso olhar para o nome dela aparecer.
        quadro.classList.toggle('junto', camera.s > 1.6);
        quadro.classList.toggle('colado', camera.s > 2.5);
        quadro.classList.toggle('rente', camera.s > 3.6);
    }
    const parar = () => { cancelAnimationFrame(voo); voo = 0; };

    /* Enquadra um retângulo do desenho na parte do quadro que o painel não cobre. */
    function enquadrar(x, y, larg, alt, teto = 3) {
        const [w, h] = tamanho();
        const livre = w - coberto();
        const s = Math.min(teto, livre / larg, (h - 20) / alt);
        return { x: x - coberto() / 2 / s, y, s };
    }
    function voar(fim, jaLa) {
        parar();
        if (jaLa || calmo.matches) { Object.assign(camera, fim); return aplicar(); }
        const de = { ...camera };
        let t0;
        const passo = t => {
            t0 ??= t;
            const k = Math.min(1, (t - t0) / 650);
            const e = k * k * (3 - 2 * k);
            camera.s = de.s * (fim.s / de.s) ** e;
            camera.x = de.x + (fim.x - de.x) * e;
            camera.y = de.y + (fim.y - de.y) * e;
            aplicar();
            voo = k < 1 ? requestAnimationFrame(passo) : 0;
        };
        voo = requestAnimationFrame(passo);
    }
    // A roda primeiro: os infernos ficam logo abaixo, a um arrasto de distância.
    const inicio = () => estreito.matches ? enquadrar(CX, 860, 1440, 1700) : enquadrar(CX, ALTURA / 2 - 20, 1440, ALTURA - 60);
    const medir = () => { minimo = Math.min(inicio().s, enquadrar(CX, ALTURA / 2, LARGURA, ALTURA).s) * .85; };

    function mover(dx, dy) { parar(); camera.x -= dx / camera.s; camera.y -= dy / camera.s; aplicar(); }
    function ampliar(fator, px, py) {
        parar();
        const b = quadro.getBoundingClientRect();
        const dx = px === undefined ? coberto() / 2 : px - b.left - b.width / 2;
        const dy = py === undefined ? 0 : py - b.top - b.height / 2;
        const antes = camera.s;
        const s = Math.min(6, Math.max(minimo, antes * fator));
        camera.x += dx / antes - dx / s;
        camera.y += dy / antes - dy / s;
        camera.s = s;
        aplicar();
    }
    const gestos = A.gestos(quadro, { pegar: parar, mover, ampliar, tudo: () => voar(inicio()) });
    mundo.querySelectorAll('[data-zoom]').forEach(b => {
        b.innerHTML = A.icone(b.dataset.zoom);
        b.onclick = () => b.dataset.zoom === 'tudo' ? voar(inicio()) : ampliar(b.dataset.zoom === 'mais' ? 1.5 : 1 / 1.5);
    });

    // ---------- o painel
    let era = 'unica';
    let atual = '';
    const RESUMO = {
        multiverso: ['Era do Multiverso', 'Muitas terras no centro, e nenhuma sabia das outras. Em volta delas, um só plano feérico, um só submundo e um só panteão, os mesmos para todas.'],
        unica: ['Realidade Única', 'Desde 1746 EC há um só plano material, Aedros. Os outros planos continuam onde estavam, porque nunca foram de um mundo só. As marcas em volta são de onde ficavam as outras terras.']
    };
    const botao = p => `<li><button type="button" data-plano="${p.id}">${A.esc(p.nome.replace(/, .*/, ''))}</button></li>`;

    function capa(p) {
        const [x, y, r] = onde[p.id];
        const k = Math.min(2.4, 80 / r);
        const mundos = p.perdida || (p.id === 'aedros-o-plano-material' && era === 'multiverso');
        const dentro = mundos || p.id === 'aedros-o-plano-material';
        const [imagem, l, a, cx, cy] = dentro ? [mundos ? 'mundos' : 'aedros', lado, lado, CX, CY] : ['roda', LARGURA, ALTURA, CX, ALTURA / 2];
        return `<div class="capa-plano" style="background-image:url(assets/planos/${imagem}.webp);background-size:${l * k}px ${a * k}px;background-position:calc(50% + ${((cx - x) * k).toFixed(1)}px) calc(50% + ${((cy - y) * k).toFixed(1)}px)"></div>`;
    }

    async function mostrar() {
        const p = planos.get(atual);
        mundo.dataset.era = era;
        mundo.querySelectorAll('.nivel button').forEach(b => b.setAttribute('aria-pressed', b.dataset.era === era));
        svg.querySelectorAll('.p-alvo').forEach(el => el.classList.toggle('ativo', !!p && el.dataset.plano === p.id && !['o-nada', 'plano-astral', 'as-outras'].includes(p.id)));
        const url = new URLSearchParams();
        if (era === 'multiverso') url.set('era', era);
        if (p) url.set('plano', p.id);
        history.replaceState(null, '', `${location.pathname}${url.size ? `?${url}` : ''}`);
        document.title = `${p ? p.nome : 'Mapa dos planos'} | Aedros`;
        painel.scrollTop = 0;

        if (!p) {
            painel.innerHTML = `<h2>${RESUMO[era][0]}</h2><p>${RESUMO[era][1]}</p>
                <div class="acoes"><a class="botao" href="${A.urlDoc(TEXTO)}">Ler a regra e tudo sobre os planos</a></div>
                ${A.PLANOS.filter(g => era === 'multiverso' || !g.perdidas).map(g => `<h3>${g.grupo}</h3><ul class="lista-planos">${g.planos.map(([id]) => botao(planos.get(id))).join('')}</ul>`).join('')}`;
            return;
        }
        const grupo = A.PLANOS.find(g => g.planos.some(([id]) => id === p.id)).grupo;
        const verbete = p.verbete && A.porChave().get(p.verbete);
        painel.innerHTML = `<button type="button" class="painel-volta" data-plano="">‹ Todos os planos</button>${capa(p)}
            <h2>${A.esc(p.nome)}</h2><p class="painel-sub">${grupo}</p><div class="texto-plano"><p class="carregando">Abrindo o texto…</p></div>
            <div class="acoes">${verbete ? `<a class="botao" href="${A.url(p.verbete)}">Abrir ${A.esc(verbete.n)}</a>` : ''}<a class="botao" href="${A.urlDoc(TEXTO, p.id)}">Ver no apêndice</a></div>`;
        const corpo = painel.querySelector('.texto-plano');
        try {
            const texto = A.trecho(await A.buscarTexto(TEXTO), p.id);
            if (texto === null) throw new Error(p.id);
            corpo.innerHTML = A.ligarNegritos(A.markdown(texto, TEXTO).html);
            // Link para outro plano abre aqui mesmo; o resto do apêndice abre no leitor.
            corpo.querySelectorAll('a[href^="#"]').forEach(a => { const id = a.hash.slice(1), aqui = planos.has(id); if (aqui) a.dataset.plano = id; a.href = aqui ? `?plano=${id}` : A.urlDoc(TEXTO, id); });
            const EPOCA = { 'Na Era do Multiverso.': 'multiverso', 'Hoje.': 'unica' };
            corpo.querySelectorAll('p > strong:first-child').forEach(s => {
                const de = EPOCA[s.textContent];
                if (de) { s.parentElement.classList.add('de-uma-era'); s.parentElement.classList.toggle('agora', de === era); }
            });
        } catch {
            corpo.innerHTML = '<p class="aviso">Este texto não carregou. Recarregue a página para tentar de novo.</p>';
        }
    }

    function escolher(id, { voando = true } = {}) {
        atual = planos.has(id) ? id : '';
        if (planos.get(atual)?.perdida) era = 'multiverso';
        mostrar();
        if (!voando) return;
        if (!atual) return voar(inicio());
        const [x, y, r] = onde[atual];
        voar(enquadrar(x, y, r * 3.4, r * 3.4, planos.get(atual).perdida ? (atual !== 'as-outras' && r < 28 ? 4.4 : 3.4) : 1.5));
    }
    function trocarEra(nova) {
        era = nova;
        if (era === 'unica' && planos.get(atual)?.perdida) return escolher('aedros-o-plano-material');
        mostrar();
    }
    mundo.querySelectorAll('.nivel button').forEach(b => { b.onclick = () => trocarEra(b.dataset.era); });
    quadro.addEventListener('click', e => {
        const el = e.target.closest('[data-plano]');
        if (!el || gestos.arrastou()) return;
        // Tocar no fundo só abre o texto: voar para o Astral ou para o Nada tiraria o mapa do lugar.
        escolher(el.dataset.plano, { voando: !['o-nada', 'plano-astral'].includes(el.dataset.plano) });
        if (estreito.matches) scrollTo({ top: painel.getBoundingClientRect().top + scrollY - innerHeight * .5, behavior: calmo.matches ? 'auto' : 'smooth' });
    });
    painel.addEventListener('click', e => {
        const b = e.target.closest('[data-plano]');
        if (!b || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        escolher(b.dataset.plano);
        painel.focus({ preventScroll: true });
        if (estreito.matches) scrollTo({ top: 0, behavior: calmo.matches ? 'auto' : 'smooth' });
    });

    const pedido = new URLSearchParams(location.search);
    if (pedido.get('era') === 'multiverso') era = 'multiverso';
    let larguraAnterior = 0;
    new ResizeObserver(() => {
        medir();
        const w = quadro.clientWidth;
        if (w !== larguraAnterior && !atual) voar(inicio(), true); else aplicar();
        larguraAnterior = w;
    }).observe(quadro);
    medir();
    voar(inicio(), true);
    escolher(pedido.get('plano') || '', { voando: !!pedido.get('plano') });
})();
