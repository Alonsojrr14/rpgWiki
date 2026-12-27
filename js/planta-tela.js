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
        cima: { rua: '#e9d6a6', via: '#f0dba0', margem: '#4a3a1c', quadra: '#cdb684', quintal: ['#c9bd6a55', '#b5b25a55', '#d8c97a55', '#a3a84e55'], campo: ['#d6c65c59', '#b9c05a59', '#e3cf7a59', '#8fa04559'], sulco: '#4a4a1a', onda: '#b9e4ea', tinta: '#2c1c0b', halo: '#f3e6c6', copa: ['#4b6428', '#3f5722', '#5a7331'], tronco: '#27330f', muro: '#8d7a5c', parede: '#cdb78d', praca: '#f3e6c0', sombra: '#1c140855', rota: '#a3231a', bairro: '#5a3512' },
        baixo: { rua: '#5d594f', via: '#776c53', margem: '#0d1114', quadra: '#474743', quintal: ['#46513f', '#4b573f', '#41503f', '#525b42'], campo: ['#46513f', '#4b573f', '#41503f', '#525b42'], sulco: '#6f8f58', agua: '#1f6470', onda: '#6fd3d6', tinta: '#0b0f12', halo: '#12181c', copa: ['#7fb3a0', '#9a86c9', '#c9b36a'], tronco: '#12181c', muro: '#8d8876', parede: '#39403f', praca: '#746c5a', sombra: '#00000080', rota: '#ff9d5c', bairro: '#d9c8ff', chao: '#3a4044' }
    };
    const SOLOS = { neve: { copa: ['#5f7d69', '#527060', '#6f8b7a'], campo: ['#ffffff33', '#f2f4ec33', '#dfe6dc33', '#cfd8ce33'], quintal: ['#ffffff26', '#e9eee626', '#dfe6dc26', '#cfd8ce26'], tronco: '#2c3f36' }, areia: { copa: ['#7f8238', '#6f7532', '#8f8f44'], quadra: '#dcc088' }, mangue: { copa: ['#4a6a35', '#56773e', '#3d5a2c'] } };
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

    function preparar(planta, it) {
        const cor = { ...PAPEIS[planta.baixo ? 'baixo' : 'cima'], ...(planta.baixo ? {} : SOLOS[planta.solo]) };
        const tons = telhadoDe(planta);
        const puxados = planta.casas.filter(c => c.puxado).map(c => ({ p: c.puxado, tom: c.tom }));
        const casas = [...puxados, ...planta.casas];
        const beira = G.onda(G.sorte(`beira ${planta.nome}`));
        const campos = planta.campos.filter(({ p }) => { const c = G.centro(p); return G.dist(c, [0, 0]) < planta.L * (.94 + beira(G.rumo([0, 0], c)) * .12); });
        const doMundo = it.ilha || it.costa;
        const maior = doMundo && planta.costas.reduce((m, l) => G.comprimento(l) > G.comprimento(m) ? l : m);
        const [aguas, costas] = [planta.aguas, planta.costas].map(l => l.filter((_, i) => !doMundo || planta.costas[i] !== maior));
        const cidade = planta.solos.length > 0;
        const blocos = new Map(), bloco = planta.L / 4;
        for (const c of casas) {
            const id = `${Math.floor(c.p[0][0] / bloco)},${Math.floor(c.p[0][1] / bloco)}`;
            if (!blocos.has(id)) blocos.set(id, []);
            blocos.get(id).push(c);
        }
        const cercar = lista => { const ps = lista.flatMap(c => c.p), xs = ps.map(p => p[0]), ys = ps.map(p => p[1]); return [xs, ys].map(l => l.reduce((m, v) => min(m, v), Infinity)).concat([xs, ys].map(l => l.reduce((m, v) => max(m, v), -Infinity))); };
        const f = {
            cor, tons, cidade, blocos: [...blocos.values()].map(l => ({ ...telhados(l), casas: porTom(l, tons), todas: juntar(l.map(c => c.p)), caixa: cercar(l) })),
            solo: juntar(planta.solos.map(s => s.p)), quadras: juntar(planta.quarteiroes),
            campos: porTom(campos, cor.campo), sulcos: sulcar([...campos, ...(planta.quintais || [])]), quintais: porTom(planta.quintais || [], cor.quintal),
            corDaAgua: planta.baixo ? cor.agua : '#4a8791', agua: aguas.length && juntar(aguas), costa: juntar(costas, false), rio: planta.rio && juntar([planta.rio.linha], false),
            muros: juntar(planta.muros, false), gruta: planta.gruta && juntar([planta.gruta]), tabuleiro: planta.tabuleiro && juntar(planta.tabuleiro),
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

    // Tamanho de cada lugar no mapa, em unidades: bem maior que o real, como nos mapas antigos.
    const espaco = (planta, folga) => min(1.1 + 1.9 * max(0, min(1, (planta.L - 190) / 1300)), folga * .46);

    A.telaDaPlanta = ({ tela, camada, camera, chao, escolher, topo, vizinhos, ligacoes, tracado, lua, vao }) => {
        const daTela = tela.getContext('2d');
        let x = daTela;
        const SOBRA = 260;
        const BARCO = A.VIAGEM.superficie.find(m => m.id === 'barco').simbolo;
        const feitas = new Map();
        let epoca = 0;
        let planta = null, f = null, foco = null, ativo = null, rota = null, filtro = null, botoes = [], medidas = new Map(), area = null, c0 = null, aVista = null;

        const vista = { get k() { return foco ? c0.e * foco.s : 1; } };
        const pontoDe = it => [(it.xy[0] - c0.x0) * c0.e, (it.xy[1] - c0.y0) * c0.e];
        const origem = () => pontoDe(foco);
        const noMundo = (it, p) => [it.xy[0] + p[0] * it.s, it.xy[1] + p[1] * it.s];
        const olhar = () => {
            c0 = camera.olhar();
            const { r, esquerda, util, meio } = c0.area, t = topo();
            area = { r, esquerda, util, meio, alto: r.height, topo: t, centro: t + (r.height - t) / 2 };
        };

        function medir() {
            olhar();
            area.dpr = min(2, devicePixelRatio || 1);
            medir.dpr = area.dpr;
            folhear(area.dpr);
            tela.style.width = `${area.r.width + 2 * SOBRA}px`;
            tela.style.height = `${area.r.height + 2 * SOBRA}px`;
        }
        function folhear(d) {
            const [w, h] = [area.r.width, area.r.height].map(v => round((v + 2 * SOBRA) * d));
            if (tela.width !== w) tela.width = w;
            if (tela.height !== h) tela.height = h;
        }
        function acompanhar() {
            olhar();
            if (!foco) return;
            const [ox, oy] = origem(), { k } = vista;
            camada.style.transform = `translate(${ox}px, ${oy}px)`;
            if (camada._k === k) return;
            camada._k = k;
            for (const b of botoes) b.el.style.transform = `translate(${b.p[0] * k}px, ${b.p[1] * k}px)`;
        }

        // Guarda a planta no lugar dela no mundo. Ilhota toma o tamanho da ilha pintada; porto ganha enseada até o mar.
        function guardar(chave, nova, xy, nivel, folga) {
            const it = { chave, planta: nova, xy, nivel, visto: 0 };
            it.U = espaco(nova, folga);
            it.s = it.U / nova.L;
            if (nova.tabuleiro) { it.s = nova.raio / nova.R; it.U = it.s * nova.L; }
            if (!nova.baixo && nova.costas.length && nova.mar !== null) {
                const praia = chao.atePraia(xy, nova.mar);
                if (nova.ilha) {
                    if (praia) it.s = max(it.s, min(5 * it.s, praia * .95 / (nova.R + 55)));
                    it.U = it.s * nova.L;
                    it.ilha = true;
                } else {
                    const linha = nova.costas.reduce((m, l) => G.comprimento(l) > G.comprimento(m) ? l : m).filter(p => max(abs(p[0]), abs(p[1])) < nova.L * 1.25);
                    if (linha.length > 2) {
                        const beira = linha.map(p => noMundo(it, p)), avanco = p => (p[0] - xy[0]) * Math.cos(nova.mar) + (p[1] - xy[1]) * Math.sin(nova.mar);
                        const longe = max(0, (praia || 3) - avanco(G.noComprimento(beira, G.comprimento(beira) / 2).p)) + 1.6;
                        it.costa = chao.enseada(beira, nova.mar, longe, chave);
                    }
                }
            }
            if (!nova.baixo && nova.rio) {
                const molhada = p => nova.aguas.some(a => G.dentro(a, [(p[0] - xy[0]) / it.s, (p[1] - xy[1]) / it.s]));
                it.riacho = chao.riacho(nova.rio.linha.map(p => noMundo(it, p)), nova.rio.larg * it.s, xy, molhada, chave);
            }
            if (it.ilha) nova.arvores = nova.arvores.filter(t => chao.naTerra(noMundo(it, t.p || t)));
            it.f = preparar(nova, it);
            feitas.set(chave, it);
            if (it.riacho || it.costa) epoca++;
            if (feitas.size > 40) feitas.delete([...feitas.values()].filter(o => o !== foco && o !== it).sort((a, b) => a.visto - b.visto)[0].chave);
            return it;
        }
        const caixaDoMundo = (sobra = SOBRA) => [c0.x0 - sobra / c0.e, c0.y0 - sobra / c0.e, c0.x0 + (area.r.width + sobra) / c0.e, c0.y0 + (area.r.height + sobra) / c0.e];
        const aparece = (it, c = caixaDoMundo()) => it.nivel === c0.nivel && it.U * c0.e > 20 && it.xy[0] + it.U * 1.5 > c[0] && it.xy[0] - it.U * 1.5 < c[2] && it.xy[1] + it.U * 1.5 > c[1] && it.xy[1] - it.U * 1.5 < c[3];

        const naJanela = it => { const [ox, oy] = pontoDe(it), k = c0.e * it.s; return [(-SOBRA - ox) / k, (-SOBRA - oy) / k, (area.r.width + SOBRA - ox) / k, (area.alto + SOBRA - oy) / k]; };
        function comPlanta(it, fazer) {
            const antes = [planta, f];
            [planta, f] = [it.planta, it.f];
            try { fazer(); } finally { [planta, f] = antes; }
        }
        function noLugar(it, d) {
            const [ox, oy] = pontoDe(it), k = c0.e * it.s;
            x.setTransform(d * k, 0, 0, d * k, (ox + SOBRA) * d, (oy + SOBRA) * d);
            x.lineJoin = x.lineCap = 'round';
            return 1 / k;
        }

        function pintar(parado) {
            olhar();
            // Andando, o desenho sai com menos pontos; quando para, sai nítido.
            const { e, x0, y0, nivel } = c0, d = medir.dpr * (parado ? 1 : .6), c = caixaDoMundo();
            area.dpr = d;
            folhear(d);
            tela.style.transform = '';
            x.setTransform(1, 0, 0, 1, 0, 0);
            x.fillStyle = nivel === 'superficie' ? '#2f6474' : '#262d33';
            x.fillRect(0, 0, tela.width, tela.height);
            const mundo = () => x.setTransform(d * e, 0, 0, d * e, (SOBRA - x0 * e) * d, (SOBRA - y0 * e) * d);
            mundo();
            x.lineJoin = x.lineCap = 'round';
            const lista = [...feitas.values()].filter(it => aparece(it, c)).sort((a, b) => (a === foco) - (b === foco));
            for (const it of lista) it.visto = performance.now();
            const perto = lista.map(it => [it.xy, (it.U * .98) ** 2]);
            const cima = nivel === 'superficie', comCosta = lista.filter(it => it.costa);
            const riachos = [...feitas.values()].filter(it => it.riacho).map(it => it.riacho), cortes = cima ? [...chao.leitos, ...comCosta.map(it => it.costa.mar), ...riachos] : [];
            aVista = chao.recortar([c[0] - 3, c[1] - 3, c[2] + 3, c[3] + 3], e, cortes, comCosta.map(it => it.costa.cabo));
            chao.pintar(x, c, e, nivel, { lua: lua(), vista: aVista, vao: vao(), chaos: () => { for (const it of lista) chaoDe(it, nivel); }, livre: p => !perto.some(([o, r]) => (p[0] - o[0]) ** 2 + (p[1] - o[1]) ** 2 < r) });
            mundo();
            const barcos = estradasDoMundo(c, lista, nivel, { rios: [...chao.leitos, ...riachos], mares: comCosta.map(it => it.costa.mar), cabos: comCosta.map(it => it.costa.cabo) });
            for (const it of lista) comPlanta(it, () => {
                const px = noLugar(it, d);
                if (it.planta.casas.length < 500 || parado && px / medir.dpr < 2 * FOLHA * it.planta.L / LADO) { inteira(px, it); return; }
                const l = it.planta.L * FOLHA;
                x.drawImage(retrato(it), -l, -l, 2 * l, 2 * l);
            });
            if (foco && aparece(foco, c)) {
                const px = noLugar(foco, d);
                if (rota) riscarRota(px);
                if (parado) escrever(d);
            }
            if (parado) avisarBarcos(barcos, d, nivel === 'subterraneo');
            acompanhar();
            return lista;
        }

        // Cidade grande tem milhares de casas: com o mapa andando, vale o retrato dela; parada, o traço de verdade.
        const FOLHA = 1.12, LADO = 1500;
        const retratos = new Map();
        function retrato(it) {
            if (retratos.has(it.chave)) return retratos.get(it.chave);
            const c = document.createElement('canvas'), k = LADO / (2 * FOLHA * it.planta.L);
            c.width = c.height = LADO;
            x = c.getContext('2d');
            x.setTransform(k, 0, 0, k, LADO / 2, LADO / 2);
            x.lineJoin = x.lineCap = 'round';
            inteira(1 / k, it);
            x = daTela;
            retratos.set(it.chave, c);
            if (retratos.size > 6) retratos.delete(retratos.keys().next().value);
            return c;
        }

        // Debaixo da planta, o chão da região cobre o que a pintura borrada teria ali.
        const tinta = (it, cor) => {
            const r = it.U * 1.15, g = x.createRadialGradient(...it.xy, r * .45, ...it.xy, r);
            g.addColorStop(0, `rgb(${cor})`);
            g.addColorStop(1, `rgba(${cor}, 0)`);
            return g;
        };
        function chaoDe(it, nivel) {
            const l = chao.liso(nivel);
            if (!l || it.ilha || it.planta.tabuleiro) return;
            x.fillStyle = tinta(it, chao.corEm(l.terra, it.xy));
            x.beginPath();
            x.arc(...it.xy, it.U * 1.15, 0, PI * 2);
            x.fill();
        }
        // A ponta da estrada na cidade desenhada: o portão, ou o cais quando dali já se sai de barco.
        function ponta(a, b, partes) {
            const it = feitas.get(a.chave);
            if (!it) return { p: a.xy, a: G.rumo(a.xy, b.xy) };
            const agua = partes?.find(t => t.letra === 'b'), barcos = it.planta.saidas.filter(s => s.barco);
            if (agua && barcos.length && G.dist(agua.p[0], a.xy) < max(3, it.U * 1.8)) { const s = barcos.find(o => o.chave === b.chave) || barcos[0]; return { it, p: noMundo(it, s.p), a: s.a, cais: agua.p[0] }; }
            const comeco = partes?.flatMap(t => t.p).find(q => G.dist(q, a.xy) > 4) || b.xy, rumo = G.rumo(a.xy, comeco), saidas = it.planta.saidas.filter(s => !s.barco);
            const s = saidas.find(o => o.chave === b.chave) || saidas.filter(o => G.abertura(o.a, rumo) < 1).sort((m, n) => G.abertura(m.a, rumo) - G.abertura(n.a, rumo))[0];
            return s ? { it, p: noMundo(it, s.fim.p), a: s.fim.a } : { p: a.xy, a: rumo };
        }
        const arco = (de, ate, n) => {
            const m = G.dist(de.p, ate.p) * .3, q = G.polar(m, de.a, de.p), w = G.polar(m, ate.a, ate.p);
            return Array.from({ length: n + 1 }, (_, i) => { const u = i / n, v = 1 - u; return [0, 1].map(k => v * v * v * de.p[k] + 3 * v * v * u * q[k] + 3 * v * u * u * w[k] + u * u * u * ate.p[k]); });
        };
        // O traçado do mapa vai de centro a centro. Aqui ele começa e acaba no portão de cada cidade.
        function emendar(linha, de, xy) {
            if (!de.it) return linha;
            const raio = G.dist(de.p, xy) + de.it.U * .5;
            let i = linha.findIndex(p => G.dist(p, xy) > raio);
            if (de.cais) i = max(i, linha.reduce((m, p, k) => G.dist(p, de.cais) < G.dist(linha[m], de.cais) ? k : m, 0) + 5);
            if (i < 0 || i > linha.length - 2) return null;
            if (de.cais && de.it.ilha) {
                // O barco dá a volta na ilha, em vez de passar por cima dela.
                const longe = de.it.U * 4, [ini, fim] = [G.rumo(xy, de.p), G.rumo(xy, linha[i])], giro = Math.atan2(Math.sin(fim - ini), Math.cos(fim - ini)), n = max(2, round(abs(giro) * 5));
                return [de.p, ...Array.from({ length: n }, (_, k) => { const a = ini + giro * (k + .5) / n; return G.polar(max(G.dist(de.p, xy) * .9, chao.margemDaIlha(xy, a, longe)), a, xy); }), ...linha.slice(i)];
            }
            return [...arco(de, { p: linha[i], a: G.rumo(linha[i + 1], linha[i]) }, 12), ...linha.slice(i + 1)];
        }
        let _mudo;
        const rioMudo = () => _mudo ||= A.linhasDoTunel('O Rio Mudo').map(l => ({ eixo: l.map(p => [...p, 2]), caixa: [0, 1].map(k => min(...l.map(p => p[k]))).concat([0, 1].map(k => max(...l.map(p => p[k])))) }));
        // Antes de calcular o caminho, vê se ele passa pela tela: no primeiro quadro de uma cidade são dezenas.
        const _passagens = new Map();
        function porPerto(a, b, grupo, c) {
            const id = `${a.chave}|${b.chave}|${grupo}`;
            if (!_passagens.has(id)) {
                const p = [a.xy, b.xy, ...(tracado(a.chave, b.chave, grupo) || []).flatMap(t => t.p)], folga = 6 + G.dist(a.xy, b.xy) * .3, lado = (qual, k) => qual(...p.map(q => q[k]));
                _passagens.set(id, [lado(min, 0) - folga, lado(min, 1) - folga, lado(max, 0) + folga, lado(max, 1) + folga]);
            }
            const f = _passagens.get(id);
            return f[0] < c[2] && f[2] > c[0] && f[1] < c[3] && f[3] > c[1];
        }
        const _caminhos = new Map();
        function caminhoEntre(a, b, grupo, nivel, aguas) {
            const cima = nivel === 'superficie', id = `${nivel}|${a.chave}|${b.chave}|${grupo}`, feito = tracado(a.chave, b.chave, grupo);
            const de = ponta(a, b, feito), ate = ponta(b, a, feito && tracado(b.chave, a.chave, grupo)), marca = `${epoca}|${de.p}|${ate.p}`;
            if (_caminhos.get(id)?.marca === marca) return _caminhos.get(id);
            let linha = null;
            if (feito) {
                const cheia = feito.flatMap((t, i) => i ? t.p.slice(1) : t.p).flatMap((p, i, l) => { const o = l[i - 1], n = i ? max(1, round(G.dist(o, p))) : 1; return Array.from({ length: n }, (_, k) => i ? G.entre(o, p, (k + 1) / n) : p); });
                linha = emendar(G.suavizar(cheia, 1), de, a.xy);
                linha = linha && emendar(linha.reverse(), ate, b.xy)?.reverse();
            }
            if (!linha) { const torto = feito ? 0 : (G.sorte(a.chave + b.chave)() - .5) * .5; linha = arco({ p: de.p, a: de.a + torto }, { p: ate.p, a: ate.a + torto }, 24); }
            const jeito = feito && (feito.find(t => 'bc'.includes(t.letra))?.letra || 'p');
            if (cima) linha = G.suavizar(chao.pelaMargem(linha.flatMap((p, i, l) => { if (!i) return [p]; const n = max(1, Math.ceil(G.dist(l[i - 1], p) / .25)); return Array.from({ length: n }, (_, k) => G.entre(l[i - 1], p, (k + 1) / n)); }), aguas.rios), 1);
            else if (jeito !== 'b') linha = chao.pelaMargem(A.contornarLagos(linha), rioMudo());
            const partes = jeito === 'c' ? [{ letra: 'c', p: linha }] : cima ? chao.repartir(linha, { jeito, ...aguas }) : jeito === 'b' ? [{ letra: 'b', p: linha }] : A.partirEmbaixo(linha);
            // A distância do barco é a do mapa grande, e não a do desenho de perto, que dá a volta na ilha.
            const deBarco = l => l.filter(t => 'bc'.includes(t.letra)).reduce((s, t) => s + G.comprimento(t.p), 0), escala = feito && deBarco(feito) ? deBarco(feito) / (deBarco(partes) || 1) : 1;
            const pronto = { marca, partes, escala, caixa: [0, 1].map(k => min(...linha.map(p => p[k]))).concat([0, 1].map(k => max(...linha.map(p => p[k])))) };
            _caminhos.set(id, pronto);
            return pronto;
        }
        const veleiro = new Image();
        veleiro.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="-13 -17 26 26"><g stroke="#1d130a" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round" fill="none">${A.DESENHOS.barco}</g></svg>`)}`;

        // Estradas entre um lugar e outro. Rio se cruza por ponte; no mar, a estrada vira linha de barco, de cais a cais.
        function estradasDoMundo(c, lista, nivel, aguas) {
            const px = 1 / c0.e, pares = new Map();
            const por = (a, b, grupo) => { const id = `${[a.chave, b.chave].sort().join('|')}|${grupo}`; if (!pares.has(id) && a.xy && b.xy) pares.set(id, a.chave < b.chave ? [a, b, grupo] : [b, a, grupo]); };
            for (const [a, b, grupo] of ligacoes(c)) por(a, b, grupo);
            for (const it of lista) for (const s of it.planta.saidas) por(it, { chave: s.chave, xy: vizinhos(s.chave) }, 'terra');
            const terra = new Path2D(), agua = new Path2D(), canal = new Path2D(), pontes = [], cais = [], barcos = [];
            const riscar = (onde, p) => p.forEach((q, i) => i ? onde.lineTo(...q) : onde.moveTo(...q));
            for (const [a, b, grupo] of pares.values()) {
                if (!porPerto(a, b, grupo, c)) continue;
                const { partes, caixa, escala } = caminhoEntre(a, b, grupo, nivel, aguas);
                if (caixa[0] > c[2] || caixa[2] < c[0] || caixa[1] > c[3] || caixa[3] < c[1]) continue;
                partes.forEach(({ letra, p }, i) => {
                    if (letra === 't') return riscar(terra, p);
                    const [ini, fim] = [G.rumo(p[1], p[0]), G.rumo(p[p.length - 2], p[p.length - 1])];
                    if (letra === 'p') return pontes.push([G.polar(min(.4, 12 * px), ini, p[0]), ...p, G.polar(min(.4, 12 * px), fim, p[p.length - 1])]);
                    if (letra === 'c') riscar(canal, p);
                    riscar(agua, p);
                    barcos.push({ p, c: G.comprimento(p), escala });
                    if (i) cais.push([p[0], ini]);
                    if (i < partes.length - 1) cais.push([p[p.length - 1], fim]);
                });
            }
            const cor = PAPEIS[nivel === 'superficie' ? 'cima' : 'baixo'];
            const semVao = nivel === 'superficie' && vao?.().beira;
            const traco = (forma, tinta, larg, tracejado = []) => { x.strokeStyle = tinta; x.lineWidth = larg; x.setLineDash(tracejado); x.stroke(forma); };
            x.save();
            // Dentro da cratera de Edimos o caminho é a ponte do retrato, não a estrada riscada.
            if (semVao) { const p = new Path2D(); p.rect(c[0], c[1], c[2] - c[0], c[3] - c[1]); p.addPath(semVao); x.clip(p, 'evenodd'); }
            x.lineCap = 'butt';
            traco(canal, '#2f5f6c', max(10 * px, .1));
            traco(canal, '#5f9fb0', max(8 * px, .085));
            traco(agua, '#0d334680', 4.6 * px, [12 * px, 8 * px]);
            traco(agua, '#f2fbff', 2.3 * px, [12 * px, 8 * px]);
            x.lineCap = 'round';
            x.globalAlpha = .7;
            traco(terra, cor.margem, max(3.2 * px, .026));
            x.globalAlpha = 1;
            traco(terra, cor.via, max(1.7 * px, .02));
            x.lineCap = 'butt';
            const madeira = (forma, larg) => { traco(forma, '#2a1a0b', larg + 2.4 * px); traco(forma, '#d9b478', larg); traco(forma, '#6b472299', larg, [max(1 * px, larg * .1), max(2.8 * px, larg * .42)]); };
            const larg = max(6 * px, .034);
            for (const p of pontes) {
                const forma = new Path2D();
                riscar(forma, p);
                if (G.comprimento(p) > 40 * px) traco(forma, '#4a3018', larg * 1.6, [larg * .35, larg * 2.4]);
                madeira(forma, larg);
            }
            // Cais onde se troca a estrada pelo barco. Dentro da cidade ele já está desenhado na planta.
            for (const [p, a] of cais) {
                if (lista.some(it => G.dist(it.xy, p) < it.U * 1.1 && it.planta.piers.length)) continue;
                const forma = new Path2D(), l = min(.9, 40 * px);
                riscar(forma, [G.polar(l * .45, a, p), G.polar(-l * .55, a, p)]);
                madeira(forma, larg * .9);
            }
            x.restore();
            return barcos;
        }
        // Um veleiro no meio do que aparece da travessia, com a distância e o tempo.
        function avisarBarcos(barcos, d, embaixo) {
            if (!barcos.length || !veleiro.complete) return;
            const daTela = p => [(p[0] - c0.x0) * c0.e, (p[1] - c0.y0) * c0.e], livre = [area.esquerda + 30, area.topo + 30, area.r.width - 40, area.alto - 30], postos = [];
            x.setTransform(d, 0, 0, d, SOBRA * d, SOBRA * d);
            x.textAlign = 'center';
            x.textBaseline = 'alphabetic';
            x.lineJoin = 'round';
            for (const p of barcos.sort((a, b) => b.c - a.c)) {
                const vistos = p.p.map(daTela).filter(q => q[0] > livre[0] && q[0] < livre[2] && q[1] > livre[1] && q[1] < livre[3]);
                if (p.c * c0.e < 46 || vistos.length < 2 || G.comprimento(vistos) < 46) continue;
                const { p: [a, b] } = G.noComprimento(vistos, G.comprimento(vistos) / 2), nome = A.travessia(p.c * p.escala * A.VIAGEM.kmPorUnidade, embaixo);
                x.font = '700 13.5px "Alegreya Sans", sans-serif';
                const meia = x.measureText(nome).width / 2 + 4, cabe = !postos.some(o => abs(o[0] - a) < o[2] + meia && abs(o[1] - b) < 44);
                if (postos.some(o => abs(o[0] - a) < 60 && abs(o[1] - b) < 40)) continue;
                x.drawImage(veleiro, a - 17, b - 24, 34, 34);
                postos.push([a, b, cabe ? meia : 18]);
                if (!cabe) continue;
                x.strokeStyle = '#0b2430d9';
                x.lineWidth = 3.4;
                x.strokeText(nome, a, b + 23);
                x.fillStyle = '#eefaff';
                x.fillText(nome, a, b + 23);
            }
            x.textAlign = 'start';
        }
        const naRocha = it => { const l = chao.liso(it.nivel); return l ? `rgb(${chao.corEm(l.terra, it.xy).map((v, i) => round(v * .6 + [44, 49, 54][i] * .4))})` : null; };
        // Cidade suspensa só existe em cima das plataformas: em volta, vê-se o vão.
        function inteira(px, it) {
            if (!f.tabuleiro) { terreno(px, it); construcoes(px, it); return; }
            x.save();
            x.translate(planta.R * .012, planta.R * .02);
            x.fillStyle = '#0a0705b0';
            x.fill(f.tabuleiro, 'evenodd');
            x.restore();
            x.fillStyle = f.cor.rua;
            x.fill(f.tabuleiro, 'evenodd');
            x.save();
            x.clip(f.tabuleiro, 'evenodd');
            terreno(px, it);
            construcoes(px, it);
            x.restore();
            x.strokeStyle = f.cor.tinta;
            x.lineWidth = max(2.2, px * 1.1);
            x.stroke(f.tabuleiro);
            x.strokeStyle = f.cor.muro || f.cor.via;
            x.lineWidth = max(1.1, px * .5);
            x.stroke(f.tabuleiro);
        }
        function terreno(px, it) {
            const { cor } = f, grosso = v => max(v, px * .7);
            if (planta.baixo) {
                for (const { v, c } of f.vias) if (v.classe === 'estrada') { x.strokeStyle = cor.tinta; x.lineWidth = v.larg + 15; x.stroke(c); x.strokeStyle = it.piso || cor.chao; x.lineWidth = v.larg + 12; x.stroke(c); }
                // Beira da caverna: some na rocha em volta, em vez de recortar um disco.
                const piso = (it.piso ||= naRocha(it)) || cor.chao;
                x.strokeStyle = piso;
                for (const [larg, alfa] of [[.16, .16], [.1, .22], [.05, .34]]) { x.globalAlpha = alfa; x.lineWidth = planta.L * larg; x.stroke(f.gruta); }
                x.globalAlpha = 1;
                x.fillStyle = piso;
                x.fill(f.gruta);
            }
            cor.campo.forEach((c, i) => { x.fillStyle = c; x.fill(f.campos[i]); });
            cor.quintal.forEach((c, i) => { x.fillStyle = c; x.fill(f.quintais[i]); });
            if (px < 1.6) { x.strokeStyle = cor.sulco; x.globalAlpha = .38; x.lineWidth = max(.45, px * .5); x.stroke(f.sulcos); x.globalAlpha = 1; }
            if (f.agua && !it.ilha) {
                x.save();
                if (f.gruta) x.clip(f.gruta);
                x.fillStyle = f.corDaAgua;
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
            }
            if (f.rio && !it.riacho) {
                x.save();
                if (f.gruta) x.clip(f.gruta);
                x.strokeStyle = cor.tinta;
                x.lineWidth = planta.rio.larg + 1.8;
                x.stroke(f.rio);
                x.strokeStyle = f.corDaAgua;
                x.lineWidth = planta.rio.larg;
                x.stroke(f.rio);
                x.strokeStyle = cor.onda;
                x.globalAlpha = .35;
                x.lineWidth = planta.rio.larg * .3;
                x.stroke(f.rio);
                x.restore();
                x.globalAlpha = 1;
            }
            const faixas = f.vias.filter(({ v }) => !f.cidade ? v.classe !== 'praca' : v.classe === 'estrada');
            x.strokeStyle = cor.margem;
            x.globalAlpha = planta.baixo ? .8 : .5;
            for (const { v, c } of faixas) { x.lineWidth = v.larg + max(1.1, px * 1.4); x.stroke(c); }
            x.globalAlpha = 1;
            for (const { v, c } of faixas) { x.strokeStyle = v.classe === 'via' || v.classe === 'estrada' ? cor.via : cor.rua; x.lineWidth = v.larg; x.stroke(c); }
        }
        function construcoes(px, it) {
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
            const janela = x === daTela ? naJanela(it) : null, blocos = f.blocos.filter(b => !janela || b.caixa[0] < janela[2] && b.caixa[2] > janela[0] && b.caixa[1] < janela[3] && b.caixa[3] > janela[1]);
            x.save();
            x.translate(1.1, 1.5);
            x.fillStyle = cor.sombra;
            for (const b of blocos) x.fill(b.todas);
            x.restore();
            tons.forEach((c, i) => { x.fillStyle = c; for (const b of blocos) x.fill(b.casas[i]); });
            if (px < .9) {
                x.fillStyle = '#ffffff2b';
                for (const b of blocos) x.fill(b.claros);
                x.strokeStyle = cor.tinta;
                x.globalAlpha = .5;
                x.lineWidth = .3;
                for (const b of blocos) x.stroke(b.cumes);
                x.globalAlpha = 1;
            }
            x.strokeStyle = cor.tinta;
            x.lineWidth = fino;
            x.globalAlpha = px > 1.4 ? .45 : .8;
            for (const b of blocos) x.stroke(b.todas);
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

            x.fillStyle = cor.bairro;
            x.strokeStyle = cor.halo;
            for (const b of planta.bairros) {
                const px = b.c[0] * k + ox, py = b.c[1] * k + oy;
                if (k > 2.4 || k * planta.R < 80) continue;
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
            const c = metros * k, px = area.esquerda + 16, py = area.alto - 18;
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
            const perto = botoes.filter(b => b.saida ? k * planta.L > 135 : k * planta.L > 150).slice().sort((a, b) => peso(a) - peso(b));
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
                ? `<button type="button" class="p-pino sumido" data-i="${i}" data-cat="${b.pino.cat}" aria-label="${A.esc(`${b.pino.nome}, ${b.pino.tipo}`)}"><i>${A.simbolo(A.simboloDoServico(b.pino.tipo))}</i><b>${A.esc(b.pino.nome)}</b></button>`
                : `<button type="button" class="p-pino saida sumido" data-i="${i}" aria-label="${A.esc(`Ir para ${b.saida.nome}${b.saida.barco || b.saida.agua ? ', de barco' : ''}`)}">${b.saida.barco || b.saida.agua ? A.simbolo(BARCO) : ''}<b>${b.saida.barco ? 'Barco para' : 'Para'} ${A.esc(b.saida.nome)}</b>${seta(b.saida.a)}</button>`).join('');
            botoes = lista.map((b, i) => ({ ...b, el: camada.children[i] }));
            for (const b of botoes) b.largura = (b.saida ? b.el : b.el.lastElementChild).offsetWidth;
            camada._k = null;
        }

        const voar = ({ x: a, y: b, k }) => { olhar(); camera.voar(noMundo(foco, [a, b]), min(11, k) / foco.s, area.centro - area.alto / 2); };
        const cabido = it => min(area.util, area.alto - area.topo) / (it.U * 2.16);
        const pedir = () => camera.pedir();
        const tudo = () => { olhar(); camera.voar(foco.xy, cabido(foco), area.centro - area.alto / 2); };

        camada.addEventListener('click', e => {
            const b = botoes[e.target.closest('.p-pino')?.dataset.i];
            if (b && !camera.arrastou()) escolher(b.pino ? { pino: b.pino } : { saida: b.saida });
        });
        camada.addEventListener('focusin', e => {
            const b = botoes[e.target.closest?.('.p-pino')?.dataset.i];
            if (b && e.target.matches(':focus-visible')) voar({ x: b.p[0], y: b.p[1], k: vista.k });
        });

        return {
            medir, pintar, acompanhar, guardar, tudo,
            feita: chave => feitas.get(chave),
            adiantar(it) { chao.liso(it.nivel); if (it.planta.casas.length >= 500) comPlanta(it, () => retrato(it)); },
            tamanho: chave => feitas.get(chave)?.U,
            // Toque fora dos alfinetes: casa com dono, rua com nome ou outra cidade à vista.
            tocar(cx, cy) {
                olhar();
                const p = [cx - area.r.left, cy - area.r.top];
                const outra = [...feitas.values()].find(it => it !== foco && aparece(it) && G.dist(pontoDe(it), p) < it.planta.R * it.s * c0.e);
                if (outra) return outra.chave;
                if (!foco) return null;
                const [ox, oy] = origem(), q = [(p[0] - ox) / vista.k, (p[1] - oy) / vista.k];
                const casa = vista.k > .8 && planta.casas.find(c => c.pino && G.dentro(c.p, q));
                if (casa) return escolher({ pino: casa.pino });
                const perto = planta.vias.map(v => [G.naLinha(q, v.linha).d - v.larg / 2, v]).sort((a, b) => a[0] - b[0])[0];
                if (perto && perto[1].nome && perto[0] * vista.k < 9) escolher({ via: perto[1] });
            },
            focar(it) {
                foco = it;
                ativo = rota = filtro = null;
                planta = it?.planta || null;
                f = it?.f || null;
                camada.innerHTML = '';
                botoes = [];
                if (it) { olhar(); criarBotoes(); }
                pedir();
            },
            filtrar(categorias) { filtro = categorias && categorias.size ? categorias : null; pedir(); },
            marcar(pino, voarAte = true) {
                ativo = pino;
                if (pino && voarAte) voar({ x: pino.p[0], y: pino.p[1], k: max(vista.k, min(3.2, 1100 / planta.L)) }); else pedir();
            },
            verRua(via) {
                const xs = via.linha.map(p => p[0]), ys = via.linha.map(p => p[1]);
                const l = max(max(...xs) - min(...xs), 40), h = max(max(...ys) - min(...ys), 40);
                voar({ x: (max(...xs) + min(...xs)) / 2, y: (max(...ys) + min(...ys)) / 2, k: min(3.4, min(area.util / l, area.alto / h) * .62) });
            },
            riscar(nova) {
                rota = nova;
                if (!nova) return pedir();
                const xs = nova.pontos.map(p => p[0]), ys = nova.pontos.map(p => p[1]);
                voar({ x: (max(...xs) + min(...xs)) / 2, y: (max(...ys) + min(...ys)) / 2, k: min(3.4, min(area.util / (max(...xs) - min(...xs) + 40), area.alto / (max(...ys) - min(...ys) + 40)) * .72) });
            },
            enquadrada: () => { olhar(); return foco && abs(Math.log(c0.e / cabido(foco))) < .05; }
        };
    };

    const COR_DA_CATEGORIA = { comer: '#d98a3a', comprar: '#4f8fae', fazer: '#7a9a3c', marco: '#c9a23a', templo: '#8d72b8', poder: '#8b6b9c', risco: '#a8443a', oficio: '#8a7a68' };
})();
