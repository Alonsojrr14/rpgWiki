// A forma do mapa em 3D: a altura de cada ponto, em cima e embaixo. Só contas, sem tela: roda no navegador, na oficina e nos testes.
// As montanhas são as mesmas do mapa pintado, uma por uma (gerado/relevo-3d.js). Tudo em unidades do mapa: 1024 por 768.
(function (raiz) {
    const A = raiz.Aedros;
    const { PI, sin, cos, min, max, abs, floor, hypot, atan2, exp, sqrt } = Math;
    const L = 1024, C = 768, W = L + 1, N = C + 1;
    const F = A.FORMA_3D = { L, C, W, N };

    const liso = F.liso = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    const h2 = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
    const ruido = F.ruido = (x, y) => {
        const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
        return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v;
    };
    const fbm = F.fbm = (x, y) => ruido(x, y) * .52 + ruido(x * 2.1 + 7.3, y * 2.1 + 1.7) * .28 + ruido(x * 4.3 + 3.1, y * 4.3 + 9.2) * .2;
    const crista = (x, y) => { const n = 1 - abs(ruido(x, y) * 2 - 1), m = 1 - abs(ruido(x * 2.2 + 5, y * 2.2 + 3) * 2 - 1); return n * n * .65 + m * m * n * .35; };

    // Números guardados em texto: de dezesseis em dezesseis bits.
    F.abrir = texto => { const s = atob(texto), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return new Uint16Array(b.buffer); };
    F.coisas = (texto, tipos) => { const n = F.abrir(texto), l = []; for (let i = 0; i < n.length; i += 4) l.push({ x: n[i] / 32, y: n[i + 1] / 32, t: n[i + 2] / 64, tipo: tipos[n[i + 3]] }); return l; };

    F.poligonos = d => d.split('M').slice(1).map(t => { const n = t.match(/-?\d+(?:\.\d+)?/g).map(Number), p = []; for (let i = 0; i + 1 < n.length; i += 2) p.push(n[i], n[i + 1]); return p; }).filter(p => p.length > 5);

    // Distância até a costa: positiva em terra, negativa na água. Exata perto da beira, aproximada longe.
    F.distancia = poligonos => {
        const d = new Float32Array(W * N).fill(1e4), dentro = new Uint8Array(W * N), RAIO = 4;
        for (let j = 0; j < N; j++) {
            const y = j + .0007, cortes = [];
            for (const p of poligonos) for (let i = 0, k = p.length - 2; i < p.length; k = i, i += 2) if ((p[i + 1] > y) !== (p[k + 1] > y)) cortes.push(p[i] + (p[k] - p[i]) * (y - p[i + 1]) / (p[k + 1] - p[i + 1]));
            cortes.sort((a, b) => a - b);
            for (let i = 0; i + 1 < cortes.length; i += 2) for (let x = max(0, Math.ceil(cortes[i])); x <= min(L, cortes[i + 1]); x++) dentro[j * W + x] = 1;
        }
        for (const p of poligonos) for (let i = 0, k = p.length - 2; i < p.length; k = i, i += 2) {
            const [ax, ay, bx, by] = [p[k], p[k + 1], p[i], p[i + 1]], dx = bx - ax, dy = by - ay, q = dx * dx + dy * dy || 1;
            for (let y = max(0, floor(min(ay, by) - RAIO)); y <= min(C, max(ay, by) + RAIO); y++) for (let x = max(0, floor(min(ax, bx) - RAIO)); x <= min(L, max(ax, bx) + RAIO); x++) {
                const t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / q)), v = hypot(ax + dx * t - x, ay + dy * t - y), o = y * W + x;
                if (v < d[o]) d[o] = v;
            }
        }
        const D = Math.SQRT2;
        const olhar = (o, p, passo) => { if (d[p] + passo < d[o]) d[o] = d[p] + passo; };
        for (let y = 0; y < N; y++) for (let x = 0; x < W; x++) { const o = y * W + x; if (x) olhar(o, o - 1, 1); if (y) { olhar(o, o - W, 1); if (x) olhar(o, o - W - 1, D); if (x < L) olhar(o, o - W + 1, D); } }
        for (let y = N - 1; y >= 0; y--) for (let x = L; x >= 0; x--) { const o = y * W + x; if (x < L) olhar(o, o + 1, 1); if (y < C) { olhar(o, o + W, 1); if (x < L) olhar(o, o + W + 1, D); if (x) olhar(o, o + W - 1, D); } }
        for (let o = 0; o < d.length; o++) if (!dentro[o]) d[o] = -d[o];
        return d;
    };

    F.em = (grade, x, y) => {
        x = max(0, min(L - .001, x)); y = max(0, min(C - .001, y));
        const i = floor(x), j = floor(y), u = x - i, v = y - j, o = j * W + i;
        return (grade[o] * (1 - u) + grade[o + 1] * u) * (1 - v) + (grade[o + W] * (1 - u) + grade[o + W + 1] * u) * v;
    };

    // Quanto chão cada lugar ocupa: pelo tipo, sem encostar no vizinho.
    const TAMANHO = { capital: 3.6, cidade: 2.9, vila: 2.1, distrito: 2, aldeia: 1.7, posto: 1.4, fazenda: 1.5, santuario: 1.5, ruina: 1.5, minas: 1.7, passagem: 1.4, baixo: 3.6, toca: 1.8 };
    F.medir = lugares => {
        for (const a of lugares) {
            let d = 99;
            for (const b of lugares) if (a !== b) d = min(d, hypot(a.x - b.x, a.y - b.y));
            a.r = min((F.SUSPENSOS[a.chave] !== undefined && PORTE_SUSPENSO[a.desenho]) || TAMANHO[a.desenho] || 1.6, d * .44);
        }
        return lugares;
    };

    // Edimos não pisa no chão: fica suspensa dentro da cratera, entre a borda e um fundo que a luz não alcança.
    // beira é o contorno do vão no mapa. Mais fundo, o mesmo contorno encolhe para perto do meio.
    const CRATERA = F.CRATERA = {
        x: 458, y: 726, borda: 2.9, fundo: -46,
        beira: [441, 700, 445, 694.5, 451, 693, 455, 690.8, 460, 689.6, 465, 690.8, 467.5, 695, 469.4, 699.5, 470.5, 704, 476, 707, 482, 709.5, 488, 713.5, 493, 718.5, 498, 719, 502, 721, 503, 726, 502.5, 731, 503.5, 736, 499.5, 738.6, 495.6, 736.4,
            493.4, 731.6, 489, 729.6, 484.6, 730.6, 482.6, 734, 483.2, 739.5, 486, 745, 487, 750, 483, 752.5, 477.5, 752.8, 475.6, 756.8, 472, 758.2, 468.4, 756.8, 467, 753, 460, 752, 452, 752.6, 444, 751.4, 437, 749, 431.8, 745.6, 429.4, 741, 430.2, 735, 429.6, 729, 431, 722, 430.4, 715, 432, 709, 436, 704]
    };
    // A que altura fica cada lugar da cratera. A borda está em 2,9, e cada nível desce uns 2,4. Quem não está aqui pisa na terra em volta.
    F.SUSPENSOS = Object.fromEntries(Object.entries({
        'edimos': -5.2, 'patamar-um': -1.5, 'patamar-dois': -4, 'patamar-tres': -6.6, 'patamar-quatro': -8.8, 'fundo-baixo': -11.4, 'poco-fundo': -14, 'ponte-do-vao': -7.2, 'nivel-dos-toldos': -6.4,
        'vao-norte': -2.6, 'escada-norte': -4.6, 'corda-longa': -3.2, 'cisterna-nova': -5.4, 'boca-velha': -5
    }).map(([k, h]) => [`local/edimos/${k}`, h]));
    const PORTE_SUSPENSO = { capital: 5, distrito: 2.8, vila: 2.6, aldeia: 2.1 };

    // Contorno liso e depois quebrado como rocha, em pontos de meio em meio.
    let contorno = null;
    F.beiraDaCratera = () => {
        if (contorno) return contorno;
        let p = [];
        for (let i = 0; i < CRATERA.beira.length; i += 2) p.push([CRATERA.beira[i], CRATERA.beira[i + 1]]);
        for (let v = 0; v < 2; v++) p = p.flatMap((a, i) => { const b = p[(i + 1) % p.length]; return [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]]; });
        const q = [];
        p.forEach((a, i) => { const b = p[(i + 1) % p.length], n = max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / .5)); for (let k = 0; k < n; k++) q.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });
        return contorno = q.map((a, i) => {
            const u = q[(i + q.length - 2) % q.length], w = q[(i + 2) % q.length], l = hypot(w[0] - u[0], w[1] - u[1]) || 1, d = (ruido(a[0] / 3.4 + 5, a[1] / 3.4) - .5) * 1.7 + (ruido(a[0] / 1.1, a[1] / 1.1 + 9) - .5) * .7;
            return [a[0] - (w[1] - u[1]) / l * d, a[1] + (w[0] - u[0]) / l * d];
        });
    };
    // Quanto um ponto está para dentro do vão: positivo lá dentro, negativo na terra em volta. Vale até oito de distância.
    const VAO = F.VAO = { x: 418, y: 678, w: 100, h: 90, n: 4, longe: 8 };
    let vao = null;
    F.gradeDoVao = () => {
        if (vao) return vao;
        const { x, y, w, h, n, longe } = VAO, lx = w * n + 1, ly = h * n + 1, d = new Float32Array(lx * ly).fill(longe), p = F.beiraDaCratera();
        const dentro = new Uint8Array(lx * ly);
        for (let j = 0; j < ly; j++) {
            const yy = y + j / n + .0003, c = [];
            p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if ((a[1] > yy) !== (b[1] > yy)) c.push(a[0] + (b[0] - a[0]) * (yy - a[1]) / (b[1] - a[1])); });
            c.sort((a, b) => a - b);
            for (let k = 0; k + 1 < c.length; k += 2) for (let i = max(0, Math.ceil((c[k] - x) * n)); i < lx && x + i / n <= c[k + 1]; i++) dentro[j * lx + i] = 1;
        }
        p.forEach((a, k) => {
            const b = p[(k + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy || 1;
            for (let j = max(0, floor((min(a[1], b[1]) - longe - y) * n)); j < min(ly, (max(a[1], b[1]) + longe - y) * n); j++) for (let i = max(0, floor((min(a[0], b[0]) - longe - x) * n)); i < min(lx, (max(a[0], b[0]) + longe - x) * n); i++) {
                const X = x + i / n, Y = y + j / n, t = max(0, min(1, ((X - a[0]) * dx + (Y - a[1]) * dy) / q)), v = hypot(a[0] + dx * t - X, a[1] + dy * t - Y), o = j * lx + i;
                if (v < d[o]) d[o] = v;
            }
        });
        for (let o = 0; o < d.length; o++) if (!dentro[o]) d[o] = -d[o];
        return vao = { d, lx, ly };
    };
    F.vao = (x, y) => {
        const a = (x - VAO.x) * VAO.n, b = (y - VAO.y) * VAO.n;
        if (!(a >= 0 && b >= 0 && a < VAO.w * VAO.n && b < VAO.h * VAO.n)) return -VAO.longe;
        const { d, lx } = F.gradeDoVao(), i = floor(a), j = floor(b), u = a - i, v = b - j, o = j * lx + i;
        return (d[o] * (1 - u) + d[o + 1] * u) * (1 - v) + (d[o + lx] * (1 - u) + d[o + lx + 1] * u) * v;
    };
    // O ponto k do contorno visto na altura h: a parede vai fechando para o fundo, em camadas de rocha.
    F.parede = (k, h) => {
        const p = F.beiraDaCratera(), a = p[((k % p.length) + p.length) % p.length], f = max(0, CRATERA.borda - h), t = f / (CRATERA.borda - CRATERA.fundo), camada = f / 2.4, i = floor(camada);
        const s = .012 + .2 * t + .1 * t * t + .016 * (i + liso(.55, .9, camada - i) - camada) + ((ruido(a[0] / 2.3 + a[1] * .3, h / 1.7 + 20) - .5) * .034 + (ruido(a[0] / 6 + 3, a[1] / 6 + h / 7) - .5) * .06) * min(1, f / 1.5);
        return [a[0] + (CRATERA.x - a[0]) * s, a[1] + (CRATERA.y - a[1]) * s];
    };

    // Alisa o chão onde há lugar e deixa a subida em volta, sem mexer no mar.
    function assentar(H, sd, lugares, chaoMinimo) {
        for (const l of lugares) {
            let soma = 0, n = 0;
            const R = l.r * 1.12, longe = R + 9;
            for (let y = floor(l.y - R); y <= l.y + R + 1; y++) for (let x = floor(l.x - R); x <= l.x + R + 1; x++) if (x >= 0 && y >= 0 && x < W && y < N && (!sd || sd[y * W + x] > .4)) { soma += H[y * W + x]; n++; }
            l.h = max(chaoMinimo(l), n ? soma / n : 0);
            // Porto fica no nível do mar, mesmo com a serra encostada nas costas.
            const solto = sd ? F.SUSPENSOS[l.chave] : undefined, beira = sd ? F.vao(l.x, l.y) : -9;
            if (solto !== undefined) l.h = solto;
            else if (sd && beira < -7) l.h = min(l.h, .4 + max(0, F.em(sd, l.x, l.y) - 6) * .7);
            for (let y = max(0, floor(l.y - longe)); y <= min(C, l.y + longe); y++) for (let x = max(0, floor(l.x - longe)); x <= min(L, l.x + longe); x++) {
                const o = y * W + x, fora = max(0, hypot(x - l.x, y - l.y) - R) * .95;
                if (sd && sd[o] <= 0) continue;
                // Lugar da borda não desce para dentro do vão, e lugar do vão não rebaixa a borda.
                if (sd && (solto === undefined ? beira > -7 && F.vao(x, y) > 1.8 : F.vao(x, y) < 1.8)) continue;
                H[o] = min(max(H[o], l.h - fora), l.h + fora);
            }
        }
    }

    // O leito desce sempre, da nascente à foz, e abre o próprio vale.
    function correr(H, rios) {
        return rios.map(rio => {
            let nivel = Infinity;
            const leito = rio.map(([x, y, w]) => { nivel = min(nivel, max(.04, F.em(H, x, y) - .1)); return [x, y, w, nivel]; });
            for (let k = leito.length - 2; k > 0; k--) leito[k][3] = min(leito[k - 1][3], leito[k + 1][3] + .55 * hypot(leito[k][0] - leito[k + 1][0], leito[k][1] - leito[k + 1][1]));
            for (const [cx, cy, w, h] of leito) {
                const longe = 9;
                for (let y = max(0, floor(cy - longe)); y <= min(C, cy + longe); y++) for (let x = max(0, floor(cx - longe)); x <= min(L, cx + longe); x++) {
                    const o = y * W + x, d = max(0, hypot(x - cx, y - cy) - w * .6 - .35);
                    if (H[o] > h - .16 + d * 1.15) H[o] = h - .16 + d * 1.15;
                }
            }
            return leito;
        });
    }

    const PEDRA = { pedra: [142, 128, 108], nevada: [136, 132, 128], gelada: [168, 186, 202], barro: [186, 112, 62], ferro: [116, 92, 74] };
    const ALTO = { pedra: .66, nevada: .74, gelada: .66, barro: .5, ferro: .58 };

    F.superficie = ({ costa, montes, rios, lugares }) => {
        const sd = F.distancia(costa), H = new Float32Array(W * N), monte = new Float32Array(W * N), neve = new Uint8Array(W * N), pedra = new Uint8Array(W * N * 4);
        for (const m of montes) {
            const colina = m.tipo.startsWith('colina-'), tom = colina ? m.tipo.slice(7) : m.tipo;
            const R = m.t * (colina ? .62 : .78), alto = m.t * (colina ? .2 : ALTO[tom]), cy = m.y - m.t * .16, fase = h2(floor(m.x * 9), floor(m.y * 9)) * 40, arestas = 5 + floor(h2(floor(m.y * 7), 3) * 4);
            const nevado = !colina && (tom === 'nevada' || tom === 'gelada');
            for (let y = max(0, floor(cy - R)); y <= min(C, cy + R); y++) for (let x = max(0, floor(m.x - R)); x <= min(L, m.x + R); x++) {
                const dx = (x - m.x) / R, dy = (y - cy) / R, d = hypot(dx, dy) * (1 + (ruido(x * .21 + fase, y * .21) - .5) * .5);
                if (d >= 1) continue;
                const o = y * W + x;
                let f;
                if (colina) f = (1 - d * d) ** 2;
                else {
                    const a = atan2(dy, dx), aresta = 1 - abs(sin(a * arestas / 2 + fase + d * 2.4 + (ruido(x * .3, y * .3 + fase) - .5) * 1.6));
                    f = (1 - d) ** 1.12 * (.74 + .26 * aresta * min(1, d * 2.6) + .26 * (1 - min(1, d * 2.6))) + crista(x * .17 + fase, y * .17) * .16 * (1 - d) * min(1, d * 3);
                }
                const h = f * alto, antes = monte[o];
                monte[o] = Math.cbrt(antes ** 3 + h ** 3);
                if (colina) continue;
                const peso = h / (h + antes + .001), cor = PEDRA[tom], q = o * 4;
                for (let k = 0; k < 3; k++) pedra[q + k] = antes ? pedra[q + k] * (1 - peso) + cor[k] * peso : cor[k];
                pedra[q + 3] = max(pedra[q + 3], 255 * liso(.05, .24, f));
                if (nevado) neve[o] = max(neve[o], 255 * liso(.36, .58, f + (ruido(x * .5, y * .5) - .5) * .2));
            }
        }
        for (let y = 0; y < N; y++) for (let x = 0; x < W; x++) {
            const o = y * W + x, d = sd[o];
            if (d <= 0) { H[o] = max(-3, d * .55); continue; }
            const longe = liso(2, 26, d);
            H[o] = .42 * (1 - exp(-d / 1.3)) + .75 * (1 - exp(-max(0, d - 1.5) / 14)) + (fbm(x / 34, y / 34) - .42) * 2.3 * longe + (fbm(x / 9 + 40, y / 9) - .5) * .5 * longe + monte[o] * liso(0, 5, d);
            H[o] = max(H[o], min(.3, d * .3));
            // Em volta do vão a terra sobe até a borda. Lá dentro esta altura é só onde a vista pousa: quem desenha a cratera é js/mapa3d-edimos.js.
            const v = F.vao(x, y);
            if (v > -7.9) {
                const borda = min(CRATERA.borda + (ruido(x / 4, y / 4) - .5) * .7, d * 1.1);
                H[o] = v < 1.8 ? H[o] + (borda - H[o]) * liso(7.8, .8, -v) : max(-13, borda - 2 - (v - 1.8) * 1.1);
            }
        }
        assentar(H, sd, lugares, () => .34);
        return { H, sd, neve, pedra, leitos: correr(H, rios) };
    };

    // Embaixo: parede de rocha onde não há salão, chão liso nos salões, e os vãos descem em degraus até a água, a brasa ou o escuro.
    // Vem de assets/mapa/3d/baixo-forma.webp: vermelho é a distância até a parede, verde a fundura do vão, azul o que há no fundo.
    F.TIPOS_DE_FUNDO = ['agua', 'gelo', 'fogo', 'areia', 'escuro'];
    F.embaixo = ({ pontos, montes, lugares }) => {
        const H = new Float32Array(W * N), sd = new Float32Array(W * N), fundo = new Uint8Array(W * N);
        const ler = (x, y, k) => pontos[(min(C - 1, y) * L + min(L - 1, x)) * 4 + k];
        for (let y = 0; y < N; y++) for (let x = 0; x < W; x++) {
            const o = y * W + x, d = sd[o] = (ler(x, y, 0) - 128) / 12, v = ler(x, y, 1) / 255, azul = ler(x, y, 2);
            fundo[o] = floor(azul / 40);
            if (d <= 0) H[o] = min(1, -d / 1.1) * (3.1 + fbm(x / 11, y / 11) * 3.4 + crista(x / 17, y / 17) * 2.2) + liso(5, 10.4, -d) * 1.5;
            else {
                H[o] = (fbm(x / 13, y / 13) - .5) * .3 * liso(0, 3, d);
                if (v > .01) { const t = v * 3, i = floor(t); H[o] -= (i + liso(.25, .8, t - i)) / 3 * 6.4; }
                if (fundo[o] === 6) H[o] = -.35;
            }
        }
        for (const m of montes) {
            const R = m.t * .62, alto = m.t * .5, cy = m.y - m.t * .12, fase = h2(floor(m.x * 9), floor(m.y * 9)) * 40;
            for (let y = max(0, floor(cy - R)); y <= min(C, cy + R); y++) for (let x = max(0, floor(m.x - R)); x <= min(L, m.x + R); x++) {
                const o = y * W + x, d = hypot(x - m.x, y - cy) / R * (1 + (ruido(x * .3 + fase, y * .3) - .5) * .5);
                if (d < 1 && sd[o] < 0) H[o] = max(H[o], (1 - d) ** 1.1 * alto * (.8 + .4 * crista(x * .2 + fase, y * .2)) + 2.4 * min(1, -sd[o] / 1.1));
            }
        }
        assentar(H, null, lugares, () => 0);
        return { H, sd, fundo };
    };
})(typeof window === 'undefined' ? globalThis : window);
