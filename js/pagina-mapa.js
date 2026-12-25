(async function () {
    const A = window.Aedros;
    const M = A.MAPA;
    const mundo = document.getElementById('mundo');
    const quadro = document.getElementById('mapa');
    const painel = document.getElementById('painel');
    const lado = document.querySelector('.lado');
    const params = new URLSearchParams(location.search);
    const calmo = matchMedia('(prefers-reduced-motion: reduce)');
    const empilhado = matchMedia('(max-width: 62rem)');
    const TITULO = document.title;

    try {
        await Promise.all(['gerado/indice-locais.js', 'gerado/mapa-reinos.js', 'gerado/subterraneo.js', 'dados/territorios.js', 'dados/tuneis.js'].map(A.script));
    } catch {
        painel.innerHTML = '<h2>O mapa não carregou</h2><p>Verifique a conexão e recarregue a página.</p>';
        return;
    }

    const T = A.TERRITORIOS;
    const D = A.MAPA_REINOS;
    const S = A.SUBTERRANEO;
    const slugDe = v => v.i.split('/')[1];
    const reinos = A.indice.filter(v => v.t === 'reino').sort((a, b) => a.n.localeCompare(b.n, 'pt'));
    const reinoDe = new Map(reinos.map(v => [slugDe(v), v]));
    const nomes = new Map([...A.indice, ...A.indiceLocais].filter(v => v.t === 'local').map(v => [v.i, v.n]));
    const lugares = Object.keys(M.lugares).map(k => A.porChave().get(k));
    const capitalDe = slug => Object.keys(T.reinos[slug].locais)[0];
    const ponto = (slug, local) => T.reinos[slug].locais[local || capitalDe(slug)].slice(0, 2);
    const porCidade = new Map();
    for (const c of S.cidades) {
        porCidade.set(c.chave, { ...c, capital: c, xy: ponto(c.reino) });
        for (const v of c.vilas) porCidade.set(v.chave, { ...v, capital: c, reino: c.reino, xy: ponto(c.reino, v.local) });
    }

    const curva = (pontos, desvio = .12) => pontos.slice(1).map((p, i) => {
        const o = pontos[i];
        const mx = (o[0] + p[0]) / 2 - (p[1] - o[1]) * desvio;
        const my = (o[1] + p[1]) / 2 + (p[0] - o[0]) * desvio;
        return `M${o[0]} ${o[1]}Q${mx.toFixed(1)} ${my.toFixed(1)} ${p[0]} ${p[1]}`;
    }).join('');

    const marca = ({ chave, href, desenho, nome, sub = '', xy, classe, rotulo, y = 21 }) => `<a class="m-marca ${classe}" href="${href}" data-chave="${chave}" data-x="${xy[0]}" data-y="${xy[1]}" aria-label="${A.esc(rotulo)}" transform="translate(${xy[0]} ${xy[1]})">
        <g class="m-fixo"><circle class="m-toque" r="15"/><use href="#d-${desenho}"/><text y="${y}">${A.esc(nome)}</text>${sub ? `<text class="m-sub" y="${y + 13}">${A.esc(sub)}</text>` : ''}</g></a>`;

    const costa = `${M.terreno.terra}${T.ilhotas}`;
    quadro.innerHTML = `
        <div class="m-fundos" style="width:${M.largura}px;height:${M.altura}px">
            <img class="m-fundo" data-de="superficie" src="assets/mapa/superficie-p.webp" alt="" draggable="false">
            <img class="m-fundo" data-de="subterraneo" alt="" draggable="false">
            <img class="m-fundo m-original" alt="" draggable="false" hidden>
            <img class="m-fundo m-faixas" src="assets/mapa/fronteiras.webp" alt="" draggable="false">
        </div>
        <svg role="group" aria-label="Aedros">
            <defs><clipPath id="costa"><path d="${costa}" clip-rule="evenodd"/></clipPath>${A.desenhosDoMapa()}</defs>
            <path class="m-costa" d="${costa}"/>
            <g class="m-fronteiras" clip-path="url(#costa)">
                <g class="m-divisas"></g>
                ${Object.entries(T.reinos).map(([s, r]) => `<path class="m-reino" data-reino="${s}" d="${r.borda}"/>`).join('')}
            </g>
            <g class="m-estradas"></g>
            <g class="m-tuneis">${S.caminhos.map((c, i) => `<path class="m-tunel${c.agua ? ' de-agua' : ''}" data-tunel="${i}" d="${A.TUNEIS[c.nome]}"><title>${A.esc(c.nome)}</title></path>`).join('')}</g>
            <g class="m-rotas" hidden>${D.rotas.map((r, i) => {
                const pontos = r.pontas.map(p => ponto(p[0]));
                const d = r.pontas.length > 3 ? pontos.slice(1).map(p => curva([pontos[0], p], .08)).join('') : curva(pontos);
                return `<path d="${d}" data-rota="${i}" class="${/mar|costeira/i.test(r.tipo + r.nome) ? 'por-mar' : ''}"><title>${A.esc(r.nome)}</title></path>`;
            }).join('')}</g>
            <g class="m-nivel" data-de="superficie">
                <g class="m-vilas"></g>
                ${lugares.map(v => marca({ chave: v.i, href: `mapa.html?lugar=${slugDe(v)}`, desenho: 'santuario', nome: v.n, xy: M.lugares[v.i], classe: 'lugar', rotulo: v.n })).join('')}
                ${reinos.map(v => marca({ chave: v.i, href: `mapa.html?reino=${slugDe(v)}`, desenho: 'capital', nome: v.n, xy: ponto(slugDe(v)), classe: 'capital', rotulo: `${v.n}, ${v.s}` })).join('')}
            </g>
            <g class="m-nivel" data-de="subterraneo">
                ${[...porCidade.values()].filter(c => c.capital.chave !== c.chave).map(c => marca({ chave: c.chave, href: `mapa.html?nivel=subterraneo&cidade=${c.chave.split('/')[1]}`, desenho: 'toca', nome: c.nome, xy: c.xy, classe: 'vila', rotulo: `${c.nome}, vila sob ${c.sob}`, y: 19 })).join('')}
                ${S.cidades.map(c => marca({ chave: c.chave, href: `mapa.html?nivel=subterraneo&cidade=${c.chave.split('/')[1]}`, desenho: 'baixo', nome: c.nome, sub: `sob ${c.sob}`, xy: ponto(c.reino), classe: 'capital', rotulo: `${c.nome}, cidade sob ${c.sob}`, y: 22 })).join('')}
            </g>
        </svg>`;
    const svg = quadro.querySelector('svg');
    const fundos = quadro.querySelector('.m-fundos');
    const camadaVilas = svg.querySelector('.m-vilas');
    const camadaDivisas = svg.querySelector('.m-divisas');
    const camadaEstradas = svg.querySelector('.m-estradas');
    const imagem = nivel => quadro.querySelector(`.m-fundo[data-de=${nivel}]`);
    const original = quadro.querySelector('.m-original');

    let nivel = 'superficie';
    let aberto = { tipo: 'geral' };

    const vista = { x: M.largura / 2, y: M.altura / 2, k: 1 };
    const LIMITE = 9;
    const VILAS = 2.1;
    let area;
    function medir() {
        const r = quadro.getBoundingClientRect();
        const esquerda = empilhado.matches ? 0 : lado.offsetWidth + 24;
        const util = r.width - esquerda;
        area = { r, esquerda, util, meio: esquerda + util / 2, base: Math.min(util / M.largura, r.height / M.altura) };
    }
    const escala = () => area.base * vista.k;

    const dedos = new Map();
    let quadroPendente = 0;
    let repintura = 0;
    let pintado = null;
    const SOBRA = 260;

    // O desenho vetorial é caro: enquanto o mapa anda, a última pintura é só deslocada e esticada, e a nítida vem quando ele para.
    function desenhar() {
        quadroPendente = 0;
        const e = escala();
        const folga = (v, meia, total) => meia * 2 >= total ? total / 2 : Math.min(Math.max(v, meia), total - meia);
        vista.x = folga(vista.x, area.util / 2 / e, M.largura);
        vista.y = folga(vista.y, area.r.height / 2 / e, M.altura);
        const x0 = vista.x - area.meio / e;
        const y0 = vista.y - area.r.height / 2 / e;
        fundos.style.transform = `translate(${-x0 * e}px, ${-y0 * e}px) scale(${e})`;
        if (e * devicePixelRatio > 2.4) refinar();
        clearTimeout(repintura);
        const r = pintado ? e / pintado.e : 0;
        const dx = pintado ? (pintado.x0 - x0) * e - SOBRA * r : 0;
        const dy = pintado ? (pintado.y0 - y0) * e - SOBRA * r : 0;
        const cobre = r > .5 && r < 2 && dx <= 0 && dy <= 0 && dx + (area.r.width + 2 * SOBRA) * r >= area.r.width && dy + (area.r.height + 2 * SOBRA) * r >= area.r.height;
        if (!pintado) return pintar(e, x0, y0, true);
        if (!cobre) {
            pintar(e, x0, y0, false);
            repintura = setTimeout(assentar, 130);
            return;
        }
        svg.style.transform = `translate(${dx + SOBRA}px, ${dy + SOBRA}px) scale(${r})`;
        fundos.classList.add('mexendo');
        repintura = setTimeout(assentar, 130);
    }
    function assentar() {
        if (dedos.size) { repintura = setTimeout(assentar, 130); return; }
        const e = escala();
        pintar(e, vista.x - area.meio / e, vista.y - area.r.height / 2 / e, true);
    }
    function pintar(e, x0, y0, parado) {
        const caixa = [x0 - SOBRA / e, y0 - SOBRA / e, (area.r.width + 2 * SOBRA) / e, (area.r.height + 2 * SOBRA) / e];
        pintado = { e, x0, y0 };
        fundos.classList.remove('mexendo');
        svg.style.transform = '';
        svg.setAttribute('viewBox', caixa.join(' '));
        svg.style.setProperty('--fixo', (Math.min(1.25, (empilhado.matches ? .58 : .82) + vista.k * .06) / e).toFixed(4));
        const perto = e >= VILAS;
        if (perto && parado) povoar(...caixa);
        svg.classList.toggle('perto', perto);
        if (parado) requestAnimationFrame(arrumarNomes);
    }
    const pedir = () => { quadroPendente ||= requestAnimationFrame(desenhar); };

    function refinar() {
        const img = imagem(nivel);
        if (img.dataset.fino) return;
        img.dataset.fino = 'sim';
        const fino = new Image();
        fino.src = `assets/mapa/${nivel === 'superficie' ? 'superficie' : 'subsolo'}.webp`;
        fino.decode().then(() => { img.src = fino.src; }, () => { delete img.dataset.fino; });
    }

    const povoados = new Map();
    function povoar(x, y, w, h) {
        for (const [slug, r] of Object.entries(T.reinos)) {
            const [a, b, c, d] = r.caixa;
            const visivel = a < x + w && c > x && b < y + h && d > y;
            let partes = povoados.get(slug);
            if (visivel && !partes) {
                const locais = Object.entries(r.locais).slice(1);
                const D1 = D.reinos[slug];
                camadaVilas.insertAdjacentHTML('beforeend', `<g data-de="${slug}">${locais.map(([id, xy]) => {
                    const [tipo] = D1.locais[id];
                    const nome = nomes.get(`local/${slug}/${id}`);
                    const desenho = A.desenhoDoTipo(tipo);
                    return marca({ chave: `local/${slug}/${id}`, href: `mapa.html?reino=${slug}&em=${id}`, desenho, nome, xy, classe: desenho === 'cidade' ? 'vila cidade' : 'vila', rotulo: `${nome}, ${tipo} de ${reinoDe.get(slug).n}`, y: 19 });
                }).join('')}</g>`);
                camadaDivisas.insertAdjacentHTML('beforeend', `<g data-de="${slug}">${Object.entries(r.locais).filter(([, l]) => l[2]).map(([id, l]) => `<path data-local="${slug}/${id}" d="${l[2]}"/>`).join('')}</g>`);
                camadaEstradas.insertAdjacentHTML('beforeend', `<g data-de="${slug}">${D1.estradas.map(([nome, paradas, agua]) => `<path${agua ? ' class="de-agua"' : ''} d="${curva(paradas.map(p => ponto(slug, p)), .1)}"><title>${A.esc(nome)}</title></path>`).join('')}</g>`);
                partes = [camadaVilas, camadaDivisas, camadaEstradas].map(g => g.lastElementChild);
                povoados.set(slug, partes);
                destacar();
                filtrar();
            }
            partes?.forEach(p => p.toggleAttribute('hidden', !visivel));
        }
    }

    const PESO = { capital: 0, lugar: 1, cidade: 2, vila: 3 };
    function arrumarNomes() {
        const e = escala();
        const f = parseFloat(svg.style.getPropertyValue('--fixo')) * e;
        const x0 = vista.x - area.meio / e;
        const y0 = vista.y - area.r.height / 2 / e;
        const marcas = [...svg.querySelector(`.m-nivel[data-de=${nivel}]`).querySelectorAll('.m-marca')]
            .filter(m => !m.closest('[hidden]') && (m.classList.contains('capital') || m.classList.contains('lugar') || svg.classList.contains('perto')))
            .map(m => ({ m, x: (m.dataset.x - x0) * e, y: (m.dataset.y - y0) * e, peso: m.classList.contains('ativo') ? -1 : Math.min(...Object.keys(PESO).filter(c => m.classList.contains(c)).map(c => PESO[c])) }))
            .filter(o => o.x > -SOBRA && o.y > -SOBRA && o.x < area.r.width + SOBRA && o.y < area.r.height + SOBRA)
            .sort((a, b) => a.peso - b.peso);
        const caixas = marcas.map(o => { const r = (o.peso > 0 ? 9 : 13) * f; return { dono: o.m, a: o.x - r, b: o.y - r, c: o.x + r, d: o.y + r * .6 }; });
        for (const o of marcas) {
            const textos = [...o.m.querySelectorAll('text')];
            o.m._largura ||= Math.max(...textos.map(t => t.getComputedTextLength()));
            const l = o.m._largura * f / 2 + 2;
            const caixa = { dono: o.m, a: o.x - l, c: o.x + l, b: o.y + 8 * f, d: o.y + (textos.length > 1 && svg.classList.contains('perto') ? 37 : 24) * f };
            const bate = o.peso >= 0 && caixas.some(k => k.dono !== o.m && k.a < caixa.c && k.c > caixa.a && k.b < caixa.d && k.d > caixa.b);
            o.m.classList.toggle('sem-nome', bate);
            if (!bate) caixas.push(caixa);
        }
    }

    function ampliar(fator, cx, cy) {
        const e = escala();
        const px = (cx === undefined ? area.meio : cx - area.r.left) - area.meio;
        const py = (cy === undefined ? area.r.height / 2 : cy - area.r.top) - area.r.height / 2;
        vista.k = Math.min(LIMITE, Math.max(1, vista.k * fator));
        const n = escala();
        vista.x += px / e - px / n;
        vista.y += py / e - py / n;
        pedir();
    }
    function mover(dx, dy) {
        vista.x -= dx / escala();
        vista.y -= dy / escala();
        pedir();
    }
    let voo = 0;
    function irPara([x, y], k) {
        cancelAnimationFrame(voo);
        const de = { ...vista };
        const ate = { x, y, k: Math.min(LIMITE, k) };
        if (calmo.matches) { Object.assign(vista, ate); return pedir(); }
        const t0 = performance.now();
        const passo = t => {
            const p = Math.min(1, (t - t0) / 520);
            const s = 1 - (1 - p) ** 3;
            vista.k = de.k * (ate.k / de.k) ** s;
            for (const c of ['x', 'y']) vista[c] = de[c] + (ate[c] - de[c]) * s;
            desenhar();
            if (p < 1) voo = requestAnimationFrame(passo);
        };
        voo = requestAnimationFrame(passo);
    }
    const verTudo = () => irPara([M.largura / 2, M.altura / 2], 1);
    function enquadrar(slug) {
        const [a, b, c, d] = T.reinos[slug].caixa;
        irPara([(a + c) / 2, (b + d) / 2], Math.min(LIMITE, Math.max(VILAS * 1.04, Math.min(area.util / (c - a), area.r.height / (d - b)) * .86) / area.base));
    }

    let andou = 0;
    let abertura = 0;
    quadro.addEventListener('pointerdown', e => {
        if (!dedos.size) andou = 0;
        cancelAnimationFrame(voo);
        dedos.set(e.pointerId, [e.clientX, e.clientY]);
        abertura = 0;
    });
    window.addEventListener('pointermove', e => {
        const antes = dedos.get(e.pointerId);
        if (!antes) return;
        const agora = [e.clientX, e.clientY];
        dedos.set(e.pointerId, agora);
        if (dedos.size === 1) {
            andou += Math.abs(agora[0] - antes[0]) + Math.abs(agora[1] - antes[1]);
            if (andou > 5) { quadro.classList.add('arrastando'); mover(agora[0] - antes[0], agora[1] - antes[1]); }
        } else if (dedos.size === 2) {
            const [a, b] = [...dedos.values()];
            const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
            if (abertura) ampliar(d / abertura, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
            abertura = d;
            andou = 99;
        }
    });
    const soltar = e => {
        if (!dedos.delete(e.pointerId)) return;
        abertura = 0;
        if (!dedos.size) quadro.classList.remove('arrastando');
    };
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
    quadro.addEventListener('dragstart', e => e.preventDefault());
    quadro.addEventListener('wheel', e => { e.preventDefault(); cancelAnimationFrame(voo); ampliar(Math.exp(-e.deltaY * .0016), e.clientX, e.clientY); }, { passive: false });
    quadro.addEventListener('dblclick', e => ampliar(1.8, e.clientX, e.clientY));
    quadro.addEventListener('keydown', e => {
        const passo = { ArrowLeft: [70, 0], ArrowRight: [-70, 0], ArrowUp: [0, 70], ArrowDown: [0, -70] }[e.key];
        if (passo) mover(...passo);
        else if (e.key === '+' || e.key === '=') ampliar(1.4);
        else if (e.key === '-') ampliar(1 / 1.4);
        else if (e.key === '0') verTudo();
        else return;
        e.preventDefault();
    });
    svg.addEventListener('focusin', e => {
        const alvo = e.target.closest('.m-marca');
        if (!alvo || !alvo.matches(':focus-visible') || vista.k === 1) return;
        irPara([+alvo.dataset.x, +alvo.dataset.y], vista.k);
    });
    document.querySelector('.mapa-zoom').addEventListener('click', e => {
        const acao = e.target.closest('button')?.dataset.zoom;
        if (acao === 'mais') irPara([vista.x, vista.y], vista.k * 1.6);
        if (acao === 'menos') irPara([vista.x, vista.y], Math.max(1, vista.k / 1.6));
        if (acao === 'tudo') verTudo();
    });

    svg.addEventListener('click', e => {
        if (andou > 5) return e.preventDefault();
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        const alvo = e.target.closest('.m-marca');
        const chave = alvo ? alvo.dataset.chave : e.target.closest('.m-reino')?.dataset.reino;
        if (!chave) return;
        e.preventDefault();
        if (alvo) abrir(chave);
        else abrir(nivel === 'superficie' ? `reino/${chave}` : S.cidades.find(c => c.reino === chave).chave);
    });

    function gravar() {
        const p = new URLSearchParams();
        if (nivel === 'subterraneo') p.set('nivel', nivel);
        const partes = aberto.chave ? aberto.chave.split('/') : [];
        if (aberto.tipo === 'reino' || aberto.tipo === 'local') p.set('reino', partes[1]);
        if (aberto.tipo === 'local') p.set('em', partes[2]);
        if (aberto.tipo === 'lugar') p.set('lugar', partes[1]);
        if (aberto.tipo === 'baixo') p.set('cidade', partes[1]);
        const camadas = [...caixas].filter(c => c.checked !== (c.value === 'fronteiras')).map(c => c.checked ? c.value : `sem-${c.value}`);
        if (camadas.length) p.set('camadas', camadas.join('.'));
        history.replaceState(null, '', `${location.pathname}${p.size ? `?${p}` : ''}`);
    }

    const caixas = document.querySelectorAll('.mapa-camadas input');
    function aplicarCamadas() {
        const ligada = Object.fromEntries([...caixas].map(c => [c.value, c.checked]));
        mundo.classList.toggle('sem-fronteiras', !ligada.fronteiras);
        svg.querySelector('.m-rotas').toggleAttribute('hidden', !ligada.rotas || nivel !== 'superficie');
        const antigo = ligada.original && nivel === 'superficie';
        if (antigo && !original.src) original.src = M.original;
        original.hidden = !antigo;
        mundo.classList.toggle('com-original', antigo);
        svg.classList.toggle('todos-os-tuneis', ligada.rotas);
        document.querySelector('[data-so]').hidden = nivel !== 'superficie';
    }
    const pedidas = (params.get('camadas') || '').split('.');
    for (const c of caixas) {
        if (pedidas.includes(c.value)) c.checked = true;
        if (pedidas.includes(`sem-${c.value}`)) c.checked = false;
        c.onchange = () => { aplicarCamadas(); gravar(); };
    }

    const filtroEixo = document.getElementById('filtro-eixo');
    const filtroDeus = document.getElementById('filtro-deus');
    const eixos = Object.keys(A.EIXOS);
    const deuses = [...new Set(reinos.flatMap(v => D.reinos[slugDe(v)].deuses))].sort((a, b) => a.localeCompare(b, 'pt'));
    filtroEixo.insertAdjacentHTML('beforeend', eixos.map(e => `<option value="${A.esc(e)}">${A.EIXOS[e]}</option>`).join(''));
    filtroDeus.insertAdjacentHTML('beforeend', deuses.map(e => `<option>${A.esc(e)}</option>`).join(''));
    const passa = slug => (!filtroEixo.value || D.reinos[slug].eixo === filtroEixo.value) && (!filtroDeus.value || D.reinos[slug].deuses.includes(filtroDeus.value));
    function filtrar() {
        for (const el of svg.querySelectorAll('.m-marca')) {
            const c = el.dataset.chave;
            const slug = c.startsWith('baixo/') ? porCidade.get(c).reino : c.startsWith('conceito/') ? null : c.split('/')[1];
            el.classList.toggle('apagado', Boolean(slug) && !passa(slug));
        }
        for (const el of svg.querySelectorAll('.m-reino')) el.classList.toggle('apagado', !passa(el.dataset.reino));
    }
    filtroEixo.onchange = filtroDeus.onchange = () => { filtrar(); if (aberto.tipo === 'geral') pintarPainel(); };

    const reinoAberto = () => ({ reino: () => aberto.chave.split('/')[1], local: () => aberto.chave.split('/')[1], baixo: () => porCidade.get(aberto.chave).reino }[aberto.tipo]?.());
    function destacar() {
        const slug = reinoAberto();
        for (const el of svg.querySelectorAll('.m-marca')) {
            const este = el.dataset.chave === aberto.chave;
            el.classList.toggle('ativo', este);
            if (este) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
        }
        svg.querySelectorAll('.m-reino').forEach(el => el.classList.toggle('ativo', el.dataset.reino === slug));
        svg.querySelectorAll('.m-divisas path').forEach(el => el.classList.toggle('ativo', aberto.tipo === 'local' && `local/${el.dataset.local}` === aberto.chave));
        svg.querySelectorAll('.m-rotas path').forEach(el => el.classList.toggle('ativo', Boolean(slug) && D.rotas[el.dataset.rota].pontas.some(p => p[0] === slug)));
        svg.querySelectorAll('.m-tunel').forEach(el => el.classList.toggle('ativo', Boolean(slug) && S.caminhos[el.dataset.tunel].reinos.includes(slug)));
        const frente = svg.querySelector('.m-reino.ativo');
        if (frente) frente.parentNode.append(frente);
    }

    function trocarNivel(novo) {
        if (novo === nivel) return;
        nivel = novo;
        mundo.dataset.nivel = novo;
        const img = imagem(novo);
        if (!img.src) img.src = 'assets/mapa/subsolo-p.webp';
        document.querySelectorAll('.nivel button').forEach(b => b.setAttribute('aria-pressed', b.dataset.nivel === novo));
        aplicarCamadas();
        pedir();
    }
    document.querySelector('.nivel').onclick = e => {
        const novo = e.target.closest('button')?.dataset.nivel;
        if (!novo || novo === nivel) return;
        const slug = reinoAberto();
        const local = aberto.tipo === 'local' ? aberto.chave.split('/')[2] : null;
        const cidade = aberto.tipo === 'baixo' ? porCidade.get(aberto.chave) : null;
        let destino = { tipo: 'geral' };
        if (slug && novo === 'subterraneo') {
            const c = S.cidades.find(x => x.reino === slug);
            destino = { tipo: 'baixo', chave: (local && c.vilas.find(v => v.local === local) || c).chave };
        } else if (slug) destino = cidade.local ? { tipo: 'local', chave: `local/${slug}/${cidade.local}` } : { tipo: 'reino', chave: `reino/${slug}` };
        trocarNivel(novo);
        mostrar(destino, false);
    };

    const TIPO_DA_CHAVE = { reino: 'reino', local: 'local', baixo: 'baixo', conceito: 'lugar' };
    function abrir(chave, voar = true) {
        const tipo = TIPO_DA_CHAVE[chave.split('/')[0]];
        trocarNivel(tipo === 'baixo' ? 'subterraneo' : 'superficie');
        mostrar({ tipo, chave }, voar);
    }
    function mostrar(novo, voar = true) {
        aberto = novo;
        destacar();
        pintarPainel();
        gravar();
        pedir();
        if (!voar) return;
        const partes = (novo.chave || '').split('/');
        if (novo.tipo === 'geral') verTudo();
        else if (novo.tipo === 'reino') enquadrar(partes[1]);
        else if (novo.tipo === 'local') irPara(ponto(partes[1], partes[2]), Math.max(vista.k, 3.4 / area.base));
        else if (novo.tipo === 'lugar') irPara(M.lugares[novo.chave], 3 / area.base);
        else {
            const c = porCidade.get(novo.chave);
            if (c.local) irPara(c.xy, Math.max(vista.k, 3.2 / area.base)); else enquadrar(c.reino);
        }
    }

    const volta = (rotulo, chave = '') => `<button class="painel-volta" type="button" data-ir="${chave}">‹ ${rotulo}</button>`;
    const botao = (chave, nome, sub = '') => `<button type="button" data-ir="${chave}">${A.esc(nome)}${sub ? ` <small>${A.esc(sub)}</small>` : ''}</button>`;
    const dados = pares => `<dl class="painel-dados">${pares.filter(([, v]) => v).map(([r, v]) => `<div><dt>${r}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
    const capa = (slug, embaixo, titulo, sub) => `<header class="painel-capa" style="background-image:url(${A.vista(slug, embaixo)})">${A.emblema({ i: `reino/${slug}` }, 'pequena')}<div><h2>${A.esc(titulo)}</h2><p>${A.esc(sub)}</p></div></header>`;
    const limpo = txt => A.ligarNomes(A.linhaMd(txt || ''));

    const PAINEIS = {
        geral() {
            const vis = reinos.filter(v => passa(slugDe(v)));
            const titulo = vis.length === reinos.length ? (nivel === 'superficie' ? 'Os 26 reinos' : 'As 26 cidades de baixo') : A.plural(vis.length, 'reino', 'reinos');
            const item = v => {
                const c = S.cidades.find(x => x.reino === slugDe(v));
                return nivel === 'superficie' ? `<li>${botao(v.i, v.n)}</li>` : `<li>${botao(c.chave, c.nome, `sob ${v.n}`)}</li>`;
            };
            return `<h2>${titulo}</h2>
                <p>${nivel === 'superficie' ? 'Escolha um reino, ou aproxime para ver as vilas e as divisas de cada uma.' : 'Cada reino tem um espelho cavado por baixo. Os túneis ligam as cidades, e as vilas aparecem quando você aproxima.'}</p>
                ${eixos.map(e => [e, vis.filter(v => D.reinos[slugDe(v)].eixo === e)]).filter(([, l]) => l.length).map(([e, l]) => `<h3>${A.EIXOS[e]}</h3><ul class="painel-lista">${l.map(item).join('')}</ul>`).join('') || '<p>Nenhum reino combina com esses filtros.</p>'}
                ${vis.length === reinos.length && nivel === 'superficie' ? `<h3>Fora dos reinos</h3><ul class="painel-lista">${lugares.map(v => `<li>${botao(v.i, v.n)}</li>`).join('')}</ul>` : ''}`;
        },
        reino(chave) {
            const v = A.porChave().get(chave);
            const slug = slugDe(v);
            const d = D.reinos[slug];
            const cidade = S.cidades.find(c => c.reino === slug);
            const rotas = D.rotas.filter(r => r.pontas.some(p => p[0] === slug));
            const locais = Object.entries(d.locais);
            return `${volta('Todos os reinos')}${capa(slug, false, v.n, v.s)}
                <p>${A.esc(v.r)}</p>
                <div class="acoes"><a class="botao forte" href="${A.url(chave)}">Abrir o reino</a><button class="botao" type="button" data-ir="${cidade.chave}">Descer até ${A.esc(cidade.nome)}</button></div>
                ${dados([['Deuses', A.ligarNomes(d.deuses.join(', '))]])}
                ${rotas.length ? `<h3>Rotas para fora</h3><ul class="painel-rotas">${rotas.map(r => `<li><span>${A.esc(r.nome)}</span> ${r.pontas.filter(p => p[0] !== slug).map(p => botao(`reino/${p[0]}`, p[1])).join(' ')}</li>`).join('')}</ul>` : ''}
                <h3>${A.plural(locais.length, 'localidade', 'localidades')}</h3>
                <ul class="painel-locais">${locais.map(([id, [tipo]]) => `<li>${A.desenho(A.desenhoDoTipo(tipo))}${botao(`local/${slug}/${id}`, nomes.get(`local/${slug}/${id}`), tipo)}</li>`).join('')}</ul>`;
        },
        local(chave) {
            const [, slug, id] = chave.split('/');
            const v = reinoDe.get(slug);
            const [tipo, texto] = D.reinos[slug].locais[id];
            const dentro = t => [...A.indice, ...A.indiceLocais].filter(x => x.t === t && x.i.startsWith(`${t}/${slug}/${id}/`));
            const lista = (titulo, l) => l.length ? `<h3>${titulo}</h3><ul class="painel-itens">${l.map(x => `<li data-tipo="${x.t}"><a href="${A.url(x.i)}">${A.esc(x.n)}</a> <small>${A.esc(x.s.split(/,| em /)[0])}</small></li>`).join('')}</ul>` : '';
            const embaixo = S.cidades.find(c => c.reino === slug).vilas.find(x => x.local === id);
            return `${volta(A.esc(v.n), v.i)}${capa(slug, false, nomes.get(chave), `${tipo} de ${v.n}`)}
                <p>${limpo(texto)}</p>
                <div class="acoes"><a class="botao forte" href="${A.url(chave)}">Abrir ${A.esc(nomes.get(chave))}</a>${embaixo ? `<button class="botao" type="button" data-ir="${embaixo.chave}">Descer até ${A.esc(embaixo.nome)}</button>` : ''}</div>
                ${lista('Lugares', dentro('lugar'))}${lista('Gente', dentro('gente'))}`;
        },
        lugar(chave) {
            const v = A.porChave().get(chave);
            return `${volta('Todos os reinos')}<h2>${A.esc(v.n)}</h2><p class="painel-sub">Fora dos reinos</p><p>${A.esc(v.r)}</p>
                <div class="acoes"><a class="botao forte" href="${A.url(chave)}">Abrir o verbete</a></div>`;
        },
        baixo(chave) {
            const c = porCidade.get(chave);
            const cap = c.capital;
            const v = reinoDe.get(c.reino);
            const livro = A.urlDoc('livros/apendice-mundo-de-baixo.md', cap.secao);
            if (c.local) {
                return `${volta(A.esc(cap.nome), cap.chave)}${capa(c.reino, true, c.nome, `Vila sob ${c.sob}`)}<p>${limpo(c.texto)}</p>
                    <div class="acoes"><button class="botao forte" type="button" data-ir="local/${c.reino}/${c.local}">Subir até ${A.esc(c.sob)}</button><a class="botao" href="${livro}">Ler no livro</a></div>`;
            }
            const g = c.gente;
            const tuneis = S.caminhos.filter(t => t.reinos.includes(c.reino));
            return `${volta('Todas as cidades')}${capa(c.reino, true, c.nome, `Cidade sob ${c.sob}`)}
                <p>${limpo(c.origem)}</p>
                <div class="acoes"><button class="botao forte" type="button" data-ir="${v.i}">Subir até ${A.esc(v.n)}</button><a class="botao" href="${livro}">Ler no livro</a></div>
                ${dados([['População', limpo(c.populacao)], ['Economia', limpo(c.economia)], ['Costume', limpo(c.costume)], ['Lugar', limpo(c.lugar)], ['Entrada', limpo(c.entrada)]])}
                ${g ? `<h3>${A.esc(g.nome)}</h3><p class="painel-sub">${limpo(g.papel)}</p><p>${limpo(g.sobre)}</p>` : ''}
                ${c.vilas.length ? `<h3>Vilas</h3><ul class="painel-locais">${c.vilas.map(x => `<li>${A.desenho('toca')}${botao(x.chave, x.nome, `sob ${x.sob}`)}</li>`).join('')}</ul>` : ''}
                ${tuneis.length ? `<h3>Caminhos</h3><ul class="painel-rotas">${tuneis.map(t => `<li><span>${A.esc(t.nome)}</span> ${t.reinos.filter(r => r !== c.reino).map(r => { const o = S.cidades.find(x => x.reino === r); return botao(o.chave, o.nome); }).join(' ')}</li>`).join('')}</ul>` : ''}`;
        }
    };
    function pintarPainel() {
        painel.innerHTML = PAINEIS[aberto.tipo](aberto.chave);
        painel.scrollTop = 0;
        const nome = painel.querySelector('h2').textContent;
        document.title = aberto.tipo === 'geral' ? TITULO : `${nome} no mapa | Aedros`;
    }
    painel.addEventListener('click', e => {
        const b = e.target.closest('[data-ir]');
        if (!b) return;
        if (b.dataset.ir) abrir(b.dataset.ir); else mostrar({ tipo: 'geral' });
        painel.focus({ preventScroll: true });
    });

    const campo = document.getElementById('mapa-busca');
    const achados = document.getElementById('mapa-achados');
    const alcancaveis = new Set(lugares.map(v => v.i));
    campo.oninput = () => {
        const q = campo.value.trim();
        const lista = q ? [...A.procurar(q, { tipos: ['conceito'], limite: 50 }).filter(v => alcancaveis.has(v.i)), ...A.procurar(q, { tipos: ['reino', 'local', 'lugar', 'gente', 'baixo'], limite: 9 })] : [];
        achados.hidden = !q;
        achados.innerHTML = lista.length ? lista.map(v => `<li data-tipo="${v.t}"><button type="button" data-ir="${v.i}">${A.simbolo(A.simboloDe(v.i))}<b>${A.esc(v.n)}</b> <small>${A.esc(v.s)}</small></button></li>`).join('')
            : '<li class="nada">Nenhum lugar com esse nome.</li>';
    };
    campo.onkeydown = e => {
        if (e.key === 'Escape') { campo.value = ''; campo.oninput(); }
        if (e.key === 'Enter') { e.preventDefault(); achados.querySelector('button')?.click(); }
        if (e.key === 'ArrowDown') { e.preventDefault(); achados.querySelector('button')?.focus(); }
    };
    achados.onclick = e => {
        const chave = e.target.closest('[data-ir]')?.dataset.ir;
        if (!chave) return;
        const [tipo, reino, local] = chave.split('/');
        campo.value = '';
        achados.hidden = true;
        abrir(['lugar', 'gente'].includes(tipo) ? `local/${reino}/${local}` : chave);
        painel.focus({ preventScroll: true });
    };
    document.addEventListener('click', e => {
        if (!e.target.closest('.mapa-procura')) achados.hidden = true;
        const opcoes = document.querySelector('.mapa-opcoes');
        if (!opcoes.contains(e.target)) opcoes.open = false;
    });

    medir();
    new ResizeObserver(() => { medir(); pintado = null; pedir(); }).observe(quadro);
    document.fonts?.ready.then(() => { svg.querySelectorAll('.m-marca').forEach(m => { m._largura = 0; }); pintado = null; pedir(); });

    const reino = params.get('reino');
    const cidade = `baixo/${params.get('cidade')}`;
    const lugar = lugares.find(v => slugDe(v) === params.get('lugar'));
    const fundo = params.get('nivel') === 'subterraneo' || pedidas.includes('baixo');
    if (fundo) trocarNivel('subterraneo');
    aplicarCamadas();
    if (porCidade.has(cidade)) abrir(cidade);
    else if (lugar) abrir(lugar.i);
    else if (reinoDe.has(reino)) abrir(fundo ? S.cidades.find(c => c.reino === reino).chave : T.reinos[reino].locais[params.get('em')] ? `local/${reino}/${params.get('em')}` : `reino/${reino}`);
    else {
        if (empilhado.matches) vista.k = Math.max(1, area.r.height / M.altura / area.base);
        mostrar({ tipo: 'geral' }, false);
    }
})();
