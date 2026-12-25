(function () {
    const A = window.Aedros;
    const G = A.geometria;
    const { PI, max, min, abs, round } = Math;

    const TELHADOS = {
        barro: ['#b4694b', '#a65a40', '#bf7a58', '#985641', '#c08862'],
        palha: ['#b79a63', '#a98a54', '#c2a873', '#9d8150', '#cbb07c'],
        pedra: ['#8d8f92', '#7f8388', '#9a9a98', '#74797f', '#a6a49e'],
        taipa: ['#d6b382', '#c9a472', '#dfc094', '#bf9a69', '#e4c9a1'],
        fundo: ['#a78a61', '#94795a', '#b69a6d', '#877055', '#9f8f78']
    };
    const PAPEIS = {
        cima: { mesa: '#17242d', folha: '#ead9b1', moldura: '#6b4a26', rua: '#f3e6c4', via: '#f8e3a8', margem: '#7a5a34', quadra: '#dcc697', quintal: ['#cfc48c', '#c4bf85', '#d8c995', '#bdb97f'], campo: ['#d8cb8d', '#c8c587', '#e0cf98', '#b9bf83'], sulco: '#8d7f45', agua: '#a5c3c2', onda: '#5f8d95', tinta: '#38250f', halo: '#f3e6c6', copa: ['#8da05c', '#7d9352', '#9dac67'], tronco: '#4b4a22', muro: '#7d6a50', parede: '#cdb78d', praca: '#f6ebcf', sombra: '#38250f55', rota: '#a3231a', bairro: '#6b451c' },
        baixo: { mesa: '#0b1014', folha: '#262d33', moldura: '#8a6fb8', rua: '#5d594f', via: '#776c53', margem: '#0d1114', quadra: '#474743', quintal: ['#46513f', '#4b573f', '#41503f', '#525b42'], campo: ['#46513f', '#4b573f', '#41503f', '#525b42'], sulco: '#6f8f58', agua: '#1f6470', onda: '#6fd3d6', tinta: '#0b0f12', halo: '#12181c', copa: ['#7fb3a0', '#9a86c9', '#c9b36a'], tronco: '#12181c', muro: '#8d8876', parede: '#39403f', praca: '#746c5a', sombra: '#00000080', rota: '#ff9d5c', bairro: '#d9c8ff', chao: '#3a4044', risca: '#3a444c' }
    };
    const SOLOS = { mata: { folha: '#e2d9ab' }, serra: { folha: '#e6d6b3' }, neve: { folha: '#e9e6da', copa: ['#6d8b74', '#5f7d69', '#7f9b85'], campo: ['#dfdcc6', '#e7e2cf', '#d3d3bd', '#e4dfc8'] }, areia: { folha: '#f0dcae', quadra: '#e3c894', copa: ['#9aa35c', '#8c9850', '#a9ad69'] }, mangue: { folha: '#d9d3a6', copa: ['#6f8d5b', '#7d9a62', '#64824f'] } };
    const telhadoDe = p => TELHADOS[p.baixo ? 'fundo' : { neve: 'pedra', areia: 'taipa', serra: p.forma ? 'palha' : 'pedra' }[p.solo] || (p.forma ? 'palha' : 'barro')];
    const LETRA = { via: [15, 600], praca: [14, 600], cais: [14, 600], estrada: [14, 600], rua: [13, 600], escada: [13, 600] };

    // Sem closePath, que fica lento com milhares de casas no mesmo traço: volta ao começo e repete o primeiro lado.
    const tracar = (caminho, pontos, fechar = true) => {
        pontos.forEach((p, i) => i ? caminho.lineTo(p[0], p[1]) : caminho.moveTo(p[0], p[1]));
        if (fechar) for (const p of pontos.slice(0, 2)) caminho.lineTo(p[0], p[1]);
        return caminho;
    };
    const juntar = (lista, fechar) => lista.reduce((c, p) => tracar(c, p, fechar), new Path2D());

    function telhados(casas) {
        const claros = new Path2D(), cumes = new Path2D();
        for (const { p } of casas) {
            if (p.length !== 4) continue;
            const m = p.map((q, i) => G.entre(q, p[(i + 1) % 4], .5));
            const k = G.dist(p[0], p[1]) + G.dist(p[2], p[3]) > G.dist(p[1], p[2]) + G.dist(p[3], p[0]) ? 1 : 0;
            const [a, b] = [m[k], m[k + 2]];
            const lado = k ? [p[2], p[3]] : [p[1], p[2]];
            tracar(claros, [a, ...lado, b]);
            tracar(cumes, [a, b], false);
        }
        return { claros, cumes };
    }
    function sulcar(campos) {
        const c = new Path2D();
        for (const { p, a } of campos) {
            const n = [-Math.sin(a), Math.cos(a)], valores = p.map(q => q[0] * n[0] + q[1] * n[1]);
            const de = min(...valores), ate = max(...valores), passo = max(3.4, (ate - de) / 14);
            for (let v = de + passo * .6; v < ate; v += passo) {
                const cortes = [];
                p.forEach((q, i) => { const j = (i + 1) % p.length, x = valores[i] - v, y = valores[j] - v; if (x * y < 0) cortes.push(G.entre(q, p[j], x / (x - y))); });
                if (cortes.length === 2) tracar(c, cortes, false);
            }
        }
        return c;
    }
    const porTom = (lista, tons, de = c => c.p) => tons.map((_, t) => juntar(lista.filter(c => c.tom === t).map(de)));

    function preparar(planta) {
        const cor = { ...PAPEIS[planta.baixo ? 'baixo' : 'cima'], ...(planta.baixo ? {} : SOLOS[planta.solo]) };
        const tons = telhadoDe(planta);
        const puxados = planta.casas.filter(c => c.puxado).map(c => ({ p: c.puxado, tom: c.tom }));
        const casas = [...puxados, ...planta.casas];
        const cidade = planta.solos.length > 0;
        const { claros, cumes } = telhados(casas);
        const f = {
            cor, tons, cidade, claros, cumes,
            solo: juntar(planta.solos.map(s => s.p)), quadras: juntar(planta.quarteiroes), casas: porTom(casas, tons), todas: juntar(casas.map(c => c.p)),
            campos: porTom(planta.campos, cor.campo), sulcos: sulcar([...planta.campos, ...(planta.quintais || [])]), quintais: porTom(planta.quintais || [], cor.quintal),
            agua: juntar(planta.aguas), costa: juntar(planta.costas, false), rio: planta.rio && juntar([planta.rio.linha], false),
            muros: juntar(planta.muros, false), gruta: planta.gruta && juntar([planta.gruta]),
            vias: planta.vias.map(v => ({ v, c: tracar(new Path2D(), cidade && v.classe !== 'praca' ? v.linha : G.suavizar(v.linha, 1), v.classe === 'praca') }))
        };
        const copas = cor.copa.map(() => new Path2D()), luz = new Path2D();
        for (const [x, y, r, t] of planta.arvores) {
            const c = copas[t];
            if (planta.solo === 'neve' || planta.solo === 'serra') { tracar(c, [[x, y - r * 1.7], [x + r, y + r * .7], [x - r, y + r * .7]]); continue; }
            if (planta.baixo) { c.moveTo(x + r, y); c.arc(x, y, r, 0, PI, true); c.lineTo(x + r, y); continue; }
            for (const [dx, dy, k] of [[0, 0, 1], [r * .7, r * .25, .7], [-r * .65, r * .3, .65]]) { c.moveTo(x + dx + r * k, y + dy); c.arc(x + dx, y + dy, r * k, 0, PI * 2); }
            luz.moveTo(x - r * .1, y - r * .3);
            luz.arc(x - r * .3, y - r * .3, r * .35, 0, PI * 2);
        }
        return Object.assign(f, { copas, luz });
    }

    let _grao;
    function grao() {
        if (_grao) return _grao;
        const c = document.createElement('canvas');
        c.width = c.height = 220;
        const x = c.getContext('2d'), rng = G.sorte('papel');
        for (let i = 0; i < 1500; i++) {
            x.fillStyle = rng() < .5 ? '#fff' : '#3a2508';
            x.globalAlpha = rng() * .055;
            const r = rng() < .9 ? rng() * 1.6 : rng() * 16;
            x.beginPath();
            x.ellipse(rng() * 220, rng() * 220, r, r * (.3 + rng() * .7), rng() * 3, 0, PI * 2);
            x.fill();
        }
        return _grao = c;
    }

    A.telaDaPlanta = (el, { escolher, sair, esquerda, topo }) => {
        el.innerHTML = '<canvas aria-hidden="true"></canvas><div class="p-pinos"></div>';
        const [tela, camada] = el.children;
        const x = tela.getContext('2d');
        const calmo = matchMedia('(prefers-reduced-motion: reduce)');
        const SOBRA = 180;
        const vista = { x: 0, y: 0, k: 1 };
        let planta = null, f = null, area = null, ativo = null, rota = null, filtro = null, pintado = null, pendente = 0, assento = 0, voo = 0, botoes = [], medidas = new Map();

        const minimo = () => min(area.util, area.alto - area.topo) / (planta.L * 2.16);
        const maximo = () => 11;
        function medir() {
            const r = el.getBoundingClientRect();
            const e = esquerda();
            area = { r, esquerda: e, topo: topo(), util: r.width - e, alto: r.height, meio: e + (r.width - e) / 2, dpr: min(2, devicePixelRatio || 1) };
            area.centro = area.topo + (area.alto - area.topo) / 2;
            tela.width = round((r.width + 2 * SOBRA) * area.dpr);
            tela.height = round((r.height + 2 * SOBRA) * area.dpr);
            tela.style.width = `${r.width + 2 * SOBRA}px`;
            tela.style.height = `${r.height + 2 * SOBRA}px`;
            pintado = null;
        }
        const origem = () => [area.meio - vista.x * vista.k, area.centro - vista.y * vista.k];
        function desenhar() {
            pendente = 0;
            if (!planta || !area.r.width) return;
            const folga = planta.L * 1.05;
            vista.k = max(minimo(), min(maximo(), vista.k));
            vista.x = max(-folga, min(folga, vista.x));
            vista.y = max(-folga, min(folga, vista.y));
            const [ox, oy] = origem();
            camada.style.transform = `translate(${ox}px, ${oy}px)`;
            if (camada._k !== vista.k) {
                camada._k = vista.k;
                for (const b of botoes) b.el.style.transform = `translate(${b.p[0] * vista.k}px, ${b.p[1] * vista.k}px)`;
            }
            clearTimeout(assento);
            if (pintado) {
                const r = vista.k / pintado.k, dx = ox - pintado.ox * r - SOBRA * r, dy = oy - pintado.oy * r - SOBRA * r;
                tela.style.transform = `translate(${dx}px, ${dy}px) scale(${r})`;
                const cobre = r > .6 && r < 1.7 && dx <= 0 && dy <= 0 && dx + (area.r.width + 2 * SOBRA) * r >= area.r.width && dy + (area.alto + 2 * SOBRA) * r >= area.alto;
                if (cobre) { assento = setTimeout(pintar, 110); return; }
            }
            pintar(Boolean(pintado));
        }
        const pedir = () => { pendente ||= requestAnimationFrame(desenhar); };

        function pintar(andando = false) {
            if (andando === true) assento = setTimeout(pintar, 110);
            const { k } = vista, d = area.dpr, [ox, oy] = origem(), { cor } = f, L = planta.L;
            pintado = { k, ox, oy };
            tela.style.transform = `translate(${-SOBRA}px, ${-SOBRA}px)`;
            x.setTransform(1, 0, 0, 1, 0, 0);
            x.fillStyle = cor.mesa;
            x.fillRect(0, 0, tela.width, tela.height);
            x.setTransform(d * k, 0, 0, d * k, (ox + SOBRA) * d, (oy + SOBRA) * d);
            x.lineJoin = x.lineCap = 'round';
            const px = 1 / k;
            const borda = L * 1.045;
            x.fillStyle = '#0007';
            x.fillRect(-borda + 5 * px, -borda + 8 * px, borda * 2, borda * 2);
            x.fillStyle = cor.folha;
            x.fillRect(-borda, -borda, borda * 2, borda * 2);
            x.save();
            x.beginPath();
            x.rect(-L, -L, 2 * L, 2 * L);
            x.clip();
            terreno(px);
            construcoes(px);
            x.restore();
            papel(d, k, ox, oy, borda);
            x.lineWidth = 2.4 * px;
            x.strokeStyle = cor.moldura;
            x.strokeRect(-L, -L, 2 * L, 2 * L);
            x.lineWidth = px;
            x.strokeRect(-borda + 3 * px, -borda + 3 * px, borda * 2 - 6 * px, borda * 2 - 6 * px);
            if (rota) riscarRota(px);
            if (andando !== true) escrever(d);
        }
        function papel(d, k, ox, oy, borda) {
            x.save();
            x.setTransform(d, 0, 0, d, (ox + SOBRA) * d, (oy + SOBRA) * d);
            x.globalAlpha = planta.baixo ? .5 : .85;
            x.fillStyle = x.createPattern(grao(), 'repeat');
            x.fillRect(-borda * k, -borda * k, 2 * borda * k, 2 * borda * k);
            x.restore();
        }
        function terreno(px) {
            const { cor } = f, grosso = v => max(v, px * .7);
            if (planta.baixo) {
                x.strokeStyle = cor.risca;
                x.lineWidth = grosso(.6);
                x.beginPath();
                for (let i = -2 * planta.L; i < 2 * planta.L; i += planta.L / 34) { x.moveTo(i, -planta.L); x.lineTo(i + planta.L * .7, planta.L); }
                x.stroke();
                x.fillStyle = cor.chao;
                for (const { v, c } of f.vias) if (v.classe === 'estrada') { x.strokeStyle = cor.tinta; x.lineWidth = v.larg + 15; x.stroke(c); x.strokeStyle = cor.chao; x.lineWidth = v.larg + 12; x.stroke(c); }
                x.strokeStyle = cor.tinta;
                x.lineWidth = planta.L * .022;
                x.stroke(f.gruta);
                x.fill(f.gruta);
            }
            cor.campo.forEach((c, i) => { x.fillStyle = c; x.fill(f.campos[i]); });
            cor.quintal.forEach((c, i) => { x.fillStyle = c; x.fill(f.quintais[i]); });
            if (px < 1.6) { x.strokeStyle = cor.sulco; x.globalAlpha = .38; x.lineWidth = max(.45, px * .5); x.stroke(f.sulcos); x.globalAlpha = 1; }
            x.save();
            if (f.gruta) x.clip(f.gruta);
            x.fillStyle = cor.agua;
            x.fill(f.agua);
            x.save();
            x.clip(f.agua);
            for (const [larg, alfa] of [[34, .16], [20, .22], [9, .3]]) { x.strokeStyle = cor.onda; x.globalAlpha = alfa; x.lineWidth = larg; x.stroke(f.costa); }
            x.restore();
            x.globalAlpha = 1;
            x.strokeStyle = cor.tinta;
            x.lineWidth = grosso(.9);
            x.stroke(f.costa);
            x.restore();
            if (f.rio) {
                x.strokeStyle = cor.tinta;
                x.lineWidth = planta.rio.larg + 1.8;
                x.stroke(f.rio);
                x.strokeStyle = cor.agua;
                x.lineWidth = planta.rio.larg;
                x.stroke(f.rio);
                x.strokeStyle = cor.onda;
                x.globalAlpha = .35;
                x.lineWidth = planta.rio.larg * .3;
                x.stroke(f.rio);
                x.globalAlpha = 1;
            }
            const faixas = f.vias.filter(({ v }) => !f.cidade ? v.classe !== 'praca' : v.classe === 'estrada');
            x.strokeStyle = cor.margem;
            x.globalAlpha = planta.baixo ? .8 : .5;
            for (const { v, c } of faixas) { x.lineWidth = v.larg + max(1.1, px * 1.4); x.stroke(c); }
            x.globalAlpha = 1;
            for (const { v, c } of faixas) { x.strokeStyle = v.classe === 'via' || v.classe === 'estrada' ? cor.via : cor.rua; x.lineWidth = v.larg; x.stroke(c); }
        }
        function construcoes(px) {
            const { cor, tons } = f, fino = max(.42, px * .55);
            if (f.cidade) {
                x.fillStyle = cor.rua;
                x.strokeStyle = cor.rua;
                x.lineWidth = 1;
                x.fill(f.solo);
                x.stroke(f.solo);
                for (const { v, c } of f.vias) if (v.classe === 'via') { x.strokeStyle = cor.via; x.lineWidth = 7.5; x.stroke(c); }
                x.fillStyle = cor.quadra;
                x.fill(f.quadras);
            }
            if (planta.praca) {
                x.fillStyle = cor.praca;
                x.strokeStyle = cor.margem;
                x.lineWidth = fino;
                const c = tracar(new Path2D(), planta.praca);
                x.fill(c);
                x.stroke(c);
                fonte(G.centro(planta.praca), px);
            }
            for (const p of planta.piers) retangulo(p.p, p.a, p.c, p.larg, cor.parede, cor.tinta, fino);
            for (const p of planta.pontes) retangulo(G.polar(-p.c / 2, p.a, p.p), p.a, p.c, p.larg, cor.via, cor.tinta, max(.8, px));
            x.save();
            x.translate(1.1, 1.5);
            x.fillStyle = cor.sombra;
            x.fill(f.todas);
            x.restore();
            tons.forEach((c, i) => { x.fillStyle = c; x.fill(f.casas[i]); });
            if (px < .9) {
                x.fillStyle = '#ffffff2b';
                x.fill(f.claros);
                x.strokeStyle = cor.tinta;
                x.globalAlpha = .5;
                x.lineWidth = .3;
                x.stroke(f.cumes);
                x.globalAlpha = 1;
            }
            x.strokeStyle = cor.tinta;
            x.lineWidth = fino;
            x.globalAlpha = px > 1.4 ? .45 : .8;
            x.stroke(f.todas);
            x.globalAlpha = 1;
            for (const p of planta.pinos) if (p.casa && (!p.comum || p === ativo)) realcar(p.casa.p, p, px);
            for (const t of planta.fortes) forte(t, px);
            cor.copa.forEach((c, i) => { x.fillStyle = c; x.fill(f.copas[i]); x.strokeStyle = cor.tronco; x.globalAlpha = .6; x.lineWidth = max(.35, px * .4); x.stroke(f.copas[i]); x.globalAlpha = 1; });
            x.fillStyle = '#ffffff30';
            x.fill(f.luz);
            if (planta.muros.length) {
                x.setLineDash(planta.palicada ? [2.4, 1.1] : []);
                x.lineCap = 'butt';
                x.strokeStyle = cor.tinta;
                x.lineWidth = planta.palicada ? 3.2 : 6.4;
                x.stroke(f.muros);
                x.strokeStyle = cor.muro;
                x.lineWidth = planta.palicada ? 2 : 4.6;
                x.stroke(f.muros);
                x.setLineDash([]);
                x.lineCap = 'round';
                for (const t of planta.torres) disco(t, 5.2, cor.muro, cor.tinta, max(.8, px * .7));
                if (!planta.palicada) for (const g of planta.portoes) {
                    disco(g.p, 6.4, cor.via, cor.tinta, max(.8, px * .7));
                    for (const l of [-1, 1]) disco(G.polar(8, g.a + PI / 2 * l, g.p), 4.6, cor.muro, cor.tinta, max(.8, px * .7));
                }
            }
        }
        function realcar(p, pino, px) {
            const c = tracar(new Path2D(), p);
            x.fillStyle = pino === ativo ? '#ffcf4d' : COR_DA_CATEGORIA[pino.cat];
            x.globalAlpha = pino === ativo ? 1 : .72;
            x.fill(c);
            x.globalAlpha = 1;
            x.strokeStyle = f.cor.tinta;
            x.lineWidth = pino === ativo ? max(1.2, px * 2) : max(.5, px * .8);
            x.stroke(c);
        }
        function retangulo(p, a, comp, larg, cheio, traco, grosso) {
            x.save();
            x.translate(p[0], p[1]);
            x.rotate(a);
            x.fillStyle = cheio;
            x.fillRect(0, -larg / 2, comp, larg);
            x.strokeStyle = traco;
            x.lineWidth = grosso;
            x.strokeRect(0, -larg / 2, comp, larg);
            x.restore();
        }
        function disco(p, r, cheio, traco, grosso) {
            x.beginPath();
            x.arc(p[0], p[1], r, 0, PI * 2);
            x.fillStyle = cheio;
            x.fill();
            x.strokeStyle = traco;
            x.lineWidth = grosso;
            x.stroke();
        }
        function fonte(p, px) {
            const r = planta.forma ? 2.2 : 4.4;
            disco(p, r, f.cor.parede, f.cor.tinta, max(.5, px * .7));
            disco(p, r * .58, f.cor.agua, f.cor.tinta, max(.3, px * .4));
        }
        function forte({ patio, torre }, px) {
            const { cor } = f, c = tracar(new Path2D(), patio), t = tracar(new Path2D(), torre);
            x.fillStyle = cor.praca;
            x.fill(c);
            x.strokeStyle = cor.tinta;
            x.lineWidth = 5;
            x.stroke(c);
            x.strokeStyle = cor.muro;
            x.lineWidth = 3.4;
            x.stroke(c);
            x.fillStyle = '#8b6b9c';
            x.fill(t);
            x.strokeStyle = cor.tinta;
            x.lineWidth = max(1, px);
            x.stroke(t);
            for (const p of patio) disco(p, 4.4, cor.muro, cor.tinta, max(.8, px * .7));
            for (const p of torre) disco(p, 3.4, cor.parede, cor.tinta, max(.7, px * .6));
        }
        function riscarRota(px) {
            const c = tracar(new Path2D(), G.suavizar(rota.pontos, 1), false);
            x.strokeStyle = f.cor.halo;
            x.lineWidth = max(3.4, 8 * px);
            x.stroke(c);
            x.strokeStyle = f.cor.rota;
            x.lineWidth = max(1.8, 4.2 * px);
            x.setLineDash([max(.1, .1 * px), max(4, 9 * px)]);
            x.stroke(c);
            x.setLineDash([]);
        }

        const larguraDe = (texto, fonte) => {
            const chave = `${fonte}|${texto}`;
            if (!medidas.has(chave)) { x.font = fonte; medidas.set(chave, [...texto].map((_, i, l) => x.measureText(l.slice(0, i + 1).join('')).width)); }
            return medidas.get(chave);
        };
        function escrever(d) {
            const [ox, oy] = origem(), { k } = vista, { cor } = f;
            x.setTransform(d, 0, 0, d, SOBRA * d, SOBRA * d);
            x.textBaseline = 'middle';
            x.textAlign = 'center';
            const cabe = (a, b, c, e) => c > -SOBRA && a < area.r.width + SOBRA && e > -SOBRA && b < area.alto + SOBRA;
            const caixas = arrumarPinos(ox, oy, k, cabe);
            const bate = (a, b, c, e) => caixas.some(q => q[0] < c && q[2] > a && q[1] < e && q[3] > b);
            const letra = (texto, px, py) => { x.strokeText(texto, px, py); x.fillText(texto, px, py); };
            x.lineJoin = 'round';

            const topo = oy - planta.L * k;
            x.fillStyle = cor.bairro;
            x.strokeStyle = cor.halo;
            const livre = !planta.saidas.some(o => abs(o.p[0]) < planta.L * .5 && o.p[1] < -planta.L * .7);
            if (livre && planta.L * 2 * k > 420) {
                x.font = `400 ${limitar(planta.L * k * .05, 15, 26)}px Metamorphous`;
                x.lineWidth = 5;
                letra(planta.nome, ox, topo + limitar(planta.L * k * .07, 24, 40));
            }
            for (const b of planta.bairros) {
                const px = b.c[0] * k + ox, py = b.c[1] * k + oy;
                if (k > 2.4) continue;
                const tam = limitar(planta.R * k * .055, 13, 20), fonteDoBairro = `700 ${tam}px Almendra`;
                x.font = fonteDoBairro;
                x.letterSpacing = '2px';
                const l = x.measureText(b.nome).width / 2 + 4;
                if (cabe(px - l, py - tam, px + l, py + tam) && !bate(px - l, py - tam * .7, px + l, py + tam * .7)) {
                    x.lineWidth = 5;
                    letra(b.nome, px, py);
                    caixas.push([px - l, py - tam * .7, px + l, py + tam * .7]);
                }
                x.letterSpacing = '0px';
            }
            x.fillStyle = planta.baixo ? '#f1e6cc' : cor.tinta;
            const ordem = f.vias.map(o => o.v).filter(v => v.nome && v.classe !== 'praca').sort((a, b) => PRIORIDADE[a.classe] - PRIORIDADE[b.classe] || b.comp - a.comp);
            const praca = planta.vias.find(v => v.classe === 'praca');
            if (praca?.nome) {
                const c = G.centro(praca.linha), px = c[0] * k + ox, py = c[1] * k + oy + 14;
                x.font = '600 italic 14px Literata';
                const l = x.measureText(praca.nome).width / 2 + 4;
                if (planta.R * k > 90 && !bate(px - l, py - 9, px + l, py + 9)) { x.lineWidth = 4; letra(praca.nome, px, py); caixas.push([px - l, py - 9, px + l, py + 9]); }
            }
            for (const v of ordem) naRua(v, ox, oy, k, cabe, bate, caixas);
            escalaDaFolha(ox, oy, k, letra);
        }
        function naRua(v, ox, oy, k, cabe, bate, caixas) {
            const [tam, peso] = LETRA[v.classe];
            const fonteDaRua = `${peso} italic ${tam}px Literata`;
            const larg = larguraDe(v.nome, fonteDaRua), total = larg[larg.length - 1];
            const dentro = v.classe === 'estrada' ? v.linha.filter(p => max(abs(p[0]), abs(p[1])) < planta.L) : v.linha;
            if (dentro.length < 2) return;
            let linha = G.suavizar(dentro.map(p => [p[0] * k + ox, p[1] * k + oy]), 1);
            const comp = G.comprimento(linha);
            if (comp < total + 14) return;
            const vezes = max(1, Math.floor(comp / 720));
            for (let i = 0; i < vezes; i++) {
                const meio = comp * (i + .5) / vezes;
                let inicio = meio - total / 2;
                const a = G.noComprimento(linha, inicio).p, b = G.noComprimento(linha, inicio + total).p;
                let usada = linha;
                if (a[0] > b[0]) { usada = linha.slice().reverse(); inicio = comp - meio - total / 2; }
                const letras = [...v.nome].map((c, j) => { const w = larg[j] - (larg[j - 1] || 0); return [c, G.noComprimento(usada, inicio + (larg[j - 1] || 0) + w / 2)]; });
                if (!letras.some(([, q]) => cabe(q.p[0], q.p[1], q.p[0], q.p[1]))) continue;
                const curva = letras.some(([, q], j) => j && G.abertura(q.a, letras[j - 1][1].a) > .75);
                const marcas = letras.filter((_, j) => j % 2 === 0).map(([, q]) => [q.p[0] - 7, q.p[1] - 7, q.p[0] + 7, q.p[1] + 7]);
                if (curva || marcas.some(m => bate(...m))) continue;
                caixas.push(...marcas);
                x.font = fonteDaRua;
                x.strokeStyle = f.cor.halo;
                x.lineWidth = 3.4;
                for (const passe of ['strokeText', 'fillText']) for (const [c, q] of letras) {
                    x.save();
                    x.translate(q.p[0], q.p[1]);
                    x.rotate(q.a);
                    x[passe](c, 0, 0);
                    x.restore();
                }
            }
        }
        function escalaDaFolha(ox, oy, k, letra) {
            const metros = [10, 20, 50, 100, 200, 500].find(m => m * k > 70) || 500;
            const c = metros * k, placa = oy + planta.L * k < area.alto && planta.saidas.some(o => o.p[0] < 0 && o.p[1] > planta.L * .78), px = max(area.esquerda + 16, placa ? min(ox + planta.L * k, area.r.width - 84) - c - 16 : ox - planta.L * k + 16), py = min(area.alto - 18, oy + planta.L * k - 18);
            x.strokeStyle = f.cor.tinta;
            x.lineWidth = 1.2;
            for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? f.cor.halo : planta.baixo ? '#d9c8ff' : f.cor.tinta; x.fillRect(px + c / 4 * i, py, c / 4, 5); x.strokeRect(px + c / 4 * i, py, c / 4, 5); }
            x.fillStyle = planta.baixo ? '#f1e6cc' : f.cor.tinta;
            x.strokeStyle = f.cor.halo;
            x.lineWidth = 3.4;
            x.font = '700 13px Alegreya Sans';
            letra(`${metros} metros`, px + c / 2, py - 9);
        }

        const PRIORIDADE = { via: 0, cais: 1, estrada: 2, rua: 3, escada: 3 };
        const PESO = { Especial: 0, Importante: 1, Relevante: 2, Comum: 3 };
        const peso = b => b.pino === ativo && ativo ? -2 : b.saida ? -1 : b.pino.comum ? 6 : PESO[b.pino.reg.nivel] ?? 3;
        const visivel = b => b.saida || (filtro ? filtro.has(b.pino.cat) : !b.pino.comum || vista.k > 1.5 || b.pino === ativo);
        function arrumarPinos(ox, oy, k, cabe) {
            const postos = [], nomes = [];
            const perto = botoes.filter(b => b.saida || k * planta.R > 60).slice().sort((a, b) => peso(a) - peso(b));
            for (const b of botoes) if (!perto.includes(b)) b.el.className = 'p-pino sumido';
            const caixas = [];
            const bate = (l, a, y, c, d, dono) => l.some(q => q[4] !== dono && q[0] < c && q[2] > a && q[1] < d && q[3] > y);
            const alfinetes = perto.filter(b => b.pino && visivel(b)).map(b => [b.p[0] * k + ox, b.p[1] * k + oy, b.pino.comum ? 7 : 15]);
            for (const b of perto) {
                let px = b.p[0] * k + ox, py = b.p[1] * k + oy;
                const meio = b.saida ? [b.largura / 2, 15] : [15, 15];
                if (b.saida) {
                    const dentro = px > area.esquerda - 20 && px < area.r.width + 20;
                    const direita = area.r.width - (py > area.alto - 170 ? 68 : 6);
                    const dx = dentro ? max(area.esquerda + 6 + meio[0] - px, min(0, direita - meio[0] - px)) : 0;
                    const naFolha = dy => !dy || abs(py + dy - oy) < planta.L * k - 10;
                    const cobre = dy => alfinetes.some(([x, y, r]) => abs(x - px - dx) < meio[0] + r && abs(y - py - dy) < 15 + r) || postos.some(q => q[0] < px + dx + meio[0] && q[2] > px + dx - meio[0] && q[1] < py + dy + 15 && q[3] > py + dy - 15);
                    const dy = dentro ? [0, -16, 16, -30, 30, -44, 44].find(d => naFolha(d) && !cobre(d)) ?? 0 : 0;
                    b.el.style.margin = `${dy}px 0 0 ${dx}px`;
                    px += dx;
                    py += dy;
                }
                b.estado = 'sumido';
                if (visivel(b) && cabe(px - 60, py - 30, px + 60, py + 40)) {
                    const junto = bate(postos, px - meio[0] + 3, py - meio[1] + 3, px + meio[0] - 3, py + meio[1] - 3, b);
                    b.estado = !junto || b.pino && b.pino === ativo ? 'inteiro' : b.pino && !b.pino.comum || filtro ? 'ponto' : 'sumido';
                    if (b.estado === 'inteiro') { const q = [px - meio[0], py - meio[1], px + meio[0], py + meio[1], b]; postos.push(q); caixas.push(q); }
                }
                if (b.estado === 'ponto') caixas.push([px - 7, py - 7, px + 7, py + 7, b]);
                b.tela = [px, py];
            }
            for (const b of perto) {
                let comNome = b.saida;
                if (b.estado === 'inteiro' && b.pino) {
                    const [px, py] = b.tela, l = b.largura / 2 + 3;
                    const direita = area.r.width - (py > area.alto - 190 ? 68 : 4);
                    const dx = px > area.esquerda && px < area.r.width ? max(area.esquerda + 4 + l - px, min(0, direita - l - px)) : 0;
                    const q = [px + dx - l, py + 14, px + dx + l, py + 32, b];
                    b.el.lastElementChild.style.marginLeft = `${dx}px`;
                    comNome = b.pino === ativo || !bate(caixas, ...q.slice(0, 4), b);
                    if (comNome) { caixas.push(q); nomes.push(q); }
                }
                b.el.className = `p-pino ${b.estado}${comNome ? '' : ' sem-nome'}${b.saida ? ' saida' : ''}${b.pino?.comum ? ' comum' : ''}${b.pino && b.pino === ativo ? ' ativo' : ''}`;
            }
            return caixas;
        }
        const limitar = (v, a, b) => max(a, min(b, v));

        function criarBotoes() {
            const seta = a => `<span class="p-seta" style="transform:rotate(${(a * 180 / PI).toFixed(0)}deg)"></span>`;
            const lista = [...planta.pinos.map(p => ({ pino: p, p: p.p })), ...planta.saidas.map(s => ({ saida: s, p: s.p }))];
            camada.innerHTML = lista.map((b, i) => b.pino
                ? `<button type="button" class="p-pino" data-i="${i}" data-cat="${b.pino.cat}" aria-label="${A.esc(`${b.pino.nome}, ${b.pino.tipo}`)}"><i>${A.simbolo(A.simboloDoServico(b.pino.tipo))}</i><b>${A.esc(b.pino.nome)}</b></button>`
                : `<button type="button" class="p-pino saida" data-i="${i}" aria-label="${A.esc(`Ir para ${b.saida.nome}`)}"><b>${b.saida.barco ? 'Barco para' : 'Para'} ${A.esc(b.saida.nome)}</b>${seta(b.saida.a)}</button>`).join('');
            botoes = lista.map((b, i) => ({ ...b, el: camada.children[i] }));
            for (const b of botoes) b.largura = (b.saida ? b.el : b.el.lastElementChild).offsetWidth;
            camada._k = null;
        }

        function voar(ate) {
            cancelAnimationFrame(voo);
            const de = { ...vista };
            ate.k = max(minimo(), min(maximo(), ate.k));
            if (calmo.matches) { Object.assign(vista, ate); return pedir(); }
            const t0 = performance.now();
            const passo = t => {
                const p = min(1, (t - t0) / 480), s = 1 - (1 - p) ** 3;
                vista.k = de.k * (ate.k / de.k) ** s;
                for (const c of ['x', 'y']) vista[c] = de[c] + (ate[c] - de[c]) * s;
                desenhar();
                if (p < 1) voo = requestAnimationFrame(passo);
            };
            voo = requestAnimationFrame(passo);
        }
        function ampliar(fator, cx, cy) {
            if (!planta) return;
            if (fator < 1 && vista.k <= minimo() * 1.001) return sair();
            const px = (cx === undefined ? area.meio : cx - area.r.left) - area.meio, py = (cy === undefined ? area.centro : cy - area.r.top) - area.centro;
            const antes = vista.k;
            vista.k = max(minimo(), min(maximo(), vista.k * fator));
            vista.x += px / antes - px / vista.k;
            vista.y += py / antes - py / vista.k;
            pedir();
        }
        const tudo = () => voar({ x: 0, y: 0, k: minimo() });
        const gestos = A.gestos(el, { pegar: () => cancelAnimationFrame(voo), mover: (dx, dy) => { vista.x -= dx / vista.k; vista.y -= dy / vista.k; pedir(); }, ampliar, tudo });

        el.addEventListener('click', e => {
            if (!planta || gestos.arrastou()) return;
            const b = botoes[e.target.closest('.p-pino')?.dataset.i];
            if (b) return escolher(b.pino ? { pino: b.pino } : { saida: b.saida });
            area.r = el.getBoundingClientRect();
            const [ox, oy] = origem();
            const p = [(e.clientX - area.r.left - ox) / vista.k, (e.clientY - area.r.top - oy) / vista.k];
            const casa = vista.k > .8 && planta.casas.find(c => c.pino && G.dentro(c.p, p));
            if (casa) return escolher({ pino: casa.pino });
            const perto = planta.vias.map(v => [G.naLinha(p, v.linha).d - v.larg / 2, v]).sort((a, b) => a[0] - b[0])[0];
            if (perto && perto[1].nome && perto[0] * vista.k < 9) escolher({ via: perto[1] });
        });
        el.addEventListener('focusin', e => {
            const b = botoes[e.target.closest?.('.p-pino')?.dataset.i];
            if (b && e.target.matches(':focus-visible')) voar({ x: b.p[0], y: b.p[1], k: vista.k });
        });

        return {
            medir: () => { medir(); if (planta) { desenhar(); } },
            abrir(nova, enquadrar = true) {
                planta = nova;
                f = preparar(planta);
                ativo = rota = filtro = pintado = null;
                medir();
                criarBotoes();
                if (enquadrar) Object.assign(vista, { x: 0, y: 0, k: minimo() });
                desenhar();
            },
            fechar() { planta = null; camada.innerHTML = ''; botoes = []; },
            filtrar(categorias) { filtro = categorias && categorias.size ? categorias : null; pintado = null; pedir(); },
            marcar(pino, voarAte = true) {
                ativo = pino;
                pintado = null;
                if (pino && voarAte) voar({ x: pino.p[0], y: pino.p[1], k: max(vista.k, min(3.2, 1100 / planta.L)) }); else pedir();
            },
            verRua(via) {
                const xs = via.linha.map(p => p[0]), ys = via.linha.map(p => p[1]);
                const l = max(max(...xs) - min(...xs), 40), h = max(max(...ys) - min(...ys), 40);
                voar({ x: (max(...xs) + min(...xs)) / 2, y: (max(...ys) + min(...ys)) / 2, k: min(3.4, min(area.util / l, area.alto / h) * .62) });
            },
            riscar(nova) {
                rota = nova;
                pintado = null;
                if (!nova) return pedir();
                const xs = nova.pontos.map(p => p[0]), ys = nova.pontos.map(p => p[1]);
                voar({ x: (max(...xs) + min(...xs)) / 2, y: (max(...ys) + min(...ys)) / 2, k: min(3.4, min(area.util / (max(...xs) - min(...xs) + 40), area.alto / (max(...ys) - min(...ys) + 40)) * .72) });
            },
            ampliar: fator => voar({ x: vista.x, y: vista.y, k: vista.k * fator }),
            noMinimo: () => vista.k <= minimo() * 1.001,
            tudo, vista
        };
    };

    const COR_DA_CATEGORIA = { comer: '#d98a3a', comprar: '#4f8fae', fazer: '#7a9a3c', marco: '#c9a23a', templo: '#8d72b8', poder: '#8b6b9c', risco: '#a8443a', oficio: '#8a7a68' };
})();
