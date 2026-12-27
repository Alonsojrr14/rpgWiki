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
        await Promise.all(['gerado/indice-locais.js', 'gerado/mapa-reinos.js', 'gerado/subterraneo.js', 'dados/territorios.js', 'dados/tuneis.js', 'dados/fundos.js', 'dados/estradas.js', 'gerado/edimos-tabuleiros.js'].map(A.script));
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

    const marcos = new Map(S.marcos.map(m => [m.chave, m]));
    const marcoDe = nome => S.marcos.find(m => m.nome === nome);
    const caminhos = new Map(S.caminhos.map(c => [c.chave, c]));
    const cidadeSob = slug => S.cidades.find(c => c.reino === slug);
    const embaixoDe = (tipo, chave) => ({ baixo: true, caminho: true, relevo: Boolean(marcos.get(chave)?.embaixo) })[tipo] || false;

    const kms = new Map(S.caminhos.map(c => [c.chave, A.trechosDoCaminho(c.nome)]));
    const total = c => kms.get(c.chave).reduce((a, b) => a + b, 0);
    const aPe = c => A.contarViagem(A.viagemPeloCaminho(c, total(c), 'pe'));
    function entre(c, de, ate) {
        const [a, b] = [c.reinos.indexOf(de), c.reinos.indexOf(ate)].sort((x, y) => x - y);
        return kms.get(c.chave).slice(a, b).reduce((x, y) => x + y, 0);
    }
    function meioDoCaminho(c) {
        const trechos = A.linhasDoTunel(c.nome);
        const maior = trechos[kms.get(c.chave).indexOf(Math.max(...kms.get(c.chave)))];
        return maior[Math.floor(maior.length / 2)];
    }

    // A estrada em pedaços: por terra, por ponte e de barco, cada um com a sua linha. Ponte passa um pouco das margens.
    const linhaDe = p => `M${p.map(q => `${q[0]} ${q[1]}`).join('L')}`;
    const alem = (de, ate, quanto) => { const d = Math.hypot(ate[0] - de[0], ate[1] - de[1]) || 1; return [0, 1].map(k => Number((ate[k] + (ate[k] - de[k]) / d * quanto).toFixed(2))); };
    function trechosDaEstrada(pedacos, nome) {
        const barcos = pedacos.filter(t => 'bc'.includes(t.letra));
        return pedacos.map(({ letra, p }) => {
            if (p.length < 2) return '';
            if (letra === 't') return `<path d="${linhaDe(p)}" data-dica="${A.esc(nome)}"/>`;
            if (letra !== 'p') return `${letra === 'c' ? `<path class="canal" d="${linhaDe(p)}"/>` : ''}<path class="de-barco" d="${linhaDe(p)}" data-dica="${A.esc(`${nome}, de barco: ${A.travessia(A.comprimentoDe(p))}`)}"/>`;
            const d = linhaDe([alem(p[1], p[0], .5), ...p, alem(p[p.length - 2], p[p.length - 1], .5)]);
            return `<g class="ponte" data-dica="${A.esc(`${nome}, ponte`)}"><path d="${d}"/><path d="${d}"/><path d="${d}"/></g>`;
        }).join('') + barcos.filter(t => A.comprimentoDe(t.p) > 12).map(({ p }) => {
            const [x, y] = p.length > 2 ? p[Math.floor(p.length / 2)] : [0, 1].map(k => (p[0][k] + p[1][k]) / 2);
            return `<g class="m-barco" transform="translate(${x} ${y})"><g class="m-fixo"><use href="#d-barco"/></g></g>`;
        }).join('');
    }

    const marca = ({ chave, href, desenho, nome, sub = '', xy, classe, rotulo, y = 21 }) => `<a class="m-marca ${classe}" href="${href}" data-chave="${chave}" data-x="${xy[0]}" data-y="${xy[1]}" aria-label="${A.esc(rotulo)}" transform="translate(${xy[0]} ${xy[1]})">
        <g class="m-fixo"><circle class="m-toque" r="15"/><use href="#d-${desenho}"/><text y="${y}">${A.esc(nome)}</text>${sub ? `<text class="m-sub" y="${y + 13}">${A.esc(sub)}</text>` : ''}</g></a>`;

    const letreiro = ({ chave, href, nome, sub = '', xy, classe, rotulo }) => `<a class="m-marca ${classe}" href="${href}" data-chave="${chave}" data-x="${xy[0]}" data-y="${xy[1]}" aria-label="${A.esc(rotulo)}" transform="translate(${xy[0]} ${xy[1]})">
        <g class="m-fixo"><text y="4">${A.esc(nome)}</text>${sub ? `<text class="m-sub" y="17">${A.esc(sub)}</text>` : ''}</g></a>`;
    const nomesDoRelevo = embaixo => S.marcos.filter(m => Boolean(m.embaixo) === embaixo)
        .map(m => letreiro({ chave: m.chave, href: A.url(m.chave), nome: m.nome, xy: m.xy, classe: `relevo ${m.tipo}${m.grande ? ' grande' : ''}`, rotulo: `${m.nome}, ${m.especie}` })).join('');
    const bocas = () => S.cidades.map(c => marca({ chave: `entrada/${c.reino}`, href: `mapa.html?entrada=${c.reino}`, desenho: 'boca', nome: `Entrada de ${c.nome}`, xy: c.boca, classe: 'boca', rotulo: `Entrada de ${c.nome}, em ${c.sob}`, y: 19 })).join('');

    // O retrato da cratera de Edimos, tirado de cima do mapa em 3D: ferramentas/mapa/edimos.py.
    const VAO = A.VAO.caixa;
    const costa = `${M.terreno.terra}${T.ilhotas}`;
    const daLuaMesma = t => { const [x, y] = t.match(/-?[\d.]+/g).map(Number); return Math.hypot(x - A.LUA.ilha.centro[0], y - A.LUA.ilha.centro[1]) < 30; };
    const costaDePerto = costa.split('M').filter(t => t && !daLuaMesma(t)).map(t => `M${t}`).join('');
    quadro.innerHTML = `
        <div class="m-fundos" style="width:${M.largura}px;height:${M.altura}px">
            <img class="m-fundo" data-de="superficie" src="assets/mapa/superficie-p.webp" alt="" draggable="false">
            <img class="m-fundo" data-de="subterraneo" alt="" draggable="false">
            <img class="m-vao" src="assets/mapa/edimos.webp" alt="" draggable="false" style="left:${VAO[0]}px;top:${VAO[1]}px;width:${VAO[2]}px;height:${VAO[3]}px">
            <canvas class="m-lua" data-de="superficie" width="480" height="480" style="left:${A.LUA.ilha.centro[0] - 30}px;top:${A.LUA.ilha.centro[1] - 30}px"></canvas>
            <img class="m-fundo m-original" alt="" draggable="false" hidden>
            <img class="m-fundo m-faixas" src="assets/mapa/fronteiras.webp" alt="" draggable="false">
        </div>
        <canvas class="m-ruas" aria-hidden="true"></canvas>
        <svg role="group" aria-label="Aedros">
            <defs><mask id="sem-vao" maskUnits="userSpaceOnUse" x="0" y="0" width="${M.largura}" height="${M.altura}"><path fill="#fff" d="M0 0H${M.largura}V${M.altura}H0Z"/><polygon points="${A.VAO.beira.join(' ')}"/></mask><clipPath id="costa"><path d="${costa}" clip-rule="evenodd"/></clipPath>${A.desenhosDoMapa()}</defs>
            <path class="m-costa" d="${costa}"/>
            <g class="m-fronteiras" clip-path="url(#costa)">
                <g class="m-divisas"></g>
                ${Object.entries(T.reinos).map(([s, r]) => `<path class="m-reino" data-reino="${s}" d="${r.borda}"/>`).join('')}
            </g>
            <g mask="url(#sem-vao)"><g class="m-estradas"></g></g>
            <g class="m-tuneis">${S.caminhos.map((c, i) => `<path class="m-tunel${c.agua ? ' de-agua' : ''}" data-tunel="${i}" data-dica="${A.esc(`${c.nome}: ${aPe(c)}`)}" d="${A.linhasDoTunel(c.nome).map(l => linhaDe(c.agua ? l : A.contornarLagos(l).map(p => p.map(v => Number(v.toFixed(1)))))).join('')}"/>`).join('')}</g>
            <g mask="url(#sem-vao)"><g class="m-rotas" hidden>${D.rotas.map((r, i) => {
                const [a, ...outras] = r.pontas.map(p => p[0]);
                return `<g data-rota="${i}">${outras.map(b => trechosDaEstrada(A.estrada('rotas', `${A.slug(r.nome)}:${a}|${b}`), r.nome)).join('')}</g>`;
            }).join('')}</g>
            <g class="m-nivel" data-de="superficie">
                ${nomesDoRelevo(false)}${bocas()}
                <g class="m-vilas"></g>
                ${lugares.map(v => marca({ chave: v.i, href: `mapa.html?lugar=${slugDe(v)}`, desenho: 'santuario', nome: v.n, xy: M.lugares[v.i], classe: 'lugar', rotulo: v.n })).join('')}
                ${reinos.map(v => marca({ chave: v.i, href: `mapa.html?reino=${slugDe(v)}`, desenho: 'capital', nome: v.n, xy: ponto(slugDe(v)), classe: 'capital', rotulo: `${v.n}, ${v.s}` })).join('')}
            </g>
            <g class="m-nivel" data-de="subterraneo">
                ${nomesDoRelevo(true)}${bocas()}
                ${S.caminhos.map(c => letreiro({ chave: c.chave, href: A.url(c.chave), nome: c.nome, sub: A.distancia(total(c)), xy: meioDoCaminho(c), classe: `caminho${c.agua ? ' de-agua' : ''}`, rotulo: `${c.nome}, ${aPe(c)}` })).join('')}
                ${[...porCidade.values()].filter(c => c.capital.chave !== c.chave).map(c => marca({ chave: c.chave, href: `mapa.html?nivel=subterraneo&cidade=${c.chave.split('/')[1]}`, desenho: 'toca', nome: c.nome, xy: c.xy, classe: 'vila', rotulo: `${c.nome}, vila sob ${c.sob}`, y: 19 })).join('')}
                ${S.cidades.map(c => marca({ chave: c.chave, href: `mapa.html?nivel=subterraneo&cidade=${c.chave.split('/')[1]}`, desenho: 'baixo', nome: c.nome, sub: `sob ${c.sob}`, xy: ponto(c.reino), classe: 'capital', rotulo: `${c.nome}, cidade sob ${c.sob}`, y: 22 })).join('')}
            </g>
        </svg>
        <div class="p-pinos"></div>`;
    const svg = quadro.querySelector('svg');
    const telaDasRuas = quadro.querySelector('.m-ruas');
    const fundos = quadro.querySelector('.m-fundos');
    const camadaVilas = svg.querySelector('.m-vilas');
    const camadaDivisas = svg.querySelector('.m-divisas');
    const camadaEstradas = svg.querySelector('.m-estradas');
    const imagem = nivel => quadro.querySelector(`.m-fundo[data-de=${nivel}]`);
    const original = quadro.querySelector('.m-original');

    const luaDeHoje = A.idadeDaLua();
    let lua = A.LUA.fases.find(f => f.id === params.get('lua'))?.idade ?? null;
    const daLua = Promise.all(['mar', 'terra'].map(n => { const i = new Image(); i.src = `assets/mapa/lua-${n}.webp`; return i.decode().then(() => i); }));
    function pintarLua() {
        const idade = lua ?? luaDeHoje;
        const marca = svg.querySelector('[data-chave="conceito/moon-island"]');
        const some = !A.contornoDaLua(idade, 1).length;
        marca.toggleAttribute('hidden', some);
        daLua.then(([mar, terra]) => A.pintarIlhaDaLua(quadro.querySelector('.m-lua'), idade, { mar, terra }), () => {}).then(xy => {
            if (!xy) return;
            [marca.dataset.x, marca.dataset.y] = xy;
            marca.setAttribute('transform', `translate(${xy[0]} ${xy[1]})`);
        });
    }

    let nivel = 'superficie';
    let aberto = { tipo: 'geral' };

    const vista = { x: M.largura / 2, y: M.altura / 2, k: 1 };
    // Pixels por unidade do mapa: até LONGE só a pintura, a partir de PERTO só o chão com ruas, e no meio um vira o outro.
    const LONGE = 9, PERTO = 24, FUNDO = 2600;
    const mistura = () => Math.max(0, Math.min(1, Math.log(escala() / LONGE) / Math.log(PERTO / LONGE)));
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

    let quadroPendente = 0;
    let repintura = 0;
    let pintado = null;
    let deLonge = null;
    const SOBRA = 260;

    // O desenho vetorial é caro: enquanto o mapa anda, a última pintura é só deslocada e esticada, e a nítida vem quando ele para.
    function desenhar() {
        quadroPendente = 0;
        const e = escala();
        const folga = (v, meia, total, antes = 0) => meia * 2 >= total ? total / 2 : Math.min(Math.max(v, meia - antes), total - meia);
        vista.x = folga(vista.x, area.util / 2 / e, M.largura);
        vista.y = folga(vista.y, area.r.height / 2 / e, M.altura, empilhado.matches ? 72 / e : 0);
        const x0 = vista.x - area.meio / e;
        const y0 = vista.y - area.r.height / 2 / e;
        const m = mistura();
        if (m !== deLonge) {
            deLonge = m;
            // A tela das ruas clareia lisa; as linhas do mapa, em degraus, porque repintá-las a cada quadro trava o voo.
            telaDasRuas.style.opacity = m.toFixed(3);
            svg.style.setProperty('--perto', Math.round(m * 4) / 4);
            mundo.classList.toggle('chegando', m > 0);
            mundo.classList.toggle('de-perto', m === 1);
        }
        if (m < 1) fundos.style.transform = `translate(${-x0 * e}px, ${-y0 * e}px) scale(${e})`;
        guia.tela.acompanhar();
        if (e * devicePixelRatio > 2.4) refinar();
        clearTimeout(repintura);
        const r = pintado ? e / pintado.e : 0;
        const dx = pintado ? (pintado.x0 - x0) * e - SOBRA * r : 0;
        const dy = pintado ? (pintado.y0 - y0) * e - SOBRA * r : 0;
        const cobre = r > .5 && r < 2 && dx <= 0 && dy <= 0 && dx + (area.r.width + 2 * SOBRA) * r >= area.r.width && dy + (area.r.height + 2 * SOBRA) * r >= area.r.height;
        if (!pintado && !voo) return pintar(e, x0, y0, true);
        if (!cobre) {
            pintar(e, x0, y0, false);
            repintura = setTimeout(assentar, 130);
            return;
        }
        svg.style.transform = telaDasRuas.style.transform = `translate(${dx + SOBRA}px, ${dy + SOBRA}px) scale(${r})`;
        fundos.classList.add('mexendo');
        repintura = setTimeout(assentar, 130);
    }
    function assentar() {
        if (gestos.ocupado()) { repintura = setTimeout(assentar, 130); return; }
        const e = escala();
        pintar(e, vista.x - area.meio / e, vista.y - area.r.height / 2 / e, true);
    }
    function pintar(e, x0, y0, parado) {
        const caixa = [x0 - SOBRA / e, y0 - SOBRA / e, (area.r.width + 2 * SOBRA) / e, (area.r.height + 2 * SOBRA) / e];
        pintado = { e, x0, y0 };
        fundos.classList.remove('mexendo');
        svg.style.transform = '';
        svg.setAttribute('viewBox', caixa.join(' '));
        svg.style.setProperty('--fixo', (Math.min(1.25, (empilhado.matches ? .58 : .82) + vista.k * .06) / e).toPrecision(5));
        const perto = e >= VILAS;
        if (perto && parado) povoar(...caixa);
        svg.classList.toggle('perto', perto);
        if (mistura() > 0) marcarDesenhadas(guia.tela.pintar(parado));
        if (!parado) return;
        requestAnimationFrame(arrumarNomes);
        chegar();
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
                camadaEstradas.insertAdjacentHTML('beforeend', `<g data-de="${slug}">${D1.estradas.flatMap(([nome, paradas, agua]) => paradas.slice(1).map((p, i) => trechosDaEstrada(A.estradaEntre(`${slug}/${paradas[i]}`, `${slug}/${p}`, agua ? 'mar' : 'terra'), nome))).join('')}</g>`);
                partes = [camadaVilas, camadaDivisas, camadaEstradas].map(g => g.lastElementChild);
                povoados.set(slug, partes);
                destacar();
                filtrar();
            }
            partes?.forEach(p => p.toggleAttribute('hidden', !visivel));
        }
    }

    let caixasDosPinos = [];
    const PESO = { capital: 0, lugar: 1, grande: 1.2, caminho: 1.6, cidade: 2, vila: 3, boca: 3.5, relevo: 3.2 };
    function arrumarNomes() {
        const e = escala();
        const f = parseFloat(svg.style.getPropertyValue('--fixo')) * e;
        const x0 = vista.x - area.meio / e;
        const y0 = vista.y - area.r.height / 2 / e;
        const marcas = [...svg.querySelector(`.m-nivel[data-de=${nivel}]`).querySelectorAll('.m-marca')]
            .filter(m => !m.closest('[hidden]') && (['capital', 'lugar', 'grande', 'caminho'].some(c => m.classList.contains(c)) || svg.classList.contains('perto')) && !(m.classList.contains('relevo') && mundo.classList.contains('sem-relevo')) && !(m.classList.contains('boca') && mundo.classList.contains('sem-entradas')))
            .map(m => ({ m, x: (m.dataset.x - x0) * e, y: (m.dataset.y - y0) * e, peso: m.classList.contains('ativo') ? -1 : Math.min(...Object.keys(PESO).filter(c => m.classList.contains(c)).map(c => PESO[c])) }))
            .filter(o => o.x > -SOBRA && o.y > -SOBRA && o.x < area.r.width + SOBRA && o.y < area.r.height + SOBRA)
            .sort((a, b) => a.peso - b.peso);
        caixasDosPinos = [];
        if (guia.aberta()) { const o = quadro.getBoundingClientRect(); caixasDosPinos = [...quadro.querySelectorAll('.p-pino:not(.sumido)')].map(b => (b.classList.contains('saida') ? b : b.firstElementChild).getBoundingClientRect()).map(b => ({ dono: null, a: b.left - o.left, b: b.top - o.top, c: b.right - o.left, d: b.bottom - o.top })); }
        const soLetra = m => m.classList.contains('relevo') || m.classList.contains('caminho');
        const caixas = marcas.filter(o => !soLetra(o.m)).map(o => { const r = (o.peso > 0 ? 9 : 13) * f; return { dono: o.m, a: o.x - r, b: o.y - r, c: o.x + r, d: o.y + r * .6 }; });
        caixas.push(...caixasDosPinos);
        for (const o of marcas) {
            const textos = [...o.m.querySelectorAll('text')];
            o.m._largura ||= Math.max(...textos.map(t => t.getComputedTextLength()));
            const l = o.m._largura * f / 2 + 2;
            const caixa = soLetra(o.m) ? { dono: o.m, a: o.x - l, c: o.x + l, b: o.y - 9 * f, d: o.y + (textos.length > 1 ? 20 : 8) * f } : { dono: o.m, a: o.x - l, c: o.x + l, b: o.y + 8 * f, d: o.y + (textos.length > 1 && svg.classList.contains('perto') ? 37 : 24) * f };
            const bate = o.peso >= 0 && caixas.some(k => k.dono !== o.m && k.a < caixa.c && k.c > caixa.a && k.b < caixa.d && k.d > caixa.b);
            o.m.classList.toggle('sem-nome', bate);
            if (!bate) caixas.push(caixa);
        }
    }

    // Longe de qualquer lugar a aproximação para antes, com alguma cidade ainda à vista: no meio do mato não há o que ver de perto.
    const CAMPO = 60;
    const fundoEm = (x, y) => (locaisDoNivel().some(([, p]) => Math.hypot(p[0] - x, p[1] - y) < 3.4) ? FUNDO : CAMPO) / area.base;
    function ampliar(fator, cx, cy) {
        const e = escala();
        const px = (cx === undefined ? area.meio : cx - area.r.left) - area.meio;
        const py = (cy === undefined ? area.r.height / 2 : cy - area.r.top) - area.r.height / 2;
        vista.k = Math.max(1, Math.min(vista.k * fator, Math.max(fundoEm(vista.x + px / e, vista.y + py / e), Math.min(vista.k, vista.k * fator))));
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
    const parar = () => { cancelAnimationFrame(voo); voo = 0; };
    // Para onde se quis ir. Perto da borda o mapa encosta antes de centrar, e os botões de zoom continuam indo para lá.
    let mira = null;
    // Voo de um ponto a outro (van Wijk e Nuij): sobe quando é longe, atravessa e desce, sem corte.
    function irPara([x, y], k, desvio = 0) {
        parar();
        const ate = { k: Math.max(1, Math.min(FUNDO / area.base, k)) };
        ate.x = x;
        ate.y = y - desvio / (area.base * ate.k);
        mira = [ate.x, ate.y];
        if (calmo.matches) { Object.assign(vista, ate); return pedir(); }
        const de = { ...vista }, largo = area.util / area.base, RO = 1.35;
        const w0 = largo / de.k, w1 = largo / ate.k, d = Math.hypot(ate.x - de.x, ate.y - de.y);
        const parado = d < 1e-6 * w0 || d < 1e-9;
        const b = (w, s) => (w1 * w1 - w0 * w0 + s * RO ** 4 * d * d) / (2 * w * RO * RO * d);
        const giro = v => -Math.asinh(v);
        const [r0, r1] = parado ? [0, 0] : [giro(b(w0, 1)), giro(b(w1, -1))];
        const S = parado ? Math.abs(Math.log(w1 / w0)) / RO : (r1 - r0) / RO;
        if (!(S > 1e-4)) { Object.assign(vista, ate); return pedir(); }
        const tempo = Math.min(2400, Math.max(380, S * 430)), t0 = performance.now();
        const passo = t => {
            const p = Math.min(1, Math.max(0, (t - t0) / tempo)), s = (p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2) * S;
            const w = parado ? w0 * Math.exp(Math.sign(w1 - w0) * RO * s) : w0 * Math.cosh(r0) / Math.cosh(RO * s + r0);
            const u = parado ? p : w0 / (RO * RO) * (Math.cosh(r0) * Math.tanh(RO * s + r0) - Math.sinh(r0)) / d;
            if (p < 1) Object.assign(vista, { k: largo / w, x: de.x + (ate.x - de.x) * u, y: de.y + (ate.y - de.y) * u });
            else Object.assign(vista, ate);
            voo = p < 1 ? requestAnimationFrame(passo) : 0;
            desenhar();
        };
        voo = requestAnimationFrame(passo);
    }
    const verTudo = () => irPara([M.largura / 2, M.altura / 2], 1);
    function enquadrar(slug) {
        const [a, b, c, d] = T.reinos[slug].caixa;
        irPara([(a + c) / 2, (b + d) / 2], Math.min(LONGE / area.base, LIMITE, Math.max(VILAS * 1.04, Math.min(area.util / (c - a), area.r.height / (d - b)) * .86) / area.base));
    }

    const gestos = A.gestos(quadro, { pegar: () => { parar(); mira = null; }, mover, ampliar, tudo: verTudo });
    svg.addEventListener('focusin', e => {
        const alvo = e.target.closest('.m-marca');
        if (!alvo || !alvo.matches(':focus-visible') || vista.k === 1) return;
        irPara([+alvo.dataset.x, +alvo.dataset.y], vista.k);
    });
    for (const b of document.querySelectorAll('.mapa-zoom button')) b.innerHTML = A.icone(b.dataset.zoom);
    document.querySelector('.mapa-zoom').addEventListener('click', e => {
        const acao = e.target.closest('button')?.dataset.zoom;
        const meio = mira || [vista.x, vista.y];
        if (acao === 'mais') irPara(meio, Math.max(vista.k, Math.min(vista.k * 1.8, fundoEm(...meio))));
        if (acao === 'menos') irPara(meio, vista.k / 1.8);
        if (acao === 'tudo') { if (guia.aberta() && !guia.tela.enquadrada()) guia.tela.tudo(); else verTudo(); }
    });

    svg.addEventListener('click', e => {
        if (gestos.arrastou()) return e.preventDefault();
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        const alvo = e.target.closest('.m-marca');
        const tunel = e.target.closest('.m-tunel');
        const chave = alvo ? alvo.dataset.chave : tunel ? S.caminhos[tunel.dataset.tunel].chave : e.target.closest('.m-reino')?.dataset.reino;
        if (mistura() === 1 && (!alvo || desenhadas.has(chave))) {
            e.preventDefault();
            const outra = alvo ? chave : guia.tela.tocar(e.clientX, e.clientY);
            return outra && verRuas(outra);
        }
        if (!chave) return;
        e.preventDefault();
        if (mistura() === 1 && /^(reino|local|baixo)\//.test(chave)) return verRuas(chave);
        if (alvo || tunel) abrir(chave);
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
        if (['relevo', 'caminho', 'entrada'].includes(aberto.tipo)) p.set(aberto.tipo, partes[1]);
        if (lua !== null) p.set('lua', A.faseDaLua(lua).id);
        const ruas = guia.aberta();
        if (ruas) p.set('ruas', 'sim');
        if (ruas?.ver) p.set('ver', ruas.ver);
        const camadas = [...caixas].filter(c => c.checked !== c.defaultChecked).map(c => c.checked ? c.value : `sem-${c.value}`);
        if (camadas.length) p.set('camadas', camadas.join('.'));
        history.replaceState(null, '', `${location.pathname}${p.size ? `?${p}` : ''}`);
    }

    const caixas = document.querySelectorAll('.mapa-camadas input');
    function aplicarCamadas() {
        const ligada = Object.fromEntries([...caixas].map(c => [c.value, c.checked]));
        mundo.classList.toggle('sem-fronteiras', !ligada.fronteiras);
        mundo.classList.toggle('sem-relevo', !ligada.relevo);
        mundo.classList.toggle('sem-entradas', !ligada.entradas);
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
        c.onchange = () => { aplicarCamadas(); gravar(); pintado = null; pedir(); };
    }

    const eixos = Object.keys(A.EIXOS);
    const deuses = [...new Set(reinos.flatMap(v => D.reinos[slugDe(v)].deuses))].sort((a, b) => a.localeCompare(b, 'pt'));
    const simboloDoDeus = nome => { const chave = A.chaveDoNome(nome); return chave ? A.simbolo(A.simboloDe(chave)) : ''; };
    document.getElementById('filtros-mapa').innerHTML =
        A.escolha({ nome: 'eixo', id: 'filtro-eixo', rotulo: 'Eixo', opcoes: [['', 'Todos'], ...eixos.map(e => [e, A.EIXOS[e], `<span class="brasao mini" data-eixo="${e}"></span>`])] }) +
        A.escolha({ nome: 'deus', id: 'filtro-deus', rotulo: 'Deus cultuado', opcoes: [['', 'Todos'], ...deuses.map(d => [d, d, simboloDoDeus(d)])] });
    const filtroEixo = document.getElementById('filtro-eixo');
    const filtroDeus = document.getElementById('filtro-deus');
    const passa = slug => (!filtroEixo.value || D.reinos[slug].eixo === filtroEixo.value) && (!filtroDeus.value || D.reinos[slug].deuses.includes(filtroDeus.value));
    function filtrar() {
        for (const el of svg.querySelectorAll('.m-marca')) {
            const c = el.dataset.chave;
            const slug = c.startsWith('baixo/') ? porCidade.get(c).reino : /^(conceito|relevo|caminho)\//.test(c) ? null : c.split('/')[1];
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
        svg.querySelectorAll('.m-rotas > g').forEach(el => el.classList.toggle('ativo', Boolean(slug) && D.rotas[el.dataset.rota].pontas.some(p => p[0] === slug)));
        svg.querySelectorAll('.m-tunel').forEach(el => el.classList.toggle('ativo', aberto.chave === S.caminhos[el.dataset.tunel].chave || (Boolean(slug) && S.caminhos[el.dataset.tunel].reinos.includes(slug))));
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
        const nasRuas = Boolean(guia.aberta());
        if (nasRuas) fecharRuas();
        const slug = reinoAberto();
        const local = aberto.tipo === 'local' ? aberto.chave.split('/')[2] : null;
        const cidade = aberto.tipo === 'baixo' ? porCidade.get(aberto.chave) : null;
        const par = aberto.tipo === 'relevo' && marcos.get(aberto.chave).par;
        let destino = par ? { tipo: 'relevo', chave: par } : aberto.tipo === 'entrada' ? aberto : { tipo: 'geral' };
        if (slug && novo === 'subterraneo') {
            const c = S.cidades.find(x => x.reino === slug);
            destino = { tipo: 'baixo', chave: (local && c.vilas.find(v => v.local === local) || c).chave };
        } else if (slug) destino = cidade.local ? { tipo: 'local', chave: `local/${slug}/${cidade.local}` } : { tipo: 'reino', chave: `reino/${slug}` };
        trocarNivel(novo);
        mostrar(destino, Boolean(par));
        if (nasRuas && ['reino', 'local', 'baixo'].includes(destino.tipo)) verRuas(destino.chave, null, 'direto');
    };

    const naAltura = e => Math.min(LONGE, Math.max(escala(), e)) / area.base;
    const TIPO_DA_CHAVE = { reino: 'reino', local: 'local', baixo: 'baixo', conceito: 'lugar', relevo: 'relevo', caminho: 'caminho', entrada: 'entrada' };
    function abrir(chave, voar = true) {
        if (guia.aberta()) fecharRuas();
        const tipo = TIPO_DA_CHAVE[chave.split('/')[0]];
        if (tipo !== 'entrada') trocarNivel(embaixoDe(tipo, chave) ? 'subterraneo' : 'superficie');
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
        else if (novo.tipo === 'local') irPara(ponto(partes[1], partes[2]), naAltura(3.4));
        else if (novo.tipo === 'lugar') irPara(M.lugares[novo.chave], 3 / area.base);
        else if (novo.tipo === 'relevo') irPara(marcos.get(novo.chave).xy, naAltura(2.6));
        else if (novo.tipo === 'entrada') irPara(cidadeSob(partes[1]).boca, naAltura(4.6));
        else if (novo.tipo === 'caminho') {
            const b = svg.querySelector(`[data-tunel="${S.caminhos.indexOf(caminhos.get(novo.chave))}"]`).getBBox();
            irPara([b.x + b.width / 2, b.y + b.height / 2], Math.max(1, Math.min(area.util / (b.width + 90), area.r.height / (b.height + 90)) / area.base));
        }
        else {
            const c = porCidade.get(novo.chave);
            if (c.local) irPara(c.xy, naAltura(3.2)); else enquadrar(c.reino);
        }
    }

    const ruasDe = (chave, rotulo = 'Ver as ruas') => `<button class="botao forte" type="button" data-ruas="${chave}">${A.esc(rotulo)}</button>`;
    const volta = (rotulo, chave = '') => `<button class="painel-volta" type="button" data-ir="${chave}">‹ ${rotulo}</button>`;
    const botao = (chave, nome, sub = '') => `<button type="button" data-ir="${chave}">${A.esc(nome)}${sub ? ` <small>${A.esc(sub)}</small>` : ''}</button>`;
    const dados = pares => `<dl class="painel-dados">${pares.filter(([, v]) => v).map(([r, v]) => `<div><dt>${r}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
    const capa = (slug, embaixo, titulo, sub) => `<header class="painel-capa" style="background-image:url(${A.vista(slug, embaixo)})">${A.emblema({ i: `reino/${slug}` }, 'pequena')}<div><h2>${A.esc(titulo)}</h2><p>${A.esc(sub)}</p></div></header>`;
    const limpo = txt => A.ligarNomes(A.linhaMd(txt || ''));

    let meio = 'pe';
    const meiosDeCa = () => A.VIAGEM[nivel];
    const comoIr = () => (meiosDeCa().find(m => m.id === meio) || meiosDeCa()[0]).id;
    const tempos = (xy, pontos, embaixo) => (embaixo ? A.viagensDeBaixo(xy, pontos, comoIr()) : A.viagensDeCima(A.chao(), xy, pontos, comoIr())).map(A.contarViagem);
    const tempo = texto => `<small class="tempo">${A.esc(texto)}</small>`;
    const trajeto = (c, km) => tempo(A.contarViagem(A.viagemPeloCaminho(c, km, comoIr())));
    const viagem = () => `<div class="viagem" role="group" aria-label="Como se viaja">${meiosDeCa().map(m => `<button type="button" data-meio="${m.id}" aria-pressed="${m.id === comoIr()}">${A.simbolo(m.simbolo)}${m.nome}</button>`).join('')}</div>
        <p class="viagem-nota" aria-live="polite">${meiosDeCa().find(m => m.id === comoIr()).nota}</p>`;
    const vizinhos = (xy, embaixo, quantos) => (embaixo ? [...porCidade.values()].map(c => [c.chave, c.nome, c.xy])
        : Object.entries(T.reinos).flatMap(([s, r]) => Object.entries(r.locais).map(([id, l], k) => k ? [`local/${s}/${id}`, nomes.get(`local/${s}/${id}`), l] : [`reino/${s}`, reinoDe.get(s).n, l])))
        .map(([chave, nome, p]) => [chave, nome, Math.hypot(p[0] - xy[0], p[1] - xy[1]), p]).filter(([chave]) => chave !== aberto.chave).sort((a, b) => a[2] - b[2]).slice(0, quantos);
    const beira = (m, xy) => {
        const d = Math.hypot(m.xy[0] - xy[0], m.xy[1] - xy[1]);
        const resta = Math.max(0, 1 - (m.grande ? 26 : 13) / (d || 1));
        return [xy[0] + (m.xy[0] - xy[0]) * resta, xy[1] + (m.xy[1] - xy[1]) * resta];
    };
    function listaPerto(titulo, xy, embaixo, itens) {
        if (!itens.length) return '';
        const quanto = tempos(xy, itens.map(i => i[3]), embaixo);
        return `<h3>${titulo}</h3><ul class="painel-perto">${itens.map(([chave, nome], i) => `<li>${botao(chave, nome)} ${tempo(quanto[i])}</li>`).join('')}</ul>`;
    }
    const relevoPerto = (xy, embaixo) => listaPerto('Relevo por perto', xy, embaixo, S.marcos.filter(m => Boolean(m.embaixo) === embaixo)
        .map(m => [m.chave, m.nome, Math.hypot(m.xy[0] - xy[0], m.xy[1] - xy[1]), beira(m, xy)]).filter(m => m[2] < 95).sort((a, b) => a[2] - b[2]).slice(0, 5));
    const amostra = (nome, titulo, texto) => `<li><img src="assets/mapa/legenda/${nome}.webp" alt="" width="72" height="48" loading="lazy"><span><b>${titulo}</b> ${texto}</span></li>`;
    const sinal = (desenho, texto) => `<li>${A.desenho(desenho)}<span>${texto}</span></li>`;
    const risco = (classe, texto) => `<li><svg class="risco m-estradas" viewBox="0 0 72 24" aria-hidden="true">${classe === 'ponte' ? '<path class="agua" d="M36-2v28"/><path d="M2 12h20M50 12h20"/><g class="ponte"><path d="M22 12h28"/><path d="M22 12h28"/><path d="M22 12h28"/></g>' : `<path class="${classe}" d="M2 12h68"/>`}</svg><span>${texto}</span></li>`;
    const LEGENDA = {
        superficie: () => `<ul class="legenda">${[['capital', 'Capital do reino'], ['cidade', 'Cidade'], ['vila', 'Vila'], ['aldeia', 'Aldeia'], ['distrito', 'Distrito ou bairro'], ['posto', 'Posto'], ['fazenda', 'Fazenda'], ['passagem', 'Passagem'],
            ['minas', 'Mina ou povoado subterrâneo'], ['ruina', 'Ruína'], ['santuario', 'Santuário'], ['boca', 'Entrada do mundo de baixo']].map(s => sinal(...s)).join('')}
            ${[['estrada', 'Estrada, por terra'], ['ponte', 'Ponte'], ['de-barco', 'Daqui se segue de barco']].map(s => risco(...s)).join('')}</ul>`,
        subterraneo: () => `<ul class="legenda">${[['muralha', 'Muralha ou monte.', 'Em cima há água. Não se atravessa.'], ['parede', 'Parede e crista.', 'Separa os salões. Em cima pode correr um rio.'], ['vao', 'Vão com água.', 'Em cima há serra. Só se cruza por ponte.'],
            ['fogo', 'Vão de brasa.', 'Serra do eixo do ferro.'], ['gelo', 'Vão gelado.', 'Aguenta uma pessoa por vez.'], ['escuro', 'Vão sem fundo.', 'Só existe um.'], ['raiz', 'Mata de raiz.', 'Em cima há mata.'], ['cristal', 'Mata de cristal.', 'Não se explora.'],
            ['musgo', 'Musgo aceso.', 'Em cima há lavoura.'], ['lago', 'Lago guardado.', 'Não depende do relevo de cima.'], ['rio', 'Rio Mudo.', 'Vai-se de barco.'], ['trilha', 'Caminho.', 'O tracejado grosso liga cidades, o fino liga vilas.'], ['ponte', 'Ponte.', '']].map(s => amostra(...s)).join('')}
            ${sinal('baixo', 'Cidade de baixo')}${sinal('toca', 'Vila de baixo')}${sinal('boca', 'Entrada, por onde se sobe e se desce')}</ul>`
    };
    const GRUPOS = [['Muralhas e montes', ['muralha', 'crista']], ['Vãos', ['vao', 'gelo', 'escuro', 'fogo', 'areia', 'luz']], ['Raízes e musgos', ['raiz', 'cristal', 'musgo']], ['Lagos', ['lago']],
        ['Mar, lagos e rios', ['agua', 'rio']], ['Serras', ['serra', 'cratera']], ['Matas e lavouras', ['mata', 'campo']]];
    const indiceDoRelevo = embaixo => GRUPOS.map(([titulo, tipos]) => [titulo, S.marcos.filter(m => Boolean(m.embaixo) === embaixo && tipos.includes(m.tipo))]).filter(([, l]) => l.length)
        .map(([titulo, l]) => `<details class="painel-dobra"><summary>${titulo} <small>${l.length}</small></summary><ul class="painel-perto">${l.map(m => `<li>${botao(m.chave, m.nome)}</li>`).join('')}</ul></details>`).join('');

    const PAINEIS = {
        geral() {
            const vis = reinos.filter(v => passa(slugDe(v)));
            const titulo = vis.length === reinos.length ? (nivel === 'superficie' ? 'Os 26 reinos' : 'As 26 cidades de baixo') : A.plural(vis.length, 'reino', 'reinos');
            const item = v => {
                const c = S.cidades.find(x => x.reino === slugDe(v));
                return nivel === 'superficie' ? `<li>${botao(v.i, v.n)}</li>` : `<li>${botao(c.chave, c.nome, `sob ${v.n}`)}</li>`;
            };
            return `<h2>${titulo}</h2>
                <p>${nivel === 'superficie' ? 'Escolha um reino, ou aproxime para ver as vilas e as divisas de cada uma.' : 'O chão de baixo repete o de cima virado do avesso: água vira rocha, serra vira vão, mata vira raiz. Toque em qualquer nome para saber o que é, o que há em cima e o que fica perto.'}</p>
                <details class="painel-dobra"${nivel === 'superficie' ? '' : ' open'}><summary>Legenda</summary>${LEGENDA[nivel]()}</details>
                ${nivel === 'superficie' ? '' : `<h3>Caminhos</h3>${viagem()}<ul class="painel-perto">${S.caminhos.map(c => `<li>${botao(c.chave, c.nome)} ${trajeto(c, total(c))}</li>`).join('')}</ul>`}
                <h3>Relevo</h3>${indiceDoRelevo(nivel !== 'superficie')}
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
            const destinos = [...new Set(rotas.flatMap(r => r.pontas.map(p => p[0])))].filter(s => s !== slug);
            const quanto = new Map(tempos(ponto(slug), destinos.map(s => ponto(s)), false).map((t, i) => [destinos[i], t]));
            return `${volta('Todos os reinos')}${capa(slug, false, v.n, v.s)}
                <p>${A.esc(v.r)}</p>
                <div class="acoes">${ruasDe(`local/${slug}/${capitalDe(slug)}`, `Ver as ruas de ${v.n}`)}<a class="botao" href="${A.url(chave)}">Abrir o reino</a><button class="botao" type="button" data-ir="${cidade.chave}">Descer até ${A.esc(cidade.nome)}</button></div>
                ${dados([['Deuses', A.ligarNomes(d.deuses.join(', '))]])}
                <h3>Quanto tempo leva</h3>${viagem()}
                ${rotas.length ? `<h3>Rotas para fora</h3><ul class="painel-rotas">${rotas.map(r => `<li><span>${A.esc(r.nome)}</span><ul class="painel-perto">${r.pontas.filter(p => p[0] !== slug).map(p => `<li>${botao(`reino/${p[0]}`, p[1])} ${tempo(quanto.get(p[0]))}</li>`).join('')}</ul></li>`).join('')}</ul>` : ''}
                ${relevoPerto(ponto(slug), false)}
                <h3>Por onde se desce</h3><p>${botao(`entrada/${slug}`, `Entrada de ${cidade.nome}`)}</p>
                <h3>${A.plural(locais.length, 'localidade', 'localidades')}</h3>
                <ul class="painel-locais">${locais.map(([id, [tipo]]) => `<li>${A.desenho(A.desenhoDoTipo(tipo))}${botao(`local/${slug}/${id}`, nomes.get(`local/${slug}/${id}`), tipo)}</li>`).join('')}</ul>`;
        },
        local(chave) {
            const [, slug, id] = chave.split('/');
            const v = reinoDe.get(slug);
            const [tipo, texto, regiao, populacao, economia, cultura] = D.reinos[slug].locais[id];
            const xy = T.reinos[slug].locais[id];
            const dentro = t => [...A.indice, ...A.indiceLocais].filter(x => x.t === t && x.i.startsWith(`${t}/${slug}/${id}/`));
            const lista = (titulo, l) => l.length ? `<h3>${titulo}</h3><ul class="painel-itens">${l.map(x => `<li data-tipo="${x.t}"><a href="${A.url(x.i)}">${A.esc(x.n)}</a> <small>${A.esc(x.s.split(/,| em /)[0])}</small></li>`).join('')}</ul>` : '';
            const embaixo = S.cidades.find(c => c.reino === slug).vilas.find(x => x.local === id);
            return `${volta(A.esc(v.n), v.i)}${capa(slug, false, nomes.get(chave), `${tipo} de ${v.n}`)}
                <p>${limpo(texto)}</p>
                <div class="acoes">${ruasDe(chave)}<a class="botao" href="${A.url(chave)}">Abrir ${A.esc(nomes.get(chave))}</a>${embaixo ? `<button class="botao" type="button" data-ir="${embaixo.chave}">Descer até ${A.esc(embaixo.nome)}</button>` : ''}</div>
                ${dados([['Onde fica', limpo(regiao)], ['População', limpo(populacao)], ['Economia', limpo(economia)], ['Costume', limpo(cultura)]])}
                ${lista('Lugares', dentro('lugar'))}${lista('Gente', dentro('gente'))}
                <h3>Quanto tempo leva</h3>${viagem()}${listaPerto('Por perto', xy, false, vizinhos(xy, false, 5))}${relevoPerto(xy, false)}`;
        },
        lugar(chave) {
            const v = A.porChave().get(chave);
            const fase = A.faseDaLua(lua ?? luaDeHoje);
            return `${volta('Todos os reinos')}<h2>${A.esc(v.n)}</h2><p class="painel-sub">Fora dos reinos</p><p>${A.esc(v.r)}</p>
                <h3>${fase.nome}</h3>
                <div class="luas" role="group" aria-label="Fase da lua">${A.LUA.fases.map(f => `<button type="button" data-lua="${f.id}" aria-pressed="${f === fase}" aria-label="${f.nome}">${A.desenhoDaLua(f.idade)}</button>`).join('')}</div>
                <p aria-live="polite">${A.esc(fase.texto)}</p>
                ${lua === null ? '<p class="painel-sub">É a lua desta noite.</p>' : '<p><button type="button" data-lua="hoje">Voltar à lua desta noite</button></p>'}
                <div class="acoes"><a class="botao forte" href="${A.url(chave)}">Abrir o verbete</a></div>`;
        },
        baixo(chave) {
            const c = porCidade.get(chave);
            const cap = c.capital;
            const v = reinoDe.get(c.reino);
            const livro = A.urlDoc('livros/apendice-mundo-de-baixo.md', cap.secao);
            if (c.local) {
                return `${volta(A.esc(cap.nome), cap.chave)}${capa(c.reino, true, c.nome, `Vila sob ${c.sob}`)}<p>${limpo(c.texto)}</p>
                    <div class="acoes">${ruasDe(chave)}<button class="botao" type="button" data-ir="local/${c.reino}/${c.local}">Subir até ${A.esc(c.sob)}</button><a class="botao" href="${livro}">Ler no livro</a></div>
                    ${dados([['População', limpo(c.populacao)], ['Vive de', limpo(c.vive)], ['Costume', limpo(c.costume)], ['Quem procurar', limpo(c.procurar)]])}
                    <h3>Quanto tempo leva</h3>${viagem()}${listaPerto('Até a cidade', c.xy, true, [[cap.chave, cap.nome, 0, ponto(c.reino)]])}${listaPerto('Por perto', c.xy, true, vizinhos(c.xy, true, 6).filter(([k]) => k !== cap.chave))}${relevoPerto(c.xy, true)}`;
            }
            const g = c.gente;
            const tuneis = S.caminhos.filter(t => t.reinos.includes(c.reino));
            return `${volta('Todas as cidades')}${capa(c.reino, true, c.nome, `Cidade sob ${c.sob}`)}
                <p>${limpo(c.origem)}</p>
                <div class="acoes">${ruasDe(chave)}<button class="botao" type="button" data-ir="${v.i}">Subir até ${A.esc(v.n)}</button><a class="botao" href="${livro}">Ler no livro</a></div>
                ${tuneis.length ? `<h3>Para onde se vai</h3>${viagem()}<ul class="painel-rotas">${tuneis.map(t => `<li>${botao(t.chave, t.nome)}<ul class="painel-perto">${t.reinos.filter(r => r !== c.reino).map(r => { const o = cidadeSob(r); return `<li>${botao(o.chave, o.nome)} ${trajeto(t, entre(t, c.reino, r))}</li>`; }).join('')}</ul></li>`).join('')}</ul>` : ''}
                ${relevoPerto(c.xy, true)}
                ${dados([['População', limpo(c.populacao)], ['Economia', limpo(c.economia)], ['Costume', limpo(c.costume)], ['Lugar', limpo(c.lugar)], ['Entrada', `${limpo(c.entrada)} ${botao(`entrada/${c.reino}`, 'Ver no mapa')}`]])}
                ${g ? `<h3>${A.esc(g.nome)}</h3><p class="painel-sub">${limpo(g.papel)}</p><p>${limpo(g.sobre)}</p>` : ''}
                ${c.vilas.length ? `<h3>Vilas</h3><ul class="painel-locais">${c.vilas.map(x => `<li>${A.desenho('toca')}${botao(x.chave, x.nome, `sob ${x.sob}`)}</li>`).join('')}</ul>` : ''}`;
        },
        relevo(chave) {
            const m = marcos.get(chave);
            const par = m.par && marcos.get(m.par);
            const passam = S.caminhos.filter(c => c.passa.includes(m.nome));
            return `${volta(m.embaixo ? 'Todas as cidades' : 'Todos os reinos')}<h2>${A.esc(m.nome)}</h2><p class="painel-sub">${A.esc(`${m.especie} ${m.onde}`)}</p>
                <p>${limpo(m.texto)}</p>
                ${par ? `<div class="acoes"><button class="botao forte" type="button" data-ir="${par.chave}">${m.embaixo ? 'Subir' : 'Descer'} até ${A.esc(par.nome)}</button></div>` : ''}
                <h3>Quanto tempo leva</h3>${viagem()}
                ${passam.length ? `<h3>Caminhos que passam aqui</h3><ul class="painel-perto">${passam.map(c => `<li>${botao(c.chave, c.nome)} ${trajeto(c, total(c))}</li>`).join('')}</ul>` : ''}
                ${listaPerto(m.embaixo ? 'Cidades e vilas por perto' : 'Localidades por perto', m.xy, Boolean(m.embaixo), vizinhos(m.xy, Boolean(m.embaixo), 6).map(([k, nome, d, p]) => [k, nome, d, [p[0] + m.xy[0] - beira(m, p)[0], p[1] + m.xy[1] - beira(m, p)[1]]]))}`;
        },
        caminho(chave) {
            const c = caminhos.get(chave);
            const parada = r => { const o = cidadeSob(r); return botao(o.chave, o.nome, `sob ${o.sob}`); };
            return `${volta('Todas as cidades')}<h2>${A.esc(c.nome)}</h2><p class="painel-sub">${trajeto(c, total(c))}${c.agua ? ', descendo o rio' : ''}</p>
                <p>${limpo(c.texto)}</p>
                <h3>Trechos</h3>${c.agua ? '' : viagem()}<ol class="painel-trechos">${c.reinos.map((r, i) => `<li>${parada(r)}${i < c.reinos.length - 1 ? `<span>${trajeto(c, kms.get(c.chave)[i])}</span>` : ''}</li>`).join('')}</ol>
                <h3>O que se atravessa</h3><ol class="painel-perto">${c.passa.map(n => marcoDe(n)).map(m => `<li>${botao(m.chave, m.nome, m.especie.toLowerCase())}</li>`).join('')}</ol>`;
        },
        entrada(chave) {
            const c = porCidade.get(cidadeSob(chave.split('/')[1]).chave);
            const embaixo = nivel === 'subterraneo';
            return `${volta(embaixo ? A.esc(c.nome) : A.esc(c.sob), embaixo ? c.chave : `reino/${c.reino}`)}${capa(c.reino, embaixo, `Entrada de ${c.nome}`, `Em ${c.sob}`)}
                <p>${limpo(c.entrada)}</p>
                <div class="acoes"><button class="botao${embaixo ? '' : ' forte'}" type="button" data-ir="${c.chave}">${embaixo ? 'Ir' : 'Descer'} até ${A.esc(c.nome)}</button><button class="botao${embaixo ? ' forte' : ''}" type="button" data-ir="reino/${c.reino}">${embaixo ? 'Subir' : 'Ir'} até ${A.esc(c.sob)}</button></div>
                <h3>Quanto tempo leva</h3>${viagem()}${listaPerto('Por perto', c.boca, embaixo, vizinhos(c.boca, embaixo, 6))}`;
        }
    };
    function pintarPainel() {
        painel.innerHTML = PAINEIS[aberto.tipo](aberto.chave);
        painel.scrollTop = 0;
        const nome = painel.querySelector('h2').textContent;
        document.title = aberto.tipo === 'geral' ? TITULO : `${nome} no mapa | Aedros`;
    }
    function trocarMeio(id) {
        meio = id;
        const novo = document.createElement('div');
        novo.innerHTML = PAINEIS[aberto.tipo](aberto.chave);
        const de = novo.querySelectorAll('.tempo, .viagem-nota');
        painel.querySelectorAll('.tempo, .viagem-nota').forEach((e, i) => { e.textContent = de[i].textContent; });
        painel.querySelectorAll('[data-meio]').forEach(b => b.setAttribute('aria-pressed', b.dataset.meio === id));
    }
    painel.addEventListener('click', e => {
        if (guia.aberta()) return;
        const fase = e.target.closest('[data-lua]')?.dataset.lua;
        if (fase) {
            lua = A.LUA.fases.find(f => f.id === fase)?.idade ?? null;
            pintarLua();
            pintarPainel();
            gravar();
            pintado = null;
            pedir();
            return painel.querySelector(`[data-lua="${fase}"], [aria-pressed="true"]`)?.focus({ preventScroll: true });
        }
        const ruas = e.target.closest('[data-ruas]');
        if (ruas) return verRuas(ruas.dataset.ruas);
        const m = e.target.closest('[data-meio]');
        if (m) return trocarMeio(m.dataset.meio);
        const b = e.target.closest('[data-ir]');
        if (!b) return;
        if (b.dataset.ir) abrir(b.dataset.ir); else mostrar({ tipo: 'geral' });
        painel.focus({ preventScroll: true });
    });

    let daRua = [];
    const locaisDoNivel = (qual = nivel) => qual === 'subterraneo' ? [...porCidade.values()].map(c => [c.chave, c.xy])
        : Object.entries(T.reinos).flatMap(([s, r]) => Object.entries(r.locais).map(([id, l]) => [`local/${s}/${id}`, l]));
    function saidasDe(chave) {
        const embaixo = chave.startsWith('baixo/');
        const comNome = o => nomes.get(o.chave) || porCidade.get(o.chave).nome;
        if (!embaixo) return A.saidasDeCima(D.reinos, chave).map(o => ({ chave: o.chave, nome: comNome(o), rumo: o.rumo, tempo: A.contarViagem(o.viagem), agua: o.agua }));
        return A.saidasDeBaixo(S, locaisDoNivel('subterraneo'), chave).map(o => ({ chave: o.chave, nome: comNome(o), rumo: o.rumo, tempo: A.contarViagem(o.viagem), agua: o.agua }));
    }
    async function dadosDasRuas(chave) {
        const [tipo, a, b] = chave.split('/');
        const c = tipo === 'baixo' ? porCidade.get(chave) : null;
        const reino = c ? c.reino : a, id = c ? a : b;
        await A.script(`gerado/ruas/${reino}.js`);
        const doReino = A.PLANTA_DE[reino];
        const reg = { ...(c ? doReino.baixo : doReino.locais)[id], nomes: doReino.nomes };
        const xy = c ? c.xy : ponto(reino, id);
        const sede = id === capitalDe(reino);
        const outro = c ? (c.local ? `local/${reino}/${c.local}` : `reino/${reino}`) : sede ? cidadeSob(reino).chave : cidadeSob(reino).vilas.find(x => x.local === id)?.chave;
        const nomeDoOutro = outro && (c ? c.sob : porCidade.get(outro).nome);
        return {
            reg, reino, id, baixo: Boolean(c), folga: Math.min(...locaisDoNivel(c ? 'subterraneo' : 'superficie').filter(([k]) => k !== chave).map(([, p]) => Math.hypot(p[0] - xy[0], p[1] - xy[1]))),
            capa: capa(reino, Boolean(c), reg.nome, c ? `${c.local ? 'Vila' : 'Cidade'} sob ${c.sob}` : `${reg.tipo} de ${reinoDe.get(reino).n}`),
            acoes: `${c ? '' : `<a class="botao" href="${A.url(sede ? `reino/${reino}` : chave)}">Abrir ${sede ? 'o reino' : A.esc(reg.nome)}</a>`}${outro ? `<button class="botao" type="button" data-troca="${c ? 'superficie' : 'subterraneo'}">${c ? 'Subir' : 'Descer'} até ${A.esc(nomeDoOutro)}</button>` : ''}`,
            meio: { chao: A.chao(), xy, saidas: saidasDe(chave), baixo: Boolean(c), capital: sede, aguas: c ? S.marcos.filter(m => m.embaixo && /^Lago|água/.test(m.especie)) : [] }
        };
    }
    const camera = {
        olhar: () => ({ e: escala(), x0: vista.x - area.meio / escala(), y0: vista.y - area.r.height / 2 / escala(), nivel, area }),
        voar: (xy, e, desvio) => irPara(xy, e / area.base, desvio),
        pedir: () => { pintado = null; pedir(); },
        arrastou: () => gestos.arrastou()
    };
    const chaoDePerto = A.chaoDePerto({ largura: M.largura, altura: M.altura, costa: costaDePerto, chao: A.chao(), imagem, lugares: Object.values(T.reinos).flatMap(r => Object.values(r.locais)) });
    const xyDe = chave => { const [tipo, a, b] = chave.split('/'); return tipo === 'baixo' ? porCidade.get(chave).xy : ponto(a, b); };
    // Trechos de estrada entre uma parada e a próxima, nos reinos à vista.
    const ligacoes = ([a, b, c, d]) => nivel === 'subterraneo' ? [] : Object.entries(T.reinos).filter(([, r]) => r.caixa[0] < c && r.caixa[2] > a && r.caixa[1] < d && r.caixa[3] > b)
        .flatMap(([s]) => D.reinos[s].estradas.flatMap(([, paradas, agua]) => paradas.slice(1).map((p, i) => [...[paradas[i], p].map(id => ({ chave: `local/${s}/${id}`, xy: ponto(s, id) })), agua ? 'mar' : 'terra'])));
    const tracado = (de, ate, grupo) => nivel === 'subterraneo' ? A.tunelEntre(S, de, ate)?.partes || null : A.estradaEntre(de, ate, grupo);
    const telaDaLua = quadro.querySelector('.m-lua'), retratoDoVao = quadro.querySelector('.m-vao'), beiraDoVao = new Path2D(`M${A.VAO.beira.join(' ')}Z`);
    const guia = A.guiaDaPlanta({
        mapa: { quadro, tela: telaDasRuas, camada: quadro.querySelector('.p-pinos'), camera, chao: chaoDePerto, vizinhos: xyDe, ligacoes, tracado, lua: () => nivel === 'superficie' && { tela: telaDaLua, x: A.LUA.ilha.centro[0] - 30, y: A.LUA.ilha.centro[1] - 30, lado: 60 }, vao: () => nivel === 'superficie' && { img: retratoDoVao, caixa: VAO, beira: beiraDoVao } },
        fichas: document.querySelector('.fichas'), painel, dadosDe: dadosDasRuas, gravar, trocarDeLugar: chave => verRuas(chave),
        sair: () => { const p = xyDe(guia.aberta().chave); fecharRuas(); mostrar(aberto, false); irPara(p, 5 / area.base); }
    });

    // A marca do mapa sai quando a cidade aparece desenhada; o nome desce para baixo das casas.
    let desenhadas = new Set();
    function marcarDesenhadas(lista) {
        const e = escala(), agora = new Set(lista.map(it => it.chave)), aberta = guia.aberta()?.chave;
        for (const m of svg.querySelectorAll('.m-marca.desenhada')) if (!agora.has(marcaDe(m.dataset.chave))) m.classList.remove('desenhada', 'aqui');
        for (const it of lista) {
            const [tipo, a, b] = it.chave.split('/');
            const m = svg.querySelector(`.m-marca[data-chave="${tipo === 'local' && b === capitalDe(a) ? `reino/${a}` : it.chave}"]`);
            if (!m) continue;
            m.classList.add('desenhada');
            m.classList.toggle('aqui', it.chave === aberta && it.U * e > 150);
            m.style.setProperty('--desce', `${(it.planta.R * it.s * e / (parseFloat(svg.style.getPropertyValue('--fixo')) * e)).toFixed(1)}px`);
        }
        desenhadas = new Set([...agora].flatMap(c => { const [tipo, a, b] = c.split('/'); return tipo === 'local' && b === capitalDe(a) ? [c, `reino/${a}`] : [c]; }));
    }
    const marcaDe = chave => chave.startsWith('reino/') ? `local/${chave.split('/')[1]}/${capitalDe(chave.split('/')[1])}` : chave;

    // Parado de perto: desenha os lugares à vista, um de cada vez, e abre o painel de onde o mapa está.
    let chegada = 0;
    const folego = () => new Promise(f => (window.requestIdleCallback || setTimeout)(f, { timeout: 200 }));
    // O lugar escolhido no painel já fica desenhado de antemão: a descida até as ruas não espera por nada.
    async function adiantar(chave, vez) {
        if (guia.tela.feita(chave)) return;
        await folego();
        try {
            const it = vez === chegada && !voo && await guia.desenhar(chave);
            await folego();
            if (it && vez === chegada && !voo) guia.tela.adiantar(it);
        } catch { /* sem conexão agora: tenta de novo quando a pessoa pedir as ruas */ }
    }
    async function chegar() {
        const vez = ++chegada;
        const e = escala();
        if (mistura() < 1) {
            if (guia.aberta() && !voo) { fecharRuas(); pintarPainel(); gravar(); }
            if (!voo && ['reino', 'local', 'baixo'].includes(aberto?.tipo)) adiantar(marcaDe(aberto.chave), vez);
            return;
        }
        const meia = [area.util / 2 / e, area.r.height / 2 / e];
        const perto = locaisDoNivel().map(([chave, p]) => ({ chave, d: Math.hypot((p[0] - vista.x) / meia[0], (p[1] - vista.y) / meia[1]), u: Math.hypot(p[0] - vista.x, p[1] - vista.y) })).filter(o => o.d < 1.7).sort((a, b) => a.d - b.d).slice(0, 14);
        for (const o of perto) {
            if (!guia.tela.feita(o.chave)) {
                await folego();
                if (vez !== chegada || voo) return;
                try { await guia.desenhar(o.chave); } catch { return; }
                if (vez !== chegada) return;
                camera.pedir();
            }
            if (o === perto[0] && guia.aberta()?.chave !== o.chave && o.u < guia.tela.tamanho(o.chave) * 1.1) await verRuas(o.chave, null, 'aqui');
        }
    }

    async function verRuas(chave, ver, jeito) {
        const [tipo, a, b] = chave.split('/');
        const alvo = tipo === 'reino' ? `local/${a}/${capitalDe(a)}` : chave;
        trocarNivel(tipo === 'baixo' ? 'subterraneo' : 'superficie');
        const sede = tipo === 'reino' || tipo === 'local' && b === capitalDe(a);
        aberto = tipo === 'baixo' ? { tipo, chave } : sede ? { tipo: 'reino', chave: `reino/${a}` } : { tipo: 'local', chave };
        destacar();
        chegada++;
        try {
            await guia.desenhar(alvo);
            mundo.dataset.modo = 'ruas';
            document.querySelector('.fichas').hidden = false;
            if (jeito === 'direto') { parar(); const [x, y] = xyDe(alvo); Object.assign(vista, { x, y, k: 60 / area.base }); }
            await guia.abrir(alvo, ver, jeito !== 'aqui');
        } catch {
            fecharRuas();
            pintarPainel();
            painel.insertAdjacentHTML('afterbegin', '<p>As ruas não carregaram. Verifique a conexão e tente de novo.</p>');
        }
    }
    function fecharRuas() {
        delete mundo.dataset.modo;
        document.querySelector('.fichas').hidden = true;
        guia.fechar();
        document.title = TITULO;
    }
    painel.addEventListener('click', e => { if (e.target.closest('[data-troca]')) document.querySelector(`.nivel button[data-nivel="${e.target.closest('[data-troca]').dataset.troca}"]`).click(); });

    const campo = document.getElementById('mapa-busca');
    const achados = document.getElementById('mapa-achados');
    const alcancaveis = new Set(lugares.map(v => v.i));
    campo.oninput = () => {
        const q = campo.value.trim();
        const daqui = q && guia.aberta() ? guia.procurar(q) : [];
        daRua = daqui;
        const lista = q ? [...A.procurar(q, { tipos: ['conceito'], limite: 50 }).filter(v => alcancaveis.has(v.i)), ...A.procurar(q, { tipos: ['reino', 'local', 'lugar', 'gente', 'baixo', 'relevo'], limite: 9 })] : [];
        achados.hidden = !q;
        achados.innerHTML = lista.length + daqui.length ? daqui.map((v, i) => `<li><button type="button" data-daqui="${i}">${A.simbolo(v.pino ? A.simboloDoServico(v.pino.tipo) : 'delapouite/trail')}<b>${A.esc(v.nome)}</b> <small>${A.esc(v.sub)}</small></button></li>`).join('') + lista.map(v => `<li data-tipo="${v.t}"><button type="button" data-ir="${v.i}">${A.simbolo(A.simboloDe(v.i))}<b>${A.esc(v.n)}</b> <small>${A.esc(v.s)}</small></button></li>`).join('')
            : '<li class="nada">Nenhum lugar com esse nome.</li>';
    };
    campo.onkeydown = e => {
        if (e.key === 'Escape') { campo.value = ''; campo.oninput(); }
        if (e.key === 'Enter') { e.preventDefault(); achados.querySelector('button')?.click(); }
        if (e.key === 'ArrowDown') { e.preventDefault(); achados.querySelector('button')?.focus(); }
    };
    achados.onclick = e => {
        const daqui = daRua[e.target.closest('[data-daqui]')?.dataset.daqui];
        if (daqui) {
            campo.value = '';
            achados.hidden = true;
            guia.escolher(daqui);
            return painel.focus({ preventScroll: true });
        }
        const chave = e.target.closest('[data-ir]')?.dataset.ir;
        if (!chave) return;
        const [tipo, reino, local, ver] = chave.split('/');
        campo.value = '';
        achados.hidden = true;
        if (tipo === 'lugar') verRuas(`local/${reino}/${local}`, ver);
        else if (tipo === 'baixo' && local) verRuas(`baixo/${reino}`, local);
        else abrir(tipo === 'gente' ? `local/${reino}/${local}` : chave);
        painel.focus({ preventScroll: true });
    };
    document.addEventListener('click', e => {
        if (!e.target.closest('.mapa-procura')) achados.hidden = true;
        const opcoes = document.querySelector('.mapa-opcoes');
        if (!e.composedPath().includes(opcoes)) opcoes.open = false;
    });

    medir();
    pintarLua();
    guia.tela.medir();
    new ResizeObserver(() => { medir(); guia.tela.medir(); pintado = null; pedir(); }).observe(quadro);
    document.fonts?.ready.then(() => { svg.querySelectorAll('.m-marca').forEach(m => { m._largura = 0; }); pintado = null; pedir(); });

    const reino = params.get('reino');
    const cidade = `baixo/${params.get('cidade')}`;
    const lugar = lugares.find(v => slugDe(v) === params.get('lugar'));
    const fundo = params.get('nivel') === 'subterraneo' || pedidas.includes('baixo');
    if (fundo) trocarNivel('subterraneo');
    aplicarCamadas();
    const direto = ['relevo', 'caminho', 'entrada'].map(t => params.has(t) && `${t}/${params.get(t)}`).find(c => c && (marcos.has(c) || caminhos.has(c) || (c.startsWith('entrada/') && reinoDe.has(c.split('/')[1]))));
    if (direto) abrir(direto);
    else if (porCidade.has(cidade)) abrir(cidade);
    else if (lugar) abrir(lugar.i);
    else if (reinoDe.has(reino)) abrir(fundo ? S.cidades.find(c => c.reino === reino).chave : T.reinos[reino].locais[params.get('em')] ? `local/${reino}/${params.get('em')}` : `reino/${reino}`);
    else {
        if (empilhado.matches) vista.k = Math.max(1, area.r.height / M.altura / area.base);
        mostrar({ tipo: 'geral' }, false);
    }
    if (params.has('ruas') || params.has('ver')) {
        if (['reino', 'local', 'baixo'].includes(aberto.tipo)) verRuas(aberto.chave, params.get('ver'), 'direto');
    }
})();
