(function (raiz) {
    const A = raiz.Aedros;
    const G = A.geometria;
    const { PI, max, min, abs, sqrt, round, floor } = Math;
    const VOLTA = PI * 2;
    const limitar = (v, a, b) => max(a, min(b, v));
    const cruas = txt => String(txt || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[*✦]/g, '').toLowerCase();

    const MAR = /porto|cais|\bmar\b|\bmares?\b|costa|praia|enseada|baia|\bilh|estaleiro|doca|quilha|pesca|marisc|salina|angra|golfo|estreito|farol|naveg/;
    const RIO = /\brio\b|margem|canal|\bfoz\b|ponte|balsa|\bvau\b|comporta|eclusa|correnteza|ribeir|corrego|nascente/;
    const LAGO = /\blago|\blagoa|acude|represa|barragem|cisterna/;
    const AGUA_DE_BAIXO = /\bcais\b|\blago\b|\bbarcos?\b|\bmare\b|\bfoz\b|\bpraia\b/;
    const MURO = /muralha|murad|palicada|fortaleza|amuralh/;
    const FORMAS = [
        ['predio', /um unico predio|um predio so|casarao unico|mosteiro|ermida|so uma torre|torre unica|uma construcao so/],
        ['estacas', /estaca|palafita|passadico|flutua|sobre a agua|jangada/],
        ['degraus', /degrau|terraco|encosta|escadaria|penhasco|em niveis|patamar/],
        ['roda', /circulo|em volta|em torno|ao redor|roda |anel|poco no meio|praca/],
        ['cruz', /cruzamento|entroncamento|quatro fileiras|quatro rumos|encruzilhada/],
        ['linha', /fila|fileira|rua unica|ao longo|enfileirad|rua comprida|uma rua|corredor|lado a lado/],
        ['espalhada', /espalhad|distante|sitio|isolad|afastad|dispers/]
    ];
    const RUMOS = { norte: -PI / 2, nordeste: -PI / 4, leste: 0, sudeste: PI / 4, sul: PI / 2, sudoeste: 3 * PI / 4, oeste: PI, noroeste: -3 * PI / 4 };
    A.RUMO_DA_PALAVRA = txt => { const m = cruas(txt).match(/nordeste|noroeste|sudeste|sudoeste|norte|sul|leste|oeste/); return m ? RUMOS[m[0]] : null; };
    A.PALAVRA_DO_RUMO = a => Object.entries(RUMOS).reduce((m, [n, r]) => G.abertura(a, r) < m[1] ? [n, G.abertura(a, r)] : m, ['', 9])[0];

    A.habitantes = txt => Number((String(txt).match(/\d[\d.]*/) || ['120'])[0].replace(/\./g, ''));

    A.aguaPerto = (chao, [x, y]) => {
        let sx = 0, sy = 0, perto = Infinity, molhadas = 0;
        for (let k = 0; k < 32; k++) for (const r of [3, 6, 9]) {
            const a = k / 32 * VOLTA, cx = floor((x + Math.cos(a) * r) / chao.celula), cy = floor((y + Math.sin(a) * r) / chao.celula);
            if (cx < 0 || cy < 0 || cx >= chao.largura || cy >= chao.altura || chao.casas[cy * chao.largura + cx]) continue;
            sx += Math.cos(a) / r;
            sy += Math.sin(a) / r;
            perto = min(perto, r);
            if (r === 6) molhadas++;
        }
        return perto === Infinity ? null : { rumo: Math.atan2(sy, sx), perto, molhadas: molhadas / 32 };
    };

    A.contextoDaPlanta = (reg, { chao, xy, saidas, baixo = false, capital = false, aguas = [] }) => {
        const txt = cruas([reg.nome, reg.tipo, reg.regiao, reg.economia, reg.arquitetura, reg.lugar].join(' '));
        const casa = cruas(`${reg.arquitetura} ${reg.lugar || ''}`);
        const pop = A.habitantes(reg.populacao);
        const agua = !baixo && A.aguaPerto(chao, xy);
        const lago = aguas.map(a => ({ ...a, d: G.dist(a.xy, xy) })).sort((a, b) => a.d - b.d)[0];
        const naBeira = lago && lago.d < 46 && (txt.includes(cruas(lago.nome)) || AGUA_DE_BAIXO.test(txt));
        const mar = agua && (MAR.test(txt) || agua.molhadas > .7) ? agua.rumo : naBeira ? G.rumo(xy, lago.xy) : null;
        const solo = baixo ? 'pedra' : chao.tipos[chao.casas[floor(xy[1] / chao.celula) * chao.largura + floor(xy[0] / chao.celula)]];
        return {
            chave: reg.chave, nome: reg.nome, pop, baixo, capital, mar, saidas,
            ilha: mar !== null && !baixo && (agua.molhadas > .8 || /ilhota|ilheu/.test(txt)),
            rio: mar === null || /\bfoz\b|\brio\b/.test(txt) ? RIO.test(txt) : false,
            lago: LAGO.test(txt),
            solo: solo === 'agua' ? 'plano' : solo,
            muro: !/sem (muralha|muro|palicada)|nunca teve mur/.test(txt) && (MURO.test(casa) || (pop >= 4000 && !baixo)),
            madeira: /palicada|estacada/.test(casa),
            forma: (FORMAS.find(([, re]) => re.test(casa)) || [])[0] || (/fazenda|sitio/.test(txt) ? 'espalhada' : null),
            ruas: reg.ruas || [], bairros: reg.bairros || [], nomes: reg.nomes || [], lugares: reg.lugares || []
        };
    };

    const ENVOLTORIO = L => [[-L, -L], [L, -L], [L, L], [-L, L]];
    const marEmVolta = (beira, L) => [...ENVOLTORIO(L * 1.2), [-L * 1.2, -L * 1.2], ...[...beira, beira[0]].reverse()];
    const marAlem = (linha, rumo, L) => {
        const a = linha[0], b = linha[linha.length - 1];
        const lado = rumo + ((b[0] - a[0]) * Math.cos(rumo + PI / 2) + (b[1] - a[1]) * Math.sin(rumo + PI / 2) > 0 ? PI / 2 : -PI / 2);
        const alemDeB = G.polar(L * 3, lado, b), alemDeA = G.polar(-L * 3, lado, a);
        return [...linha, alemDeB, G.polar(L * 3, rumo, alemDeB), G.polar(L * 3, rumo, alemDeA), alemDeA];
    };

    function repartir(poly, alvo, rng, folga, saida, giro = .12) {
        if (G.area(poly) < alvo * (1 + rng() * .7)) { saida.push(poly); return; }
        for (const p of G.partir(poly, .38 + rng() * .24, (rng() - .5) * giro, folga)) repartir(p, alvo, rng, folga, saida, giro);
    }

    function casasDoQuarteirao(quadra, alvo, rng, vazio) {
        const lotes = [];
        repartir(quadra, alvo, rng, 0, lotes, .06);
        const naBorda = p => p.some((q, i) => {
            const m = G.entre(q, p[(i + 1) % p.length], .5);
            return quadra.some((a, j) => G.projetar(m, a, quadra[(j + 1) % quadra.length]).d < .8);
        });
        return lotes.filter(p => G.area(p) > alvo * .22 && rng() > vazio && naBorda(p)).map(p => G.encolher(p, .35 + rng() * .5)).filter(Boolean);
    }

    function malha(pontos, L) {
        const celulas = G.voronoi(pontos, ENVOLTORIO(L));
        const nos = [];
        const caixas = new Map();
        const perto = 7;
        const achar = p => {
            const cx = floor(p[0] / perto), cy = floor(p[1] / perto);
            for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const k of caixas.get(`${cx + i},${cy + j}`) || []) if (G.dist(nos[k], p) < perto) return k;
            const k = nos.push(p.slice()) - 1;
            const c = `${cx},${cy}`;
            if (!caixas.has(c)) caixas.set(c, []);
            caixas.get(c).push(k);
            return k;
        };
        const lacos = celulas.map(c => c.map(achar).filter((k, i, l) => k !== l[(i + 1) % l.length]));
        const arestas = new Map();
        lacos.forEach((l, c) => l.forEach((a, i) => {
            const b = l[(i + 1) % l.length];
            const id = a < b ? `${a}-${b}` : `${b}-${a}`;
            if (!arestas.has(id)) arestas.set(id, { id, a: min(a, b), b: max(a, b), celulas: [] });
            arestas.get(id).celulas.push(c);
        }));
        return { nos, lacos, arestas };
    }

    const idDe = (a, b) => a < b ? `${a}-${b}` : `${b}-${a}`;

    function cidade(ctx, rng) {
        const { pop, baixo } = ctx;
        const perdido = ctx.mar === null ? 1 : 1.22;
        const R = sqrt(pop * 72 * perdido / PI) + 26;
        const n = limitar(round(pop / 210) + 9, 12, 72);
        const L = R * 1.62 + 120;
        const fase = rng() * VOLTA;
        const pontos = [];
        for (let i = 0; i < n; i++) pontos.push(G.polar(R * ((i + .35) / n) ** .58 * (.95 + rng() * .1), fase + i * 2.39996 + (rng() - .5) * .25));
        const area = PI * R * R / n;
        for (let r = R + sqrt(area) * .55, i = n; r < L * 1.45; i++) {
            pontos.push(G.polar(r * (.97 + rng() * .06), fase + i * 2.39996 + (rng() - .5) * .3));
            r = sqrt(r * r + area * 2.3 / PI);
        }
        const M = malha(pontos, L);
        const { nos, lacos, arestas } = M;
        const praia = G.onda(rng);
        const molhada = pontos.map(p => {
            if (ctx.mar === null) return false;
            if (ctx.ilha && G.dist(p, [0, 0]) > R * 1.12 + praia(G.rumo([0, 0], p) * 2) * R * .1) return true;
            const u = p[0] * Math.cos(ctx.mar) + p[1] * Math.sin(ctx.mar), w = -p[0] * Math.sin(ctx.mar) + p[1] * Math.cos(ctx.mar);
            return u > R * .6 + praia(w / R * 1.4) * R * .13;
        });
        const urbana = pontos.map((p, i) => i < n && !molhada[i]);
        const doNo = new Map();
        lacos.forEach((l, c) => l.forEach(k => { if (!doNo.has(k)) doNo.set(k, []); doNo.get(k).push(c); }));
        const viz = new Map();
        for (const e of arestas.values()) {
            const [c, d] = e.celulas;
            e.costa = d !== undefined && molhada[c] !== molhada[d];
            e.agua = e.celulas.every(k => molhada[k]);
            e.dentro = e.celulas.length === 2 && urbana[c] && urbana[d];
            e.fora = !e.agua && !e.costa && e.celulas.every(k => !urbana[k]);
            e.muro = !e.costa && d !== undefined && urbana[c] !== urbana[d];
            for (const [de, ate] of [[e.a, e.b], [e.b, e.a]]) { if (!viz.has(de)) viz.set(de, []); viz.get(de).push({ ate, e }); }
        }
        const comprimento = a => G.dist(nos[a.e.a], nos[a.e.b]);
        const terra = k => doNo.get(k).some(c => !molhada[c]);
        const naBeira = k => abs(abs(nos[k][0]) - L) < 9 || abs(abs(nos[k][1]) - L) < 9;

        const central = pontos.slice(0, n).map((p, i) => [G.dist(p, ctx.mar === null ? [0, 0] : G.polar(-R * .12, ctx.mar)), i]).filter(([, i]) => urbana[i]).sort((a, b) => a[0] - b[0])[0][1];
        const nosDaPraca = new Set(lacos[central]);

        let rio = null;
        if (ctx.rio) {
            const rumo = ctx.mar !== null ? ctx.mar : fase;
            const passa = G.polar(R * .38, rumo + PI / 2 * (rng() < .5 ? 1 : -1));
            const livre = [...viz.keys()].filter(k => !nosDaPraca.has(k));
            const proximo = (p, lista) => lista.reduce((m, k) => G.dist(nos[k], p) < G.dist(nos[m], p) ? k : m, lista[0]);
            const beiras = livre.filter(k => naBeira(k) && terra(k));
            const custo = a => nosDaPraca.has(a.ate) || naBeira(a.ate) && a.e.celulas.length < 2 ? 1e6 : comprimento(a) * (a.e.costa || a.e.agua ? 4 : 1);
            const inicio = proximo(G.polar(L * 1.3, rumo + PI), beiras);
            const costa = livre.filter(k => viz.get(k).some(a => a.e.costa));
            const fim = ctx.mar !== null && costa.length ? proximo(G.polar(R * .62, rumo, G.polar(R * .25, G.rumo([0, 0], passa))), costa) : proximo(G.polar(L * 1.3, rumo), beiras);
            const meio = proximo(passa, livre.filter(k => terra(k) && G.dist(nos[k], [0, 0]) < R));
            const ida = G.caminho(viz, inicio, meio, custo), volta = G.caminho(viz, meio, fim, a => custo(a) * (ida.includes(a.ate) ? 50 : 1));
            if (ida && volta) {
                const linha = [...ida, ...volta.slice(1)].filter((k, i, l) => l.indexOf(k) === i);
                rio = { nos: linha, larg: limitar(R * .06, 9, 26) };
                linha.slice(1).forEach((k, i) => { const e = arestas.get(idDe(linha[i], k)); if (e) e.rio = true; });
            }
        }
        const noRio = new Map((rio?.nos || []).map((k, i) => [k, i]));

        const suaves = lista => {
            const novo = lista.map((k, i) => i && i < lista.length - 1 ? [(nos[lista[i - 1]][0] + nos[lista[i + 1]][0] + 2 * nos[k][0]) / 4, (nos[lista[i - 1]][1] + nos[lista[i + 1]][1] + 2 * nos[k][1]) / 4] : nos[k]);
            lista.forEach((k, i) => { nos[k] = novo[i]; });
        };
        if (rio) { suaves(rio.nos); suaves(rio.nos); }

        const lado = (k, ate) => {
            const i = noRio.get(k), antes = rio.nos[i - 1], depois = rio.nos[i + 1];
            const ang = q => (G.rumo(nos[k], nos[q]) + VOLTA) % VOLTA;
            const de = antes === undefined ? (ang(depois) + PI) % VOLTA : ang(antes), para = depois === undefined ? (ang(antes) + PI) % VOLTA : ang(depois);
            const x = (ang(ate) - de + VOLTA) % VOLTA, y = (para - de + VOLTA) % VOLTA;
            return x < y ? 'e' : 'd';
        };
        const grafo = new Map(), lugarDoNo = new Map();
        const chaveNo = (k, outro) => noRio.has(k) ? `${k}${noRio.has(outro) ? '' : lado(k, outro)}` : `${k}`;
        const ligar = (x, y, dados) => { for (const [de, ate] of [[x, y], [y, x]]) { if (!grafo.has(de)) grafo.set(de, []); grafo.get(de).push({ ate, ...dados }); } };
        for (const e of arestas.values()) {
            if (e.rio || e.agua || e.celulas.length < 2 || noRio.has(e.a) && noRio.has(e.b)) continue;
            const x = chaveNo(e.a, e.b), y = chaveNo(e.b, e.a);
            ligar(x, y, { e, d: G.dist(nos[e.a], nos[e.b]) });
            lugarDoNo.set(x, e.a);
            lugarDoNo.set(y, e.b);
        }
        if (rio) for (const k of rio.nos) if (grafo.has(`${k}e`) && grafo.has(`${k}d`) && doNo.get(k).some(c => urbana[c])) ligar(`${k}e`, `${k}d`, { ponte: k, d: rio.larg });
        const usados = new Set();
        const dePraca = [...grafo.keys()].filter(k => nosDaPraca.has(lugarDoNo.get(k)));

        const contorno = [...new Set([...arestas.values()].filter(e => e.muro).flatMap(e => [e.a, e.b]))];
        const portoes = [];
        const ruasMestras = [];
        for (const s of ctx.saidas) {
            if (porMar(s, ctx)) continue;
            const candidatos = [...grafo.keys()].filter(k => contorno.includes(lugarDoNo.get(k)) && grafo.get(k).some(a => a.e?.fora) && !portoes.some(p => G.dist(nos[p.no], nos[lugarDoNo.get(k)]) < R * .5));
            if (!candidatos.length) continue;
            const melhor = candidatos.reduce((m, k) => G.abertura(G.rumo([0, 0], nos[lugarDoNo.get(k)]), s.rumo) < G.abertura(G.rumo([0, 0], nos[lugarDoNo.get(m)]), s.rumo) ? k : m);
            const no = lugarDoNo.get(melhor);
            if (G.abertura(G.rumo([0, 0], nos[no]), s.rumo) > 1.1) continue;
            const custoDentro = a => a.ponte !== undefined ? 90 : a.e.dentro ? a.d * (usados.has(a.e.id) ? .45 : 1) : a.e.costa ? a.d * 2 : a.d * 40;
            const custoFora = a => a.ponte !== undefined ? 60 : a.e.fora ? a.d * (usados.has(a.e.id) ? .5 : 1) : 1e5;
            const dentro = G.caminho(grafo, melhor, dePraca, custoDentro);
            const bordas = [...grafo.keys()].filter(k => naBeira(lugarDoNo.get(k)) && !molhada[doNo.get(lugarDoNo.get(k))[0]] && G.abertura(G.rumo([0, 0], nos[lugarDoNo.get(k)]), s.rumo) < .5);
            const fora = bordas.length ? G.caminho(grafo, melhor, bordas, custoFora) : null;
            if (!dentro) continue;
            portoes.push({ no, saida: s });
            for (const [linha, tipo] of [[dentro, 'via'], [fora || [], 'estrada']]) {
                const trecho = [];
                linha.forEach((k, i) => {
                    if (!i) return;
                    const a = grafo.get(linha[i - 1]).find(x => x.ate === k);
                    if (a.ponte !== undefined) { nos.pontes ||= new Map(); nos.pontes.set(a.ponte, true); return; }
                    if (usados.has(a.e.id)) return;
                    usados.add(a.e.id);
                    a.e.via = tipo;
                    trecho.push(a.e);
                });
                if (trecho.length) ruasMestras.push({ tipo, arestas: trecho, nos: linha.map(k => lugarDoNo.get(k)).filter((k, i, l) => k !== l[i - 1]), saida: s });
            }
        }
        for (const r of ruasMestras) if (!r.nos.some(k => noRio.has(k))) suaves(r.nos);

        const pontes = [...(nos.pontes || new Map()).keys()].map(k => {
            const i = noRio.get(k), a = G.rumo(nos[rio.nos[max(0, i - 1)]], nos[rio.nos[min(rio.nos.length - 1, i + 1)]]) + PI / 2;
            return { p: nos[k], a, c: rio.larg + 12, larg: 8 };
        });

        const tracos = [];
        const deTraco = new Map();
        const guardar = (classe, lista, extra = {}) => {
            const t = { classe, arestas: lista, comp: lista.reduce((s, e) => s + G.dist(nos[e.a], nos[e.b]), 0), ...extra };
            tracos.push(t);
            lista.forEach(e => deTraco.set(e.id, t));
            return t;
        };
        const daPraca = [...arestas.values()].filter(e => e.celulas.includes(central) && !e.rio && !e.agua);
        guardar('praca', daPraca);
        for (const r of ruasMestras) {
            const pedacos = [];
            for (const e of r.arestas.filter(e => !deTraco.has(e.id))) {
                const u = pedacos[pedacos.length - 1], f = u?.[u.length - 1];
                if (f && [f.a, f.b].some(k => k === e.a || k === e.b)) u.push(e); else pedacos.push([e]);
            }
            for (const l of pedacos) guardar(r.tipo, l, { saida: r.saida });
        }
        const andavel = e => (e.dentro || e.costa && e.celulas.some(c => urbana[c]) || e.muro && !ctx.muro) && !e.rio && !(noRio.has(e.a) && noRio.has(e.b));
        const soltas = [...arestas.values()].filter(e => andavel(e) && !deTraco.has(e.id)).sort((a, b) => G.dist(nos[b.a], nos[b.b]) - G.dist(nos[a.a], nos[a.b]));
        for (const e of soltas) {
            if (deTraco.has(e.id)) continue;
            const lista = [e];
            const marcar = new Set([e.id]);
            let comp = G.dist(nos[e.a], nos[e.b]);
            for (const [pe, pa] of [[e.a, e.b], [e.b, e.a]]) {
                let de = pe, ate = pa;
                while (comp < 380) {
                    const rumo = G.rumo(nos[de], nos[ate]);
                    const seguinte = viz.get(ate).filter(a => andavel(a.e) && a.e.costa === e.costa && !deTraco.has(a.e.id) && !marcar.has(a.e.id) && !noRio.has(ate)).map(a => [G.abertura(rumo, G.rumo(nos[ate], nos[a.ate])), a]).sort((a, b) => a[0] - b[0])[0];
                    if (!seguinte || seguinte[0] > (e.costa ? 1.3 : .8)) break;
                    de = ate;
                    ate = seguinte[1].ate;
                    marcar.add(seguinte[1].e.id);
                    comp += G.dist(nos[de], nos[ate]);
                    if (pe === e.a) lista.push(seguinte[1].e); else lista.unshift(seguinte[1].e);
                }
            }
            guardar(e.costa ? 'cais' : 'rua', lista);
        }

        const linhaDe = lista => {
            if (lista.length === 1) return [lista[0].a, lista[0].b];
            const l = [];
            lista.forEach((e, i) => {
                const outro = lista[i + 1] || lista[i - 1];
                const comum = [e.a, e.b].find(k => k === outro.a || k === outro.b);
                const longe = comum === e.a ? e.b : e.a;
                const par = lista[i + 1] ? [longe, comum] : [comum, longe];
                for (const k of par) if (l[l.length - 1] !== k) l.push(k);
            });
            return l;
        };
        const recuo = (k, c) => {
            const m = G.centro(lacos[c].map(q => nos[q]));
            return G.entre(nos[k], m, min(.3, 6 / (G.dist(nos[k], m) || 1)));
        };
        const vias = tracos.map(t => {
            const ks = t.classe === 'praca' ? lacos[central].slice() : linhaDe(t.arestas);
            const linha = ks.map(k => t.classe === 'cais' ? recuo(k, doNo.get(k).find(c => urbana[c]) ?? doNo.get(k)[0]) : nos[k]);
            return { classe: t.classe, linha, comp: t.comp, saida: t.saida, larg: { praca: 5, via: 10, estrada: 7, cais: 8, rua: 6 }[t.classe], ponte: ks.some(k => nos.pontes?.has(k)), traco: t };
        });

        const larguraDe = e => e.rio ? rio.larg / 2 + 5 : e.costa ? 10 : e.muro ? (ctx.muro ? 9 : 3) : e.via ? 5.2 : e.dentro ? 3.1 : 2;
        const quarteiroes = [], casas = [], campos = [], terreiros = [];
        const poligono = c => lacos[c].map(k => nos[k]);
        const folgasDe = c => lacos[c].map((a, i) => larguraDe(arestas.get(idDe(a, lacos[c][(i + 1) % lacos[c].length]))));
        const castelo = ctx.lugares.find(l => /^(corte|fortifica|fortaleza)/i.test(l.tipo));
        let dono = -1;
        if (castelo) {
            const nota = c => G.area(poligono(c)) * (lacos[c].some((a, i) => arestas.get(idDe(a, lacos[c][(i + 1) % lacos[c].length])).muro) ? 1.5 : 1) * (lacos[c].some(k => noRio.has(k)) ? .4 : 1);
            dono = [...urbana.keys()].filter(c => urbana[c] && c !== central).sort((a, b) => nota(b) - nota(a))[0];
        }
        const fortes = [];
        urbana.forEach((sim, c) => {
            if (!sim) return;
            const poly = poligono(c);
            const chao = G.encolher(poly, folgasDe(c));
            if (!chao) return;
            if (c === central) { terreiros.push(chao); return; }
            if (c === dono) {
                const patio = G.encolher(chao, 5);
                if (patio) { fortes.push({ patio, lugar: castelo, torre: G.encolher(patio, sqrt(G.area(patio)) * .24) || patio }); return; }
            }
            const longe = G.dist(pontos[c], [0, 0]) / R;
            const quadras = [];
            repartir(chao, limitar(900 + longe * 1500, 800, 2600), rng, 2.6, quadras, .3);
            for (const q of quadras) {
                if (G.area(q) < 60) continue;
                quarteiroes.push(q);
                for (const p of casasDoQuarteirao(q, 85 + longe * 95 + rng() * 40, rng, .03 + longe * .1)) casas.push({ p, quarteirao: c, tom: floor(rng() * 5) });
            }
        });
        const caminhoFora = ruasMestras.filter(r => r.tipo === 'estrada');
        pontos.forEach((p, c) => {
            if (urbana[c] || molhada[c]) return;
            const chao = G.encolher(poligono(c), folgasDe(c));
            if (!chao) return;
            const perto = G.dist(G.centro(chao), [0, 0]) / R;
            if (!baixo && ctx.solo !== 'areia' && rng() < (ctx.solo === 'mata' ? .3 : ctx.solo === 'serra' || ctx.solo === 'neve' ? .25 : .72) * (perto < 1.7 ? 1 : .7)) {
                const faixas = [];
                repartir(chao, limitar(area * .22, 700, 9000), rng, 2, faixas, .2);
                faixas.forEach(f => { const q = G.encolher(f, 1.2); if (q) campos.push({ p: q, tom: floor(rng() * 4), a: G.rumo(q[0], q[1]) }); });
            }
        });
        const pomares = caminhoFora.flatMap(r => {
            const linha = r.nos.map(k => nos[k]);
            const s = [];
            const alcance = min(G.comprimento(linha), 40 + pop / 60);
            for (let d = 14; d < alcance; d += 13 + rng() * 8) for (const l of [-1, 1]) {
                if (rng() < .35) continue;
                const { p, a } = G.noComprimento(linha, d);
                s.push({ p: retangulo(G.polar(11 + rng() * 3, a + PI / 2 * l, p), a, 9 + rng() * 5, 7 + rng() * 3), tom: floor(rng() * 5), traco: r.arestas[0] });
            }
            return s;
        }).filter(c => c.p.every(q => abs(q[0]) < L && abs(q[1]) < L) && !(rio && rio.nos.some((k, i) => i && c.p.some(q => G.projetar(q, nos[rio.nos[i - 1]], nos[k]).d < rio.larg / 2 + 3))));
        casas.push(...pomares);

        const muros = [], torres = [];
        if (ctx.muro) {
            const lista = [...arestas.values()].filter(e => e.muro);
            for (const e of lista) muros.push([nos[e.a], nos[e.b]]);
            for (const k of contorno) if (!portoes.some(p => p.no === k) && !noRio.has(k)) torres.push(nos[k]);
        }
        const costas = [], aguas = [];
        const beiras = new Set([...arestas.values()].filter(e => e.costa));
        while (beiras.size) {
            const grau = k => viz.get(k).filter(a => beiras.has(a.e)).length;
            const primeira = [...beiras].find(e => grau(e.a) === 1 || grau(e.b) === 1) || [...beiras][0];
            let de = grau(primeira.b) === 1 ? primeira.b : primeira.a;
            const linha = [nos[de]];
            for (let a = { e: primeira, ate: de === primeira.a ? primeira.b : primeira.a }; a; a = viz.get(de).find(x => beiras.has(x.e))) {
                beiras.delete(a.e);
                const p = nos[de], q = nos[a.ate], comp = G.dist(p, q);
                const passos = a.e.celulas.some(c => urbana[c]) ? 1 : max(1, round(comp / 14));
                for (let i = 1; i < passos; i++) linha.push(G.polar((rng() - .5) * min(9, comp * .1), G.rumo(p, q) + PI / 2, G.entre(p, q, i / passos)));
                linha.push(q);
                de = a.ate;
            }
            costas.push(linha);
            aguas.push(G.dist(linha[0], linha[linha.length - 1]) > 1 ? marAlem(linha, ctx.mar, L) : ctx.ilha && linha.length > 20 ? marEmVolta(linha.slice(1), L) : linha);
        }
        const piers = [];
        if (ctx.mar !== null) for (const v of vias.filter(v => v.classe === 'cais')) for (let d = 14; d < v.comp - 8; d += 38 + rng() * 26) {
            const { p, a } = G.noComprimento(v.linha, d);
            const fora = [a - PI / 2, a + PI / 2].sort((x, y) => G.abertura(x, ctx.mar) - G.abertura(y, ctx.mar))[0];
            piers.push({ p: G.polar(5, fora, p), a: fora, c: 24 + rng() * 22, larg: 4 });
        }

        const adj = new Map();
        const posicao = k => nos[lugarDoNo.get(k)];
        for (const [k, l] of grafo) adj.set(k, l.filter(a => a.ponte !== undefined ? nos.pontes?.has(a.ponte) : deTraco.has(a.e.id)).map(a => ({ ate: a.ate, d: a.d, via: a.e ? tracos.indexOf(deTraco.get(a.e.id)) : -1 })));

        for (const c of casas) {
            const m = G.centro(c.p);
            const possiveis = c.traco ? [c.traco] : lacos[c.quarteirao].map((a, i) => arestas.get(idDe(a, lacos[c.quarteirao][(i + 1) % lacos[c.quarteirao].length]))).filter(e => deTraco.has(e.id));
            let melhor = null;
            for (const e of possiveis) {
                const r = G.projetar(m, nos[e.a], nos[e.b]);
                if (!melhor || r.d < melhor.d) melhor = { ...r, e };
            }
            c.c = m;
            if (melhor) { c.via = tracos.indexOf(deTraco.get(melhor.e.id)); c.frente = melhor.q; c.longe = melhor.d; }
        }
        return {
            R, L, vias, casas, quarteiroes, campos, aguas, costas, piers, pontes, muros, torres, fortes,
            rio: rio && { linha: G.suavizar(rio.nos.map(k => nos[k]), 2), larg: rio.larg },
            praca: terreiros[0] || null,
            portoes: portoes.map(p => ({ p: nos[p.no], a: G.rumo([0, 0], nos[p.no]), saida: p.saida })),
            solos: urbana.map((s, c) => s ? { p: poligono(c), c: G.centro(poligono(c)) } : null).filter(Boolean),
            grafo: { adj, posicao }
        };
    }

    function retangulo(c, a, w, h) {
        const u = [Math.cos(a) * w / 2, Math.sin(a) * w / 2], v = [-Math.sin(a) * h / 2, Math.cos(a) * h / 2];
        return [[c[0] - u[0] - v[0], c[1] - u[1] - v[1]], [c[0] + u[0] - v[0], c[1] + u[1] - v[1]], [c[0] + u[0] + v[0], c[1] + u[1] + v[1]], [c[0] - u[0] + v[0], c[1] - u[1] + v[1]]];
    }

    function povoado(ctx, rng) {
        const { pop, baixo } = ctx;
        const n = limitar(round(pop / 4.6), 3, 230);
        const forma = ctx.forma || (ctx.saidas.length > 2 && rng() < .4 ? 'cruz' : rng() < .45 ? 'roda' : 'linha');
        const testada = 15;
        const total = n * testada / 2 * 1.25 + 60;
        const vias = [];
        const nova = (classe, linha, larg, extra = {}) => { const v = { classe, linha, larg, comp: G.comprimento(linha), ...extra }; vias.push(v); return v; };
        const secas = ctx.saidas.filter(s => !porMar(s, ctx)).map(s => {
            if (ctx.mar === null || G.abertura(s.rumo, ctx.mar) > 1.35) return s;
            return { ...s, rumo: ctx.mar + (Math.sin(s.rumo - ctx.mar) < 0 ? -1.35 : 1.35) };
        });
        const rumos = secas.map(s => s.rumo);
        const eixo = ctx.mar !== null ? ctx.mar + PI / 2 : rumos[0] ?? rng() * VOLTA;
        const oposto = rumos.find(r => G.abertura(r, eixo) > 2) ?? eixo + PI + (rng() - .5) * .5;
        const sinuosa = (a, b, k = .08) => {
            const onda = G.onda(rng), d = G.dist(a, b), t = G.rumo(a, b) + PI / 2, passos = max(3, round(d / 12));
            return Array.from({ length: passos + 1 }, (_, i) => G.polar(onda(i / passos * 3) * d * k * Math.sin(i / passos * PI), t, G.entre(a, b, i / passos)));
        };
        const quantasRuas = max(ctx.ruas.length, 2);
        const galho = (v, onde, lado, comp, classe = 'rua', larg = 4.5) => {
            const i = limitar(round(onde * (v.linha.length - 1)), 1, v.linha.length - 2);
            const a = G.rumo(v.linha[i - 1], v.linha[i + 1]) + lado * (PI / 2 + (rng() - .5) * .35);
            return nova(classe, sinuosa(v.linha[i], G.polar(comp, a, v.linha[i]), .1), larg);
        };
        let praca = null;
        const mestras = [];
        let R;

        if (forma === 'roda') {
            const r = limitar(12 + sqrt(n) * 3.2, 18, 46);
            const volta = G.onda(rng);
            praca = Array.from({ length: 14 }, (_, i) => G.polar(r * (1 + volta(i / 14 * 4) * .1), i / 14 * VOLTA));
            nova('praca', [...praca, praca[0]], 5);
            const pontas = [...new Set([eixo, oposto, ...rumos.slice(0, 3)])].filter((a, i, l) => l.findIndex(b => G.abertura(a, b) < .7) === i);
            while (pontas.length < min(5, max(quantasRuas - 1, n > 60 ? 4 : 2))) { const a = rng() * VOLTA; if (pontas.every(b => G.abertura(a, b) > .7)) pontas.push(a); }
            const cada = max(26, (total - r * 7) / pontas.length);
            for (const a of pontas) {
                const de = praca.reduce((m, p) => G.abertura(G.rumo([0, 0], p), a) < G.abertura(G.rumo([0, 0], m), a) ? p : m);
                mestras.push(nova('via', sinuosa(de, G.polar(r + cada, a), .07), 6));
            }
            R = r + cada;
        } else if (forma === 'cruz') {
            const cada = max(40, total / 4);
            for (const k of [0, 1, 2, 3]) mestras.push(nova('via', sinuosa([0, 0], G.polar(cada, eixo + k * PI / 2 + (rng() - .5) * .2), .05), 6.5));
            R = cada;
        } else if (forma === 'degraus') {
            const niveis = limitar(round(sqrt(n / 5)) + 1, 2, 5), comp = max(56, total / niveis), sobe = ctx.mar !== null ? ctx.mar + PI : eixo + PI / 2;
            const meios = [];
            for (let i = 0; i < niveis; i++) {
                const c = G.polar((i - (niveis - 1) / 2) * 30, sobe);
                const de = G.polar(-comp / 2, sobe + PI / 2, c), ate = G.polar(comp / 2, sobe + PI / 2, c);
                const linha = Array.from({ length: 13 }, (_, k) => G.polar(Math.sin(k / 12 * PI) * comp * .1, sobe, G.entre(de, ate, k / 12)));
                mestras.push(nova(i ? 'rua' : 'via', linha, 4.5, { nivel: sobe }));
                meios.push(linha[4 + (i % 2) * 4], linha[8 - (i % 2) * 4]);
            }
            for (let i = 0; i < niveis - 1; i++) nova('escada', [mestras[i].linha[i % 2 ? 4 : 8], mestras[i + 1].linha[i % 2 ? 4 : 8]], 4);
            R = max(comp / 2, niveis * 17);
        } else if (forma === 'predio') {
            const v = nova('via', sinuosa(G.polar(18, eixo), G.polar(70 + n * 2, eixo), .06), 5);
            mestras.push(v);
            nova('rua', sinuosa(v.linha[2], G.polar(46, eixo + 1.5, v.linha[2]), .1), 3.5);
            R = 78 + n * 2;
        } else if (forma === 'espalhada') {
            const cada = max(70, total * .8);
            const v = nova('via', sinuosa(G.polar(cada / 2, oposto), G.polar(cada / 2, eixo), .16), 5);
            mestras.push(v);
            for (let i = 1; i < max(quantasRuas, limitar(round(n / 9), 2, 7)); i++) galho(v, (i + .2) / (quantasRuas + 1.6) % .9 + .05, i % 2 ? 1 : -1, 60 + rng() * 60, 'rua', 3);
            R = cada / 2 + 40;
        } else {
            const comp = limitar(total * (n > 60 ? .5 : .78), 80, 420);
            const v = nova('via', sinuosa(G.polar(comp / 2, oposto), G.polar(comp / 2, eixo), .1), 6.5);
            mestras.push(v);
            const ramos = max(quantasRuas - 1, n > 60 ? 4 : 1);
            for (let i = 0; i < ramos; i++) galho(v, .22 + .56 * (ramos === 1 ? .5 : i / (ramos - 1)), i % 2 ? 1 : -1, max(34, (total - comp) / ramos), 'rua', 4.5);
            R = max(comp / 2, 60);
        }
        while (vias.length < ctx.ruas.length) galho(mestras[vias.length % mestras.length], .3 + rng() * .4, rng() < .5 ? 1 : -1, 36 + rng() * 24);

        const recuoDoMar = R * (forma === 'roda' ? .8 : .42) + 34;
        const aguas = [], costas = [], piers = [];
        const L = R + 150;
        const costa = ctx.mar !== null && (t => G.polar(t, ctx.mar + PI / 2, G.polar(recuoDoMar + praiaDe(t / 60) * 9, ctx.mar)));
        function praiaDe(t) { return (praiaDe.onda ||= G.onda(rng))(t); }
        if (ctx.ilha) {
            const volta = G.onda(rng), raio = R + 55;
            const beira = Array.from({ length: 60 }, (_, i) => G.polar(raio * (1 + volta(i / 60 * VOLTA * .95) * .12), i / 60 * VOLTA));
            costas.push([...beira, beira[0]]);
            aguas.push(marEmVolta(beira, L));
        } else if (costa) {
            const linha = Array.from({ length: 61 }, (_, i) => costa((i / 30 - 1) * L * 1.7));
            costas.push(linha);
            aguas.push(marAlem(linha, ctx.mar, L));
        }
        const molhado = p => aguas.some(a => G.dentro(a, p));
        for (const v of vias) {
            const corta = v.linha.findIndex((p, i) => i > 1 && molhado(p));
            if (corta > 0) { v.linha = v.linha.slice(0, max(3, corta)); v.comp = G.comprimento(v.linha); }
        }
        if (costa || ctx.ilha) {
            const alvo = G.polar(ctx.ilha ? R + 55 : recuoDoMar, ctx.mar);
            const base = vias.flatMap(v => v.linha).reduce((m, p) => G.dist(p, alvo) < G.dist(m, alvo) ? p : m);
            const reta = Array.from({ length: 60 }, (_, i) => G.polar(i * 4, ctx.mar, base)), agua = reta.findIndex(molhado);
            const passo = agua < 0 ? reta : reta.slice(0, max(1, agua));
            if (passo.length > 1) nova('cais', passo, 4);
            const beira = passo[passo.length - 1];
            piers.push({ p: beira, a: ctx.mar, c: 26, larg: 3.5 });
            if (n > 25) piers.push({ p: G.polar(22, ctx.mar + PI / 2, beira), a: ctx.mar, c: 20, larg: 3 });
        }
        let rio = null;
        if (ctx.rio && !ctx.ilha) {
            const a = ctx.mar ?? eixo + PI / 2, fora = R * .3 + 26;
            const linha = ctx.mar !== null ? sinuosa(G.polar(-L * 1.4, a, G.polar(fora, a + PI / 2)), G.polar(recuoDoMar + 14, a, G.polar(fora, a + PI / 2)), .05)
                : sinuosa(G.polar(L * 1.5, eixo, G.polar(fora, eixo + PI / 2)), G.polar(L * 1.5, eixo + PI, G.polar(fora, eixo + PI / 2)), .035);
            rio = { linha: G.suavizar(linha, 1), larg: 9 + rng() * 6 };
        } else if (ctx.lago) {
            const c = G.polar(R * .5 + 44, eixo + PI / 2), volta = G.onda(rng);
            const margem = Array.from({ length: 24 }, (_, i) => G.polar(30 * (1 + volta(i / 24 * 5) * .22), i / 24 * VOLTA, c));
            aguas.push(margem);
            costas.push([...margem, margem[0]]);
        }

        const estradas = secas.slice(0, 4).map(s => {
            const pontas = vias.filter(v => ['via', 'rua'].includes(v.classe)).flatMap(v => [v.linha[0], v.linha[v.linha.length - 1]]);
            const de = pontas.reduce((m, p) => G.dist(p, G.polar(L, s.rumo)) < G.dist(m, G.polar(L, s.rumo)) ? p : m);
            return nova('estrada', sinuosa(de, G.polar(L * 1.32, s.rumo), .05), 5, { saida: s });
        });

        const pontes = [];
        const noRio = p => rio && G.naLinha(p, rio.linha).d < rio.larg / 2;
        if (rio) for (const v of vias) for (let d = 0; d < v.comp; d += 4) {
            const { p, a } = G.noComprimento(v.linha, d);
            if (noRio(p) && !pontes.some(o => G.dist(o.p, p) < 24)) { const r = G.naLinha(p, rio.linha); pontes.push({ p: r.q, a, c: rio.larg + 10, larg: v.larg + 1 }); }
        }

        const casas = [], quintais = [];
        const chao = { x: new Map() };
        const lotado = (p, raio) => {
            const cx = floor(p[0] / 24), cy = floor(p[1] / 24);
            for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of chao.x.get(`${cx + i},${cy + j}`) || []) if (G.dist(o[0], p) < o[1] + raio) return true;
            return false;
        };
        const ocupar = (p, raio) => { const k = `${floor(p[0] / 24)},${floor(p[1] / 24)}`; if (!chao.x.has(k)) chao.x.set(k, []); chao.x.get(k).push([p, raio]); };
        const livre = (p, raio) => !lotado(p, raio) && !molhado(p) && !(praca && G.dentro(praca, p)) && !(rio && G.naLinha(p, rio.linha).d < rio.larg / 2 + raio)
            && vias.every(v => G.naLinha(p, v.linha).d > v.larg / 2 + raio * .72);

        if (forma === 'predio') {
            const w = 26 + min(n, 14), h = 16;
            for (const [c, a, x, y] of [[[0, 0], eixo + PI / 2, w, h], [G.polar(w * .5, eixo + PI / 2, G.polar(-h * .9, eixo)), eixo, h * 1.6, 9], [G.polar(-w * .5, eixo + PI / 2, G.polar(-h * .9, eixo)), eixo, h * 1.6, 9]]) {
                casas.push({ p: retangulo(c, a, x, y), c, grande: true, tom: 1 });
                ocupar(c, max(x, y) * .55);
            }
        }
        const vagas = [];
        vias.forEach((v, i) => {
            if (v.classe === 'cais' && n < 12 || v.classe === 'escada') return;
            const lados = v.classe === 'praca' || v.nivel !== undefined ? [1] : [1, -1];
            const alcance = v.classe === 'estrada' ? min(v.comp, 60) : v.comp;
            for (const l of lados) for (let d = 8 + rng() * 6; d < alcance - 4; d += testada * (.86 + rng() * .4)) {
                const { p, a } = G.noComprimento(v.linha, d);
                if (max(abs(p[0]), abs(p[1])) > L - 45) continue;
                const fora = v.classe === 'praca' ? G.rumo([0, 0], p) : v.nivel !== undefined ? v.nivel : a + PI / 2 * l;
                const afastado = forma === 'espalhada' ? 9 + rng() * 22 : v.larg / 2 + 5.5 + rng() * 2;
                vagas.push({ v: i, frente: p, c: G.polar(afastado, fora, p), a: fora, nota: G.dist(p, [0, 0]) * (.8 + rng() * .5) * (v.classe === 'estrada' ? 1.7 : 1) });
            }
        });
        vagas.sort((a, b) => a.nota - b.nota);
        for (const g of vagas) {
            if (casas.length >= n) break;
            if (forma === 'espalhada' && rng() < .35) continue;
            const w = 8 + rng() * 5, h = 6.5 + rng() * 3;
            if (!livre(g.c, max(w, h) * .52)) continue;
            casas.push({ p: retangulo(g.c, g.a + PI / 2, w, h), c: g.c, via: g.v, frente: g.frente, tom: floor(rng() * 5) });
            ocupar(g.c, max(w, h) * .55);
            if (rng() < .22) { const k = G.polar(h * .8, g.a, G.polar(w * .3, g.a + PI / 2, g.c)); if (livre(k, 2)) casas[casas.length - 1].puxado = retangulo(k, g.a, h * .9, w * .45); }
            const fundo = 13 + rng() * 14, q = G.polar(h / 2 + fundo / 2 + 1, g.a, g.c);
            if (!baixo && forma !== 'estacas' && livre(G.polar(fundo * .3, g.a, q), 4)) quintais.push({ p: retangulo(q, g.a + PI / 2, 11 + rng() * 3, fundo), tom: floor(rng() * 4), a: g.a });
        }
        for (const c of casas) if (c.via === undefined) {
            vias.forEach((v, i) => { const r = G.naLinha(c.c, v.linha); if (!c.frente || r.d < c.longe) { c.via = i; c.frente = r.q; c.longe = r.d; } });
        }

        const campos = [];
        if (!baixo && !['areia', 'neve'].includes(ctx.solo) && forma !== 'estacas') {
            const anel = G.voronoi(Array.from({ length: 46 }, (_, i) => G.polar((R * .75 + 30) + (L * 1.35 - R * .75) * sqrt((i + .4) / 46), i * 2.39996 + rng() * .4)), ENVOLTORIO(L));
            for (const p of anel) {
                const c = G.centro(p);
                if (G.dist(c, [0, 0]) < R * .8 + 26 || rng() > ({ mata: .22, serra: .25, mangue: .12 }[ctx.solo] ?? .62)) continue;
                const chaoDoCampo = G.encolher(p, 5);
                if (!chaoDoCampo || chaoDoCampo.some(molhado) || rio && chaoDoCampo.some(q => G.naLinha(q, rio.linha).d < rio.larg)) continue;
                const faixas = [];
                repartir(chaoDoCampo, 1500, rng, 1.6, faixas, .15);
                for (const f of faixas) {
                    const m = G.centro(f), raio = sqrt(G.area(f)) * .5;
                    if (vias.some(v => G.naLinha(m, v.linha).d < v.larg / 2 + raio * .8) || casas.some(k => G.dist(k.c, m) < raio + 9)) continue;
                    campos.push({ p: f, tom: floor(rng() * 4), a: G.rumo(f[0], f[1]) });
                }
            }
        }
        const nos = [], adj = new Map();
        const unir = (a, b, via) => { const d = G.dist(nos[a], nos[b]); for (const [x, y] of [[a, b], [b, a]]) { if (!adj.has(x)) adj.set(x, []); adj.get(x).push({ ate: y, d, via }); } };
        const no = p => { const k = nos.findIndex(q => G.dist(q, p) < 1.2); return k >= 0 ? k : nos.push(p) - 1; };
        vias.forEach((v, i) => v.linha.forEach((p, k) => {
            if (!k) return;
            const a = no(v.linha[k - 1]), b = no(p);
            if (a !== b) unir(a, b, i);
        }));
        return {
            R, L, forma, vias, casas, quarteiroes: [], quintais, campos, aguas, costas, piers, pontes, rio, praca, muros: ctx.muro ? cerca(R, estradas, rng, molhado) : [], torres: [], fortes: [],
            portoes: estradas.map(e => ({ p: e.linha[0], a: e.saida.rumo, saida: e.saida, solto: true })), solos: [], grafo: { adj, posicao: k => nos[k] }
        };
    }

    function cerca(R, estradas, rng, molhado) {
        const volta = G.onda(rng), raio = R + 26;
        const p = Array.from({ length: 40 }, (_, i) => G.polar(raio * (1 + volta(i / 40 * 5) * .06), i / 40 * VOLTA));
        return p.map((q, i) => [q, p[(i + 1) % 40]]).filter(([a, b]) => !molhado(a) && !molhado(b) && !estradas.some(e => G.naLinha(G.entre(a, b, .5), e.linha).d < 9));
    }

    const NOME_DE_CAIS = /^(cais|porto|doca|beira|margem|orla|praia)/, NOME_DE_PRACA = /^(praca|largo|terreiro|patio|adro|rossio|roda)/, NOME_DE_ESCADA = /^(escad|ladeira|degrau|subida|descida|rampa)/, NOME_DE_ESTRADA = /^(estrada|caminho|trilha)/;
    function batizar(planta, ctx) {
        const { vias } = planta;
        const sem = c => vias.filter(v => !v.nome && c(v)).sort((a, b) => b.comp - a.comp)[0];
        const dar = (v, [nome, nota]) => { v.nome = nome; v.nota = nota; };
        const sobra = [];
        for (const r of ctx.ruas) {
            const nome = cruas(r[0]);
            const v = NOME_DE_PRACA.test(nome) ? sem(v => v.classe === 'praca') : NOME_DE_CAIS.test(nome) ? sem(v => v.classe === 'cais') : NOME_DE_ESCADA.test(nome) ? sem(v => v.classe === 'escada')
                : /^ponte|\bponte\b/.test(nome) ? sem(v => v.ponte) : NOME_DE_ESTRADA.test(nome) && planta.forma ? sem(v => v.classe === 'estrada' && v.comp) : null;
            if (v) dar(v, r); else sobra.push(r);
        }
        for (const r of sobra) {
            const v = sem(v => v.classe === 'via') || sem(v => ['rua', 'cais'].includes(v.classe)) || sem(v => v.classe !== 'estrada') || sem(() => true);
            if (v) dar(v, r);
        }
        const rng = G.sorte(`${ctx.chave}/nomes`);
        const livres = ctx.nomes.map(n => [rng(), n]).sort((a, b) => a[0] - b[0]).map(x => x[1]).filter(n => !ctx.ruas.some(r => r[0] === n));
        for (const v of vias) if (v.classe === 'estrada' && !v.nome) v.nome = `Estrada de ${v.saida.nome}`;
        for (const v of vias.filter(v => !v.nome).sort((a, b) => b.comp - a.comp)) {
            const nome = cruas(v.classe), k = livres.findIndex(n => (NOME_DE_CAIS.test(cruas(n)) ? 'cais' : NOME_DE_PRACA.test(cruas(n)) ? 'praca' : 'rua') === (nome === 'cais' || nome === 'praca' ? nome : 'rua'));
            if (k >= 0 && !planta.forma) v.nome = livres.splice(k, 1)[0];
            else if (v.classe === 'praca') v.nome = 'Praça do Poço';
            else if (v.classe === 'cais') v.nome = planta.forma ? 'Descida do Cais' : 'Beira do Cais';
        }
        for (const p of planta.portoes) p.nome = p.solto ? `Saída para ${p.saida.nome}` : `${ctx.muro ? 'Portão' : 'Saída'} de ${p.saida.nome}`;
    }

    const porMar = (s, ctx) => ctx.mar !== null && (ctx.ilha || s.agua || G.abertura(s.rumo, ctx.mar) < .7);
    function sinalizar(planta, ctx) {
        const { vias, L, R, piers } = planta;
        const dentro = p => max(abs(p[0]), abs(p[1])) < L * .93;
        planta.saidas = planta.portoes.map(g => {
            const v = vias.find(v => v.classe === 'estrada' && v.saida === g.saida);
            const linha = v ? v.linha.filter(dentro) : [];
            const p = linha.length ? linha.reduce((m, q) => G.dist(q, [0, 0]) > G.dist(m, [0, 0]) ? q : m) : G.polar(R * 1.15, g.a);
            const inteira = v && G.dist(v.linha[0], [0, 0]) > G.dist(v.linha[v.linha.length - 1], [0, 0]) ? [...v.linha].reverse() : v?.linha;
            const fim = inteira ? { p: inteira[inteira.length - 1], a: G.rumo(inteira[max(0, inteira.length - 3)], inteira[inteira.length - 1]) } : { p, a: g.saida.rumo };
            return { nome: g.saida.nome, chave: g.saida.chave, tempo: g.saida.tempo, agua: g.saida.agua, p, a: g.saida.rumo, fim };
        });
        if (!piers.length) return;
        const giro = s => Math.sin(s.rumo - ctx.mar);
        const barcos = ctx.saidas.filter(s => porMar(s, ctx) && !planta.saidas.some(o => o.chave === s.chave)).slice(0, 3).sort((a, b) => giro(a) - giro(b));
        const cais = piers.reduce((m, p) => G.dist(p.p, [0, 0]) < G.dist(m.p, [0, 0]) ? p : m);
        const largada = G.polar(cais.c + (planta.forma ? 34 : 60), cais.a, cais.p);
        barcos.forEach((s, i) => {
            const p = G.polar((i - (barcos.length - 1) / 2) * L * .46, cais.a + PI / 2, G.polar(i % 2 * L * .16, cais.a, largada));
            planta.saidas.push({ nome: s.nome, chave: s.chave, tempo: s.tempo, p: p.map(v => limitar(v, -L * .9, L * .9)), a: s.rumo, barco: true });
        });
    }

    function dividirBairros(planta, ctx, rng) {
        const { solos, R } = planta;
        const nomes = ctx.bairros;
        if (!nomes.length || !solos.length) return;
        const fase = rng() * VOLTA;
        let sedes = nomes.map((b, i) => i ? G.polar(R * .62, fase + (i - 1) / (nomes.length - 1) * VOLTA) : [0, 0]);
        const perto = p => sedes.reduce((m, s, i) => G.dist(s, p) < G.dist(sedes[m], p) ? i : m, 0);
        for (let k = 0; k < 5; k++) sedes = sedes.map((s, i) => { const l = solos.filter(x => perto(x.c) === i); return l.length ? l.reduce((m, x) => [m[0] + x.c[0] / l.length, m[1] + x.c[1] / l.length], [0, 0]) : s; });
        solos.forEach(s => { s.bairro = perto(s.c); });
        planta.bairros = nomes.map(([nome, nota], i) => ({ nome, nota, c: sedes[i], solos: solos.filter(s => s.bairro === i) })).filter(b => b.solos.length);
    }

    const GRANDES = /templo|santu|mercado|corte|institui|predio publico|arena|estaleiro|armaz|biblioteca|guilda/;
    function porLugares(planta, ctx, rng) {
        const { casas, vias, R, L, portoes } = planta;
        const usadas = new Set();
        const pinos = [];
        const porNome = new Map(vias.map((v, i) => [cruas(v.nome), i]));
        const ponta = (p, via) => ({ p, via, frente: G.naLinha(p, vias[via].linha).q });
        const aSair = rumo => {
            const e = vias.map((v, i) => [v, i]).filter(([v]) => v.classe === 'estrada');
            return e.length ? e.reduce((m, x) => G.abertura(x[0].saida.rumo, rumo) < G.abertura(m[0].saida.rumo, rumo) ? x : m) : null;
        };
        const folga = min(R * .24, 120);
        const aperto = p => { let s = 0; for (const o of pinos) { const d = G.dist(o.p, p); if (d < folga) s += (1 - d / folga) * R * .5; } return s; };
        const ordem = ctx.lugares.map((l, i) => [l, i]).sort((a, b) => GRANDES.test(cruas(b[0].tipo)) - GRANDES.test(cruas(a[0].tipo)));
        for (const [l, i] of ordem) {
            const tipo = cruas(l.tipo), cat = A.categoriaDoLugar(l);
            const pino = { id: l.id, nome: l.nome, tipo: l.tipo, cat, reg: l, ordem: i };
            const forte = planta.fortes.find(f => f.lugar === l);
            if (forte) { Object.assign(pino, ponta(G.centro(forte.patio), maisPerto(vias, G.centro(forte.patio)))); pinos.push(pino); continue; }
            if (l.zona === 'Arredores' || /hora|dia/.test(cruas(l.distancia))) {
                const rumo = A.RUMO_DA_PALAVRA(`${l.distancia || ''} ${l.onde || ''}`) ?? (rng() * VOLTA);
                const saida = aSair(rumo);
                const colado = /\b(cinco|dez) minutos/.test(cruas(l.distancia));
                let p = G.polar(colado ? R + 46 : L - 26, rumo);
                p = [limitar(p[0], 26 - L, L - 26), limitar(p[1], 26 - L, L - 26)];
                if (saida && G.abertura(saida[0].saida.rumo, rumo) < .9) {
                    const linha = saida[0].linha, r = G.comprimento(linha);
                    const alvo = colado ? min(r * .4, 60) : r;
                    let d = alvo;
                    while (d > 8 && G.noComprimento(linha, d).p.some(c => abs(c) > L - 24)) d -= 8;
                    const { p: q, a } = G.noComprimento(linha, d);
                    p = G.polar(14, a + PI / 2 * (rng() < .5 ? 1 : -1), q);
                }
                p = p.map(v => limitar(v, 26 - L, L - 26));
                while (pinos.some(o => G.dist(o.p, p) < 17)) p = G.polar(18, G.rumo(p, [0, 0]) + (rng() - .5) * 2, p);
                Object.assign(pino, ponta(p, saida ? saida[1] : maisPerto(vias, p)), { fora: true });
                pinos.push(pino);
                continue;
            }
            const rua = porNome.get(cruas(l.onde));
            const naAgua = /porto|estaleiro|farol|doca|peixaria/.test(tipo) && vias.findIndex(v => v.classe === 'cais');
            const via = rua ?? (naAgua !== false && naAgua >= 0 ? naAgua : undefined);
            const deEntrada = /posto de guarda|estabulo|estalagem/.test(tipo) && portoes.length;
            const nota = c => (via !== undefined && c.via !== via ? 1e5 : 0) + (c.longe || 0) * 3 + (vias[c.via]?.nome ? 0 : R * 2) + aperto(c.c)
                + (deEntrada ? min(...portoes.map(p => G.dist(p.p, c.c))) : G.dist(c.c, [0, 0]) * (via === undefined ? .8 : .3))
                - (GRANDES.test(tipo) ? G.area(c.p) * .6 : 0) + rng() * R * .35;
            const livres = casas.filter(c => !usadas.has(c));
            const casa = livres.length ? livres.map(c => [nota(c), c]).reduce((m, x) => x[0] < m[0] ? x : m)[1] : null;
            if (casa && !/^(monumento|estatua|marco|ponte|costume|festa|passeio)/.test(tipo)) {
                usadas.add(casa);
                casa.pino = pino;
                Object.assign(pino, { p: casa.c, via: casa.via, frente: casa.frente, casa });
            } else {
                const v = via ?? 0;
                const linha = vias[v].linha, comp = G.comprimento(linha);
                let p;
                for (let k = 0; k < 12; k++) {
                    const r = G.noComprimento(linha, comp * (.2 + rng() * .6) * (1 - k / 14));
                    p = vias[v].classe === 'praca' ? G.entre(r.p, G.centro(linha), .55 + k * .03) : r.p;
                    if (p.every(c => abs(c) < L - 20) && !pinos.some(o => G.dist(o.p, p) < 15)) break;
                }
                Object.assign(pino, { p, via: v, frente: G.naLinha(p, linha).q, aberto: true });
            }
            pinos.push(pino);
        }
        const servicos = ctx.pop < 40 ? [] : A.PLANTAS.servicos.filter(s => ctx.baixo ? !s.soEmCima : true);
        for (const s of servicos) {
            if (ctx.lugares.some(l => s.igual.test(cruas(`${l.tipo} ${l.nome}`)))) continue;
            const quantos = min(ctx.pop / s.um, 4);
            const vezes = floor(quantos) + (rng() < quantos % 1 ? 1 : 0);
            const comEste = new Set();
            for (let k = 0; k < vezes; k++) {
                const livres = casas.filter(c => c.via !== undefined && vias[c.via].nome && !comEste.has(c.via) && !usadas.has(c));
                if (!livres.length) break;
                const nota = c => rng() * R + aperto(c.c) + (vias[c.via].classe === 'via' || vias[c.via].classe === 'praca' ? 0 : R * .4) + (c.longe || 0) * 2 + (s.beira ? -G.dist(c.c, [0, 0]) * .8 : G.dist(c.c, [0, 0]) * .3);
                const casa = livres.map(c => [nota(c), c]).reduce((m, x) => x[0] < m[0] ? x : m)[1];
                usadas.add(casa);
                comEste.add(casa.via);
                const rua = vias[casa.via].nome;
                const pino = { id: `${A.slug(s.nome)}-${A.slug(rua)}`, nome: `${s.nome} ${A.da(rua)}`, tipo: s.nome, cat: s.cat, comum: true, p: casa.c, via: casa.via, frente: casa.frente, casa, reg: { nome: s.nome, tipo: s.nome, desc: s.desc, quando: s.quando, oferta: s.oferta } };
                casa.pino = pino;
                pinos.push(pino);
            }
        }
        planta.pinos = pinos.sort((a, b) => (a.comum || false) - (b.comum || false) || a.ordem - b.ordem);
    }
    const maisPerto = (vias, p) => vias.reduce((m, v, i) => { const { d } = G.naLinha(p, v.linha); return d < m[0] ? [d, i] : m; }, [Infinity, 0])[1];
    const FEMININO = /^(rua|travessa|praca|ladeira|escad|estrada|calcada|galeria|ponte|beira|trilha|viela|vala|descida|subida|roda|rampa|orla|praia|volta|curva|fila|passagem|margem|doca|alameda|avenida)/;
    A.da = nome => `${FEMININO.test(cruas(nome)) ? 'da' : 'do'} ${nome}`;
    A.na = nome => `${FEMININO.test(cruas(nome)) ? 'na' : 'no'} ${nome}`;

    function plantarMato(planta, ctx, rng) {
        const { L, R, vias, casas, campos, aguas, rio } = planta;
        const quantos = { mata: 620, serra: 260, neve: 300, areia: 40, mangue: 300, pedra: 170 }[ctx.solo] ?? 230;
        const grade = new Map();
        const chave = p => `${floor(p[0] / 30)},${floor(p[1] / 30)}`;
        for (const c of casas) { const k = chave(c.c); if (!grade.has(k)) grade.set(k, []); grade.get(k).push(c.c); }
        const perto = p => { const x = floor(p[0] / 30), y = floor(p[1] / 30); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const c of grade.get(`${x + i},${y + j}`) || []) if (G.dist(c, p) < 11) return true; return false; };
        const trilhas = vias.map(v => v.linha);
        const arvores = [];
        const moita = G.onda(rng), outra = G.onda(rng);
        for (let k = 0; k < quantos * 5 && arvores.length < quantos; k++) {
            const p = [(rng() * 2 - 1) * L, (rng() * 2 - 1) * L];
            const dentro = G.dist(p, [0, 0]) < R;
            if (dentro && planta.solos.length || moita(p[0] / L * 5) + outra(p[1] / L * 5) < (dentro ? .6 : -.2) + rng() * .6) continue;
            if (perto(p) || campos.some(c => G.dist(c.p[0], p) < 160 && G.dentro(c.p, p)) || aguas.some(a => G.dentro(a, p)) || rio && G.naLinha(p, rio.linha).d < rio.larg / 2 + 4 || trilhas.some(l => G.naLinha(p, l).d < 8)) continue;
            arvores.push([p[0], p[1], (planta.forma ? 3.4 : L / 130) * (.7 + rng() * .7), floor(rng() * 3)]);
        }
        planta.arvores = arvores.sort((a, b) => a[1] - b[1]);
    }

    function cavar(planta, ctx, rng) {
        const { L, R } = planta;
        const volta = G.onda(rng), raio = R * 1.16 + 34;
        const abre = a => ctx.mar === null ? 1 : 1 + .42 * max(0, Math.cos(a - ctx.mar));
        planta.gruta = Array.from({ length: 72 }, (_, i) => G.polar(min(L * .97, raio * abre(i / 72 * VOLTA) * (1 + volta(i / 72 * VOLTA * .95) * .11 + (rng() - .5) * .025)), i / 72 * VOLTA));
    }

    function costurar({ adj, posicao }) {
        const nos = [...adj.keys()].filter(k => adj.get(k).length);
        const grupos = [];
        const visto = new Set();
        for (const k of nos) {
            if (visto.has(k)) continue;
            const grupo = [k];
            visto.add(k);
            for (let i = 0; i < grupo.length; i++) for (const { ate } of adj.get(grupo[i])) if (!visto.has(ate)) { visto.add(ate); grupo.push(ate); }
            grupos.push(grupo);
        }
        const [tronco, ...soltos] = grupos.sort((a, b) => b.length - a.length);
        for (const grupo of soltos) {
            let par = null;
            for (const a of grupo) for (const b of tronco) { const d = G.dist(posicao(a), posicao(b)); if (!par || d < par[0]) par = [d, a, b]; }
            const [d, a, b] = par;
            adj.get(a).push({ ate: b, d, via: adj.get(b)[0].via });
            adj.get(b).push({ ate: a, d, via: adj.get(a)[0].via });
            tronco.push(...grupo);
        }
    }

    // Edimos é suspensa: no mapa comum a planta só vale em cima das plataformas, com o mesmo contorno do mapa em 3D.
    function pendurar(planta, { r, beira, pinos }) {
        const aneis = beira.map(l => Array.from({ length: l.length / 2 }, (_, i) => [l[i * 2], l[i * 2 + 1]]));
        const noChao = p => aneis.reduce((n, a) => n + G.dentro(a, p), 0) % 2 === 1;
        Object.assign(planta, { tabuleiro: aneis, raio: r, muros: [], torres: [], aguas: [], costas: [], pontes: [], piers: [], campos: [], quintais: [], rio: null, arvores: planta.arvores.filter(noChao), casas: planta.casas.filter(c => c.pino || noChao(c.c)) });
        for (const p of planta.pinos) if (pinos[p.id]) { p.p = pinos[p.id]; p.frente = p.p.map(v => v * .94); }
        for (const v of planta.vias) if (v.classe === 'estrada') { const l = v.linha.filter(p => G.dist(p, [0, 0]) < planta.R * 1.16); if (l.length > 1) v.linha = l; }
    }

    A.planta = ctx => {
        const rng = G.sorte(ctx.chave);
        const planta = ctx.pop >= 1000 ? cidade(ctx, rng) : povoado(ctx, rng);
        Object.assign(planta, { chave: ctx.chave, nome: ctx.nome, baixo: ctx.baixo, solo: ctx.solo, mar: ctx.mar, ilha: ctx.ilha, bairros: [], palicada: ctx.madeira || ctx.pop < 1000 });
        costurar(planta.grafo);
        batizar(planta, ctx);
        sinalizar(planta, ctx);
        dividirBairros(planta, ctx, rng);
        porLugares(planta, ctx, G.sorte(`${ctx.chave}/lugares`));
        if (ctx.baixo) cavar(planta, ctx, rng);
        plantarMato(planta, ctx, G.sorte(`${ctx.chave}/mato`));
        if (A.TABULEIROS?.[ctx.chave]) pendurar(planta, A.TABULEIROS[ctx.chave]);
        return planta;
    };

    A.trajetoNaPlanta = (planta, de, ate) => {
        const { adj, posicao } = planta.grafo;
        const chaves = [...adj.keys()].filter(k => adj.get(k).length);
        const entrar = p => chaves.map(k => [G.dist(posicao(k), p.frente), k]).sort((a, b) => a[0] - b[0]).slice(0, 6).filter(([d], i, l) => !i || d < l[0][0] + 70);
        const ida = entrar(de), chegada = entrar(ate);
        let melhor = null;
        for (const [d0, k0] of ida) {
            const linha = G.caminho(adj, k0, chegada.map(c => c[1]), a => a.d);
            if (!linha) continue;
            const fim = linha[linha.length - 1], d1 = chegada.find(c => c[1] === fim)[0];
            const d = d0 + d1 + linha.slice(1).reduce((s, k, i) => s + adj.get(linha[i]).find(a => a.ate === k).d, 0);
            if (!melhor || d < melhor.metros) melhor = { metros: d, linha };
        }
        if (de.via === ate.via) {
            const direto = G.dist(de.frente, ate.frente);
            const via = planta.vias[de.via];
            const a = G.naLinha(de.frente, via.linha), b = G.naLinha(ate.frente, via.linha);
            const trecho = a.i <= b.i ? via.linha.slice(a.i, b.i) : via.linha.slice(b.i, a.i).reverse();
            const pontos = [de.frente, ...trecho, ate.frente];
            const metros = G.comprimento(pontos);
            if (!melhor || metros <= melhor.metros * 1.1 || direto < 30) return { metros, pontos: [de.p, ...pontos, ate.p], passos: [{ via: de.via, metros }] };
        }
        if (!melhor) return null;
        const passos = [];
        const somar = (via, metros, rumo, ponte) => {
            const u = passos[passos.length - 1];
            if (u && (via < 0 || u.via === via)) u.metros += metros;
            else passos.push({ via: via < 0 ? de.via : via, metros, rumo });
            if (ponte) passos[passos.length - 1].ponte = true;
        };
        const pontos = melhor.linha.map(posicao);
        somar(de.via, G.dist(de.frente, pontos[0]), 0);
        melhor.linha.slice(1).forEach((k, i) => { const a = adj.get(melhor.linha[i]).find(x => x.ate === k); somar(a.via, a.d, G.rumo(pontos[i], pontos[i + 1]), planta.pontes.some(o => G.projetar(o.p, pontos[i], pontos[i + 1]).d < 5)); });
        somar(ate.via, G.dist(pontos[pontos.length - 1], ate.frente), G.rumo(pontos[pontos.length - 1], ate.frente));
        return { metros: melhor.metros, pontos: [de.p, de.frente, ...pontos, ate.frente, ate.p], passos: passos.filter((p, i, l) => p.metros > 3 || l.length < 3) };
    };
})(typeof window === 'undefined' ? globalThis : window);
