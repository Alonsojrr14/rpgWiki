(async function () {
    const A = window.Aedros, M = A.MAPA;
    const { PI, max, min, hypot } = Math;
    const pagina = document.getElementById('mundo3d'), tela = document.getElementById('tela'), letras = document.getElementById('letras'), painel = document.getElementById('painel'), folha = document.getElementById('folha');
    const espera = document.getElementById('espera'), veu = document.getElementById('veu3d');
    const params = new URLSearchParams(location.search);
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, estreito = matchMedia('(max-width: 62rem)');
    const leve = matchMedia('(pointer: coarse)').matches || (navigator.deviceMemory || 8) < 4;
    const TITULO = document.title;
    const avisar = txt => { espera.querySelector('p').textContent = txt; };
    const falhar = (titulo, texto) => { espera.innerHTML = `<h2>${titulo}</h2><p>${texto}</p><a class="botao forte" href="mapa.html${location.search}">Abrir o mapa de sempre</a>`; espera.classList.add('erro'); pagina.classList.remove('pronto'); };

    try {
        await Promise.all(['assets/tres/tres.js', 'js/mapa3d-forma.js', 'gerado/indice-locais.js', 'gerado/mapa-reinos.js', 'gerado/subterraneo.js', 'gerado/relevo-3d.js', 'dados/territorios.js', 'dados/tuneis.js', 'dados/fundos.js', 'dados/estradas.js', 'js/dentro-quais.js'].map(A.script));
        // Árvores e coberturas prontas. Sem elas o mapa usa as desenhadas.
        const fotos = A.script('js/modelos.js').then(() => A.trazerMapa()).catch(() => null);
        await Promise.all(['js/mapa3d-pecas.js', 'js/mapa3d-vida.js'].map(A.script));
        await fotos;
        await Promise.all(['js/mapa3d-cena.js', 'js/mapa3d-mundo.js', 'js/mapa3d-cidade.js', 'js/mapa3d-edimos.js'].map(A.script));
    } catch { return falhar('O mapa não carregou', 'Verifique a conexão e recarregue a página.'); }

    const C = A.cena3D({ tela, calmo, leve });
    if (!C) return falhar('Este aparelho não abre o mapa em 3D', 'O navegador está sem WebGL. O mapa de sempre tem as mesmas informações.');
    C.ao.perder = () => falhar('O mapa em 3D parou', 'O aparelho ficou sem memória de vídeo. Recarregue a página para continuar.');

    // ---------- a oficina: contas pesadas fora da tela
    const pedidos = new Map();
    let oficina, numero = 0;
    try { oficina = new Worker('js/mapa3d-oficina.js'); } catch { return falhar('O mapa não carregou', 'O navegador bloqueou uma parte da página.'); }
    oficina.onmessage = ({ data }) => { const p = pedidos.get(data.id); pedidos.delete(data.id); if (data.erro) p.nao(new Error(data.erro)); else p.sim(data.pronto); };
    oficina.onerror = e => { for (const p of pedidos.values()) p.nao(new Error(e.message || 'oficina')); pedidos.clear(); };
    const pedir = (tarefa, dados, levar = []) => new Promise((sim, nao) => { const id = ++numero; pedidos.set(id, { sim, nao }); oficina.postMessage({ id, tarefa, ...dados }, levar); });
    const imagem = src => new Promise((sim, nao) => { const i = new Image(); i.onload = () => Promise.race([i.decode().catch(() => {}), new Promise(f => setTimeout(f, 2500))]).then(() => sim(i)); i.onerror = () => nao(new Error(src)); i.src = src; });

    // ---------- quem é quem
    const T = A.TERRITORIOS, D = A.MAPA_REINOS, S = A.SUBTERRANEO;
    const slugDe = v => v.i.split('/')[1];
    const reinos = A.indice.filter(v => v.t === 'reino').sort((a, b) => a.n.localeCompare(b.n, 'pt'));
    const reinoDe = new Map(reinos.map(v => [slugDe(v), v]));
    const nomes = new Map([...A.indice, ...A.indiceLocais].filter(v => v.t === 'local').map(v => [v.i, v.n]));
    const capitalDe = slug => Object.keys(T.reinos[slug].locais)[0];
    const ponto = (slug, local) => T.reinos[slug].locais[local || capitalDe(slug)].slice(0, 2);
    const lugares = Object.entries(T.reinos).flatMap(([s, r]) => Object.entries(r.locais).map(([id, l], i) => ({ chave: `local/${s}/${id}`, reino: s, id, sede: !i, x: l[0], y: l[1], titulo: nomes.get(`local/${s}/${id}`), nome: i ? nomes.get(`local/${s}/${id}`) : reinoDe.get(s).n, tipo: D.reinos[s].locais[id][0], desenho: A.desenhoDoTipo(D.reinos[s].locais[id][0]) })));
    const porLugar = new Map(lugares.map(l => [l.chave, l]));
    const porCidade = new Map();
    for (const c of S.cidades) { porCidade.set(c.chave, { ...c, capital: c, xy: ponto(c.reino) }); for (const v of c.vilas) porCidade.set(v.chave, { ...v, capital: c, reino: c.reino, xy: ponto(c.reino, v.local) }); }
    const embaixo = [...porCidade.values()].map(c => ({ chave: c.chave, reino: c.reino, sede: !c.local, x: c.xy[0], y: c.xy[1], nome: c.nome, sob: c.sob, desenho: c.local ? 'toca' : 'baixo' }));
    for (const l of embaixo) porLugar.set(l.chave, l);
    const marcos = new Map(S.marcos.map(m => [m.chave, m])), caminhos = new Map(S.caminhos.map(c => [c.chave, c]));
    const marcoDe = nome => S.marcos.find(m => m.nome === nome), cidadeSob = slug => S.cidades.find(c => c.reino === slug);
    const LUA = 'conceito/moon-island';

    const W3 = A.mundo3D(C, { pedir, leve, calmo, lugares, embaixo, imagem });
    const cidades = A.cidades3D(C, { pedir, leve, calmo });
    let nivel = 'superficie', aberto = { tipo: 'geral' }, pino = null, meio = 'pe';
    const luaDeHoje = A.idadeDaLua();
    let lua = A.LUA.fases.find(f => f.id === params.get('lua'))?.idade ?? null;
    let lugarDaLua = M.lugares[LUA];

    // ---------- letreiros
    const kms = new Map(S.caminhos.map(c => [c.chave, A.trechosDoCaminho(c.nome)])), total = c => kms.get(c.chave).reduce((a, b) => a + b, 0);
    const meioDe = c => { const t = A.linhasDoTunel(c.nome), k = kms.get(c.chave), l = t[k.indexOf(Math.max(...k))]; return l[Math.floor(l.length / 2)]; };
    const ALCANCE = { cidade: 520, vila: 330, distrito: 260, aldeia: 230, posto: 220, fazenda: 220, santuario: 260, ruina: 260, minas: 260, passagem: 240, toca: 420, capital: 1e5, baixo: 1e5 };
    const PESO = { capital: 0, baixo: 0, cidade: 2, vila: 3 };
    const DO_NIVEL = { superficie: [], subterraneo: [] };
    for (const [n, lista] of [['superficie', lugares], ['subterraneo', embaixo]]) for (const l of lista) DO_NIVEL[n].push({ chave: l.sede && n === 'superficie' ? `reino/${l.reino}` : l.chave, lugar: l, nome: l.nome, sub: '', x: l.x, y: l.y, classe: l.sede ? 'capital' : l.desenho === 'cidade' ? 'cidade' : 'vila', peso: PESO[l.desenho] ?? 4, longe: ALCANCE[l.desenho] || 230, sobe: 1.5 });
    for (const m of S.marcos) DO_NIVEL[m.embaixo ? 'subterraneo' : 'superficie'].push({ chave: m.chave, relevo: true, nome: m.nome, x: m.xy[0], y: m.xy[1], classe: `relevo ${m.tipo}${m.grande ? ' grande' : ''}`, peso: m.grande ? 1.2 : 3.2, longe: m.grande ? 1250 : 380, perto: 24, sobe: /serra/.test(m.tipo) ? 7 : 1.5 });
    for (const c of S.cidades) for (const n of ['superficie', 'subterraneo']) DO_NIVEL[n].push({ chave: `entrada/${c.reino}`, boca: true, nome: `Entrada de ${c.nome}`, x: c.boca[0], y: c.boca[1], classe: 'boca', peso: 3.5, longe: 240, sobe: 1.6 });
    for (const c of S.caminhos) { const [x, y] = meioDe(c); DO_NIVEL.subterraneo.push({ chave: c.chave, nome: c.nome, sub: A.distancia(total(c)), x, y, classe: `caminho${c.agua ? ' de-agua' : ''}`, peso: 1.6, longe: 1500, perto: 40, sobe: 2 }); }
    const letreiroDaLua = { chave: LUA, nome: A.porChave().get(LUA).n, x: lugarDaLua[0], y: lugarDaLua[1], classe: 'capital', peso: 1, longe: 1e5, sobe: 2.5 };
    DO_NIVEL.superficie.push(letreiroDaLua);

    const regua = document.createElement('canvas').getContext('2d');
    const camadas = Object.fromEntries([...document.querySelectorAll('.mapa-camadas input')].map(c => [c.value, c]));
    let tapa = [], vistos = [], quadros = 0, girou = null;
    function vestir(l) {
        if (l.el) return l.el;
        const e = l.el = document.createElement('span');
        e.className = `letreiro ${l.classe}`;
        e.innerHTML = l.pino ? `<i data-cat="${l.pino.cat}">${A.simbolo(A.simboloDoServico(l.pino.tipo))}</i><b>${A.esc(l.nome)}</b>` : `<b>${A.esc(l.nome)}</b>${l.sub ? `<small>${A.esc(l.sub)}</small>` : ''}`;
        letras.append(e);
        const s = getComputedStyle(e.querySelector('b'));
        regua.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
        l.larg = regua.measureText(s.textTransform === 'uppercase' ? l.nome.toUpperCase() : l.nome).width * (l.classe === 'capital' ? 1.1 : 1.02) + 8;
        l.alto = parseFloat(s.fontSize) * 1.15 + (l.sub ? 14 : 0) + (l.pino ? 24 : 0);
        return e;
    }
    const daCidade = c => c.letreiros ||= [
        ...c.pontos.map(p => ({ chave: `pino/${p.id}`, pino: p, cidade: c, nome: p.nome, x: p.x, y: p.y, h: p.h, classe: `pino${p.comum ? ' comum' : ''}`, peso: p.comum ? 6 : 2.5, longe: c.lugar.r * (p.comum ? 4.5 : 8), sobe: 0 })),
        ...c.bairros.map(b => ({ chave: 'bairro', cidade: c, nome: b.nome, x: b.x, y: b.y, h: b.h, classe: 'bairro', peso: 3, longe: c.lugar.r * 6, sobe: 0, mudo: true }))
    ];
    const P = {};
    function letreiros() {
        if (quadros % 30 === 0) { const o = tela.getBoundingClientRect(); tapa = [...document.querySelectorAll('[data-tapa]')].map(e => e.getBoundingClientRect()).filter(r => r.width).map(r => [r.left - o.left - 4, r.top - o.top - 4, r.right - o.left + 4, r.bottom - o.top + 4]); }
        const refaz = quadros++ % 6 === 0, w = tela.clientWidth, h = tela.clientHeight, d = C.ctl.getDistance();
        if (refaz) {
            const perto = [...cidades.prontas.values()].filter(c => C.projetar(c.lugar.x, c.lugar.h, c.lugar.y, P).d < c.lugar.r * 11);
            const lista = [];
            for (const l of [...DO_NIVEL[nivel], ...perto.flatMap(daCidade)]) {
                if (l.relevo && !camadas.relevo.checked || l.boca && !camadas.entradas.checked || l.some) continue;
                const ativo = l.chave === aberto.chave || l.pino && l.pino === pino;
                if (d < (l.perto || 0) && !ativo) continue;
                if (l.lugar && perto.some(c => c.lugar === l.lugar && d < c.lugar.r * 4.4)) continue;
                C.projetar(l.x, l.h ?? C.alturaEm(l.x, l.y) + l.sobe * (l.lugar ? C.U.esc.value * (l.lugar.r || 1) * .55 : 1), l.y, P);
                if (P.z > 1 || P.d > l.longe * (leve ? .85 : 1) && !ativo || P.x < -40 || P.y < -10 || P.x > w + 40 || P.y > h + 30) continue;
                lista.push({ l, y: P.y, x: P.x, peso: ativo ? -1 : l.peso + P.d / 5000 });
            }
            lista.sort((a, b) => a.peso - b.peso);
            const caixas = [...tapa], agora = [], LIMITE = leve ? 42 : 80;
            for (const o of lista) {
                if (agora.length >= LIMITE) break;
                vestir(o.l);
                const c = [o.x - o.l.larg / 2, o.y - o.l.alto - 2, o.x + o.l.larg / 2, o.y + 2];
                if (caixas.some(q => q[0] < c[2] && q[2] > c[0] && q[1] < c[3] && q[3] > c[1])) continue;
                caixas.push(c);
                agora.push(o.l);
            }
            const quem = new Set(agora);
            for (const l of vistos) if (!quem.has(l)) l.el.classList.remove('vista');
            vistos = agora;
        }
        for (const l of vistos) {
            C.projetar(l.x, l.h ?? C.alturaEm(l.x, l.y) + l.sobe * (l.lugar ? C.U.esc.value * (l.lugar.r || 1) * .55 : 1), l.y, P);
            l.px = P.x; l.py = P.y;
            l.el.style.transform = `translate(${P.x.toFixed(1)}px,${P.y.toFixed(1)}px) translate(-50%,-100%)`;
            if (!l.el.classList.contains('vista')) l.el.classList.add('vista');
            l.el.classList.toggle('ativo', l.chave === aberto.chave || Boolean(l.pino) && l.pino === pino);
        }
        const g = Math.round((C.olho().az - PI / 2) * -180 / PI);
        if (g !== girou) { girou = g; document.querySelector('.rosa svg').style.transform = `rotate(${g}deg)`; }
    }

    // ---------- câmera
    const NORTE = PI / 2;
    const meiaTela = () => { const f = Math.tan(C.cam.fov * PI / 360), w = tela.clientWidth - (estreito.matches ? 0 : folha.offsetWidth + 24), h = tela.clientHeight * (estreito.matches && pagina.dataset.folha === 'alta' ? .56 : 1); return [f * w / tela.clientHeight, f * h / tela.clientHeight]; };
    const paraCaber = (w, h) => { const [a, b] = meiaTela(); return max(w / 2 / a, h / 2 / b * .82); };
    const ajustar = () => { if (estreito.matches) C.dar(0, pagina.dataset.folha === 'alta' ? tela.clientHeight * .21 : 0); else C.dar(-(folha.offsetWidth + 16) / 2, 0); };
    const verTudo = tempo => C.voar({ x: M.largura / 2, y: M.altura / 2 + 26, d: min(1560, paraCaber(M.largura, M.altura * 1.16)), az: NORTE, el: 1.05 }, tempo);
    const focar = (x, y, d, el = .72, sobe = 0, az = C.olho().az) => C.voar(C.vistaLivre(x, y, d, az, el, sobe));
    // Lugar pendurado na parede da cratera se vê do meio do vão.
    const doVao = l => { const F = A.FORMA_3D; return l.chave in F.SUSPENSOS && F.vao(l.x, l.y) < 8 ? Math.atan2(F.CRATERA.y - l.y, F.CRATERA.x - l.x) : undefined; };
    const enquadrar = slug => { const [a, b, c, d] = T.reinos[slug].caixa; C.voar({ x: (a + c) / 2, y: (b + d) / 2, d: max(60, min(700, paraCaber(c - a, d - b) * 1.12)), el: .85 }); };

    // De perto, o lugar mais próximo do meio da tela vira cidade de verdade.
    let chamando = '';
    C.passos.push(() => {
        if (quadros % 20 || !C.mundo[nivel]) return;
        const o = C.olho();
        if (o.d > 34 || C.voando() && o.d > 24) return;
        let melhor = null, longe = 9;
        for (const l of nivel === 'superficie' ? lugares : embaixo) { const q = hypot(l.x - o.x, l.y - o.y) - l.r; if (q < longe) { longe = q; melhor = l; } }
        if (!melhor || longe > o.d * .35 || cidades.prontas.has(melhor.chave) || chamando) return;
        chamar(melhor);
    });
    async function chamar(l) {
        chamando = l.chave;
        try { const c = await cidades.chamar(l); if (c.dados.baixo !== (nivel === 'subterraneo')) cidades.limpar(nivel === 'subterraneo'); return c; }
        catch (e) { console.warn(e); return null; } finally { chamando = ''; }
    }

    // ---------- toque: escolhe o que está debaixo do dedo
    let toque = null;
    tela.addEventListener('pointerdown', e => { toque = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; });
    tela.addEventListener('pointerup', e => {
        if (!toque || !e.isPrimary || hypot(e.clientX - toque.x, e.clientY - toque.y) > 9 || performance.now() - toque.t > 500) { toque = null; return; }
        toque = null;
        const o = tela.getBoundingClientRect();
        tocar(e.clientX - o.left, e.clientY - o.top);
    });
    tela.addEventListener('dblclick', e => { const o = tela.getBoundingClientRect(), p = C.chaoEm(e.clientX - o.left, e.clientY - o.top); if (p) C.voar({ x: p[0], y: p[1], d: max(3, C.olho().d * .45) }, .8); });
    const alvoEm = (x, y) => {
        let melhor = null, perto = 1;
        for (const l of vistos) { if (l.mudo) continue; const dx = Math.abs(x - l.px) / (l.larg / 2 + 6), dy = Math.abs(y - (l.py - l.alto / 2)) / (l.alto / 2 + 8), q = max(dx, dy); if (q < perto) { perto = q; melhor = l; } }
        return melhor;
    };
    let reinosEmCaminho = null;
    function tocar(x, y) {
        const l = alvoEm(x, y);
        if (l?.pino) return abrirPino(l.pino, l.cidade);
        if (l) return abrir(l.chave);
        const p = C.chaoEm(x, y);
        if (!p) return;
        const d = C.olho().d, todos = nivel === 'superficie' ? lugares : embaixo;
        const perto = todos.map(q => [hypot(q.x - p[0], q.y - p[1]) / (q.r * C.U.esc.value * 1.25), q]).sort((a, b) => a[0] - b[0])[0];
        if (perto[0] < 1 && !(cidades.prontas.has(perto[1].chave) && d < perto[1].r * 7)) return abrir(perto[1].sede && nivel === 'superficie' ? `reino/${perto[1].reino}` : perto[1].chave);
        if (nivel === 'superficie' && hypot(p[0] - A.LUA.ilha.centro[0], p[1] - A.LUA.ilha.centro[1]) < 20) return abrir(LUA);
        if (d < 200) return;
        reinosEmCaminho ||= Object.entries(T.reinos).map(([s, r]) => [s, new Path2D(r.borda)]);
        const r = reinosEmCaminho.find(([, c]) => regua.isPointInPath(c, p[0], p[1]));
        if (r) abrir(nivel === 'superficie' ? `reino/${r[0]}` : cidadeSob(r[0]).chave);
    }
    tela.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons) return; const o = tela.getBoundingClientRect(); tela.style.cursor = alvoEm(e.clientX - o.left, e.clientY - o.top) ? 'pointer' : ''; });

    tela.addEventListener('keydown', e => {
        const o = C.olho(), passo = o.d * .16, anda = (a, b) => C.voar({ x: max(0, min(M.largura, o.x - Math.cos(o.az) * a - Math.sin(o.az) * b)), y: max(0, min(M.altura, o.y - Math.sin(o.az) * a + Math.cos(o.az) * b)) }, .25);
        const teclas = { ArrowUp: () => anda(passo, 0), ArrowDown: () => anda(-passo, 0), ArrowLeft: () => anda(0, passo), ArrowRight: () => anda(0, -passo), '+': () => zoom(.7), '=': () => zoom(.7), '-': () => zoom(1.4), 0: () => verTudo(), q: () => C.voar({ az: o.az - .4 }, .3), e: () => C.voar({ az: o.az + .4 }, .3) };
        const f = teclas[e.key];
        if (!f || e.ctrlKey || e.metaKey || e.altKey) return;
        e.preventDefault();
        f();
    });
    const zoom = f => C.voar({ d: max(C.ctl.minDistance, min(C.ctl.maxDistance, C.olho().d * f)) }, .45);
    for (const b of document.querySelectorAll('.mapa-zoom button')) { b.innerHTML = A.icone(b.dataset.zoom); b.onclick = () => ({ mais: () => zoom(.55), menos: () => zoom(1.8), tudo: () => verTudo() })[b.dataset.zoom](); }
    document.querySelector('.rosa').onclick = () => C.voar({ az: NORTE }, .6);

    // ---------- níveis
    let trocando = null;
    async function trocarNivel(novo) {
        if (novo === nivel) return;
        while (trocando) await trocando;
        if (novo === nivel) return;
        let solta;
        trocando = new Promise(f => { solta = f; });
        document.querySelectorAll('.nivel button').forEach(b => b.setAttribute('aria-pressed', b.dataset.nivel === novo));
        veu.classList.add('fechado');
        veu.querySelector('p').textContent = novo === 'superficie' ? 'Subindo' : 'Descendo ao mundo de baixo';
        try {
            await Promise.all([C.mundo[novo] || W3.levantarBaixo(), new Promise(f => setTimeout(f, calmo ? 0 : 320))]);
            nivel = novo;
            pagina.dataset.nivel = novo;
            C.parar();
            C.trocarNivel(novo);
            cidades.limpar(novo === 'subterraneo');
            for (const l of vistos) l.el.classList.remove('vista');
            vistos = [];
            document.querySelectorAll('[data-so]').forEach(e => { e.hidden = e.dataset.so !== novo; });
        } catch {
            document.querySelectorAll('.nivel button').forEach(b => b.setAttribute('aria-pressed', b.dataset.nivel === nivel));
            avisoNoPainel('O mundo de baixo não carregou. Verifique a conexão e tente de novo.');
            throw new Error('nivel');
        } finally {
            veu.classList.remove('fechado');
            trocando = null;
            solta();
        }
    }
    document.querySelector('.nivel').onclick = async e => {
        const novo = e.target.closest('button')?.dataset.nivel;
        if (!novo || novo === nivel) return;
        const partes = (aberto.chave || '').split('/');
        let chave = '';
        if (aberto.tipo === 'relevo') chave = marcos.get(aberto.chave).par || '';
        else if (aberto.tipo === 'entrada') chave = aberto.chave;
        else if (novo === 'subterraneo' && ['reino', 'local'].includes(aberto.tipo)) { const c = cidadeSob(partes[1]); chave = (c.vilas.find(v => v.local === partes[2]) || c).chave; }
        else if (aberto.tipo === 'baixo') { const c = porCidade.get(aberto.chave); chave = c.local ? `local/${c.reino}/${c.local}` : `reino/${c.reino}`; }
        try { await trocarNivel(novo); } catch { return; }
        if (chave) mostrar(chave, ['relevo', 'entrada'].includes(aberto.tipo)); else { mostrar('', false); }
    };

    // ---------- escolher
    const TIPO = { reino: 'reino', local: 'local', baixo: 'baixo', conceito: 'lugar', relevo: 'relevo', caminho: 'caminho', entrada: 'entrada' };
    const doFundo = chave => ({ baixo: true, caminho: true, relevo: Boolean(marcos.get(chave)?.embaixo) })[chave.split('/')[0]] || false;
    let vez = 0;
    async function abrir(chave, voar = true) {
        const minha = ++vez, tipo = chave.split('/')[0];
        if (tipo !== 'entrada') try { await trocarNivel(doFundo(chave) ? 'subterraneo' : 'superficie'); } catch { return; }
        if (minha === vez) mostrar(chave, voar);
    }
    const lugarDe = chave => { const [t, a, b] = chave.split('/'); return porLugar.get(t === 'reino' ? `local/${a}/${capitalDe(a)}` : t === 'local' ? `local/${a}/${b}` : chave); };
    function mostrar(chave, voar = true) {
        aberto = chave ? { tipo: TIPO[chave.split('/')[0]], chave } : { tipo: 'geral' };
        pino = null;
        const p = (chave || '').split('/');
        W3.destacar(aberto.tipo === 'reino' ? T.reinos[p[1]].borda : aberto.tipo === 'local' ? T.reinos[p[1]].locais[p[2]][2] || null : null);
        W3.riscar(aberto.tipo === 'caminho' ? A.linhasDoTunel(caminhos.get(chave).nome) : null, caminhos.get(chave)?.agua);
        pintarPainel();
        abrirFolha(Boolean(chave));
        gravar();
        if (!voar) return;
        if (!chave) return verTudo();
        if (aberto.tipo === 'reino') enquadrar(p[1]);
        else if (['local', 'baixo'].includes(aberto.tipo)) { const l = lugarDe(chave); descer(l); }
        else if (aberto.tipo === 'lugar') focar(...lugarDaLua, 88, .8);
        else if (aberto.tipo === 'relevo') { const m = marcos.get(chave); focar(...m.xy, m.grande ? 130 : 74, .6); }
        else if (aberto.tipo === 'entrada') focar(...cidadeSob(p[1]).boca, 26, .65);
        else if (aberto.tipo === 'caminho') { const l = A.linhasDoTunel(caminhos.get(chave).nome).flat(), xs = l.map(q => q[0]), ys = l.map(q => q[1]), c = [min(...xs), min(...ys), max(...xs), max(...ys)]; C.voar({ x: (c[0] + c[2]) / 2, y: (c[1] + c[3]) / 2, d: max(90, min(1300, paraCaber(c[2] - c[0] + 40, c[3] - c[1] + 40))), el: .95 }); }
    }
    function descer(l, el = .62) { focar(l.x, l.y, l.r * (tela.clientWidth < tela.clientHeight ? 7 : 5.4), el, 0, doVao(l)); chamar(l); }
    async function verRuas(chave, ver) {
        const alvo = lugarDe(chave), minha = vez;
        descer(alvo, .55);
        if (!ver) return;
        const c = await cidades.chamar(alvo).catch(() => null), p = c?.pontos.find(q => q.id === ver);
        if (p && minha === vez) abrirPino(p, c);
    }
    function abrirPino(p, c) {
        pino = p;
        const l = c.lugar, chave = l.sede && !c.dados.baixo ? `reino/${l.reino}` : l.chave;
        if (aberto.chave !== chave) { aberto = { tipo: TIPO[chave.split('/')[0]], chave }; W3.destacar(null); W3.riscar(null); }
        painel.innerHTML = PAINEIS.pino(p, c);
        folha.querySelector('.painel').scrollTop = 0;
        document.title = `${p.nome} no mapa em 3D | Aedros`;
        abrirFolha(true);
        gravar();
        focar(p.x, p.y, max(c.dados.s * 95, .4), .6);
    }

    // ---------- folha: painel ao lado no computador, gaveta embaixo no celular
    const puxador = document.getElementById('puxador');
    function abrirFolha(alta) { pagina.dataset.folha = alta ? 'alta' : 'baixa'; puxador.setAttribute('aria-expanded', alta); puxador.setAttribute('aria-label', alta ? 'Recolher o painel' : 'Abrir o painel'); ajustar(); }
    puxador.onclick = () => abrirFolha(pagina.dataset.folha !== 'alta');
    let puxou = null;
    puxador.addEventListener('pointerdown', e => { puxou = e.clientY; puxador.setPointerCapture(e.pointerId); });
    puxador.addEventListener('pointerup', e => { const d = e.clientY - puxou; if (Math.abs(d) > 24) { abrirFolha(d < 0); puxador.addEventListener('click', v => v.stopImmediatePropagation(), { once: true, capture: true }); } });

    // ---------- painel: os textos são os da wiki
    const limpo = txt => A.ligarNomes(A.linhaMd(txt || ''));
    const volta = (rotulo, chave = '') => `<button class="painel-volta" type="button" data-ir="${chave}">‹ ${rotulo}</button>`;
    const botao = (chave, nome, sub = '') => `<button type="button" data-ir="${chave}">${A.esc(nome)}${sub ? ` <small>${A.esc(sub)}</small>` : ''}</button>`;
    const dados = pares => { const l = pares.filter(([, v]) => v); return l.length ? `<dl class="painel-dados">${l.map(([r, v]) => `<div><dt>${r}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''; };
    const capa = (slug, fundo, titulo, sub) => `<header class="painel-capa" style="background-image:url(${A.vista(slug, fundo)})">${A.emblema({ i: `reino/${slug}` }, 'pequena')}<div><h2>${A.esc(titulo)}</h2><p>${A.esc(sub)}</p></div></header>`;
    const perto3 = (chave, texto = 'Ver de perto') => `<button class="botao forte" type="button" data-perto="${chave}">${A.esc(texto)}</button>`;
    const no2D = q => `<a class="botao" href="mapa.html${q}">Ver no mapa de sempre</a>`;
    const meios = () => A.VIAGEM[nivel], comoIr = () => (meios().find(m => m.id === meio) || meios()[0]).id;
    const tempos = (xy, pontos, fundo) => (fundo ? A.viagensDeBaixo(xy, pontos, comoIr()) : A.viagensDeCima(A.chao(), xy, pontos, comoIr())).map(A.contarViagem);
    const tempo = t => `<small class="tempo">${A.esc(t)}</small>`;
    const trajeto = (c, km) => tempo(A.contarViagem(A.viagemPeloCaminho(c, km, comoIr())));
    const viagem = () => `<h3>Quanto tempo leva</h3><div class="viagem" role="group" aria-label="Como se viaja">${meios().map(m => `<button type="button" data-meio="${m.id}" aria-pressed="${m.id === comoIr()}">${A.simbolo(m.simbolo)}${m.nome}</button>`).join('')}</div>`;
    const vizinhos = (xy, fundo, quantos, menos) => (fundo ? embaixo : lugares).filter(l => l.x !== xy[0] || l.y !== xy[1]).filter(l => l.chave !== menos).map(l => [l.sede && !fundo ? `reino/${l.reino}` : l.chave, l.nome, hypot(l.x - xy[0], l.y - xy[1]), [l.x, l.y]]).sort((a, b) => a[2] - b[2]).slice(0, quantos);
    const listaPerto = (titulo, xy, fundo, itens) => { if (!itens.length) return ''; const t = tempos(xy, itens.map(i => i[3]), fundo); return `<h4>${titulo}</h4><ul class="painel-perto">${itens.map(([k, n], i) => `<li>${botao(k, n)} ${tempo(t[i])}</li>`).join('')}</ul>`; };
    const GRUPOS = [['Muralhas e montes', ['muralha', 'crista']], ['Vãos', ['vao', 'gelo', 'escuro', 'fogo', 'areia', 'luz']], ['Raízes e musgos', ['raiz', 'cristal', 'musgo']], ['Lagos', ['lago']], ['Mar, lagos e rios', ['agua', 'rio']], ['Serras', ['serra', 'cratera']], ['Matas e lavouras', ['mata', 'campo']]];
    const relevo = fundo => GRUPOS.map(([t, tipos]) => [t, S.marcos.filter(m => Boolean(m.embaixo) === fundo && tipos.includes(m.tipo))]).filter(([, l]) => l.length).map(([t, l]) => `<details class="painel-dobra"><summary>${t} <small>${l.length}</small></summary><ul class="painel-perto">${l.map(m => `<li>${botao(m.chave, m.nome)}</li>`).join('')}</ul></details>`).join('');

    const PAINEIS = {
        geral() {
            const fundo = nivel === 'subterraneo';
            return `<h2>${fundo ? 'O mundo de baixo' : 'Aedros em 3D'}</h2>
                <p>${fundo ? 'O chão de baixo repete o de cima virado do avesso: água vira rocha, serra vira vão, mata vira raiz.' : 'Os mesmos reinos, estradas e serras do mapa, agora com altura. Aproxime de qualquer lugar para ver as casas.'}</p>
                ${fundo ? `<h3>Caminhos</h3><ul class="painel-perto">${S.caminhos.map(c => `<li>${botao(c.chave, c.nome)} ${tempo(A.distancia(total(c)))}</li>`).join('')}</ul>` : ''}
                ${Object.keys(A.EIXOS).map(e => [e, reinos.filter(v => D.reinos[slugDe(v)].eixo === e)]).filter(([, l]) => l.length).map(([e, l]) => `<h3>${A.EIXOS[e]}</h3><ul class="painel-lista">${l.map(v => { const c = cidadeSob(slugDe(v)); return `<li>${fundo ? botao(c.chave, c.nome, `sob ${v.n}`) : botao(v.i, v.n)}</li>`; }).join('')}</ul>`).join('')}
                ${fundo ? '' : `<h3>Fora dos reinos</h3><ul class="painel-lista"><li>${botao(LUA, letreiroDaLua.nome)}</li></ul>`}
                <h3>Relevo</h3>${relevo(fundo)}
                <p class="painel-sub nota3d">As alturas e a forma das casas são desenho desta página. Nomes, textos, distâncias e posições são os da wiki.</p>
                <div class="acoes">${no2D(fundo ? '?nivel=subterraneo' : '')}</div>`;
        },
        reino(chave) {
            const v = A.porChave().get(chave), slug = slugDe(v), d = D.reinos[slug], c = cidadeSob(slug), rotas = D.rotas.filter(r => r.pontas.some(p => p[0] === slug)), locais = Object.entries(d.locais);
            const destinos = [...new Set(rotas.flatMap(r => r.pontas.map(p => p[0])))].filter(s => s !== slug), quanto = new Map(tempos(ponto(slug), destinos.map(s => ponto(s)), false).map((t, i) => [destinos[i], t]));
            return `${volta('Todos os reinos')}${capa(slug, false, v.n, v.s)}<p>${A.esc(v.r)}</p>
                <div class="acoes">${perto3(chave, `Ver ${v.n} de perto`)}<a class="botao" href="${A.url(chave)}">Abrir o reino</a><button class="botao" type="button" data-ir="${c.chave}">Descer até ${A.esc(c.nome)}</button>${no2D(`?reino=${slug}`)}</div>
                ${dados([['Deuses', A.ligarNomes(d.deuses.join(', '))]])}
                ${rotas.length ? `${viagem()}<h4>Rotas para fora</h4><ul class="painel-rotas">${rotas.map(r => `<li><span>${A.esc(r.nome)}</span><ul class="painel-perto">${r.pontas.filter(p => p[0] !== slug).map(p => `<li>${botao(`reino/${p[0]}`, p[1])} ${tempo(quanto.get(p[0]))}</li>`).join('')}</ul></li>`).join('')}</ul>` : ''}
                <h3>${A.plural(locais.length, 'localidade', 'localidades')}</h3><ul class="painel-locais">${locais.map(([id, [tipo]]) => `<li>${A.desenho(A.desenhoDoTipo(tipo))}${botao(`local/${slug}/${id}`, nomes.get(`local/${slug}/${id}`), tipo)}</li>`).join('')}</ul>`;
        },
        local(chave) {
            const [, slug, id] = chave.split('/'), v = reinoDe.get(slug), [tipo, texto, regiao, populacao, economia, cultura] = D.reinos[slug].locais[id], xy = ponto(slug, id), vila = cidadeSob(slug).vilas.find(x => x.local === id);
            const dentro = t => A.indiceLocais.concat(A.indice).filter(x => x.t === t && x.i.startsWith(`${t}/${slug}/${id}/`));
            const lista = (titulo, l, f) => l.length ? `<h3>${titulo}</h3><ul class="painel-itens">${l.map(f).join('')}</ul>` : '';
            return `${volta(A.esc(v.n), v.i)}${capa(slug, false, nomes.get(chave), `${tipo} de ${v.n}`)}<p>${limpo(texto)}</p>
                <div class="acoes">${perto3(chave)}<a class="botao" href="${A.url(chave)}">Abrir ${A.esc(nomes.get(chave))}</a>${vila ? `<button class="botao" type="button" data-ir="${vila.chave}">Descer até ${A.esc(vila.nome)}</button>` : ''}${no2D(`?reino=${slug}&em=${id}`)}</div>
                ${dados([['Onde fica', limpo(regiao)], ['População', limpo(populacao)], ['Economia', limpo(economia)], ['Costume', limpo(cultura)]])}
                ${lista('Lugares', dentro('lugar'), x => `<li data-tipo="${x.t}"><button type="button" data-pino="${chave}|${x.i.split('/')[3]}">${A.esc(x.n)}</button> <small>${A.esc(x.s.split(/,| em /)[0])}</small></li>`)}
                ${lista('Gente', dentro('gente'), x => `<li data-tipo="${x.t}"><a href="${A.url(x.i)}">${A.esc(x.n)}</a> <small>${A.esc(x.s.split(/,| em /)[0])}</small></li>`)}
                ${viagem()}${listaPerto('Por perto', xy, false, vizinhos(xy, false, 6))}`;
        },
        lugar(chave) {
            const v = A.porChave().get(chave), fase = A.faseDaLua(lua ?? luaDeHoje);
            return `${volta('Todos os reinos')}<h2>${A.esc(v.n)}</h2><p class="painel-sub">Fora dos reinos</p><p>${A.esc(v.r)}</p><h3>${fase.nome}</h3>
                <div class="luas" role="group" aria-label="Fase da lua">${A.LUA.fases.map(f => `<button type="button" data-lua="${f.id}" aria-pressed="${f === fase}" aria-label="${f.nome}">${A.desenhoDaLua(f.idade)}</button>`).join('')}</div>
                <p aria-live="polite">${A.esc(fase.texto)}</p>${lua === null ? '<p class="painel-sub">É a lua desta noite.</p>' : '<p><button type="button" data-lua="hoje">Voltar à lua desta noite</button></p>'}
                <div class="acoes"><a class="botao forte" href="${A.url(chave)}">Abrir o verbete</a>${no2D(`?lugar=${slugDe(v)}`)}</div>`;
        },
        baixo(chave) {
            const c = porCidade.get(chave), cap = c.capital, v = reinoDe.get(c.reino), livro = A.urlDoc('livros/apendice-mundo-de-baixo.md', cap.secao);
            const topo = `${volta(c.local ? A.esc(cap.nome) : 'Todas as cidades', c.local ? cap.chave : '')}${capa(c.reino, true, c.nome, `${c.local ? 'Vila' : 'Cidade'} sob ${c.sob}`)}<p>${limpo(c.local ? c.texto : c.origem)}</p>
                <div class="acoes">${perto3(chave)}<button class="botao" type="button" data-ir="${c.local ? `local/${c.reino}/${c.local}` : v.i}">Subir até ${A.esc(c.sob)}</button><a class="botao" href="${livro}">Ler no livro</a>${no2D(`?nivel=subterraneo&cidade=${chave.split('/')[1]}`)}</div>`;
            if (c.local) return `${topo}${dados([['População', limpo(c.populacao)], ['Vive de', limpo(c.vive)], ['Costume', limpo(c.costume)], ['Quem procurar', limpo(c.procurar)]])}${viagem()}${listaPerto('Por perto', c.xy, true, vizinhos(c.xy, true, 6))}`;
            const g = c.gente, tuneis = S.caminhos.filter(t => t.reinos.includes(c.reino));
            const entre = (t, r) => { const [a, b] = [t.reinos.indexOf(c.reino), t.reinos.indexOf(r)].sort((x, y) => x - y); return kms.get(t.chave).slice(a, b).reduce((x, y) => x + y, 0); };
            return `${topo}${tuneis.length ? `${viagem()}<h4>Para onde se vai</h4><ul class="painel-rotas">${tuneis.map(t => `<li>${botao(t.chave, t.nome)}<ul class="painel-perto">${t.reinos.filter(r => r !== c.reino).map(r => `<li>${botao(cidadeSob(r).chave, cidadeSob(r).nome)} ${trajeto(t, entre(t, r))}</li>`).join('')}</ul></li>`).join('')}</ul>` : ''}
                ${dados([['População', limpo(c.populacao)], ['Economia', limpo(c.economia)], ['Costume', limpo(c.costume)], ['Lugar', limpo(c.lugar)], ['Entrada', `${limpo(c.entrada)} ${botao(`entrada/${c.reino}`, 'Ver no mapa')}`]])}
                ${g ? `<h3>${A.esc(g.nome)}</h3><p class="painel-sub">${limpo(g.papel)}</p><p>${limpo(g.sobre)}</p>` : ''}
                ${c.vilas.length ? `<h3>Vilas</h3><ul class="painel-locais">${c.vilas.map(x => `<li>${A.desenho('toca')}${botao(x.chave, x.nome, `sob ${x.sob}`)}</li>`).join('')}</ul>` : ''}`;
        },
        relevo(chave) {
            const m = marcos.get(chave), par = m.par && marcos.get(m.par), passam = S.caminhos.filter(c => c.passa.includes(m.nome)), fundo = Boolean(m.embaixo);
            return `${volta(fundo ? 'Todas as cidades' : 'Todos os reinos')}<h2>${A.esc(m.nome)}</h2><p class="painel-sub">${A.esc(`${m.especie} ${m.onde}`)}</p><p>${limpo(m.texto)}</p>
                <div class="acoes">${par ? `<button class="botao forte" type="button" data-ir="${par.chave}">${fundo ? 'Subir' : 'Descer'} até ${A.esc(par.nome)}</button>` : ''}${no2D(`?relevo=${chave.split('/')[1]}`)}</div>
                ${passam.length ? `<h3>Caminhos que passam aqui</h3><ul class="painel-perto">${passam.map(c => `<li>${botao(c.chave, c.nome)}</li>`).join('')}</ul>` : ''}
                <h3>Por perto</h3><ul class="painel-perto">${vizinhos(m.xy, fundo, 6).map(([k, n]) => `<li>${botao(k, n)}</li>`).join('')}</ul>`;
        },
        caminho(chave) {
            const c = caminhos.get(chave);
            return `${volta('Todas as cidades')}<h2>${A.esc(c.nome)}</h2><p class="painel-sub">${trajeto(c, total(c))}${c.agua ? ', descendo o rio' : ''}</p><p>${limpo(c.texto)}</p>
                ${c.agua ? '' : viagem()}<h4>Trechos</h4><ol class="painel-trechos">${c.reinos.map((r, i) => `<li>${botao(cidadeSob(r).chave, cidadeSob(r).nome, `sob ${cidadeSob(r).sob}`)}${i < c.reinos.length - 1 ? `<span>${trajeto(c, kms.get(c.chave)[i])}</span>` : ''}</li>`).join('')}</ol>
                <h3>O que se atravessa</h3><ol class="painel-perto">${c.passa.map(marcoDe).map(m => `<li>${botao(m.chave, m.nome, m.especie.toLowerCase())}</li>`).join('')}</ol><div class="acoes">${no2D(`?caminho=${chave.split('/')[1]}`)}</div>`;
        },
        entrada(chave) {
            const c = porCidade.get(cidadeSob(chave.split('/')[1]).chave), fundo = nivel === 'subterraneo';
            return `${volta(A.esc(fundo ? c.nome : c.sob), fundo ? c.chave : `reino/${c.reino}`)}${capa(c.reino, fundo, `Entrada de ${c.nome}`, `Em ${c.sob}`)}<p>${limpo(c.entrada)}</p>
                <div class="acoes"><button class="botao${fundo ? '' : ' forte'}" type="button" data-ir="${c.chave}">${fundo ? 'Ir' : 'Descer'} até ${A.esc(c.nome)}</button><button class="botao${fundo ? ' forte' : ''}" type="button" data-ir="reino/${c.reino}">${fundo ? 'Subir' : 'Ir'} até ${A.esc(c.sob)}</button></div>
                ${viagem()}${listaPerto('Por perto', c.boca, fundo, vizinhos(c.boca, fundo, 6))}`;
        },
        pino(p, c) {
            const l = c.lugar, chave = l.sede && !c.dados.baixo ? `reino/${l.reino}` : l.chave, r = p.reg, cat = A.PLANTAS.categorias.find(x => x.id === p.cat);
            const caminho = `${l.reino}/${l.id}/${p.id}`, entra = !p.comum && !c.dados.baixo && A.salaDe(caminho, { nome: p.nome, tipo: p.tipo, desc: r.desc }, T.reinos[l.reino] && D.reinos[l.reino].locais[l.id]?.[0]);
            const verbete = p.comum || c.dados.baixo ? '' : `<a class="botao${entra ? '' : ' forte'}" href="${A.url(`lugar/${caminho}`)}">Abrir o verbete</a>`;
            const ruas = c.dados.baixo ? `?nivel=subterraneo&cidade=${l.chave.split('/')[1]}&ruas=sim` : `?reino=${l.reino}&em=${l.id}&ruas=sim`;
            return `${volta(A.esc(l.nome), chave)}<div class="cartao-topo"><i class="lacre" data-cat="${p.cat}">${A.simbolo(A.simboloDoServico(p.tipo))}</i><div><h2>${A.esc(p.nome)}</h2><p class="painel-sub">${A.esc(p.comum ? cat.nome : p.tipo)}</p></div></div>${entra ? `<div class="acoes"><a class="botao forte" href="${A.urlDeDentro(caminho)}">Entrar</a></div>` : ''}<p>${limpo(r.desc)}</p>
                ${dados([['Quando', limpo(r.quando)], ['O que tem', limpo(r.oferta)], ['Quem responde', limpo(r.dono)]])}<div class="acoes">${verbete}${no2D(`${ruas}${p.comum ? '' : `&ver=${p.id}`}`)}</div>`;
        }
    };
    function avisoNoPainel(txt) { painel.insertAdjacentHTML('afterbegin', `<p role="alert">${txt}</p>`); }
    function pintarPainel(manter) {
        painel.innerHTML = PAINEIS[aberto.tipo](aberto.chave);
        if (!manter) folha.querySelector('.painel').scrollTop = 0;
        document.title = aberto.tipo === 'geral' ? TITULO : `${painel.querySelector('h2').textContent} no mapa em 3D | Aedros`;
    }
    async function formarLua() {
        try { lugarDaLua = await W3.formarLua(lua ?? luaDeHoje); } catch { return; }
        letreiroDaLua.some = !lugarDaLua;
        lugarDaLua ||= A.LUA.ilha.centro;
        [letreiroDaLua.x, letreiroDaLua.y] = lugarDaLua;
        C.luaNoCeu(lua ?? luaDeHoje);
    }
    painel.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        const { ir, perto, lua: fase, meio: m, pino: p } = b.dataset;
        if (fase) { lua = A.LUA.fases.find(f => f.id === fase)?.idade ?? null; formarLua(); pintarPainel(true); gravar(); return painel.querySelector('[data-lua][aria-pressed="true"]')?.focus({ preventScroll: true }); }
        if (m) { meio = m; pintarPainel(true); return painel.querySelector(`[data-meio="${m}"]`)?.focus({ preventScroll: true }); }
        if (perto) { vez++; return verRuas(perto); }
        if (p) { const [chave, id] = p.split('|'); vez++; return verRuas(chave, id); }
        if (ir === undefined) return;
        if (ir) abrir(ir); else { vez++; mostrar(''); }
        painel.focus({ preventScroll: true });
    });

    // ---------- endereço: os mesmos nomes de mapa.html
    function gravar() {
        const p = new URLSearchParams(), k = (aberto.chave || '').split('/');
        if (nivel === 'subterraneo') p.set('nivel', nivel);
        if (['reino', 'local'].includes(aberto.tipo)) p.set('reino', k[1]);
        if (aberto.tipo === 'local') p.set('em', k[2]);
        if (aberto.tipo === 'lugar') p.set('lugar', k[1]);
        if (aberto.tipo === 'baixo') p.set('cidade', k[1]);
        if (['relevo', 'caminho', 'entrada'].includes(aberto.tipo)) p.set(aberto.tipo, k[1]);
        if (pino && !pino.comum) p.set('ver', pino.id);
        if (lua !== null) p.set('lua', A.faseDaLua(lua).id);
        if (C.hora() !== 'dia') p.set('hora', C.hora());
        const mudadas = Object.values(camadas).filter(c => c.checked !== c.defaultChecked).map(c => c.checked ? c.value : `sem-${c.value}`);
        if (mudadas.length) p.set('camadas', mudadas.join('.'));
        history.replaceState(null, '', `${location.pathname}${p.size ? `?${p}` : ''}`);
    }
    function aplicarCamadas() {
        const l = Object.fromEntries(Object.values(camadas).map(c => [c.value, c.checked])), g = W3.camadas;
        C.U.faixas.value = l.fronteiras ? 1 : 0;
        g.fronteiras.visible = l.fronteiras; g.estradas.visible = l.estradas; g.rotas.visible = l.rotas; g.tuneis.visible = l.tuneis; g.viajantes.visible = l.viajantes;
        cidades.ligarVida(l.viajantes);
        g.entradas.visible = g.entradasDeBaixo.visible = l.entradas;
        quadros = 0;
    }
    const pedidas = (params.get('camadas') || '').split('.');
    for (const c of Object.values(camadas)) { if (pedidas.includes(c.value)) c.checked = true; if (pedidas.includes(`sem-${c.value}`)) c.checked = false; c.onchange = () => { aplicarCamadas(); C.mexeu(); gravar(); }; }
    const horas = document.querySelector('.horas');
    const mudarHora = (h, ja) => { C.mudarHora(h, ja); C.mexeu(); horas.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.hora === h)); };
    horas.onclick = e => { const h = e.target.closest('button')?.dataset.hora; if (h) { mudarHora(h); gravar(); } };

    // ---------- busca
    const campo = document.getElementById('mapa-busca'), achados = document.getElementById('mapa-achados');
    campo.oninput = () => {
        const q = campo.value.trim();
        const lista = q ? [...A.procurar(q, { tipos: ['conceito'], limite: 50 }).filter(v => v.i === LUA), ...A.procurar(q, { tipos: ['reino', 'local', 'lugar', 'gente', 'baixo', 'relevo'], limite: 9 })] : [];
        achados.hidden = !q;
        achados.innerHTML = lista.length ? lista.map(v => `<li data-tipo="${v.t}"><button type="button" data-ir="${v.i}">${A.simbolo(A.simboloDe(v.i))}<b>${A.esc(v.n)}</b> <small>${A.esc(v.s)}</small></button></li>`).join('') : '<li class="nada">Nenhum lugar com esse nome.</li>';
    };
    campo.onkeydown = e => {
        if (e.key === 'Escape') { campo.value = ''; campo.oninput(); }
        if (e.key === 'Enter') { e.preventDefault(); achados.querySelector('button')?.click(); }
        if (e.key === 'ArrowDown') { e.preventDefault(); achados.querySelector('button')?.focus(); }
    };
    achados.onclick = async e => {
        const chave = e.target.closest('[data-ir]')?.dataset.ir;
        if (!chave) return;
        const [tipo, a, b, ver] = chave.split('/');
        campo.value = ''; achados.hidden = true; campo.blur();
        const dono = tipo === 'lugar' || tipo === 'gente' ? (b === capitalDe(a) && tipo === 'lugar' ? `reino/${a}` : `local/${a}/${b}`) : tipo === 'baixo' ? `baixo/${a}` : chave;
        const sala = tipo === 'lugar' ? ver : tipo === 'baixo' ? b : null;
        await abrir(dono, !sala);
        if (sala) verRuas(dono, sala);
        painel.focus({ preventScroll: true });
    };
    const opcoes = document.querySelector('.mapa-opcoes');
    document.addEventListener('click', e => { if (!e.target.closest('.mapa-procura')) achados.hidden = true; if (!e.composedPath().includes(opcoes)) opcoes.open = false; });
    opcoes.addEventListener('keydown', e => { if (e.key === 'Escape') { opcoes.open = false; opcoes.querySelector('summary').focus(); } });

    // ---------- começar
    try { await W3.levantarSuperficie(avisar); } catch (e) { console.error(e); return falhar('O mapa não carregou', 'Verifique a conexão e recarregue a página.'); }
    W3.camadas.rotas.visible = false;
    aplicarCamadas();
    await formarLua();
    const hora = params.get('hora');
    mudarHora(['amanhecer', 'entardecer', 'noite'].includes(hora) ? hora : 'dia', true);
    abrirFolha(!estreito.matches);
    new ResizeObserver(ajustar).observe(tela);
    C.ao.quadro = letreiros;
    C.ao.pegar = () => pagina.classList.add('sabe');
    C.pousar({ x: M.largura / 2, y: M.altura / 2 + 12, d: min(1560, paraCaber(M.largura * .98, M.altura * .98)) * 1.12, az: NORTE, el: 1.2, sobe: 0 });
    C.comecar();
    Object.assign(A, { mapa3d: { C, W3, cidades, abrir, mostrar, tocar, verTudo, verRuas, aberto: () => ({ ...aberto, nivel, pino }), vistos: () => vistos, lugares, embaixo, trocarNivel } });

    const reino = params.get('reino'), fundo = params.get('nivel') === 'subterraneo', cidade = `baixo/${params.get('cidade')}`, em = params.get('em');
    const direto = ['relevo', 'caminho', 'entrada'].map(t => params.has(t) && `${t}/${params.get(t)}`).find(c => c && (marcos.has(c) || caminhos.has(c) || c.startsWith('entrada/') && reinoDe.has(c.split('/')[1])));
    const inicial = direto || (porCidade.has(cidade) ? cidade : params.get('lugar') === LUA.split('/')[1] ? LUA : reinoDe.has(reino) ? (fundo ? cidadeSob(reino).chave : T.reinos[reino].locais[em] && em !== capitalDe(reino) ? `local/${reino}/${em}` : `reino/${reino}`) : '');
    espera.classList.add('saiu');
    pagina.classList.add('pronto');
    setTimeout(() => { espera.hidden = true; }, 700);
    setTimeout(() => pagina.classList.add('sabe'), 11000);
    if (fundo) await trocarNivel('subterraneo').catch(() => {});
    if (inicial) { const ver = params.get('ver'); await abrir(inicial, !ver); if (ver) verRuas(inicial, ver); }
    else { pintarPainel(); verTudo(calmo ? 0 : 2.2); }
})();
