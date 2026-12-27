(function () {
    const A = window.Aedros;
    const G = A.geometria;
    const { PI, max, min, floor, round } = Math;
    const VOLTA = PI * 2;

    // n: moitas por casa da grade; copas: árvores em cada moita; picos: quantas das cinco moitas são de pedra.
    const MATO = {
        plano: { n: .55, copas: 3, cores: ['#5d6f2c', '#6b7d34', '#4f6226'] },
        mata: { n: 5, copas: 9, cores: ['#3a5222', '#45602a', '#2f441b'] },
        mangue: { n: 3.6, copas: 7, cores: ['#3a5426', '#476331', '#2f4720'] },
        serra: { n: 1.5, copas: 4, cores: ['#55603f', '#616b48', '#484f38'], jeito: 'pinha', picos: 3, pedra: ['#a08c72', '#6d5c4a'] },
        neve: { n: .7, copas: 4, cores: ['#6f8a7c', '#7f998b', '#5c766a'], jeito: 'pinha', picos: 1, pedra: ['#a9b0b0', '#6f7a80'], gelo: true },
        areia: { n: .3, copas: 2, cores: ['#8f8a3f', '#7d7d3a', '#a2984b'] },
        agua: { n: 0 },
        baixo: { n: .5, copas: 3, cores: ['#5f8d80', '#77699c', '#8d7c4c'], jeito: 'cogumelo', picos: 2, pedra: ['#626c74', '#353d45'] }
    };
    const PEDACO = 4, MOITA = 96;

    // O chão visto de perto: as cores vêm do mapa pintado, já sem o borrão da costa, e o contorno é desenhado na hora.
    A.chaoDePerto = ({ largura, altura, costa, chao, imagem, lugares }) => {
        const terra = new Path2D(costa);
        const aneis = G.desdobrar(costa);
        // Quanto mais perto, mais recorte: cada trecho reto ganha reentrâncias, sempre as mesmas no mesmo lugar.
        const acaso = (a, b) => { const v = Math.sin(a[0] * 127.1 + a[1] * 311.7 + b[0] * 74.7 + b[1] * 269.5) * 43758.5453; return v - floor(v) - .5; };
        function denteado(a, z, passo, saida) {
            const l = G.dist(a, z);
            if (l < passo) { saida.push(z); return; }
            const d = acaso(a, z) * .26, m = [(a[0] + z[0]) / 2 - (z[1] - a[1]) * d, (a[1] + z[1]) / 2 + (z[0] - a[0]) * d];
            denteado(a, m, passo, saida);
            denteado(m, z, passo, saida);
        }
        const lisos = new Map();
        const sonda = document.createElement('canvas').getContext('2d');
        const em = (forma, p, regra) => sonda.isPointInPath(forma, p[0], p[1], regra || 'nonzero');
        const caixaDe = p => { const c = [Infinity, Infinity, -Infinity, -Infinity]; for (const [a, b] of p) { c[0] = min(c[0], a); c[1] = min(c[1], b); c[2] = max(c[2], a); c[3] = max(c[3], b); } return c; };
        const cruza = (a, b, folga = 0) => a[0] - folga < b[2] && a[2] + folga > b[0] && a[1] - folga < b[3] && a[3] + folga > b[1];

        // Um recorte é água que entra na terra (rio, riacho, enseada) ou terra que entra no mar (cabo):
        // uma linha aberta, em pedaços. Pedaço fixo é a costa da própria cidade, que não pode mudar de lugar.
        const recorte = pecas => ({ pecas, caixa: caixaDe(pecas.flatMap(q => q.p)) });
        function detalhar({ pecas }, passo) {
            const p = [], fixo = [];
            for (const q of pecas) {
                if (q.fixo || !p.length) for (const v of q.p) { p.push(v); fixo.push(Boolean(q.fixo)); }
                else for (let i = 0; i < q.p.length; i++) denteado(p[p.length - 1], q.p[i], passo, p);
                while (fixo.length < p.length) fixo.push(false);
            }
            return { p, fixo };
        }
        const _formas = new WeakMap();
        const formaDe = k => { if (!_formas.has(k)) { const f = new Path2D(); fechar(f, detalhar(k, .3).p); _formas.set(k, f); } return _formas.get(k); };
        const fechar = (forma, p) => { p.forEach((q, i) => i ? forma.lineTo(...q) : forma.moveTo(...q)); forma.closePath(); };

        // Só o que está à vista: o continente inteiro tem milhares de pontos e pesaria a cada quadro.
        // Devolve a terra, a água que entra nela, os cabos e uma beira só, sem emenda, em volta de tudo.
        function recortar(c, e, cortes, cabos) {
            const dentro = new Path2D(), agua = new Path2D(), pontas = new Path2D(), beira = new Path2D(), passo = max(9 / e, .012);
            const trechos = [];
            for (const { p: cru, caixa: b } of aneis) {
                if (!cruza(b, c)) continue;
                const p = [];
                cru.forEach((a, i) => {
                    const z = cru[(i + 1) % cru.length];
                    if (cruza([min(a[0], z[0]), min(a[1], z[1]), max(a[0], z[0]), max(a[1], z[1])], c)) denteado(a, z, passo, p); else p.push(z);
                });
                let forma = p;
                for (const [eixo, lado, sinal] of [[0, c[0], 1], [0, c[2], -1], [1, c[1], 1], [1, c[3], -1]]) {
                    const nova = [];
                    for (let i = 0; i < forma.length; i++) {
                        const a = forma[i], z = forma[(i + 1) % forma.length], da = (a[eixo] - lado) * sinal, dz = (z[eixo] - lado) * sinal;
                        if (da >= 0) nova.push(a);
                        if (da * dz < 0) nova.push(G.entre(a, z, da / (da - dz)));
                    }
                    forma = nova;
                }
                if (forma.length) fechar(dentro, forma);
                trechos.push([...p, p[0]]);
            }
            const vivos = cortes.filter(k => cruza(k.caixa, c)).map(k => ({ caixa: k.caixa, ...detalhar(k, passo), forma: new Path2D() }));
            for (const k of vivos) { fechar(k.forma, k.p); agua.addPath(k.forma); }
            const novos = cabos.filter(k => cruza(k.caixa, c)).map(k => detalhar(k, passo));
            for (const k of novos) fechar(pontas, k.p);

            function riscar(p, vale) {
                let antes = null, valia = false;
                p.forEach((q, i) => {
                    const fora = q[0] < c[0] || q[0] > c[2] || q[1] < c[1] || q[1] > c[3], ok = !fora && vale(q, i);
                    if (antes && ok !== valia && !fora) {
                        // Acha onde a linha entra na água, para a margem encostar na outra sem sobrar nem faltar.
                        let [a, z] = ok ? [q, antes] : [antes, q];
                        for (let n = 0; n < 6; n++) { const m = G.entre(a, z, .5); if (vale(m, i)) a = m; else z = m; }
                        if (ok) beira.moveTo(...a); else beira.lineTo(...a);
                    } else if (ok && !valia) beira.moveTo(...q);
                    if (ok) beira.lineTo(...q);
                    antes = q;
                    valia = ok;
                });
            }
            for (const p of trechos) riscar(p, q => !(vivos.length && em(agua, q)) && !(novos.length && em(pontas, q)));
            for (const k of vivos) {
                const outros = vivos.filter(o => o !== k && cruza(o.caixa, k.caixa));
                riscar(k.p, (q, i) => (k.fixo[i] || em(dentro, q, 'evenodd') || novos.length && em(pontas, q)) && !outros.some(o => em(o.forma, q)));
            }
            for (const k of novos) riscar(k.p, (q, i) => !k.fixo[i] && !em(dentro, q, 'evenodd') && !(vivos.length && em(agua, q)));
            return { dentro, beira, agua: vivos.length && agua, cabos: novos.length && pontas };
        }

        // Rio não atravessa vila: onde passaria por cima, faz uma curva em volta.
        function desviar(pontos, menos) {
            const b = caixaDe(pontos), saida = pontos.map(p => [...p]);
            for (const o of lugares) {
                if (menos && G.dist(o, menos) < .05 || !cruza([o[0], o[1], o[0], o[1]], b, 3)) continue;
                for (let vez = 0; vez < 4; vez++) {
                    let i = 0;
                    saida.forEach((p, k) => { if (G.dist(p, o) < G.dist(saida[i], o)) i = k; });
                    const q = [...saida[i]], falta = 1.4 + q[2] / 2 - G.dist(q, o);
                    if (falta <= .04) break;
                    const reto = G.rumo(saida[max(i - 1, 0)], saida[min(i + 1, saida.length - 1)]) + PI / 2;
                    const lado = Math.cos(reto) * (q[0] - o[0]) + Math.sin(reto) * (q[1] - o[1]) < 0 ? -1 : 1;
                    for (const p of saida) { const d = falta * Math.exp(-((G.dist(p, q) / 2.6) ** 2)) * lado; p[0] += Math.cos(reto) * d; p[1] += Math.sin(reto) * d; }
                }
            }
            return saida;
        }
        // Pontos com largura viram as duas margens, da foz à nascente e de volta.
        function leito(pontos) {
            const margem = lado => pontos.map((p, i) => { const a = G.rumo(pontos[max(0, i - 1)], pontos[min(pontos.length - 1, i + 1)]) + lado * PI / 2; return G.polar(p[2] / 2, a, p); });
            return { ...recorte([{ p: margem(-1).reverse() }, { p: margem(1) }]), eixo: pontos };
        }
        const rios = A.RIOS.map(r => desviar(r)), leitos = rios.map(leito);
        const aguas = [...rios.flat(), ...aneis.flatMap(a => a.p)];

        // O riacho que corta uma vila nasce perto dali e corre até o rio ou o mar mais próximo.
        function riacho(linha, larg, xy, molhada, nome) {
            const rng = G.sorte(`riacho ${nome}`), n = linha.length - 1;
            const perto = p => aguas.reduce((m, q) => { const d = G.dist(p, q); return d < m.d ? { d, q } : m; }, { d: Infinity });
            const [a, b] = [perto(linha[0]), perto(linha[n])];
            const desce = molhada(linha[n]) || !molhada(linha[0]) && b.d <= a.d, meio = (desce ? linha : [...linha].reverse()).map(p => [...p, larg]);
            const [topo, foz] = [meio[0], meio[n]], alvo = desce ? b : a;
            const corre = (de, rumo, ate, w, passos) => {
                const longe = G.dist(de, ate), onda = G.onda(rng), giro = G.polar(longe * .35, rumo, de), volta = G.entre(ate, de, .3);
                return Array.from({ length: passos }, (_, i) => {
                    const u = (i + 1) / passos, v = 1 - u, p = [0, 1].map(k => v * v * v * de[k] + 3 * v * v * u * giro[k] + 3 * v * u * u * volta[k] + u * u * u * ate[k]);
                    return [...G.polar(onda(u * longe * .9) * min(1.1, longe * .09) * Math.sin(PI * u), G.rumo(de, ate) + PI / 2, p), larg + (w - larg) * u];
                });
            };
            const sai = G.rumo(meio[1], topo) + (rng() - .5) * .6, fonte = corre(topo, sai, G.polar(2.4 + rng() * 2, sai, topo), .01, 12).reverse();
            const seco = !(alvo.d < 34), rumo = G.rumo(meio[n - 1], foz), fim = seco ? G.polar(3.5, rumo, foz) : alvo.q;
            const baixo = molhada(foz) ? [] : corre(foz, rumo, fim, seco ? .01 : min(.5, larg + alvo.d * .03), max(10, round(G.dist(foz, fim) * 1.6)));
            return leito([...desviar(fonte, xy), ...meio, ...desviar(baixo, xy)]);
        }
        const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; return [c, x]; };
        function alisar(img, recorte) {
            let [c, x] = tela(1024, 768);
            x.drawImage(img, 0, 0, 1024, 768);
            if (recorte) {
                x.globalCompositeOperation = recorte;
                x.scale(1024 / largura, 768 / altura);
                x.fill(terra, 'evenodd');
                if (recorte === 'destination-in') { x.globalCompositeOperation = 'destination-out'; x.lineWidth = 3; x.stroke(terra); }
            }
            const passos = [];
            while (c.width > 16) {
                const [menor, y] = tela(c.width / 2, c.height / 2);
                y.drawImage(c, 0, 0, menor.width, menor.height);
                passos.push(c = menor);
            }
            const [fim, z] = tela(512, 384);
            for (const p of passos.reverse().filter(p => p.width <= 128)) for (let i = 0; i < 3; i++) z.drawImage(p, 0, 0, 512, 384);
            return { tela: fim, dados: z.getImageData(0, 0, 512, 384).data };
        }
        function liso(nivel) {
            const img = imagem(nivel);
            if (!lisos.has(nivel) && img.complete && img.naturalWidth) lisos.set(nivel, nivel === 'superficie' ? { terra: alisar(img, 'destination-in'), mar: alisar(img, 'destination-out') } : { terra: alisar(img) });
            return lisos.get(nivel);
        }
        const corEm = (camada, [x, y]) => {
            const i = (min(383, max(0, round(y / altura * 384))) * 512 + min(511, max(0, round(x / largura * 512)))) * 4;
            return camada ? [...camada.dados.slice(i, i + 3)] : [90, 96, 60];
        };
        const estampar = (x, fonte, c, largo, alto) => {
            const [a, b] = [max(0, c[0]), max(0, c[1])], [m, n] = [min(largura, c[2]), min(altura, c[3])];
            if (m <= a || n <= b) return;
            const ex = largo / largura, ey = alto / altura;
            x.drawImage(fonte, a * ex, b * ey, (m - a) * ex, (n - b) * ey, a, b, m - a, n - b);
        };

        // Manchas largas e claras-escuras, em vários tamanhos, para o campo não ficar de uma cor só.
        let _mancha;
        function mancha() {
            if (_mancha) return _mancha;
            const [c, x] = tela(256, 256), rng = G.sorte('manchas do campo');
            for (let i = 0; i < 90; i++) {
                const [a, b, r] = [rng() * 256, rng() * 256, 14 + rng() * 46], cor = rng() < .5 ? '255, 236, 150' : '20, 30, 8';
                for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
                    if (a + dx + r < 0 || a + dx - r > 256 || b + dy + r < 0 || b + dy - r > 256) continue;
                    const g = x.createRadialGradient(a + dx, b + dy, 0, a + dx, b + dy, r);
                    g.addColorStop(0, `rgba(${cor}, .13)`);
                    g.addColorStop(1, `rgba(${cor}, 0)`);
                    x.fillStyle = g;
                    x.fillRect(a + dx - r, b + dy - r, 2 * r, 2 * r);
                }
            }
            for (let i = 0; i < 1500; i++) { x.fillStyle = rng() < .5 ? '#ffffff0b' : '#10180410'; x.fillRect(rng() * 256, rng() * 256, 1 + rng() * 2, 1); }
            return _mancha = c;
        }
        function manchas(x, c, e, nivel) {
            const m = x.createPattern(mancha(), 'repeat'), alfa = x.globalAlpha * (nivel === 'superficie' ? 1 : .5);
            const passo = Math.log2(e / 256), base = floor(passo);
            // Duas escalas vizinhas se revezam: a textura acompanha o zoom sem pular.
            for (const [n, forca] of [[base, 1 - (passo - base)], [base + 1, passo - base]]) {
                const lado = 1 / (256 * 2 ** (n - .4));
                x.save();
                x.globalAlpha = alfa * forca;
                m.setTransform(new DOMMatrix([lado, 0, 0, lado, 0, 0]));
                x.fillStyle = m;
                x.fillRect(c[0], c[1], c[2] - c[0], c[3] - c[1]);
                x.restore();
            }
        }

        // No meio da terra firme nem é preciso olhar o contorno.
        const longeDaCosta = ([x, y]) => { const i = floor(x / chao.celula), j = floor(y / chao.celula); for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (!chao.casas[(j + b) * chao.largura + i + a]) return false; return true; };
        const tipoEm = (x, y) => chao.tipos[chao.casas[floor(y / chao.celula) * chao.largura + floor(x / chao.celula)]] || 'agua';
        // Cada moita é um carimbo pronto: sai barato até com o mapa em movimento.
        const _moitas = new Map();
        function moita(tipo, qual) {
            const id = tipo + qual;
            if (_moitas.has(id)) return _moitas.get(id);
            const [c, x] = tela(MOITA, MOITA), { copas, cores, jeito, picos, pedra, gelo } = MATO[tipo], rng = G.sorte(`moita ${id}`);
            if (qual < picos) {
                const face = (cor, ...p) => { x.fillStyle = cor; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); };
                for (const [a, b, alto] of [[32 + rng() * 8, 62, 30], [64 - rng() * 8, 68, 26], [47 + rng() * 6, 78, 46]]) {
                    const larg = alto * (.62 + rng() * .14), t = [a, b - alto], quina = [a + larg * .22, b];
                    face('#14120a40', [a + larg * .2, b - alto * .5], [a + larg * 1.35, b + 3], [a - larg * .6, b + 4]);
                    face(pedra[0], t, quina, [a - larg, b]);
                    face(pedra[1], t, [a + larg, b], quina);
                    if (gelo || alto > 40 && qual === 1) { face('#eef1ee', t, [a + larg * .08, b - alto * .56], [a - larg * .12, b - alto * .66], [a - larg * .3, b - alto * .6]); face('#b9c4ca', t, [a + larg * .34, b - alto * .62], [a + larg * .08, b - alto * .56]); }
                    x.strokeStyle = '#2a221688';
                    x.lineWidth = 1.4;
                    x.beginPath();
                    x.moveTo(a - larg, b);
                    x.lineTo(...t);
                    x.lineTo(a + larg, b);
                    x.stroke();
                }
                _moitas.set(id, c);
                return c;
            }
            const pes = Array.from({ length: copas }, () => { const r = 9 + rng() * 5; return { p: G.polar(Math.sqrt(rng()) * (copas > 3 ? 31 : 22), rng() * VOLTA, [48, 48]), r, cor: cores[floor(rng() * 3)] }; }).sort((a, b) => a.p[1] - b.p[1]);
            const bola = (a, b, r, cor) => { x.fillStyle = cor; x.beginPath(); x.arc(a, b, r, 0, VOLTA); x.fill(); };
            const bico = (a, b, r, cor) => { x.fillStyle = cor; x.beginPath(); x.moveTo(a, b - r * 1.7); x.lineTo(a + r * .85, b + r * .7); x.lineTo(a - r * .85, b + r * .7); x.closePath(); x.fill(); };
            for (const { p: [a, b], r } of pes) (jeito === 'pinha' ? bico : bola)(a + r * .35, b + r * .45, r, '#141a0866');
            for (const { p: [a, b], r, cor } of pes) {
                if (jeito === 'pinha') { bico(a, b, r, cor); x.fillStyle = '#ffffff1f'; x.beginPath(); x.moveTo(a, b - r * 1.7); x.lineTo(a, b + r * .7); x.lineTo(a - r * .85, b + r * .7); x.fill(); continue; }
                if (jeito === 'cogumelo') { x.fillStyle = '#c9c3b088'; x.fillRect(a - r * .16, b, r * .32, r * .9); x.fillStyle = cor; x.beginPath(); x.ellipse(a, b, r * .8, r * .55, 0, PI, VOLTA); x.fill(); continue; }
                bola(a, b, r, cor);
                bola(a - r * .28, b - r * .3, r * .55, '#ffffff14');
                x.strokeStyle = '#141c0844';
                x.lineWidth = 1.4;
                x.beginPath();
                x.arc(a, b, r, 0, VOLTA);
                x.stroke();
            }
            _moitas.set(id, c);
            return c;
        }
        function mato(x, c, e, nivel, livre) {
            const j = Math.ceil(Math.log2(PEDACO * e / 140)), lado = PEDACO / 2 ** max(0, j);
            const px = max(62 * min(1, (40 / e) ** .3), .03 * e), t = px / e, cheio = (62 / px) ** 1.4;
            for (let k = floor(c[1] / lado); k * lado < c[3]; k++) for (let i = floor(c[0] / lado); i * lado < c[2]; i++) {
                const tipo = nivel === 'superficie' ? tipoEm((i + .5) * lado, (k + .5) * lado) : 'baixo', jeito = MATO[tipo];
                if (!jeito.n) continue;
                const rng = G.sorte(`${nivel}${lado}/${i}/${k}`), n = jeito.n * cheio * (jeito.n < 1 ? rng() < .3 ? 2 : .6 : 1);
                for (let m = floor(n + rng()); m > 0; m--) {
                    const p = [(i + rng()) * lado, (k + rng()) * lado], v = floor(rng() * 5), g = t * (.75 + rng() * .5);
                    if (livre(p)) x.drawImage(moita(tipo, v), p[0] - g / 2, p[1] - g / 2, g, g);
                }
            }
        }

        return {
            terra, corEm, liso,
            leitos, riacho, naTerra: p => em(terra, p, 'evenodd'),
            mar(x, c, nivel) { const l = liso(nivel); if (l) estampar(x, (l.mar || l.terra).tela, c, 512, 384); },
            solo(x, c, nivel) { const l = liso(nivel); if (l) estampar(x, l.terra.tela, c, 512, 384); },
            recortar,
            // Estrada não corre por dentro do rio: vai pela margem e cruza de uma vez só, de frente.
            pelaMargem(linha, rios) {
                const b = caixaDe(linha);
                for (const { caixa, eixo } of rios) {
                    if (!eixo || !cruza(caixa, b, 1)) continue;
                    const perto = linha.map(p => { const k = G.naLinha(p, eixo), i = max(1, k.i), a = eixo[i - 1], z = eixo[i]; return { ...k, folga: eixo[i][2] / 2 + .22, a: G.rumo(a, z), lado: (z[0] - a[0]) * (p[1] - a[1]) - (z[1] - a[1]) * (p[0] - a[0]) < 0 ? -1 : 1 }; });
                    for (let i = 0; i < linha.length; i++) {
                        if (perto[i].d > perto[i].folga) continue;
                        let j = i;
                        while (j + 1 < linha.length && perto[j + 1].d <= perto[j + 1].folga) j++;
                        const [entra, sai] = [perto[max(0, i - 1)].lado, perto[min(linha.length - 1, j + 1)].lado], meio = (i + j) / 2;
                        for (let k = i; k <= j; k++) {
                            const { q, a, folga } = perto[k], jeito = min(1, k / 3, (linha.length - 1 - k) / 3);
                            linha[k] = G.entre(linha[k], G.polar(folga, a + PI / 2 * (k <= meio ? entra : sai), q), jeito);
                        }
                        i = j;
                    }
                }
                return linha;
            },
            // Até onde vai a terra de uma ilha, olhando do meio dela.
            margemDaIlha(xy, rumo, longe) {
                let ultima = 0;
                for (let r = .1; r < longe; r += .1) { if (this.naTerra(G.polar(r, rumo, xy))) ultima = r; else if (r - ultima > 1.5) break; }
                return ultima + .45;
            },
            // Parte uma estrada onde ela encontra água: ponte (p) no rio, ponte ou barco (b) no mar. "jeito" é a da estrada
            // já traçada em dados/estradas.js; sem ela, só vão estreito ganha ponte.
            repartir(linha, { jeito, rios: cortes, mares, cabos }) {
                const b = caixaDe(linha), perto = l => l.filter(k => cruza(k.caixa, b)).map(k => ({ c: k.caixa, f: formaDe(k) })), [r, m, t] = [cortes, mares, cabos].map(perto);
                const dentroDe = (l, p) => l.some(({ c, f }) => p[0] >= c[0] && p[0] <= c[2] && p[1] >= c[1] && p[1] <= c[3] && em(f, p));
                const oQue = p => dentroDe(m, p) || !(longeDaCosta(p) || dentroDe(t, p) || em(terra, p, 'evenodd')) ? 'mar' : dentroDe(r, p) ? 'rio' : 'terra';
                const partes = [], cru = G.repartir(linha, oQue, .15).map(q => ({ ...q, c: G.comprimento(q.p) })), temMar = cru.some(q => q.tipo === 'mar' && q.c > .4);
                for (const q of cru) {
                    const barco = jeito ? jeito === 'b' : q.c > 2.4, letra = q.tipo === 'terra' ? 't' : q.tipo === 'rio' ? jeito === 'b' && !temMar ? 'b' : 'p' : barco ? 'b' : 'p', u = partes[partes.length - 1];
                    if (u && (u.letra === letra || q.c < .12)) u.p.push(...q.p.slice(1)); else partes.push({ letra, p: [...q.p] });
                }
                return partes;
            },
            pintar(x, c, e, nivel, { livre, lua, vista, chaos, vao }) {
                const px = 1 / e, cima = nivel === 'superficie';
                // A pintura some aos poucos: longe ela dá o detalhe, de perto só borraria.
                const pintura = imagem(nivel), sobra = 1 - max(0, min(1, Math.log(e / 13) / Math.log(3.2)));
                const espuma = () => { for (const [larg, alfa] of [[1.7, .13], [1, .2], [.45, .3]]) { x.strokeStyle = `rgba(178, 226, 232, ${alfa})`; x.lineWidth = larg * 2; x.stroke(vista.beira); } };
                x.lineJoin = x.lineCap = 'round';
                this.mar(x, c, nivel);
                if (cima) {
                    espuma();
                    x.save();
                    x.clip(vista.dentro, 'evenodd');
                    this.solo(x, c, nivel);
                    x.restore();
                }
                if (sobra > 0 && pintura.complete && pintura.naturalWidth) { x.globalAlpha = sobra; estampar(x, pintura, c, pintura.naturalWidth, pintura.naturalHeight); x.globalAlpha = 1; }
                x.save();
                if (cima) x.clip(vista.dentro, 'evenodd');
                chaos();
                x.globalAlpha = 1 - sobra * .8;
                if (e > 16) {
                    manchas(x, c, e, nivel);
                    mato(x, c, e, nivel, p => livre(p) && !(vista.agua && em(vista.agua, p)) && !(cima && vao && em(vao.beira, p)));
                }
                if (cima && vao?.img.complete && vao.img.naturalWidth) x.drawImage(vao.img, ...vao.caixa);
                x.restore();
                if (!cima) return;
                if (vista.cabos) {
                    const fora = new Path2D();
                    fora.rect(c[0], c[1], c[2] - c[0], c[3] - c[1]);
                    fora.addPath(vista.dentro);
                    x.save();
                    x.clip(fora, 'evenodd');
                    x.clip(vista.cabos);
                    this.solo(x, c, nivel);
                    chaos();
                    x.restore();
                }
                x.strokeStyle = '#e4d59a55';
                x.lineWidth = .3;
                x.save();
                x.clip(vista.dentro, 'evenodd');
                x.stroke(vista.beira);
                x.restore();
                if (vista.agua) {
                    x.save();
                    x.clip(vista.agua);
                    this.mar(x, c, nivel);
                    espuma();
                    x.restore();
                }
                x.strokeStyle = '#2c3a1c';
                x.lineWidth = max(1.4 * px, .016);
                x.stroke(vista.beira);
                if (lua) x.drawImage(lua.tela, lua.x, lua.y, lua.lado, lua.lado);
            },
            // Porto longe da costa do mapa ganha uma enseada de boca aberta; cidade que passa dela ganha um cabo.
            enseada(linha, rumo, alcance, nome) {
                const rng = G.sorte(`enseada ${nome}`), a = linha[0], b = linha[linha.length - 1], meia = G.dist(a, b) / 2;
                const lado = (b[0] - a[0]) * Math.cos(rumo + PI / 2) + (b[1] - a[1]) * Math.sin(rumo + PI / 2) > 0 ? 1 : -1;
                const braco = (de, para, sentido, longe) => {
                    const frente = rumo + (sentido < 0 ? PI : 0), abre = min(longe, 1.8) * (.7 + rng() * .5), onda = G.onda(rng), n = 16;
                    const giro = G.polar(abre * .8, para, G.polar(longe * .08, frente, de)), fim = G.polar(abre, para, G.polar(longe, frente, de)), torto = G.rumo(de, fim) + PI / 2;
                    return Array.from({ length: n }, (_, i) => { const u = (i + 1) / n, v = 1 - u; return G.polar(onda(u * 6) * longe * .045 * Math.sin(PI * u), torto, [0, 1].map(k => v * v * de[k] + 2 * v * u * giro[k] + u * u * fim[k])); });
                };
                const forma = (sentido, longe) => recorte([{ p: braco(a, rumo - lado * PI / 2, sentido, longe).reverse() }, { p: linha, fixo: true }, { p: braco(b, rumo + lado * PI / 2, sentido, longe) }]);
                return { mar: forma(1, alcance), cabo: forma(-1, meia * 1.3) };
            },
            atePraia(p, rumo) { for (let d = .25; d < 14; d += .25) if (!this.naTerra(G.polar(d, rumo, p))) return d; return null; }
        };
    };
})();
