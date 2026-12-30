(async function () {
    const A = window.Aedros, { hypot, max, abs } = Math;
    const [pagina, tela, letras, painel, folha, espera, portas, puxador] = ['mundo3d', 'tela', 'letras', 'painel', 'folha', 'espera', 'portas', 'puxador'].map(id => document.getElementById(id));
    const params = new URLSearchParams(location.search), caminho = params.get('lugar') || '';
    const nomeDe = chave => A.porChave().get(chave)?.n;

    // ---------- sem lugar escolhido: as portas
    async function mostrarPortas(aviso = '') {
        await A.script('gerado/interiores.js');
        const ESPECIAIS = [['gawic/gawic/templo-de-laxus', 'O templo que Ezio ergueu com os fiéis'], ['surass/koryng/entrada-da-flor-de-lis', 'A sede, pela entrada de Koryng', 'Ordem da Flor de Lis'], ['surass/koryng/entrada-da-flor-de-lis/patio', 'A árvore gigante, do lado de fora da Ordem'], ['montehara/erebor/taverna-pe-do-gigante', 'Aposta e jogo rolando sempre, em Erebor'], ['surass/surass/taverna-espadas-e-javalis', 'A casa de Timonthe, em Surass'], ['surass/cais-velho/taverna-casa-do-bill', 'Onde Carlisle bebia'],
            ['lasthope/lasthope/torres-do-ceu', 'A lente dos astrólogos'], ['lasthope/lasthope/grande-templo-de-wisz', 'O maior templo de Aedros'], ['edimos/edimos/boca-dos-portais', 'No fundo da cratera de Edimos'], ['persoutez/persoutez/arena-maior', 'Paga-se, luta-se'], ['surass/surass/casa-do-parlamento', 'Vinte e um assentos'], ['salar/salar/os-bem-guardados', 'Os mortos deitados no sal']];
        const L = A.interiores.map(([c, nome, tipo, onde]) => ({ c, nome, tipo, onde, busca: A.semAcento(`${nome} ${tipo} ${onde}`) })), por = new Map(L.map(v => [v.c, v]));
        for (const [c, a] of Object.entries(A.SALAS_ANEXAS)) por.set(c, { c, nome: a.nome, tipo: a.tipo || 'Pátio', onde: a.sub });
        const simbolo = v => A.simbolo(v.c === ESPECIAIS[1][0] ? 'delapouite/fleur-de-lys' : A.SALAS_ANEXAS[v.c]?.sala === 'patio' ? 'lorc/oak' : A.SALAS_ANEXAS[v.c] ? 'delapouite/fleur-de-lys' : v.c === ESPECIAIS[0][0] ? 'lorc/lightning-storm' : A.simboloDoServico(v.tipo));
        const cartao = (v, sub, nome) => `<li><a href="${A.urlDeDentro(v.c)}">${simbolo(v)}<b>${A.esc(nome || v.nome)}</b><small>${A.esc(sub || `${v.tipo}, ${v.onde}`)}</small></a></li>`;
        const tipos = [...new Set(L.map(v => v.tipo))].sort((a, b) => a.localeCompare(b, 'pt'));
        portas.hidden = false;
        portas.innerHTML = `<header class="cabeca"><h1>Lugares por dentro</h1><p>${aviso || `Escolha uma porta e entre. São ${A.plural(L.length, 'lugar', 'lugares')} em 3D, em versão beta. Os textos são os da wiki; a forma e a arrumação das salas são desenho desta página.`}</p></header>
            <ul class="portas feitas">${ESPECIAIS.map(([c, sub, nome]) => cartao(por.get(c), sub, nome)).join('')}</ul>
            <form class="filtros" role="search" onsubmit="return false">${A.entrada({ nome: 'q', rotulo: 'Achar taverna, forja, cidade…', valor: '' })}${A.escolha({ nome: 'tipo', rotulo: 'Tipo', valor: '', opcoes: [['', 'Todos'], ...tipos.map(t => [t, t])] })}</form>
            <p class="contagem" role="status"></p><ul class="portas" id="achadas"></ul><p><button class="botao" type="button" id="mais">Mostrar mais</button></p>`;
        const f = portas.querySelector('form'), achadas = document.getElementById('achadas'), mais = document.getElementById('mais');
        let ate = 24;
        const pintar = () => {
            const q = A.semAcento(f.q.value).split(/\s+/).filter(Boolean), l = L.filter(v => q.every(p => v.busca.includes(p)) && (!f.tipo.value || v.tipo === f.tipo.value));
            portas.querySelector('.contagem').textContent = l.length ? A.plural(l.length, 'lugar', 'lugares') : 'Nenhum lugar com esses filtros.';
            achadas.innerHTML = l.slice(0, ate).map(v => cartao(v)).join('');
            mais.hidden = l.length <= ate;
        };
        f.oninput = f.onchange = () => { ate = 24; pintar(); };
        mais.onclick = () => { ate += 48; pintar(); };
        pintar();
    }
    const partes = caminho.split('/');
    if (!caminho) return mostrarPortas();
    // O que há dentro da bolsa só existe para quem tocou nela nesta visita.
    if (/\/bolsa(-|$)/.test(caminho)) { let achou = false; try { achou = sessionStorage.getItem('aedros:bolsa'); } catch { } if (achou) await A.script('js/bolsa-quais.js').catch(() => null); }
    const anexa = A.SALAS_ANEXAS[caminho], segredo = Boolean(anexa?.segredo);
    if (partes.length !== 3 && !anexa || !partes.every(p => /^[a-z0-9-]+$/.test(p)) || !A.porChave().has(`reino/${partes[0]}`)) return mostrarPortas('Esse lugar não existe. Escolha outra porta.');

    // ---------- a sala
    document.body.classList.add('na-sala');
    pagina.hidden = false;
    const [slug, id, qual] = partes;
    const doLugar = partes.slice(0, 3).join('/'), sair = anexa ? A.urlDeDentro(anexa.para || doLugar) : `mapa-3d.html?reino=${slug}&em=${id}&ver=${qual}`;
    document.getElementById('sair').href = sair;
    if (anexa) document.getElementById('sair').textContent = anexa.volta;
    const falhar = (titulo, texto) => { espera.innerHTML = `<h2>${titulo}</h2><p>${texto}</p><a class="botao forte" href="${A.url(`lugar/${caminho}`)}">Ler sobre o lugar</a>`; espera.classList.add('erro'); espera.classList.remove('saiu'); pagina.classList.remove('pronto'); };
    let texturas = null;
    try {
        await Promise.all(['assets/tres/tres.js', 'js/dentro-pecas.js', `gerado/ruas/${slug}.js`].map(A.script));
        await Promise.all(['js/dentro-salas.js', 'js/dentro-cena.js', 'js/modelos.js'].map(A.script));
        // Os modelos prontos: se não vierem, a sala usa a mobília desenhada.
        const comModelos = Promise.all([A.trazerModelos(['moveis', 'natureza', 'gente', ...anexa?.vila ? ['vila'] : []]), A.trazerIndiceReal().catch(() => null)]).then(r => r[0], () => false);
        await Promise.all(['js/dentro-feitas.js', 'js/dentro-mobilia.js', 'js/dentro-gente.js', 'js/dentro-lente.js'].map(A.script));
        if (segredo) { await A.script('js/bolsa-salas.js'); await A.script('js/bolsa-tesouros.js'); }
        if (await comModelos) texturas = A.pelesDosModelos(matchMedia('(pointer: coarse)').matches); else for (const k of Object.keys(A.MODELOS)) delete A.MODELOS[k];
    } catch { return falhar('A porta não abriu', 'Verifique a conexão e recarregue a página.'); }
    const cidade = A.PLANTA_DE[slug].locais[id], lugar = cidade?.lugares.find(l => l.id === qual), qualSala = lugar && A.salaDe(caminho, lugar, cidade.tipo);
    if (!qualSala) { pagina.hidden = true; document.body.classList.remove('na-sala'); return mostrarPortas(lugar ? `${A.esc(lugar.nome)} não tem sala para entrar. Escolha outra porta.` : 'Esse lugar não existe. Escolha outra porta.'); }

    const daOrdem = qualSala.sala === 'flor-de-lis' || Boolean(anexa) && !segredo, nome = anexa ? anexa.nome : daOrdem ? 'Ordem da Flor de Lis' : lugar.nome, desc = anexa ? anexa.desc : lugar.desc;
    document.title = `${nome} por dentro | Aedros`;
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, estreito = matchMedia('(max-width: 62rem)');
    const leve = matchMedia('(pointer: coarse)').matches || (navigator.deviceMemory || 8) < 4;
    const limpo = txt => A.linhaMd(txt || '');

    // Os símbolos entram como imagem, pintados da cor pedida.
    const DEUS = { laxus: 'lightning-storm', desty: 'hourglass', wisz: 'owl', elrond: 'scroll-quill', kyrion: 'trident', orm: 'crowned-skull', bessemer: 'anvil', lecas: 'scales' };
    const simbolo = segredo ? 'ringed-planet' : daOrdem ? 'fleur-de-lys' : DEUS[qualSala.op.deus] || (A.simboloDe(`reino/${slug}`) || '').split('/').pop(), imagens = new Map();
    const trazer = s => imagens.has(s) ? null : new Promise(ok => { const i = new Image(); i.onload = () => { imagens.set(s, i); ok(); }; i.onerror = ok; i.src = `assets/simbolos/${s}.svg`; });
    const imagem = (s, cor) => { const t = document.createElement('canvas'), x = t.getContext('2d'); t.width = t.height = 512; const i = imagens.get(s); if (i) { x.drawImage(i, 24, 24, 464, 464); x.globalCompositeOperation = 'source-in'; x.fillStyle = cor; x.fillRect(0, 0, 512, 512); } return t; };
    // Deixa o aviso aparecer antes da conta pesada.
    await new Promise(f => setTimeout(f, 30));
    const eixo = Object.keys(A.EIXOS).find(e => A.reinoDoEixo(e) === A.porChave().get(`reino/${slug}`).s);
    const S = A.erguerSala(qualSala, caminho, lugar, eixo, simbolo);
    await Promise.all([...[...new Set(S.marcas.map(m => m.simbolo))].map(trazer), texturas && A.trazerReais(S), texturas && A.trazerRoupas(S), texturas && A.trazerChao(S).then(c => { texturas.chao = c; }, () => null)]);
    // Quem volta por uma porta de dentro sai ao lado dela, de costas para a porta.
    const porta = S.pontos.find(p => p.id === params.get('em') && p.volta);
    if (porta) { S.entrada = porta.de; S.olha = porta.volta; }
    const C = A.cenaDeDentro({ tela, calmo, leve, sala: S, imagem, texturas });
    if (!C) return falhar('Este aparelho não abre salas em 3D', 'O navegador está sem WebGL. O texto do lugar está inteiro na wiki.');
    C.ao.perder = () => falhar('A sala em 3D parou', 'O aparelho ficou sem memória de vídeo. Recarregue a página para continuar.');
    A.salaAberta = { S, C };

    // ---------- painel
    let ativo = null;
    const pintarPainel = () => {
        painel.innerHTML = `<h2>${A.esc(nome)}</h2><p class="painel-sub">${anexa ? anexa.sub : daOrdem ? 'A sede, dentro do Monte Koryng' : `${A.esc(lugar.tipo)}, ${A.esc(cidade.nome)}`}</p>
            ${ativo ? `<div class="aqui-dentro" aria-live="polite"><h3>${A.esc(ativo.nome)}</h3><p>${limpo(ativo.texto)}</p>${ativo.vai ? `<a class="botao forte" href="${A.urlDeDentro(ativo.vai[0])}">${ativo.vai[1]}</a>` : ''}${ativo.faz ? `<button class="botao forte" type="button" data-acao="${ativo.faz[0]}">${ativo.faz[1]}</button>` : ''}</div>` : `<p>${limpo(desc)}</p>`}
            ${S.pontos.length ? `<h3>Na sala</h3><ul class="lista-pontos">${S.pontos.map(p => `<li><button type="button" data-ponto="${p.id}"${p === ativo ? ' aria-current="true"' : ''}>${A.esc(p.nome)}</button></li>`).join('')}</ul>` : ''}
            ${ativo ? `<h3>Sobre o lugar</h3><p>${limpo(desc)}</p>` : ''}
            <div class="acoes"><a class="botao" href="${A.url(segredo ? 'personagem/marceline-abadeer' : `lugar/${doLugar}`)}">${segredo ? 'Ler sobre Marceline' : 'Abrir o verbete'}</a>${daOrdem ? `<a class="botao" href="${A.url('organizacao/ordem-da-flor-de-lis')}">Ler sobre a Ordem</a>` : ''}<a class="botao" href="por-dentro.html">Escolher outra porta</a></div>
            <p class="painel-sub nota3d">A forma e a arrumação da sala, e quem está nela sem nome, são desenho desta página. ${segredo ? 'O que leva ✦ foi inventado aqui.' : 'Os textos são os da wiki.'}</p>`;
        painel.scrollTop = 0;
    };
    const ajustar = () => estreito.matches ? C.deslocar(0, pagina.dataset.folha === 'alta' ? tela.clientHeight * .21 : 0) : C.deslocar(-(folha.offsetWidth + 16) / 2, 0);
    function abrirFolha(alta) { pagina.dataset.folha = alta ? 'alta' : 'baixa'; puxador.setAttribute('aria-expanded', alta); puxador.setAttribute('aria-label', alta ? 'Recolher o painel' : 'Abrir o painel'); ajustar(); }
    puxador.onclick = () => abrirFolha(pagina.dataset.folha !== 'alta');
    let puxou = 0;
    puxador.addEventListener('pointerdown', e => { puxou = e.clientY; puxador.setPointerCapture(e.pointerId); });
    puxador.addEventListener('pointerup', e => { const d = e.clientY - puxou; if (abs(d) > 24) { abrirFolha(d < 0); puxador.addEventListener('click', v => v.stopImmediatePropagation(), { once: true, capture: true }); } });
    estreito.addEventListener('change', ajustar);
    window.addEventListener('resize', ajustar);
    function escolher(p, andar = true) {
        ativo = p;
        pintarPainel();
        if (p) { abrirFolha(true); if (andar) { if (C.deCima()) verDeCima(false); const k = C.copia(p.z), o = p.olha || [p.x, p.y - .15, p.z]; C.irPara(p.de[0], p.de[1] + k, [o[0], o[1], o[2] + k]); } }
        for (const q of S.pontos) q.el.classList.toggle('ativo', q === p);
        sabe();
    }
    painel.addEventListener('click', e => { if (e.target.closest('[data-acao="mergulhar"]')) { abrirFolha(!estreito.matches); return C.mergulhar(); } });
    painel.addEventListener('click', e => { const b = e.target.closest('[data-ponto]'); if (b) { const p = S.pontos.find(q => q.id === b.dataset.ponto); escolher(p); painel.focus({ preventScroll: true }); } });

    // ---------- pontos sobre a sala
    for (const p of S.pontos) { p.el = document.createElement('button'); p.el.type = 'button'; p.el.className = 'ponto'; p.el.tabIndex = -1; p.el.innerHTML = `<i></i><b>${A.esc(p.nome)}</b>`; p.el.setAttribute('aria-hidden', 'true'); p.el.onclick = () => escolher(p); letras.append(p.el); }
    const P = {};
    let vez = 0;
    C.ao.quadro = () => {
        vez++;
        S.pontos.forEach((p, i) => {
            C.projetar(p.x, p.y, p.z, P);
            const dentro = P.d > .5 && P.x > -20 && P.y > 40 && P.x < tela.clientWidth + 20 && P.y < tela.clientHeight - 10;
            if ((vez + i * 3) % 12 === 0) p.tapado = dentro && !C.deCima() && C.tapado(p);
            const vista = dentro && !p.tapado;
            if (vista !== p.vista) { p.vista = vista; p.el.classList.toggle('vista', vista); }
            if (vista) { p.el.style.transform = `translate(${P.x.toFixed(1)}px,${P.y.toFixed(1)}px) translate(-50%,-50%)`; const perto = P.d < 4.6; if (perto !== p.perto) { p.perto = perto; p.el.classList.toggle('perto', perto); } }
        });
    };

    // ---------- o que não está na lista: só responde a quem toca bem em cima
    const segredoEm = (x, y) => (S.segredos || []).find(s => { const q = C.projetar(s.x, s.y, s.z, {}) || P, d = q.d; if (!(d > 0) || d > 14) return false; const real = s.r / d * tela.clientHeight * .8; return hypot(q.x - x, q.y - y) < max(real, d < 5 ? 22 : 9) && !C.tapado({ x: s.x, y: s.y + s.r * .5, z: s.z }); });
    let entrando = false;
    function entrarNo(s) {
        if (entrando) return;
        entrando = true; soltar(); escolher(null);
        try { sessionStorage.setItem('aedros:bolsa', '1'); } catch { }
        const de = { ...C.olho }, dx = s.x - de.x, dz = s.z - de.z, az = Math.atan2(-dx, -dz), giro = Math.atan2(Math.sin(az - de.az), Math.cos(az - de.az)), h = hypot(dx, dz) || 1, mix = (a, b, k) => a + (b - a) * k, liso = k => k * k * (3 - 2 * k);
        const x1 = s.x - dx / h * .12, z1 = s.z - dz / h * .12, veu = document.createElement('div'); veu.className = 'veu-da-bolsa'; pagina.append(veu);
        setTimeout(() => veu.classList.add('fecha'), calmo ? 0 : 1050);
        C.voar(u => { const k = liso(Math.min(1, u / .62)), q = liso(max(0, (u - .62) / .38)); return { x: mix(mix(de.x, s.x - dx / h * .55, k), x1, q), y: mix(mix(de.y, s.y + 1, k), s.y + .12, q), z: mix(mix(de.z, s.z - dz / h * .55, k), z1, q), az: de.az + giro * k, el: mix(mix(de.el, -.95, k), -1.45, q) }; }, 1.7, () => setTimeout(() => { location.href = A.urlDeDentro(s.vai); }, calmo ? 350 : 250));
    }
    // Quem volta pelo botão do navegador encontra a taverna sem o véu.
    window.addEventListener('pageshow', e => { if (e.persisted && entrando) location.reload(); });

    // ---------- gestos: arrastar olha, tocar anda
    const sabe = () => pagina.classList.add('sabe'), dedos = new Map();
    let toque = null, vao = 0;
    const sensivel = () => 1.9 / max(500, tela.clientHeight) * (leve ? 1.35 : 1);
    tela.addEventListener('pointerdown', e => { dedos.set(e.pointerId, [e.clientX, e.clientY]); tela.setPointerCapture(e.pointerId); toque = dedos.size === 1 && e.button === 0 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; vao = 0; });
    tela.addEventListener('pointermove', e => {
        const d = dedos.get(e.pointerId);
        if (!d) { if (S.segredos?.length && e.pointerType === 'mouse' && !C.deCima()) { const o = tela.getBoundingClientRect(); tela.classList.toggle('acha', Boolean(segredoEm(e.clientX - o.left, e.clientY - o.top))); } return; }
        const dx = e.clientX - d[0], dy = e.clientY - d[1];
        dedos.set(e.pointerId, [e.clientX, e.clientY]);
        if (toque && hypot(e.clientX - toque.x, e.clientY - toque.y) > 9) { toque = null; sabe(); }
        if (C.deCima()) return;
        if (dedos.size === 1) { if (!toque) C.olhar(dx * sensivel(), dy * sensivel()); }
        else { const [a, b] = [...dedos.values()], v = hypot(a[0] - b[0], a[1] - b[1]); if (vao) C.avancar((v - vao) * .018); vao = v; }
    });
    for (const n of ['pointerup', 'pointercancel']) tela.addEventListener(n, e => {
        dedos.delete(e.pointerId); vao = 0;
        if (!toque || n !== 'pointerup' || performance.now() - toque.t > 600) { toque = null; return; }
        toque = null;
        if (C.deCima()) return;
        const o = tela.getBoundingClientRect(), achado = segredoEm(e.clientX - o.left, e.clientY - o.top), h = !achado && C.tocado(e.clientX - o.left, e.clientY - o.top);
        sabe();
        if (achado) return entrarNo(achado);
        if (pagina.dataset.folha === 'alta' && estreito.matches) abrirFolha(false);
        if (h) C.irPara(h.x, h.z);
    });
    tela.addEventListener('wheel', e => { if (C.deCima()) return; e.preventDefault(); C.avancar(-e.deltaY * .004); }, { passive: false });
    const TECLAS = { ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0] }, VIRAR = { ArrowLeft: 1, KeyQ: 1, ArrowRight: -1, KeyE: -1 }, descidas = new Set();
    const andarPelasTeclas = () => { let x = 0, z = 0, g = 0; for (const k of descidas) { if (TECLAS[k]) { x += TECLAS[k][0]; z += TECLAS[k][1]; } g += VIRAR[k] || 0; } C.andar(x, z); C.girar(g, 0); };
    // No teclado, Enter com a bolsa perto e bem no meio da vista vale o toque.
    tela.addEventListener('keydown', e => { if (e.code !== 'Enter' || C.deCima()) return; const s = (S.segredos || []).find(s => { C.projetar(s.x, s.y, s.z, P); return P.d > 0 && P.d < 3.2 && abs(P.x - tela.clientWidth / 2) < tela.clientWidth * .3 && P.y > 0 && P.y < tela.clientHeight; }); if (s) entrarNo(s); });
    tela.addEventListener('keydown', e => { if (!TECLAS[e.code] && !VIRAR[e.code] || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); descidas.add(e.code); andarPelasTeclas(); sabe(); });
    const soltar = () => { descidas.clear(); C.andar(0, 0); C.girar(0, 0); };
    tela.addEventListener('keyup', e => { if (descidas.delete(e.code)) andarPelasTeclas(); });
    tela.addEventListener('blur', soltar);
    window.addEventListener('blur', soltar);
    for (const b of document.querySelectorAll('[data-passo]')) {
        b.innerHTML = A.icone('anterior');
        b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); C.andar(0, Number(b.dataset.passo)); sabe(); });
        for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => C.andar(0, 0));
        b.addEventListener('contextmenu', e => e.preventDefault());
        b.addEventListener('click', e => { if (!e.detail) C.avancar(Number(b.dataset.passo) * .8); });
    }

    // ---------- botões de cima
    const deCima = document.querySelector('[data-faz="cima"]'), temporal = document.querySelector('[data-faz="temporal"]');
    function verDeCima(sim) { C.verDeCima(sim); deCima.setAttribute('aria-pressed', sim); pagina.classList.toggle('de-cima', sim); }
    deCima.onclick = () => { verDeCima(!C.deCima()); sabe(); };
    deCima.hidden = Boolean(S.volta);
    temporal.hidden = !C.temTemporal;
    temporal.onclick = () => { const sim = temporal.getAttribute('aria-pressed') !== 'true'; temporal.setAttribute('aria-pressed', sim); C.temporal(sim); };

    pintarPainel();
    ajustar();
    await C.comecar();
    espera.classList.add('saiu');
    pagina.classList.add('pronto');
})();
