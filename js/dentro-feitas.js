// As salas feitas à mão, uma por lugar: o pátio da árvore da Flor de Lis, três tavernas com história, a torre dos astrólogos, os portais de Edimos,
// o templo de Wisz, o Parlamento, a Arena Maior e os Bem Guardados. Os textos vêm da wiki; o que foi inventado aqui leva ✦.
(function (raiz) {
    const A = raiz.Aedros, X = A.MATERIAS, L = A.PECAS_DE_DENTRO, tom = A.tomDe, { SALAS, ESTILOS, comum, sol, barda, janela, porta } = A.OFICINA_DE_SALAS;
    const { PI, sin, cos, min, max, floor, hypot, abs, exp, atan2 } = Math;
    const OURO = '#c69a4a', MAD = '#7a5230', ESC = '#523420', FERRO = '#4a4a4e';

    // ---------- peças que só estas salas usam
    // A abóbada do céu, vista de dentro. Some na vista de cima, junto com o que há além dos muros.
    const ceu = (b, cor = '#7fa9d8', R = 72) => b.noTeto(() => { b.torno(Array.from({ length: 9 }, (_, i) => { const a = PI / 2 * (1 - i / 8) - .04 * (i === 8); return [cos(a) * R, sin(a) * R * .8]; }), 32, cor, X.ceu, 0, 0, 0, true); });
    // Montes de verdade: cristas que descem do cume, encosta quebrada e neve só onde é alto e pouco inclinado.
    const montes = (b, cor, l) => b.noTeto(() => { for (const [g, d, r, a] of l) b.em({ x: sin(g) * d, z: cos(g) * d, g: g * 3 }, () => {
        const N = 44, K = 11, f = g * 7, ponta = r * .16, P = (i, k) => {
            const t = i % N / N * 2 * PI, u = k / K, crista = abs(sin(t * 2.5 + f + u * .9)) * .5 + abs(sin(t * 5.5 + f * 2 - u * 2.1)) * .3 + abs(sin(t * 12 + f + u * 6)) * .14, q = r * u * (.72 + .52 * crista), y = a * ((1 - u) ** 1.25 * (.86 + .24 * crista * u * 2) + .035 * sin(t * 9 + u * 23 + f)) - (k === K ? 5 : 0);
            return [sin(t) * q + sin(f) * ponta * (1 - u), k ? y : a, cos(t) * q + cos(f) * ponta * (1 - u)];
        };
        for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) { const [p, q, v, w] = [P(i, k + 1), P(i + 1, k + 1), P(i + 1, k), P(i, k)], alto = (p[1] + v[1]) / 2 / a + .05 * sin(i * 2.7 + f), neve = alto > .7; b.face(p, q, v, w, neve ? '#e9eef4' : tom(cor, .82 + .3 * alto), neve ? X.reboco : X.rocha, false, [i / N * 2 * PI * r * .5, p[1]]); }
    }); });
    const solAlto = (b, x, y, z, cor = '#ffe3b4', f = 2.5) => b.luz(x, y, z, cor, f, { queda: 0, alcance: 160, treme: 0, sombra: true });
    // Guarda-corpo de pedra de um ponto a outro, com o que barra a passagem.
    const guarda = (b, x0, z0, x1, z1, y, cor, barra = true) => { const d = hypot(x1 - x0, z1 - z0); return b.em({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, y, g: atan2(z0 - z1, x1 - x0) }, () => { b.caixa(d, .1, .26, cor, X.marmore); b.caixa(d, .1, .3, tom(cor, 1.06), X.marmore, 0, .86); const n = max(1, Math.round(d / .42)); for (let i = 0; i < n; i++) b.torno([[.05, .1], [.095, .3], [.05, .55], [.075, .86]], 6, cor, X.marmore, -d / 2 + (i + .5) * d / n, 0, 0, true); if (barra) b.barra(d, .3); }); };
    // Quem assiste de longe: um corpo, uma cabeça.
    const plateia = (b, senta) => b.balanca(() => { const c = b.um(['#6b3a34', '#3d5566', '#5b6b3e', '#8a6b3c', '#4b3f5e', '#a05a3a', '#35504a', '#b08a4a']); b.torno([[.2, 0], [.24, .3], [.2, senta ? .62 : .9], [.05, senta ? .72 : 1]], 6, c, X.pano, 0, 0, 0, true); b.bola(.12, b.um(['#e3b48f', '#c98f66', '#a86f4a', '#7c4e33']), X.liso, 0, senta ? .86 : 1.14, 0, [.9, 1.1, .95], 6); b.bola(.125, b.um(['#2a1d17', '#4a2f1e', '#7a4f2a', '#8f8a85']), X.liso, 0, senta ? .92 : 1.2, -.03, [.95, .9, .95], 6); });
    const pedras = (b, n, R0, R1, cor) => { for (let i = 0; i < n; i++) { const g = b.acaso() * 2 * PI, r = b.entre(R0, R1), s = b.entre(.12, .42); b.em({ x: sin(g) * r, z: cos(g) * r, g }, () => b.bola(s, tom(cor, b.entre(.8, 1.1)), X.rocha, 0, s * .3, 0, [1.2, .7, 1], 7)); } };
    // Parede de rocha em volta de uma sala redonda, e a cúpula por cima.
    const gruta = (b, R, H, cor, buraco = 0) => {
        const n = 40, raio = (t, y) => R * (1 + .04 * sin(t * 5 + y * .7) + .03 * sin(t * 11 + y * 1.9)), p = (t, y) => [sin(t) * raio(t, y), y, cos(t) * raio(t, y)], ys = [-.05, 1.6, 3.4, H * .55];
        for (let k = 1; k < ys.length; k++) for (let i = 0; i < n; i++) { const [t0, t1] = [i, i + 1].map(j => j / n * 2 * PI); b.face(p(t1, ys[k - 1]), p(t0, ys[k - 1]), p(t0, ys[k]), p(t1, ys[k]), cor, X.rocha, false, [-t1 * R, ys[k - 1]], v => [0, v[1], 0]); }
        const y0 = ys[3], c = (t, a) => { const r = max(buraco, cos(a) * raio(t, y0)); return [sin(t) * r, y0 + sin(a) * (H - y0), cos(t) * r]; }, fim = buraco ? Math.acos(buraco / R) : PI / 2;
        b.noTeto(() => { for (let j = 0; j < 6; j++) for (let i = 0; i < n; i++) { const [t0, t1] = [i, i + 1].map(q => q / n * 2 * PI), a0 = j / 6 * fim, a1 = (j + 1) / 6 * fim; b.face(c(t1, a0), c(t0, a0), c(t0, a1), c(t1, a1), tom(cor, .86), X.rocha, false, [-t1 * R, y0 + a0 * R], () => [0, 2, 0]); } });
        b.leque(Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI; return [sin(t) * R * 1.1, 0, cos(t) * R * 1.1]; }), tom(cor, .9), X.rocha);
    };

    // ---------- o pátio da árvore, do lado de fora da sede da Ordem
    SALAS.patio = (b, e, op) => {
        const M = 14, G = 3, B = M - G, Y = 3.15, PEDRA = '#b3aa9a', CLARA = '#cdc4b2', ROXO = '#3d2a5e', DEG = 14, PASSO = .39, ex = 6.6, le = 2.6;
        b.sala = { l: M * 2, p: M * 2, h: 8, livre: true, dentro: (x, z) => abs(x) < M - .1 && abs(z) < M - .1 };
        b.face([-M, 0, M], [M, 0, M], [M, 0, -M], [-M, 0, -M], '#a59c8b', X.laje);
        // Os muros, com as portas da galeria em cima.
        const cima = n => Array.from({ length: n }, (_, i) => { const u = (i - (n - 1) / 2) * 4.7; return i % 2 ? janela(u, 1.1, 1.7, Y + 1, { arco: true, cor: '#e8cf96' }) : porta(u, 1.15, 2.3, { y: Y, arco: true, cor: '#4f3a2a' }); });
        for (const [x, z, g, v] of [[0, -M, 0, cima(5)], [-M, 0, PI / 2, cima(5)], [M, 0, -PI / 2, cima(5)], [0, M, PI, [porta(0, 2, 3, { arco: true, cor: '#5c3a20' })]]]) b.em({ x, z, g }, () => L.parede(b, M * 2, 7.6, '#a89f90', X.bloco, v));
        b.noTeto(() => { for (const [x, z, l, p] of [[0, -M - .2, M * 2 + 1, .7], [0, M + .2, M * 2 + 1, .7], [-M - .2, 0, .7, M * 2], [M + .2, 0, .7, M * 2]]) b.caixa(l, .3, p, CLARA, X.marmore, x, 7.6, z); });
        // A galeria nos três lados: arcadas embaixo, piso em cima.
        for (const [l, p, x, z] of [[M * 2, G, 0, -M + G / 2], [G, M * 2 - G, -M + G / 2, G / 2], [G, M * 2 - G, M - G / 2, G / 2]]) { b.caixa(l, .16, p, '#bdb3a1', X.laje, x, Y - .16, z); b.sobe(l + .1, p + .1, Y, x, z); }
        const arcos = (n, passo, pula = () => false) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * passo).filter(u => !pula(u)).map((u, i) => i % 2 ? janela(u, 1.5, 1.6, .7, { arco: true, cor: '#ecd59c' }) : porta(u, 1.6, 2.45, { arco: true, cor: '#4a3526' }));
        b.em({ z: -B }, () => L.parede(b, B * 2, Y, PEDRA, X.bloco, arcos(5, 2.9, u => abs(abs(u) - ex) < 2)));
        for (const s of [-1, 1]) b.em({ x: s * B, z: (M - B) / 2, g: -s * PI / 2 }, () => L.parede(b, M + B, Y, PEDRA, X.bloco, arcos(7, 3.3)));
        // O guarda-corpo, aberto no alto de cada escada, e as colunas do telhado.
        for (const [x0, x1] of [[-B, -ex - le / 2], [-ex + le / 2, ex - le / 2], [ex + le / 2, B]]) guarda(b, x0, -B - .15, x1, -B - .15, Y, CLARA);
        for (const s of [-1, 1]) guarda(b, s * (B + .15), -B, s * (B + .15), M, Y, CLARA);
        const poste = (x, z) => b.em({ x, z, y: Y }, () => { b.caixa(.42, .95, .42, CLARA, X.marmore); b.torno([[.15, .95], [.13, 2.7], [.24, 2.95]], 12, CLARA, X.marmore); b.caixa(.5, .12, .5, CLARA, X.marmore, 0, 2.95); });
        for (const x of [-B, -3.6, 0, 3.6, B]) poste(x, -B - .15);
        for (const s of [-1, 1]) for (const z of [-6, -1, 4, 9]) poste(s * (B + .15), z);
        b.naCopa(() => {
            const q = Y + 3.05, a = Y + 4.1, T = '#8a4a34', beira = -B + .35, telha = (g, l) => b.em({ g }, () => { b.face([-l, a, -M], [l, a, -M], [l, q, beira], [-l, q, beira], '#6a4a2e', X.tabua); b.caixa(l * 2, .26, .2, '#5a3c22', X.madeira, 0, q, -B - .15); b.face([-l, q + .14, beira], [l, q + .14, beira], [l, a + .14, -M], [-l, a + .14, -M], T, X.tabua); });
            for (const g of [0, PI / 2, -PI / 2]) telha(g, M);
        });
        // As duas escadas.
        for (const s of [-1, 1]) b.em({ x: s * ex }, () => {
            const h = Y / DEG;
            for (let i = 0; i < DEG; i++) { const z = -B + (DEG - i - .5) * PASSO; b.caixa(le, (i + 1) * h, PASSO + .01, i % 2 ? '#bfb5a3' : '#c6bcaa', X.marmore, 0, 0, z); b.sobe(le, PASSO + .02, (i + 1) * h, 0, z); }
            const z0 = -B + DEG * PASSO;
            for (const x of [-le / 2 - .12, le / 2 + .12]) {
                b.leque(x < 0 ? [[x - .1, 0, -B], [x - .1, 0, z0], [x - .1, 1, z0], [x - .1, Y + .9, -B]] : [[x + .1, 0, z0], [x + .1, 0, -B], [x + .1, Y + .9, -B], [x + .1, 1, z0]], CLARA, X.marmore);
                b.leque(x < 0 ? [[x + .1, 0, z0], [x + .1, 0, -B], [x + .1, Y + .9, -B], [x + .1, 1, z0]] : [[x - .1, 0, -B], [x - .1, 0, z0], [x - .1, 1, z0], [x - .1, Y + .9, -B]], CLARA, X.marmore);
                b.face([x - .14, 1, z0], [x + .14, 1, z0], [x + .14, Y + .9, -B], [x - .14, Y + .9, -B], tom(CLARA, 1.06), X.marmore);
                b.caixa(.44, 1.25, .44, CLARA, X.marmore, x, 0, z0 + .1); b.bola(.2, OURO, X.ouro, x, 1.42, z0 + .1); b.barra(.24, DEG * PASSO + .5, x, -B + DEG * PASSO / 2 + .1);
            }
        });
        // O canteiro e a árvore.
        b.torno([[3.5, 0], [3.5, .2], [3.2, .2], [3.2, .1]], 48, CLARA, X.marmore); b.torno([[3.22, .1], [.001, .14]], 40, '#4d5a2c', X.terra);
        const CASCA = '#8a6a4a', n = 40, alt = [.05, .3, .7, 1.2, 1.9, 2.8, 4, 5.4, 7, 8.6], raio = (t, y) => (1.42 + .85 * exp(-y * 1.9) + .28 * max(0, y - 6) / 2.6) * (1 + (.05 + .16 * exp(-y * 1.1)) * sin(t * 7 + .5 * sin(y * .8)) + .04 * sin(t * 13 + y)), tr = (t, y) => [sin(t) * raio(t, y), y, cos(t) * raio(t, y)];
        for (let k = 1; k < alt.length; k++) for (let i = 0; i < n; i++) { if (k < 8 && (i < 3 || i > n - 4)) continue; const [t0, t1] = [i, i + 1].map(j => j / n * 2 * PI); b.face(tr(t0, alt[k - 1]), tr(t1, alt[k - 1]), tr(t1, alt[k]), tr(t0, alt[k]), CASCA, X.casca, false, [t0 * 1.6, alt[k - 1]], v => [v[0] * 3, v[1], v[2] * 3]); }
        for (let i = 0; i < 11; i++) { const g = .45 + i * (2 * PI - .9) / 10, r = b.entre(2.7, 3.15), d = b.entre(-.25, .25); b.cano([[sin(g) * 1.5, .62, cos(g) * 1.5], [sin(g + d * .5) * 2.1, .3, cos(g + d * .5) * 2.1], [sin(g + d) * r, .06, cos(g + d) * r]], [.34, .24, .1], CASCA, X.casca, 8); }
        b.torno([[1.72, 8.6], [1.45, 8.62], [1.4, 8.6], [.9, 8.62], [.85, 8.6], [.001, 8.62]], 30, '#c9a26a', X.madeira);
        b.barra(4.1, 4.1); b.barra(3.1, 5.1); b.barra(5.1, 3.1);
        // Com os modelos prontos, a copa é de folha mesmo, e o canteiro e os muros ganham mato, flor e trepadeira.
        const MATO = Boolean(A.modelo?.('CommonTree_1')), moita = (x, y, z, s) => { const q = b.um(['CommonTree_1', 'CommonTree_2', 'CommonTree_5']), e = s / 2.15; b.modelo(q, { x, y: y - 4.9 * e, z, g: b.acaso() * 6, s: e, cru: true, so: 'copa', livre: true, cor: b.um(['#ffffff', '#e8f0c8', '#d0e8c8', '#f4ecb8']) }); };
        if (MATO) {
            for (let i = 0; i < (A.modelo('arbusto') ? 24 : 64); i++) { const g = .5 + b.acaso() * (2 * PI - 1), r = b.entre(2.05, 3.05); b.modelo(b.um(['Grass_Common_Short', 'Grass_Wispy_Short', 'Grass_Common_Tall', 'Clover_1', 'Clover_2', 'Fern_1', 'Flower_3_Group', 'Flower_4_Group', 'Mushroom_Common']), { x: sin(g) * r, y: .1, z: cos(g) * r, a: b.entre(.22, .5), g: b.acaso() * 6, livre: true }); }
            if (MATO && A.modelo('arbusto')) for (let i = 0; i < 26; i++) { const g = .55 + (i + b.acaso()) / 26 * (2 * PI - 1.1), r = b.entre(2.15, 2.95); b.modelo(b.um(['samambaia', 'samambaia-2', 'arbusto-2', 'mato', 'mato-2', 'urtiga', 'samambaia']), { x: sin(g) * r, y: .1, z: cos(g) * r, a: b.entre(.4, .75), g: b.acaso() * 6, livre: true }); }
            for (const [x, z, s] of [[-2.6, 1.9, .7], [2.75, -1.6, .8], [-.6, -3, .6]]) b.modelo(b.um(['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3']), { x, y: .02, z, l: s, g: b.acaso() * 6, livre: true });
            for (const [x, z, g] of [[0, -M, 0], [-M, 0, PI / 2], [M, 0, -PI / 2], [0, M, PI]]) for (const u of [-11.4, -6.9, -2.35, 2.35, 7.2, 11.6]) if (b.acaso() < .8) b.em({ x, z, g }, () => b.modelo(b.um(['Prop_Vine1', 'Prop_Vine2', 'Prop_Vine5', 'Prop_Vine6']), { x: u, y: b.entre(5.2, 6.7), z: .05, s: b.entre(.9, 1.3), cru: true, livre: true }));
            for (const s of [-1, 1]) for (const z of [-7.4, -4.1, -.8, 2.5, 5.8, 9.1]) if (b.acaso() < .85) b.em({ x: s * (B - .02), z, g: -s * PI / 2 }, () => b.modelo(b.um(['Prop_Vine1', 'Prop_Vine2', 'Prop_Vine6']), { y: Y - .1, z: .05, s: b.entre(.7, 1), cru: true, livre: true }));
            for (const u of [-3.4, -.6, 2.6]) b.em({ x: u, z: -B }, () => b.modelo('Prop_Vine1', { y: Y - .1, z: .05, s: b.entre(.7, 1), cru: true, livre: true }));
        }
        const VERDES = ['#4f7a34', '#5f8a3c', '#3f6a30', '#6f9a44', '#577f30', '#86a04a'];
        b.naCopa(() => {
            for (let i = 0; i < 9; i++) {
                const g = i * 2 * PI / 9 + b.entre(-.15, .15), r = b.entre(6, 9), y = b.entre(10.4, 13), q = [[sin(g) * .7, 7.6, cos(g) * .7], [sin(g + .1) * r * .42, 9.3, cos(g + .1) * r * .42], [sin(g) * r * .78, y - .5, cos(g) * r * .78], [sin(g - .1) * r, y + .5, cos(g - .1) * r]];
                b.cano(q, [.8, .52, .3, .12], CASCA, X.casca, 8);
                if (MATO) for (let k = 0; k < 3; k++) { const h = g + b.entre(-.3, .3), w = [.55, .85, 1.08][k]; moita(sin(h) * r * w, y + b.entre(0, 1.4), cos(h) * r * w, b.entre(2.4, 3.1)); }
                else for (let k = 0; k < 9; k++) { const w = k < 3 ? .62 : b.entre(.75, 1.12), h = g + b.entre(-.42, .42), s = b.entre(1.2, 2.1); b.balanca(() => b.bola(s, b.um(VERDES), X.folha, sin(h) * r * w, y + b.entre(-.7, 1.9), cos(h) * r * w, [1.25, .7, 1.25], 11)); }
            }
            if (MATO) for (let k = 0; k < 8; k++) { const h = k * 2.4, r = 1.2 + k * .5; moita(sin(h) * r, b.entre(12.4, 14.4), cos(h) * r, b.entre(2.7, 3.4)); }
            else for (let k = 0; k < 16; k++) { const h = b.acaso() * 2 * PI, r = b.entre(0, 4.6); b.balanca(() => b.bola(b.entre(1.5, 2.3), b.um(VERDES), X.folha, sin(h) * r, b.entre(12.2, 14.6), cos(h) * r, [1.25, .75, 1.25], 11)); }
        });
        // A rachadura: o tronco se abriu de baixo para cima, torto, e a luz vem de dentro.
        const FIM = 4.9, LADO = 3 / n * 2 * PI, quebra = (y, s) => { const v = y * 3.1 + s * 5.3, i = floor(v), f = v - i, h = k => { const q = sin(k * 91.7 + s * 17.3) * 4375.85; return q - floor(q) - .5; }; return h(i) * (1 - f) + h(i + 1) * f; };
        const meio = y => .2 * sin(y * 1.5 + .4) * min(1, y / 1.2) + .3 * quebra(y * .8, 3) * min(1, max(0, FIM - y)), aberta = (y, s) => y >= FIM ? 0 : max(.012, (.5 * (1 - y / FIM) ** .8 * (.72 + .28 * min(1, y / .7)) + (.2 * quebra(y, s) + .2 * quebra(y * 2.6, s + 4)) * min(1, (1 - y / FIM) * 1.6)));
        const naCasca = (x, y, f = 0) => { const a = x / 1.75, r = raio(a, y) + f; return [sin(a) * r, y, cos(a) * r]; }, costura = (a, y) => { const k = max(1, alt.findIndex(v => v >= y - 1e-6)), u = (y - alt[k - 1]) / (alt[k] - alt[k - 1]), [p, q] = [tr(a, alt[k - 1]), tr(a, alt[k])]; return p.map((v, i) => v + (q[i] - v) * u); };
        const linhas = [...new Set([...alt.slice(0, 8), ...Array.from({ length: 52 }, (_, i) => .05 + (i + 1) * .095)])].sort((p, q) => p - q);
        const fileira = y => {
            const fim = y >= FIM ? 0 : 1, c = meio(y) * fim, e = c - aberta(y, 1) * fim, d = c + aberta(y, 2) * fim, S = LADO * 1.75, beico = .13 * fim * min(1, (d - e) * 3);
            const lado = (s, borda) => [costura(s * LADO, y), ...[1 / 3, 2 / 3, .9, 1].map((u, i) => naCasca(s * S + (borda - s * S) * (fim ? u : min(1, u)), y, [0, .25, 1, .75][i] * beico))];
            const dentro = (x, f) => naCasca(c + (x - c) * f * (f > .7 ? 1 : 1 + 1.1 * quebra(y * 3.3, x > c ? 6 : 7)), y, -(d - e) * (f > .7 ? .4 : .95) - .02);
            return [...lado(-1, e), dentro(e, .82), dentro(e, .45), dentro(d, .45), dentro(d, .82), ...lado(1, d).reverse()];
        };
        for (let k = 1; k < linhas.length; k++) {
            const [p, q] = [fileira(linhas[k - 1]), fileira(linhas[k])];
            for (let i = 1; i < p.length; i++) {
                const fundo = i === 7, brilho = i === 6 || i === 8, parede = i === 5 || i === 9;
                b.face(p[i - 1], p[i], q[i], q[i - 1], fundo ? tom('#c4f7b0', .95 + .2 * quebra(linhas[k] * 1.1, 9)) : brilho ? '#6f8a4a' : parede ? '#4a3322' : CASCA, fundo ? X.luz : X.casca, false, [(i - 7) * .22, linhas[k - 1]], fundo || brilho || parede ? null : v => [v[0] * 3, v[1], v[2] * 3]);
            }
        }
        // Fiapos de madeira que ficaram presos de um lado ao outro.
        for (const [y, h, s] of [[.55, .5, 1], [1.05, -.42, 1], [1.5, .55, -1], [2.05, .4, 1], [2.6, -.45, -1], [3.2, .35, 1]]) { const p = naCasca(meio(y) - s * (aberta(y, 1) + .05), y, -.04), q = naCasca(meio(y + h) + s * aberta(y + h, 2) * .55, y + h, -.1); b.cano([p, p.map((v, i) => (v + q[i]) / 2 + (i === 2 ? .05 : 0)), q], [.045, .03, .006], '#5d422b', X.casca, 5); }
        // Lascas finas que correm da fenda pela casca, também acesas.
        for (const [y0, s, l, sobe] of [[1.15, 1, .62, .75], [2.2, -1, .55, .8], [3.1, 1, .42, .7], [.75, -1, .5, .3]]) {
            const N = 7, eixo = i => { const u = i / N, y = y0 + sobe * u + .1 * quebra(u * 2.2 + y0, 4), x = meio(y0) + s * (aberta(y0, s > 0 ? 2 : 1) + l * u); return [x, y]; };
            for (let i = 0; i < N; i++) { const [x0, a0] = eixo(i), [x1, a1] = eixo(i + 1), g0 = .032 * (1 - i / N), g1 = .032 * (1 - (i + 1) / N), q = [naCasca(x0, a0 - g0, .03), naCasca(x1, a1 - g1, .03), naCasca(x1, a1 + g1, .03), naCasca(x0, a0 + g0, .03)]; b.face(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), '#5fae66', X.luz); }
        }
        for (const [y, f] of [[.6, 1.1], [1.3, 1.3], [2.1, 1], [3, .7]]) { const [x, , z] = naCasca(meio(y), y, .12); b.fogo(x, y, z, f * 1.15, 2, [.07, .2, .08]); }
        b.luz(0, 1.5, 3, '#b4ffa8', 3.4, { alcance: 7, treme: .4 }); b.barra(1.6, 1, 0, 2.55);
        // Quem acaba de chegar, já do lado de fora.
        b.em({ x: 1.15, z: 2.62, y: .12, g: .3 }, () => L.gente(b, { veste: true, roupa: '#4a6b3a', capuz: '#3d5a30', faz: 'solta', s: 1.02 }));
        for (let i = 0; i < 22; i++) { const g = b.acaso() * 2 * PI, r = b.entre(1.8, 5); b.fogo(sin(g) * r, b.entre(.6, 6.5), cos(g) * r, b.entre(.08, .18), 2, b.um([[.6, 1, .4], [1, .9, .4], [.4, .9, .6]])); }
        // Os dois bancos ao redor da árvore, um de cada lado.
        for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const g = s * PI / 2 + (i - 4) * .235; b.em({ g }, () => { b.caixa(1.06, .08, .52, '#7d5834', X.tabua, 0, .42, 4.25); if (i % 2 === 0) b.caixa(.24, .42, .44, CLARA, X.marmore, 0, 0, 4.25); b.barra(1.04, .5, 0, 4.25); if (i === 2 && s > 0) b.em({ z: 4.3 }, () => L.gente(b, { pose: 'senta', faz: 'livro', veste: false, longo: true, roupa: '#4b3f7e' })); if (i === 5 && s < 0) b.em({ z: 4.3 }, () => L.gente(b, { pose: 'senta', faz: 'mesa', barba: true })); if (i === 3 && s < 0) b.em({ z: 4.3 }, () => L.gente(b, { pose: 'senta', faz: 'conjura', roupa: '#6b3a5a' })); }); }
        // Folhas caídas, vasos, estandartes, e gente na galeria.
        for (let i = 0; i < 150; i++) { const g = b.acaso() * 2 * PI, r = b.entre(2.6, 9.5); if (abs(sin(g) * r) > 10.4 || abs(cos(g) * r) > 10.4) continue; b.em({ x: sin(g) * r, z: cos(g) * r, y: r < 3.3 ? .16 : .012, g: b.acaso() * 6 }, () => b.face([-.07, 0, .035], [.07, 0, .05], [.09, .012, -.04], [-.05, .01, -.05], b.um(['#7a8a34', '#a08a34', '#5f7a30', '#b07a34']), X.pano)); }
        for (const s of [-1, 1]) { for (const z of [-3.4, 3.2, 9.6]) b.em({ x: s * (B - .7), z }, () => { L.vaso(b, 1.7, b.um(['#4f7a3f', '#5f8a45', '#7a6a9f'])); b.barra(.7, .7); }); b.em({ x: s * 4.2, z: M, g: PI }, () => L.estandarte(b, op.simbolo, ROXO, 1.7, 4, 2.4, '#f0c25a')); b.em({ x: s * 1.9, z: M, g: PI }, () => L.lampiao(b, 2.6, true)); }
        b.em({ x: -1.6, z: -B - 1, y: Y, g: .3 }, () => L.gente(b, { faz: 'mesa', roupa: '#35504a' })); b.em({ x: B + 1.2, z: 2, y: Y, g: -PI / 2 }, () => L.gente(b, { veste: true, longo: true, roupa: '#6b2f3a', faz: 'mesa' })); b.em({ x: 5.4, z: 6.6, g: -2.4 }, () => L.gente(b, { faz: 'solta' })); b.em({ x: 6.2, z: 6, g: -.9 }, () => L.gente(b, { faz: 'conjura', veste: true, longo: true }));
        ceu(b, '#7fb0e2'); montes(b, '#7d7a80', [[2.7, 50, 26, 34], [3.5, 56, 30, 42], [4.5, 52, 24, 30], [1.6, 54, 26, 33], [.4, 58, 24, 27], [5.6, 56, 26, 31]]);
        solAlto(b, 13, 27, 12);
        b.entrada = [0, M - 1.3]; b.olha = [0, 4.4, 0]; b.clima = { ceu: '#bcd2f0', chao: '#7a7a58', amb: .62 };
        b.ponto('arvore', 'A árvore gigante', 'A árvore serve de transporte: as classes que conseguem andar pelas árvores entram pela rachadura do tronco, de onde sai a luz, e saem por outra árvore. Para o resto, é só uma árvore muito grande.', 0, 3.1, 2.3, .2, 3.6);
        b.ponto('chegada', 'Quem acaba de chegar', '✦ Um druida da Ordem, com folha presa no capuz e barro de outro reino na bota. ✦ Quem espera alguém pela árvore espera sentado: não há sino nem aviso.', 1.15, 2.15, 2.65, 1.5, 2.4);
        b.ponto('bancos', 'Os dois bancos', 'Dois bancos ficam ao redor da árvore, um de cada lado do tronco.', 4.3, 1.2, 0, 1.9, 1.4);
        b.ponto('escadas', 'As escadas', 'Do pátio, as escadas sobem para a galeria.', ex, 2.2, -B + 3.6, -.2, 3.6);
        // Da galeria, olhando para o pátio.
        b.pontos.push({ id: 'galeria', nome: 'A galeria', texto: 'De cima da galeria se vê o pátio inteiro, com a árvore no meio.', x: 0, y: Y + 1.4, z: -B - .3, de: [2, -B - 1.4], olha: [0, 2.6, 0], vai: null });
        // O quarto de Emma dá para a galeria da direita.
        b.em({ x: M - .1, y: Y, g: -PI / 2 }, () => { b.marca('fleur-de-lys', 0, 2.75, .08, .5, '#e8bd58', .4); b.caixa(1.5, .025, .8, ROXO, X.pano, 0, .015, .75); });
        b.pontos.push({ id: 'quarto-de-emma', nome: 'A porta do quarto de Emma', texto: 'O dormitório de **Emma** abre para a galeria, em cima do pátio.', x: M - .3, y: Y + 1.4, z: 0, de: [B + .7, 0], olha: [M, Y + 1.5, 0], volta: [0, 2.8, 0], vai: ['surass/koryng/entrada-da-flor-de-lis/quarto-de-emma', 'Entrar no quarto de Emma'] });
        b.ponto('salao', 'A porta do salão', 'Volta para o salão da Ordem, dentro do monte.', 0, 1.9, M - .3, 0, -2, ['surass/koryng/entrada-da-flor-de-lis', 'Voltar ao salão']);
    };

    // ---------- o quarto de Emma, na sede da Ordem
    SALAS.emma = (b, e, op) => {
        const l = 6.6, p = 7, h = 3.5, ROXO = '#5b3f73', AZUL = '#4b6a9a';
        comum(b, { parede: ['#a79c8c', X.bloco], piso: ['#7a5a3c', X.tabua], teto: ['#6a4a2e', X.tabua], vigas: '#4a2f1c' }, l, p, h, {}, { clima: { amb: .6, ceu: '#b9b6d8', chao: '#6a5244' } });
        L.tapete(b, 3, 2.4, ROXO, OURO);
        b.em({ x: -2.35, z: -2.3 }, () => L.cama(b, AZUL)); b.em({ x: -2.6, z: .5, g: PI / 2 }, () => L.bau(b)); L.objeto?.(b, 'comoda', { x: 3.0, z: -1.95, g: -PI / 2, l: 1.15, a: .95, p: .5 }, [.5, 1.1]); L.objeto?.(b, 'cavalinho', { x: 3.0, z: -2.2, y: .95, a: .22, g: -1.2 }); L.objeto?.(b, 'vaso-3', { x: 3.0, z: -1.7, y: .95, a: .28 }); L.objeto?.(b, 'mesa-baixa', { x: 1.75, z: 1.75, l: .8, a: .5, p: .8 }, [.6, .6]); L.objeto?.(b, 'xadrez', { x: 1.75, z: 1.75, y: .5, l: .5 });
        // A mesa, com os cristais que ela estuda.
        b.em({ x: .2, z: -2.95 }, () => { L.mesa(b, 1.6, .75); b.em({ y: .79 }, () => { for (const [x, a, c] of [[-.5, .3, '#7ad0ff'], [-.36, .44, '#a9e2ff'], [-.22, .26, '#5ab4f0']]) b.em({ x, r: x * .4 }, () => b.torno([[0, 0], [.05, .02], [.045, a * .7], [0, a]], 6, c, X.luz)); b.caixa(.3, .05, .22, '#6b2b25', X.livro, .3); b.caixa(.26, .04, .2, '#28483d', X.livro, .32, .05); L.vela(b, .65, 0, 0, .16); }); b.fogo(-.36, 1.05, 0, .5, 2, [.15, .32, .5]); b.em({ z: .8, g: PI }, () => L.cadeira(b, '#5a3a22', 1.1, ROXO)); });
        b.em({ x: 2.2, z: -p / 2 }, () => L.estante(b, 1.7, 2.3, ['livros', 'pocoes'])); b.em({ z: -p / 2, x: .2 }, () => L.estandarte(b, op.simbolo, '#3d2a5e', .9, 1.3, 1.75, '#f0c25a'));
        // Emma, com o cristal no peito, e o espectro de Josh.
        b.em({ x: -.75, z: -.35, g: .75 }, () => { L.gente(b, { homem: false, roupa: '#3f5f4a', pele: '#e3b48f', longo: true, cabelo: '#7a4f2a', faz: 'solta' }); b.em({ y: 1.2, z: .16 }, () => b.torno([[0, -.08], [.045, 0], [.034, .045], [0, .09]], 6, '#8adcff', X.luz)); });
        b.em({ x: .75, z: -.7, g: -.35 }, () => { L.gente(b, { homem: true, espectro: true, faz: 'solta', cabelo: '#2a1d17' }); b.fogo(0, 1.1, -.25, 1.3, 2, [.05, .13, .22]); b.barra(.5, .5); });
        // James, de visita.
        b.em({ x: 2.35, z: .75, g: -PI / 2 - .35 }, () => { L.cadeira(b, '#5a3a22', 1.1, ROXO); L.gente(b, { pose: 'senta', homem: true, faz: 'mesa', roupa: '#7a3f35', cabelo: '#2a1d17' }); });
        b.em({ x: l / 2, z: -.9, g: -PI / 2 }, () => L.lampiao(b, 2.1, true, 6)); b.em({ x: -l / 2, z: -.7, g: PI / 2 }, () => L.lampiao(b, 2.1, true, 6));
        b.luz(0, 2.9, .6, '#ffd2a0', 13, { alcance: 11, treme: .2, sombra: true }); b.luz(.5, 1.7, -.2, '#8fd0ff', 5, { alcance: 5, treme: .4 });
        b.olha = [0, 1.45, -1.4]; b.entrada = [.2, p / 2 - .8];
        b.ponto('emma', 'Emma', 'Leva no peito um cristal enorme: é **Josh**. Ezio a mandou para a Ordem quando a magia dele começou a sair por ela.', -.75, 1.95, -.35, .5, 1.9);
        b.ponto('josh', 'O espectro de Josh', 'Marceline salvou a vida de Josh transformando-o no cristal que Emma leva no peito. Passados alguns meses, ele achou um jeito de se materializar como espectro, ao custo de um pouco da energia dela a cada vez.', .75, 2.05, -.7, -.3, 2);
        b.ponto('james', 'James', 'Algumas semanas depois da chegada de Emma, James apareceu neste dormitório, contando que esteve com Desty. A amizade dos dois cresceu ao longo dos meses.', 2.35, 1.6, .75, -1.6, .6);
        b.ponto('galeria', 'A porta da galeria', 'Dá para a galeria em cima do pátio da árvore.', 0, 1.9, p / 2 - .15, 0, -1.6, ['surass/koryng/entrada-da-flor-de-lis/patio&em=quarto-de-emma', 'Sair para a galeria']);
    };

    // ---------- Pé do Gigante, em Erebor: a taverna das apostas
    SALAS['pe-do-gigante'] = (b, e, op) => {
        const l = 16, p = 17, h = 6.4, PEDRA = '#8f8a80', s = 1;
        comum(b, { ...ESTILOS['Minério'], vigas: '#4a2f1c' }, l, p, h, { esq: [janela(-3.4, 1.5, 1.8, 1.3), janela(3.6, 1.5, 1.8, 1.3)] }, { clima: { amb: .56, chao: '#7a5238' } });
        for (const z of [3.4, -3.6]) sol(b, -1, z, 1.5, 1.3, 1.8, l, [1, .84, .6], .13);
        // O pé: o calcanhar no canto, os dedos apontando para quem entra, a canela furando o teto.
        b.em({ x: 4.2, z: -3.4, g: -.12 }, () => {
            b.bola(1, PEDRA, X.rocha, 0, .75, 1.3, [1.35, .78, 2.5], 22); b.bola(1, PEDRA, X.rocha, 0, .8, -.7, [1.12, .95, 1.25], 18); b.bola(1, tom(PEDRA, 1.02), X.rocha, .02, 1.35, .15, [1.05, .8, 1.6], 18);
            for (let i = 0; i < 5; i++) { const x = -1 + i * .5, r = i === 0 ? .46 : .33 - i * .018, z = 3.5 - i * i * .055; b.bola(r, tom(PEDRA, 1.03), X.rocha, x, r * .86, z, [.92, .86, 1.35], 12); b.bola(r * .5, '#b9b2a4', X.marmore, x, r * 1.32, z + r * .72, [1, .5, .8], 9); }
            b.torno([[1, 1.2], [.92, 2.1], [.98, 3.2], [1.22, 4.6], [1.5, 6.5]], 20, PEDRA, X.rocha, 0, 0, -.55, true); for (const x of [-1, 1]) b.bola(.24, PEDRA, X.rocha, x * .88, 1.95, -.4, [.7, 1, 1], 9);
            b.barra(2.8, 6.2, 0, 1.1); for (const [x, z] of [[-.7, 4.05], [.1, 3.95], [.8, 3.5]]) L.vela(b, x * 1.35, 0, z + .3, .2);
        });
        // O balcão de Rubeo.
        b.em({ x: -3, z: -p / 2 + 2.5 }, () => { L.balcao(b, 7); for (const x of [-2.6, -1.1, .4, 2.3]) L.caneca(b, x, 1.03, b.entre(-.1, .12)); b.caixa(.34, .05, .26, '#efe2bd', X.liso, 1.4, 1.03); b.em({ z: -.85, x: -.3 }, () => L.gente(b, { avental: '#e0d3b4', faz: 'caneca', barba: true, cabelo: '#7a3a1e', roupa: '#8a3f2a', s: 1.24 }));
            b.em({ x: -2.7, z: .85, g: PI - .3 }, () => L.gente(b, { s: 1.2, pele: '#7f8a5a', cabelo: '#1f1a17', roupa: '#4a3a30', faz: 'mesa', barba: true })); });
        barda(b, ['garrafas', 'potes', 'garrafas', 'potes'], 3, -5, -p / 2 + .02, 0, { a: 2.5 }); barda(b, ['garrafas', 'velas', 'garrafas', 'caixas'], 2.6, -1.7, -p / 2 + .02, 0, { a: 2.5 });
        // Os recados, presos na parede.
        b.em({ x: .9, z: -p / 2 }, () => { b.caixa(1.3, 1.1, .05, '#6b4a2e', X.tabua, 0, 1.3, .03); for (let i = 0; i < 9; i++) b.em({ x: -.45 + (i % 3) * .43, y: 1.45 + floor(i / 3) * .3, z: .07, r: b.entre(-.2, .2) }, () => { b.face([-.13, 0, 0], [.13, 0, 0], [.13, .2, 0], [-.13, .2, 0], b.um(['#efe2bd', '#e3d2a4', '#f3ead2']), X.liso); b.bola(.014, '#a03a30', X.liso, 0, .18, .008, [1, 1, 1], 5); }); });
        b.em({ x: -l / 2, z: -.4, g: PI / 2 }, () => L.lareira(b, PEDRA, true, 18));
        // A mesa do jogo da vez: nove marcas, seis jogadores.
        b.em({ x: -1.5, z: 1.7 }, () => {
            L.mesaRedonda(b, 1.25, '#6a4428', '#2c5a44'); b.barra(2.3, 2.3);
            b.em({ y: .79 }, () => { const COR = ['#d0463a', '#3f7fd0', '#e3b83a']; for (let i = 0; i < 9; i++) b.em({ x: -.32 + (i % 3) * .32, z: -.32 + floor(i / 3) * .32 }, () => { const c = COR[floor(i / 3)], f = i % 3; if (f === 0) b.rolo(.085, .05, c, X.marmore, 0, 0, 0, 18); else if (f === 1) b.caixa(.15, .05, .15, c, X.marmore); else b.torno([[0, 0], [.11, 0], [.11, .05], [0, .05]], 3, c, X.marmore); }); for (let i = 0; i < 6; i++) { const g = i * PI / 3 + .3; b.em({ x: sin(g) * .92, z: cos(g) * .92, g: g + PI, i: -.5 }, () => b.caixa(.12, .17, .012, '#8a2f35', X.pano)); for (let k = 0; k < 4; k++) b.rolo(.03, .012 * (k + 1), OURO, X.ouro, sin(g + .3) * (.8 + k * .02), 0, cos(g + .3) * .8, 8); } });
            for (let i = 0; i < 6; i++) { const g = i * PI / 3 + .3; b.em({ x: sin(g) * 1.75, z: cos(g) * 1.75, g: g + PI }, () => { L.banqueta(b); L.gente(b, { pose: 'senta', faz: 'mesa', ...(i === 2 ? { homem: true, cabelo: '#6a3f9a', pele: '#e3b48f', roupa: '#4f6a3a', longo: true } : { barba: i % 3 === 1, longo: i === 4 }) }); }); }
        });
        for (const [x, z, k] of [[-5.4, 5.2, 1], [3.6, 5.6, 1], [6.3, 2.6, 0]]) b.em({ x, z, g: b.entre(-.3, .3) }, () => { L.mesaRedonda(b, .7); L.vela(b, 0, .79, 0, .14); for (let i = 0; i < 3; i++) { const g = i * 2.1 + .5; b.em({ x: sin(g) * 1.05, z: cos(g) * 1.05, g: g + PI }, () => { L.banqueta(b); if (k && i < 2) L.gente(b, { pose: 'senta', faz: i ? 'caneca' : 'mesa', barba: b.acaso() > .5 }); }); L.caneca(b, sin(g) * .42, .785, cos(g) * .42); } });
        for (const z of [-2.8, 3.8]) b.em({ x: -1, z }, () => L.lustre(b, 3.9, 1.1, 10, 13, true)); b.em({ x: l / 2, z: 5, g: -PI / 2 }, () => L.lampiao(b, 2.3, true, 5));
        b.olha = [.6, 1.7, -4]; b.entrada = [1.2, p / 2 - 1.1];
        b.lugares = { dono: [-3.3, 2.4, -p / 2 + 1.65, 0, 2.3], oferta: [-.7, 1.4, -p / 2 + 2.5, .1, 1.5] };
        b.ponto('jogo', 'Formas e Cores', 'O jogo da vez custa 300 po por cabeça: seis jogadores, cada um recebe uma forma e uma cor entre nove combinações, e o objetivo é descobrir o símbolo dos adversários antes que descubram o seu. Um dos jogadores era um rapaz de cabelos roxos: depois da partida, **Timonthe** se juntou ao grupo.', -1.5, 1.35, 1.7, 1.6, 2.6);
        b.ponto('pe', 'O pé do gigante', '✦ O pé já estava na praça quando fizeram a taverna, e ficou mais barato erguer as paredes em volta dele. ✦ A canela atravessa o telhado e acaba dois andares acima. Quem perde a aposta acende uma vela no dedão.', 4, 2.1, -.6, -1, 4.6);
        b.ponto('holgar', 'O canto de Holgar', '**Holgar Korgul** se apoiava neste balcão quando descia de Haubergeron.', -5.7, 2.35, -p / 2 + 3.35, .8, 2);
        b.ponto('recado', 'O quadro dos recados', 'Foi para cá que **Sauron** mandou a mensagem urgente. Notícia de ataque de lobo chegava a esta sala antes de chegar a qualquer corte.', .9, 2.1, -p / 2 + .2, -.1, 3.2);
        b.ponto('helinoor', 'O que contam', 'Foi nesta sala que **Helinoor** bebeu por semanas sem saber que já era lobisomem.', 6.3, 1.4, 2.6, -1.3, 2);
    };

    // ---------- Casa do Bill, no porto de Surass
    SALAS['casa-do-bill'] = (b, e, op) => {
        const l = 11.5, p = 16, h = 4.6, C = '#5f4a38';
        comum(b, { ...ESTILOS['Portuário'], parede: ['#7a6a58', X.tabua], piso: ['#5f4a38', X.tabua], teto: ['#4a3828', X.tabua], vigas: null }, l, p, h, { dir: [-4.6, -.6, 3.6].map(u => janela(u, 1.7, 1.3, 1.25, { cor: '#bcd6dd' })) }, { frente: [janela(-3.6, 1.2, 1.2, 1.2, { cor: '#bcd6dd' }), janela(3.6, 1.2, 1.2, 1.2, { cor: '#bcd6dd' })], clima: { amb: .5, ceu: '#b7ccd6', chao: '#5a4636' } });
        for (const z of [-3.6, .6, 4.6]) sol(b, 1, z, 1.7, 1.25, 1.3, l, [.72, .86, .92], .14);
        // O teto é o casco de um barco virado.
        b.noTeto(() => { for (let z = -p / 2 + .8; z < p / 2; z += 1.7) b.cano(Array.from({ length: 9 }, (_, i) => { const t = i / 8 * PI; return [-cos(t) * (l / 2 - .1), 2.7 + sin(t) * 1.75, z]; }), .11, '#3a2a1e', X.madeira, 7); b.caixa(.28, .3, p, '#3a2a1e', X.madeira, 0, h - .32); });
        // O balcão de Malbrus, comprido, na parede da esquerda.
        b.em({ x: -l / 2 + 2.3, z: -1.4, g: PI / 2 }, () => { L.balcao(b, 7.4, '#5d432e', '#7d5a3a'); for (const x of [-2.9, -2.4, -.8, .9, 2.6]) L.caneca(b, x, 1.03, b.entre(-.12, .15)); for (const x of [-1.6, 1.7]) L.prato(b, x, 1.03, .08); b.em({ z: -.8, x: .2 }, () => L.gente(b, { avental: '#cfd2c4', faz: 'caneca', roupa: '#3f5560', cabelo: '#2a1d17', barba: true })); for (const [x, i] of [[-2.4, 0], [1, 1], [2.3, 2]]) b.em({ x, z: .85, g: PI }, () => { L.banqueta(b); L.gente(b, { pose: 'senta', faz: i ? 'caneca' : 'mesa', roupa: ['#35506a', '#6b3a34', '#4a4a4a'][i] }); }); });
        b.em({ x: -l / 2 + .02, z: -1.4, g: PI / 2 }, () => { for (const x of [-2.2, 2.2]) b.em({ x }, () => L.estante(b, 2.6, 2.2, ['garrafas', 'potes', 'garrafas'])); b.marca('anchor', 0, 1.75, .04, 1.2, '#c69a4a', .3); });
        for (const [y, x, r] of [[0, -.95, .42], [0, 0, .42], [0, .95, .42], [.78, -.48, .4], [.78, .48, .4]]) b.em({ x: 2.9 + x, y, z: -p / 2 + .65 }, () => L.barrilDeitado(b, r)); b.barra(3.1, 1.3, 2.9, -p / 2 + .65);
        // Bill, conversando de mesa em mesa.
        b.em({ x: .2, z: 1.8, g: 2.3 }, () => L.gente(b, { barba: true, cabelo: '#c9c2b6', roupa: '#7a4a2e', avental: '#b9ae98', s: 1.1, faz: 'solta' }));
        for (const [x, z, cheia] of [[2.9, 3.6, 3], [2.8, -.6, 3], [-2.6, 5.4, 2]]) b.em({ x, z, g: b.entre(-.25, .25) }, () => { L.mesa(b, 2, .85, '#6a4a32'); L.vela(b, .1, .79, .1, .13); for (const s of [-1, 1]) b.em({ z: s * .78 }, () => L.banco(b, 1.8)); [[-.5, -.78, 0], [.5, .78, PI], [.5, -.78, 0]].slice(0, cheia).forEach(([a, c, g], k) => { b.em({ x: a, z: c, g }, () => L.gente(b, { pose: 'senta', faz: k === 1 ? 'caneca' : 'mesa', barba: b.acaso() > .4 })); k % 2 ? L.prato(b, a * .8, .78, c * .3) : L.caneca(b, a * .8, .78, c * .3); }); });
        // O canto de Carlisle: a mesa virada para a parede, o copo cheio e a cadeira vazia.
        b.em({ x: 3.4, z: -4.6 }, () => { L.mesaRedonda(b, .52, '#4a3222'); L.caneca(b, .12, .785, .05); L.caneca(b, -.22, .785, -.12); for (let i = 0; i < 5; i++) b.rolo(.028, .01, OURO, X.ouro, .2 + (i % 2) * .05, .785 + i * .009, -.2, 9); L.vela(b, -.05, .785, -.25, .06); b.em({ z: .85, x: .1, g: PI - .35 }, () => L.cadeira(b, '#4a3222')); });
        // Redes, roda do leme, cordas.
        b.em({ z: -p / 2, x: -1.6 }, () => { b.em({ y: 2.7, z: .14, i: PI / 2 }, () => { b.torno([[.78, -.05], [.86, -.05], [.86, .05], [.78, .05], [.78, -.05]], 28, '#6b4426', X.madeira); b.torno([[0, -.07], [.17, -.07], [.17, .07], [0, .07]], 14, OURO, X.ouro); for (let i = 0; i < 8; i++) b.em({ g: i * PI / 4 }, () => b.cano([[0, 0, .15], [0, 0, 1.12]], .032, '#6b4426', X.madeira, 6)); }); });
        const rede = (x0, x1, y, fundo) => { for (let i = 0; i <= 12; i++) { const u = i / 12, x = x0 + (x1 - x0) * u, q = sin(u * PI) * fundo; b.cano([[x, y, .06], [x + .1, y - .55 - q * .5, .13], [x, y - 1 - q, .08]], .009, '#a89a7a', X.liso, 4); } for (let k = 0; k < 4; k++) b.cano(Array.from({ length: 9 }, (_, i) => { const u = i / 8; return [x0 + (x1 - x0) * u, y - k * .3 - sin(u * PI) * fundo * (k / 3), .1]; }), .009, '#a89a7a', X.liso, 4); };
        b.em({ x: l / 2, z: 1.4, g: -PI / 2 }, () => rede(-1, 1, 3.6, .4)); b.em({ x: -l / 2, z: 5.6, g: PI / 2 }, () => rede(-1.5, 1.5, 3.2, .5));
        for (const [x, z] of [[-4.9, 3.6], [4.9, 6.6], [-4.8, 7]]) b.em({ x, z }, () => { b.acaso() > .5 ? L.barril(b) : L.caixote(b, .75); });
        // A escada para as camas dos fundos.
        b.em({ x: -l / 2 + .75, z: -p / 2 + .9 }, () => { L.cama(b, '#4b5f73'); });
        for (const z of [-3.6, 3]) b.em({ x: .3, z }, () => { b.noTeto(() => b.cano([[0, h, 0], [0, 3, 0]], .015, FERRO, X.metal, 5)); b.torno([[.16, 2.6], [.19, 2.64], [.17, 2.95], [.05, 3.05]], 10, '#ffc77a', X.luz); b.fogo(0, 2.8, 0, .3); b.luz(0, 2.5, 0, '#ffb765', 12, { alcance: 11, sombra: z > 0 }); });
        b.em({ x: l / 2, z: -5.9, g: -PI / 2 }, () => L.lampiao(b, 2.1, true, 2));
        b.olha = [-.4, 1.5, -p / 2]; b.lugares = { dono: [-l / 2 + 1.5, 2, -1.6, 2.4, .3], oferta: [-l / 2 + 2.3, 1.4, .3, 1.8, .2], reputacao: [2.9, 1.4, 3.6, -1.7, .6] };
        b.ponto('carlisle', 'A mesa de Carlisle', '**Carlisle Al-Ghul** bebia aqui, antes de fundar a Liga das Sombras, desde a suposta morte da filha **Lis**. Jurava caçar os assassinos. O assassino do porto era ele, e Lis estava viva. ✦ A conta dele continua aberta, e alguém a paga todo ano.', 3.4, 1.25, -4.6, -1.3, 1.7);
        b.ponto('casco', 'O teto da casa', '✦ O teto é o casco de um barco virado. ✦ Dizem que foi o barco do primeiro Bill, e que por isso a casa nunca precisou de telha.', 0, 4, -2.6, .6, 4);
        b.ponto('bill', 'Bill', '✦ Bill é nome da casa: quem herda a taverna herda o nome junto. Este conhece todo mundo pelo que a pessoa bebe.', .2, 2.2, 1.8, 1, 1.9);
    };

    // ---------- Espadas e Javalis, a taverna de Timonthe
    SALAS['espadas-e-javalis'] = (b, e, op) => {
        const l = 13, p = 15, h = 5;
        comum(b, ESTILOS.Capital, l, p, h, { esq: [janela(3.4, 1.5, 1.7), janela(-.4, 1.5, 1.7)] }, { clima: { amb: .6 } });
        for (const z of [-3.4, .4]) sol(b, -1, z, 1.5, 1.1, 1.7, l);
        // O javali no espeto, no meio da sala, com a coifa por cima.
        b.em({ x: 1.7, z: .1 }, () => {
            b.torno([[1.5, 0], [1.5, .42], [1.25, .42], [1.25, .2]], 24, '#8f8678', X.bloco); b.rolo(1.26, .2, '#241d1a', X.bloco, 0, 0, 0, 24); b.bola(.9, '#ff6a1e', X.brasa, 0, .16, 0, [1, .22, 1], 14);
            for (const [x, z, t] of [[-.4, .1, .75], [.1, -.15, .95], [.45, .15, .7], [0, .4, .6]]) b.fogo(x, .3 + t * .4, z, t); b.luz(0, 1, 1.4, '#ff8a3a', 20, { alcance: 13, sombra: true });
            for (const x of [-1.32, 1.32]) { b.caixa(.12, 1.75, .12, ESC, X.madeira, x); b.caixa(.3, .1, .12, FERRO, X.metal, x, 1.68); } b.em({ y: 1.62 }, () => b.cano([[-1.75, 0, 0], [1.6, 0, 0]], .028, FERRO, X.metal, 6)); b.cano([[-1.75, 1.62, 0], [-1.75, 1.3, 0], [-2, 1.3, 0]], .02, FERRO, X.metal, 5);
            b.em({ y: 1.6 }, () => { const c = '#7a4a2a'; b.bola(.44, c, X.reboco, .02, 0, 0, [1.65, .9, .88], 16); b.bola(.3, c, X.reboco, .78, .03, 0, [1.15, .95, .9], 12); b.em({ x: 1.14, y: -.02, r: -PI / 2 }, () => b.torno([[.17, -.12], [.1, .12], [0, .13]], 10, '#a05a30', X.reboco)); for (const z of [-1, 1]) { b.cano([[1.05, -.04, z * .1], [1.16, .04, z * .19], [1.12, .16, z * .2]], [.03, .024, .006], '#efe6cb', X.liso, 6); b.em({ x: .72, y: .26, z: z * .15, r: .4 }, () => b.torno([[.08, 0], [0, .2]], 6, c, X.reboco)); for (const x of [-.45, .4]) b.cano([[x, -.25, z * .2], [x + .1, -.5, z * .16], [x + .02, -.62, z * .12]], [.12, .08, .04], c, X.reboco, 7); } });
            b.noTeto(() => { b.torno([[1.6, 3], [1.62, 3.1], [.5, 4.4], [.45, h]], 20, '#5a5049', X.metal); b.torno([[.42, h], [.47, 4.4], [1.57, 3.05]], 20, '#241d1a', X.metal); }); b.barra(3.3, 2.9); b.barra(.5, .4, -1.9, 0);
        });
        // O balcão de Timonthe e as onze canecas.
        b.em({ x: -1.6, z: -p / 2 + 2.4 }, () => { L.balcao(b, 6.4, '#6a3f26'); for (const x of [-2.4, -.9, 1.5, 2.6]) L.caneca(b, x, 1.03, b.entre(-.1, .12)); b.em({ z: -.85, x: .3 }, () => { L.gente(b, { avental: '#efe6cb', faz: 'mesa', bigode: true, cabelo: '#5f3f8a', roupa: '#4f6a3a', s: 1.06 }); b.bola(.22, '#e4dabf', X.pano, 0, 1.12, .12, [1, .95, .8], 12); }); });
        b.em({ x: -1.6, z: -p / 2 }, () => { b.caixa(5.8, .07, .3, ESC, X.madeira, 0, 2.55, .15); for (let i = 0; i < 11; i++) b.em({ x: -2.5 + i * .5, y: 2.62, z: .15 }, () => { const cai = [1, 4, 6, 9].includes(i); b.torno([[.1, 0], [.095, .24], [.08, .24], [.08, .04]], 10, cai ? '#5f574e' : '#a9793f', X.metal); if (cai) b.rolo(.1, .02, '#5f574e', X.metal, 0, .23, 0, 10); b.cano([[.09, .2, 0], [.17, .12, 0], [.09, .05, 0]], .014, cai ? '#5f574e' : '#a9793f', X.metal, 5); }); for (const x of [-2, 2]) b.em({ x }, () => L.estante(b, 1.7, 2.1, ['garrafas', 'garrafas', 'potes'])); });
        b.em({ x: 2.6, z: -p / 2 + .6 }, () => { for (const x of [0, 1.05, 2.1]) b.em({ x, y: .28 }, () => L.barrilDeitado(b)); b.caixa(3.2, .28, .9, ESC, X.madeira, 1.05); b.barra(3.3, 1.2, 1.05); });
        // No vão escuro ao lado dos barris, uma bolsa largada. Nada na sala fala dela.
        b.em({ x: 5.93, z: -6.72, g: -.5 }, () => {
            if (!b.modelo('Bag', { a: .4, livre: true, cor: '#b98a5c' })) b.torno([[0, 0], [.15, .01], [.2, .1], [.12, .29], [.08, .33], [.12, .4]], 12, '#8a5a34', X.livro, 0, 0, 0, true);
            b.fogo(0, .36, 0, .3, 2, [.2, .1, .34]);
            const [x, y, z] = b.onde(0, .22, 0); b.segredos.push({ x, y, z, r: .27, vai: 'surass/surass/taverna-espadas-e-javalis/bolsa' });
        });
        // As espadas da parede da direita, cruzadas de duas em duas, e as cabeças de javali.
        b.em({ x: l / 2, g: -PI / 2 }, () => { for (const x of [-5, -1.6, 1.8, 5]) b.em({ x, y: 2.5, z: .08 }, () => { for (const s of [-1, 1]) b.em({ r: s * .75, z: s * .02 }, () => b.em({ y: -.6 }, () => L.espada(b, 1.15))); b.em({ y: 0, z: .04 }, () => L.escudo(b, .3, b.um(['#7a2f2a', '#2f4a6a', '#4f6a3a']))); }); });
        b.em({ z: p / 2, g: PI }, () => { for (const x of [-2.4, 2.4]) b.em({ x, y: 2.9, z: .1 }, () => { b.em({ i: PI / 2 }, () => b.rolo(.36, .06, ESC, X.madeira, 0, 0, 0, 14)); b.bola(.26, '#4a3a30', X.pano, 0, 0, .28, [.9, 1, 1.2], 12); b.em({ z: .55, y: -.06, i: PI / 2 }, () => b.torno([[.14, 0], [.09, .2], [0, .21]], 9, '#6b564a', X.pano)); for (const s of [-1, 1]) { b.cano([[s * .09, -.1, .62], [s * .17, 0, .66], [s * .15, .12, .62]], [.026, .02, .005], '#efe6cb', X.liso, 6); b.bola(.02, '#1d1512', X.liso, s * .12, .08, .5, [1, 1, 1], 6); b.em({ x: s * .15, y: .22, z: .2, r: -s * .4 }, () => b.torno([[.06, 0], [0, .17]], 6, '#4a3a30', X.pano)); } }); });
        // Norki, na cadeira de rodas, com os frascos na mesa.
        b.em({ x: -4, z: 2.6, g: .35 }, () => {
            L.mesa(b, 2, .95); b.em({ y: .785 }, () => { for (const [x, z, c] of [[-.7, -.2, '#5ad1a8'], [-.5, .1, '#f0b84a'], [-.3, -.25, '#b06af0'], [.65, -.2, '#6fd0ee']]) if (!b.modelo('Potion_1', { x, z, a: .26, cor: c })) b.torno([[0, 0], [.05, 0], [.075, .07], [.05, .14], [.018, .17], [.018, .26], [0, .26]], 9, c, X.luz, x, 0, z); b.caixa(.5, .035, .36, '#4a2f45', X.livro, .15, 0, .05); b.caixa(.46, .02, .33, '#efe6cb', X.liso, .15, .035, .05); });
            b.em({ x: .1, z: 1, g: PI }, () => { b.caixa(.52, .08, .5, '#6a2f2a', X.pano, 0, .42); b.caixa(.54, .62, .07, '#6a2f2a', X.pano, 0, .5, -.24); for (const s of [-1, 1]) { b.em({ x: s * .34, y: .36, r: PI / 2 }, () => { b.torno([[.32, -.025], [.36, -.025], [.36, .025], [.32, .025], [.32, -.025]], 20, FERRO, X.metal); b.rolo(.04, .05, OURO, X.ouro, 0, -.025, 0, 8); for (let i = 0; i < 6; i++) b.em({ g: i * PI / 3 }, () => b.cano([[0, 0, 0], [0, 0, .33]], .008, FERRO, X.metal, 4)); }); b.bola(.06, FERRO, X.metal, s * .2, .06, .42, [.5, 1, 1], 8); b.cano([[s * .27, .72, -.2], [s * .27, .72, .2]], .022, ESC, X.madeira, 6); } L.gente(b, { pose: 'senta', faz: 'mesa', cabelo: '#b9b4ab', roupa: '#2f5f63', longo: true }); b.barra(.8, .8); });
        });
        for (const [x, z, g] of [[-1.2, 5.2, .1], [4.4, 4.6, -.2], [4.3, -3.7, .15]]) b.em({ x, z, g }, () => { L.mesa(b, 2.2, .85); L.vela(b, 0, .79, 0, .14); for (const s of [-1, 1]) b.em({ z: s * .78 }, () => L.banco(b, 2)); [[-.6, -.78, 0], [.5, .78, PI]].forEach(([a, c, q], k) => { b.em({ x: a, z: c, g: q }, () => L.gente(b, { pose: 'senta', faz: k ? 'caneca' : 'mesa', barba: b.acaso() > .5, longo: b.acaso() > .6 })); L.prato(b, a * .7, .78, c * .3); }); });
        b.em({ x: -2, z: -1.5 }, () => L.lustre(b, 3.1, .95, 9, 11, true)); b.em({ x: 0, z: 4.6 }, () => L.lustre(b, 3.1, .95, 9, 9, true));
        b.olha = [-.4, 1.5, -p / 2]; b.lugares = { dono: [-1.3, 2.1, -p / 2 + 1.55, 0, 2.2] };
        b.ponto('javali', 'O javali', 'Javali assado, serve 7, 10 po. Peixe, serve 4, 4 po. Cerveja artesanal, 3 pp, além da carta longa de bebidas.', 1.7, 2.35, .1, -.6, 3.1);
        b.ponto('norki', 'Norki', '**Norki Teiko**, meio-elfo e alquimista, um dos onze da Guerra Esquecida. Costuma estar aqui. A espada necrótica de Edward lhe tirou as pernas; ele o perdoou antes da execução.', -4.25, 1.75, 3.5, 1.1, -2.7);
        b.ponto('canecas', 'As onze canecas', '✦ Onze canecas numa prateleira que ninguém alcança, quatro delas viradas para baixo. ✦ Timonthe diz que é enfeite. Quase ninguém no continente lembra que houve guerra, muito menos quantos foram a ela.', -1.6, 3.2, -p / 2 + .3, 1.3, 4);
        b.ponto('espadas', 'As espadas', '✦ Cada par foi deixado por alguém que não tinha como pagar a conta. ✦ Nenhum voltou para buscar, e Timonthe continua lustrando.', l / 2 - .2, 3, -1.8, -2.2, .4);
    };

    // ---------- as Torres do Céu, em Lasthope: a sala da lente, à noite
    SALAS.torre = (b, e, op) => {
        const R = 7.6, H = 5.2, n = 32, PEDRA = '#8d8b96', AZUL = '#26345f', q = (t, r, y) => [sin(t) * r, y, cos(t) * r], fenda = i => i >= n / 2 - 2 && i < n / 2 + 2;
        b.sala = { l: R * 2, p: R * 2, h: 11, livre: true, dentro: (x, z) => hypot(x, z) < R - .35 };
        for (let i = 0; i < n; i++) { const t0 = (i - .5) / n * 2 * PI, t1 = (i + .5) / n * 2 * PI; b.face(q(t1, R, 0), q(t0, R, 0), q(t0, R, H), q(t1, R, H), PEDRA, X.bloco, false, [-t1 * R, 0], v => [0, v[1], 0]); }
        b.torno([[R, .012], [.001, .012]], 48, '#54506a', X.marmore); b.torno([[4.6, .02], [4.4, .02]], 48, OURO, X.ouro); b.torno([[6.4, .02], [6.3, .02]], 48, OURO, X.ouro);
        for (let i = 0; i < 12; i++) b.em({ g: i * PI / 6 }, () => { b.face([-.02, .022, 6.3], [.02, .022, 6.3], [.02, .022, 4.6], [-.02, .022, 4.6], OURO, X.ouro); b.rolo(.11, .012, OURO, X.ouro, 0, .018, 5.5, 5 + i % 3); });
        // A cúpula azul, com a fenda por onde a lente olha.
        const cup = (t, a) => q(t, cos(a) * R, H + sin(a) * 5.6);
        b.noTeto(() => {
            for (let j = 0; j < 8; j++) for (let i = 0; i < n; i++) { if (fenda(i) && j > 0 && j < 7) continue; const t0 = i / n * 2 * PI, t1 = (i + 1) / n * 2 * PI, a0 = j / 8 * PI / 2, a1 = (j + 1) / 8 * PI / 2; b.face(cup(t1, a0), cup(t0, a0), cup(t0, a1), cup(t1, a1), AZUL, X.reboco, false, [-t1 * R, a0 * R], () => [0, 3, 0]); }
            for (let i = 0; i < 8; i++) { const t = (i + .5) * PI / 4; b.cano(Array.from({ length: 8 }, (_, j) => cup(t, j / 8 * PI / 2).map((v, k) => k === 1 ? v : v * .985)), .07, OURO, X.ouro, 6); }
            for (const i of [n / 2 - 2, n / 2 + 2]) { const t = i / n * 2 * PI; b.cano(Array.from({ length: 8 }, (_, j) => cup(t, (1 + j * 6 / 7) / 8 * PI / 2).map((v, k) => k === 1 ? v : v * .99)), .1, OURO, X.ouro, 6); }
            b.torno([[R + .02, H - .15], [R - .2, H - .1], [R - .2, H + .1], [R, H + .15]], 48, OURO, X.ouro);
            b.torno(Array.from({ length: 7 }, (_, i) => { const a = PI / 2 * (1 - i / 6); return [cos(a) * 60, sin(a) * 60 - 6]; }), 24, '#131b42', X.luz, 0, 0, 0, true);
            for (let i = 0; i < 120; i++) { const t = PI + b.entre(-.7, .7), a = b.entre(.12, 1.4), r = b.entre(.07, .2); b.bola(r, b.um(['#ffffff', '#cfe0ff', '#ffe9c4']), X.luz, sin(t) * cos(a) * 55, sin(a) * 55 - 4, cos(t) * cos(a) * 55, [1, 1, 1], 5); }
            b.bola(3.4, '#e6e2d2', X.luz, 9, 30, -44, [1, 1, 1], 18);
        });
        // Estrelas pintadas na cúpula, acesas.
        for (let i = 0; i < 46; i++) { const t = b.entre(.5, 5.8) + PI / 1, a = b.entre(.15, 1.25); if (abs(((t % (2 * PI)) + 2 * PI) % (2 * PI) - PI) < .5) continue; const c = cup(t, a); b.fogo(c[0] * .96, c[1] - .12, c[2] * .96, b.entre(.1, .26), 2, [.8, .85, 1]); }
        // A luneta grande, no estrado do meio.
        for (let i = 0; i < 2; i++) { const r = 2.5 - i * .45; b.rolo(r, .18, i ? '#77738a' : '#656178', X.marmore, 0, i * .18, 0, 36); b.sobe(r * 1.75, r * 1.75, (i + 1) * .18); }
        b.em({ y: .36, z: -.2 }, () => {
            b.torno([[.75, 0], [.7, .12], [.3, .3], [.22, 1.3], [.4, 1.5]], 18, FERRO, X.metal); for (const x of [-1, 1]) b.cano([[x * .1, 1.35, 0], [x * .52, 1.6, 0], [x * .52, 2.35, 0]], .09, OURO, X.ouro, 8);
            b.em({ y: 2.3, i: -.82 }, () => { b.torno([[.13, -1.75], [.2, -1.7], [.2, -1.3], [.3, -1.25], [.32, .4], [.38, .45], [.42, 2.5], [.5, 2.55], [.5, 2.85], [.43, 2.85]], 22, OURO, X.ouro); b.rolo(.44, .03, '#bcdcff', X.luz, 0, 2.78, 0, 22); for (const y of [-.8, .1, 1.5, 2.2]) b.torno([[.4, y - .05], [.47, y], [.4, y + .05]], 22, '#6a4a22', X.metal); b.cano([[-.52, 0, 0], [.52, 0, 0]], .1, FERRO, X.metal, 8); });
            b.barra(1.5, 1.5); b.barra(.9, 2.6, 0, 1.2);
        });
        b.em({ z: 1.75, x: .55, y: .36, g: PI + .25 }, () => L.gente(b, { veste: true, roupa: '#2f3f7a', longo: true, cabelo: '#d9d4c8', barba: true, faz: 'conjura' }));
        // O modelo do céu, pendurado.
        b.em({ x: 4.2, z: 1.9, y: 2.5 }, () => { b.noTeto(() => b.cano([[0, .35, 0], [0, 6, 0]], .02, OURO, X.ouro, 5)); b.bola(.26, '#ffcf6a', X.luz, 0, 0, 0); b.fogo(0, 0, 0, .9, 2, [1, .7, .3]); [[.55, .05, '#b9b4ab', .2], [.85, .08, '#7fae6a', -.25], [1.2, .11, '#5a86d0', .12], [1.6, .15, '#c9835a', -.1]].forEach(([r, s, c, i], k) => b.em({ i, r: i * .7 }, () => { b.torno([[r - .012, 0], [r, .012], [r + .012, 0], [r, -.012], [r - .012, 0]], 40, OURO, X.ouro); const g = k * 2.3 + .4; b.bola(s, c, X.marmore, sin(g) * r, 0, cos(g) * r, [1, 1, 1], 12); })); b.luz(0, -.1, 0, '#ffc978', 8, { alcance: 9, treme: .2 }); });
        // Mesas de cálculo, mapas e livros junto à parede.
        const junto = (t, d, f) => b.em({ x: sin(t) * (R - d), z: cos(t) * (R - d), g: t + PI }, f);
        for (const t of [-2.1, -1.45, 2.1, 1.0]) junto(t, .3, () => L.estante(b, 2, 2.7, t < 0 ? 'livros' : ['rolosDePapel', 'livros']));
        junto(-.8, 1.1, () => { L.mesa(b, 2.4, 1.1, '#4f3a2a'); b.em({ y: .785 }, () => { b.caixa(1.3, .012, .8, '#e9dcb6', X.liso, -.2); for (let i = 0; i < 14; i++) b.rolo(.016, .016, i % 4 ? '#26345f' : '#a03a30', X.liso, -.75 + b.acaso() * 1.1, .01, -.3 + b.acaso() * .6, 6); b.torno([[.13, 0], [.14, .02], [.04, .04], [.03, .2]], 12, OURO, X.ouro, .85, 0, .1); b.bola(.15, '#3f5f8a', X.livro, .85, .34, .1); L.vela(b, .7, 0, -.35, .16); }); b.em({ z: .85, g: PI }, () => L.cadeira(b)); b.em({ z: -.95, x: -.2 }, () => L.gente(b, { faz: 'mesa', roupa: '#4b3f7e', longo: true })); });
        junto(1.6, .25, () => { for (let i = 0; i < 5; i++) { const a = [1, 1.5, 1.9, 2.4, 3][i], x = -1.1 + i * .55; b.caixa(.34, a * .55, .3, '#a39f94', X.bloco, x, .9, .2); b.em({ x, y: .9 + a * .55, z: .2 }, () => b.torno([[.23, 0], [.02, .3]], 10, AZUL, X.marmore)); } b.caixa(3, .9, .5, ESC, X.tabua, 0, 0, .25); b.barra(3, .6, 0, .25); });
        junto(0, .06, () => { b.caixa(1.5, 2.5, .1, '#4a3020', X.tabua); b.caixa(1.8, .2, .2, '#a39f94', X.marmore, 0, 2.5); for (const x of [-.85, .85]) b.caixa(.2, 2.5, .2, '#a39f94', X.marmore, x); });
        for (const t of [-.42, .42, 2.6, -2.62]) junto(t, .02, () => L.lampiao(b, 2.4, true, abs(t) < 1 ? 7 : 5));
        b.luz(0, 7.6, -2.4, '#a9bfff', 26, { alcance: 20, treme: 0, sombra: true });
        b.entrada = [0, R - 1.2]; b.olha = [0, 3, -2]; b.clima = { ceu: '#8f9fd8', chao: '#4a3f52', amb: .5 };
        b.lugares = { dono: [.55, 2.35, 1.75, 1.3, 2], oferta: [sin(-.8) * (R - 1.1), 1.5, cos(-.8) * (R - 1.1), 1.4, -.4] };
        b.ponto('lente', 'A lente', 'A mais nova das cinco torres tem uma lente polida em **Salar** e montada em **Aurora**. ✦ A cúpula gira inteira para acompanhar a noite, empurrada por dois alunos.', 0, 4.3, -1.8, -1.9, 3.8);
        b.ponto('cinco', 'As cinco torres', '✦ São cinco, de alturas diferentes, e a mais baixa é a mais antiga: as outras foram sendo construídas mais altas conforme a cidade crescia e a luz das ruas começou a atrapalhar.', sin(1.6) * (R - .5), 2, cos(1.6) * (R - .5), -2.4, 0);
        b.ponto('modelo', 'O céu em miniatura', '✦ Quatro anéis de latão em volta de uma chama que não gasta. ✦ O último anel anda sozinho uma vez por ano, e ninguém do Colégio admite empurrar.', 4.2, 3, 1.9, -1.9, 1);
    };

    // ---------- a Boca dos Portais, no fundo de Edimos
    SALAS.portais = (b, e, op) => {
        const R = 14, ROCHA = '#6f625c', PEDRA = '#a59a88', n = 7;
        b.sala = { l: R * 2, p: R * 2, h: 14, livre: true, dentro: (x, z) => hypot(x, z) < R - 1.4 };
        gruta(b, R, 15, ROCHA, 2.6);
        b.torno([[4.4, .03], [.001, .03]], 40, '#8a7f70', X.laje); b.torno([[4.7, 0], [4.7, .05], [4.4, .05]], 40, PEDRA, X.marmore);
        // Os arcos dos Primeiros: pedra sobre pedra, sem argamassa. Uns respondem, outros não.
        const COR = [[.35, .6, 1], null, [1, .5, .2], [.4, 1, .6], null, [.8, .4, 1], null];
        for (let i = 0; i < n; i++) {
            const t = PI + (i - (n - 1) / 2) * .74, x = sin(t) * 9.2, z = cos(t) * 9.2, c = COR[i], k = i === 3 ? 1.25 : 1;
            b.em({ x, z, g: t + PI, s: k }, () => {
                b.caixa(4, .22, 2, '#8a7f70', X.laje); b.sobe(4 * k, 2 * k, .22);
                for (const s of [-1, 1]) for (let j = 0; j < 4; j++) b.em({ x: s * 1.45, y: .22 + j * .62, g: b.entre(-.09, .09) }, () => b.caixa(.72 + b.entre(-.06, .06), .61, .8, tom(PEDRA, b.entre(.84, 1.08)), X.rocha));
                for (let j = 0; j < 7; j++) { const a = (j + .5) / 7 * PI; b.em({ x: cos(a) * 1.45, y: 2.7 + sin(a) * 1.45, r: a - PI / 2 }, () => { if (!(i === 4 && j === 5)) b.caixa(.66, .7, .8, tom(PEDRA, b.entre(.84, 1.08)), X.rocha, 0, -.35); b.caixa(.16, .16, .05, c ? c.map(v => v * 255) : '#3a342e', c ? X.luz : X.rocha, 0, -.08, .41); }); }
                for (const s of [-1, 1]) b.barra(.8, .9, s * 1.45);
                if (c) { const arco = Array.from({ length: 15 }, (_, j) => { const a = j / 14 * PI; return [cos(a) * 1.12, 2.7 + sin(a) * 1.12, 0]; }); b.leque([[-1.12, .22, 0], [1.12, .22, 0], ...arco], c.map(v => v * 75), X.luz); for (const [u, v, w] of [[0, 1.8, 3], [-.4, 2.8, 1.7], [.45, 1, 1.8], [.3, 2.6, 1.6], [-.4, .9, 1.6]]) b.fogo(u, v, .55, w, 2, c.map(q => q * .2)); if (i !== 5) b.luz(0, 2, 1.6, c.map(v => Math.round(v * 255)).reduce((s, v) => s + v.toString(16).padStart(2, '0'), '#'), 13, { alcance: 10, treme: .5 }); }
                else { b.face([-1.12, .23, -.38], [1.12, .23, -.38], [1.12, 3.8, -.38], [-1.12, 3.8, -.38], '#1a1614', X.rocha); if (i === 4) b.em({ x: .6, z: 1, y: .22, g: .7, r: .3 }, () => b.caixa(.66, .7, .8, PEDRA, X.rocha)); }
                b.barra(2.4, .5);
            });
        }
        // O fio de luz que chega do alto, e a escada por onde se desce.
        b.feixe([[-1.6, 15, -1.6], [1.6, 15, -1.6], [1.6, 15, 1.6], [-1.6, 15, 1.6]], [[-2.4, .05, -2.4], [2.4, .05, -2.4], [2.4, .05, 2.4], [-2.4, .05, 2.4]], [.75, .82, .9], .16); b.noTeto(() => b.torno([[.01, 16], [2.7, 15.6]], 20, '#a9bccf', X.luz));
        b.em({ x: 4.5, z: 11 }, () => { for (let i = 0; i < 18; i++) b.caixa(1.7, .09, .42, MAD, X.tabua, i * .34, .25 + i * .34, 0); for (const z of [-.24, .24]) { b.cano([[-.2, 0, z], [6, 6.3, z]], .07, ESC, X.madeira); b.cano([[-.2, 1, z * 1.9], [6, 7.3, z * 1.9]], .025, '#b9a884', X.liso, 5); } b.barra(5, 1.4, 1.8); });
        for (const [x, z] of [[-3.2, 11], [2, 11.7]]) b.em({ x, z }, () => { b.cano([[0, 0, 0], [0, 2.2, 0]], .05, ESC, X.madeira); b.em({ g: PI }, () => L.lampiao(b, 2, true)); b.barra(.2, .2); });
        // Sela Otum, que conta quem desce e quem sobe.
        b.em({ x: -3.4, z: 5.8, g: .7 }, () => { L.mesa(b, 1.8, .8); b.em({ y: .785 }, () => { b.caixa(.5, .05, .36, '#4a2f45', X.livro); b.caixa(.46, .02, .33, '#efe6cb', X.liso, 0, .05); for (let i = 0; i < 9; i++) b.rolo(.03, .012, i % 3 ? OURO : '#b9bcc4', X.ouro, .5 + (i % 3) * .08, 0, -.15 + floor(i / 3) * .09, 8); L.vela(b, -.6, 0, -.1, .18); }); b.em({ z: -.8 }, () => L.gente(b, { roupa: '#6b4a3a', longo: true, pele: '#7c4e33', cabelo: '#1a1716', faz: 'mesa' })); b.luz(-.4, 1.6, .3, '#ffb866', 6, { alcance: 7 }); });
        b.em({ x: -5.6, z: 7 }, () => { L.barril(b); b.em({ x: .9, z: .3 }, () => L.caixote(b, .7)); b.em({ x: .9, z: .3, y: .7 }, () => b.torno([[.12, 0], [.26, .03], [.26, .12], [.12, .15], [.12, 0]], 16, '#b9a884', X.palha)); });
        b.em({ x: 1.6, z: 1.2, g: PI - .3 }, () => L.gente(b, { roupa: '#4a5566', faz: 'solta', capuz: '#39424f' }));
        pedras(b, 34, 10.6, 12.8, ROCHA);
        for (let i = 0; i < 9; i++) { const t = b.entre(0, 6.28), r = b.entre(5, 11); b.noTeto(() => b.em({ x: sin(t) * r, z: cos(t) * r, y: 13.5 - r * .42 }, () => b.torno([[0, -b.entre(1.2, 2.8)], [b.entre(.25, .5), 0]], 8, ROCHA, X.rocha))); }
        b.luz(0, 9, 1.5, '#c9d6e6', 46, { alcance: 24, treme: 0, sombra: true });
        b.entrada = [0, R - 3]; b.olha = [0, 2.2, -8]; b.clima = { ceu: '#8f9cae', chao: '#4a3a38', amb: .42, neblina: ['#14110f', 14, 48] };
        b.lugares = { dono: [-3.9, 2, 5.2, 1.6, 1.9], reputacao: [5, 2.6, 11, -2, -1.6], gancho: [sin(PI + .74) * 9, 2, cos(PI + .74) * 9, .9, 3.4] };
        b.ponto('responde', 'Os que respondem', 'Os portais já estavam aqui quando a cratera ainda era **Garganta do Diabo**, e ninguém sabia para onde davam. ✦ Depois do fim do Multiverso, alguns pararam de responder e outros começaram. ✦ Cada um leva a um plano comum.', 0, 2.8, -9.2, 0, 4.2);
        b.ponto('calado', 'Um que parou', '✦ Este respondia antes da Realidade Única. ✦ Sela ainda varre o degrau dele toda manhã, por via das dúvidas.', sin(PI - 1.48) * 9, 2.4, cos(PI - 1.48) * 9, -3, 1.4);
        b.ponto('pedra', 'A pedra dos Primeiros', '✦ Os arcos são obra dos **Primeiros**, a gente de Giliath e Amuriah, de antes dos Viajantes. ✦ É pedra sobre pedra, sem argamassa, a mesma de Osso Branco e do Fundo da Baía.', sin(PI - .74) * 9.2 + 1.6, 1.6, cos(PI - .74) * 9.2 + 1, -1.6, 2.6);
    };

    // ---------- o Grande Templo de Wisz, em Lasthope
    SALAS.wisz = (b, e, op) => {
        const l = 21, p = 38, h = 13, M = '#dcdad4', AZ = '#22386b', vidro = '#7fa6e6', ALT = .17;
        const js = [-.37, -.19, 0, .19].map(k => janela(k * p, 1.4, 5.4, 5.6, { arco: true, cor: vidro })), dir = js.map(j => ({ ...j, u: -j.u }));
        L.casca(b, { l, p, h, parede: [M, X.marmore], piso: ['#c3c0ba', X.marmore], teto: ['#33477a', X.reboco], vaos: { esq: js, dir, fundo: [], frente: [porta(0, 2.6, 4.4, { arco: true, cor: '#33291f' })] } });
        for (const j of js) sol(b, -1, -j.u, 1.4, 5.6, 5.4, l, [.66, .8, 1], .12);
        for (const x of [-1, 1]) for (const z of [-11, -5.5, 0, 5.5, 11]) b.em({ x: x * 7.1, z }, () => { L.coluna(b, h - .02, .55, '#e6e3dc'); b.torno([[.66, .8], [.7, .88], [.66, .96]], 18, OURO, X.ouro); });
        b.noTeto(() => { for (const z of [-16.5, -11, -5.5, 0, 5.5, 11, 16.5]) b.caixa(l, .6, .6, '#cfccc4', X.marmore, 0, h - .6, z); for (const x of [-7.1, 7.1]) b.caixa(.6, .5, p, '#cfccc4', X.marmore, x, h - .5); for (let i = 0; i < 90; i++) b.rolo(.05, .02, '#f0d48a', X.luz, b.entre(-6.6, 6.6), h - .03, b.entre(-p / 2, p / 2), 5); });
        // Estantes de duas alturas nas paredes: as bibliotecas são dela.
        for (const x of [-1, 1]) for (const z of [-13.7, -8.2, -2.7, 2.8, 8.3]) b.em({ x: x * l / 2, z, g: -x * PI / 2 }, () => { L.estante(b, 4.4, 4.7, z % 2 > 0 ? ['livros', 'rolosDePapel', 'livros'] : 'livros', { andares: 8 }); if (z > -4 && z < 4) b.em({ x: 1.2, z: .9, i: -.17 }, () => { for (const u of [-.24, .24]) b.caixa(.06, 4.4, .06, ESC, X.madeira, u); for (let k = 1; k < 12; k++) b.caixa(.46, .04, .05, MAD, X.madeira, 0, k * .36); }); });
        // O tabuleiro no chão, com as peças do tamanho de gente.
        const CASA = 1.15, tz = 2.4;
        b.em({ z: tz }, () => {
            b.caixa(CASA * 8 + .5, .03, CASA * 8 + .5, OURO, X.ouro); for (let i = 0; i < 64; i++) { const x = (i % 8 - 3.5) * CASA, z = (floor(i / 8) - 3.5) * CASA; b.caixa(CASA, .02, CASA, (i % 8 + floor(i / 8)) % 2 ? '#eceae4' : AZ, X.marmore, x, .025, z); }
            const peao = [[.3, 0], [.3, .1], [.2, .2], [.12, .65], [.2, .72], [.1, .78]], peca = (cx, cz, tipo, claro) => b.em({ x: (cx - 3.5) * CASA, z: (cz - 3.5) * CASA, y: .045 }, () => {
                const c = claro ? '#efece4' : '#2a3a66';
                if (tipo === 'p') { b.torno(peao, 16, c, X.marmore, 0, 0, 0, true); b.bola(.19, c, X.marmore, 0, .92, 0); }
                else { b.torno([[.38, 0], [.38, .14], [.26, .28], [.17, .9], [.28, 1.08], [.15, 1.14]], 18, c, X.marmore, 0, 0, 0, true); if (tipo === 't') { b.rolo(.3, .42, c, X.marmore, 0, 1.1, 0, 16); for (let i = 0; i < 6; i++) b.em({ g: i * PI / 3 }, () => b.caixa(.15, .14, .1, c, X.marmore, 0, 1.52, .24)); } if (tipo === 'r') { b.torno([[.16, 1.12], [.3, 1.62], [.26, 1.7], [0, 1.74]], 16, c, X.marmore); b.bola(.09, OURO, X.ouro, 0, 1.84, 0); b.torno([[.31, 1.58], [.34, 1.63], [.31, 1.68]], 16, OURO, X.ouro); } if (tipo === 'c') { b.bola(.24, c, X.marmore, 0, 1.4, 0, [.9, 1.15, .9]); for (const s of [-1, 1]) { b.em({ x: s * .13, y: 1.58, r: -s * .3 }, () => b.torno([[.07, 0], [0, .18]], 6, c, X.marmore)); b.bola(.06, OURO, X.ouro, s * .09, 1.46, .18, [1, 1, .6], 8); } } }
                b.barra(.72, .72);
            });
            for (const [x, z, t, c] of [[0, 7, 't', 1], [4, 7, 'r', 1], [6, 6, 'c', 1], [1, 5, 'p', 1], [2, 6, 'p', 1], [5, 5, 'p', 1], [7, 5, 'p', 1], [4, 4, 'p', 1], [7, 0, 't', 0], [2, 0, 'r', 0], [5, 2, 'c', 0], [0, 2, 'p', 0], [1, 1, 'p', 0], [3, 2, 'p', 0], [6, 1, 'p', 0], [2, 3, 'p', 0]]) peca(x, z, t, c);
        });
        // A coruja, no fim, em cima da escadaria.
        const zd = -p / 2 + 5;
        b.em({ z: zd }, () => {
            for (let i = 0; i < 4; i++) { const w = 12 - i * .9, q = 8.4 - i * 1.1; b.caixa(w, ALT, q, i % 2 ? '#d5d2ca' : '#e3e0d8', X.marmore, 0, i * ALT, -.6); b.sobe(w, q, (i + 1) * ALT, 0, -.6); }
            b.em({ y: 4 * ALT, z: -2.1 }, () => {
                b.caixa(3.8, 1.2, 2.5, '#cfccc4', X.marmore); b.caixa(4, .12, 2.7, OURO, X.ouro, 0, 1.18); b.marca(op.simbolo, 0, .62, 1.27, .85, '#c69a4a', .3); b.barra(4, 2.7);
                b.em({ y: 1.3 }, () => {
                    const c = '#c9c4ba', cl = '#e6e1d6';
                    b.torno([[.7, 0], [1.25, .7], [1.42, 1.8], [1.3, 3], [1.05, 3.8]], 26, c, X.marmore, 0, 0, 0, true); b.bola(1.2, c, X.marmore, 0, 4.4, .05, [1.05, .92, .95], 24); b.bola(1, cl, X.marmore, 0, 1.9, .62, [.95, 1.7, .82], 20);
                    for (let j = 0; j < 6; j++) for (let i = 0; i < 6 - j % 2; i++) b.em({ x: (i - (5 - j % 2) / 2) * .3, y: .9 + j * .42, z: 1.36 - abs(i - (5 - j % 2) / 2) * .13 - abs(j - 2.4) * .05, i: .15 }, () => b.torno([[0, -.14], [.1, 0], [.1, .06]], 7, OURO, X.ouro));
                    for (const s of [-1, 1]) {
                        b.em({ x: s * 1.24, y: 3.4, z: -.1, r: s * .1 }, () => { for (let k = 0; k < 6; k++) b.em({ y: -k * .36, x: s * (.1 - k * .02), z: -.1 * k }, () => b.bola(.62, tom(c, .84 + k * .03), X.marmore, 0, -.4, 0, [.36, 1.25, 1.2 - k * .06], 12)); });
                        b.em({ x: s * .47, y: 4.5, z: .98 }, () => { b.em({ i: PI / 2 }, () => { b.torno([[.5, -.16], [.52, 0], [.36, .08], [.3, .05]], 24, OURO, X.ouro); b.rolo(.32, .05, '#e0a94a', X.luz, 0, 0, 0, 22); b.rolo(.13, .07, '#141a2c', X.liso, 0, 0, 0, 16); }); b.fogo(0, 0, .2, .8, 2, [.3, .2, .07]); });
                        b.em({ x: s * .72, y: 5.2, z: .1, r: -s * .5 }, () => b.torno([[.34, 0], [.2, .4], [0, .85]], 10, c, X.marmore));
                        b.em({ x: s * .5, y: .02, z: 1 }, () => { for (const u of [-.2, 0, .2]) b.bola(.17, OURO, X.ouro, u, .08, 0, [.6, .6, 1.4], 8); });
                    }
                    b.em({ y: 4.12, z: 1.12, i: 2.5 }, () => b.torno([[.17, 0], [.1, .3], [0, .5]], 8, OURO, X.ouro));
                });
            });
            // A mesa da consulta, com o mapa aberto.
            b.em({ y: 4 * ALT, z: 1.1, x: 2.9, g: -.35 }, () => { L.mesa(b, 2, 1.05, '#4f3626', AZ); b.em({ y: .8 }, () => { b.caixa(1.3, .012, .8, '#e6d8ae', X.liso); for (let i = 0; i < 9; i++) b.rolo(.03, .08, i % 2 ? '#a03a30' : AZ, X.marmore, -.5 + b.acaso(), .01, -.3 + b.acaso() * .6, 7); L.vela(b, .8, 0, -.3, .2); }); b.em({ z: -.95 }, () => L.gente(b, { veste: true, roupa: AZ, longo: true, cabelo: '#2a1d17', faz: 'mesa' })); });
            for (const x of [-1, 1]) b.em({ x: x * 4.3, z: .8, y: ALT * 2 }, () => { b.torno([[.4, 0], [.34, .1], [.1, .3], [.08, 1.5], [.45, 1.85], [.4, 1.87], [0, 1.7]], 16, OURO, X.ouro); b.fogo(0, 2.25, 0, .9); b.barra(.7, .7); });
        });
        for (const x of [-1, 1]) { b.em({ x: x * 5.6, z: -p / 2 }, () => L.estandarte(b, op.simbolo, AZ, 2.1, 6.6, 3.6)); for (const z of [-8.2, 8.3]) b.em({ x: x * 6.5, z, g: -x * PI / 2 }, () => L.lampiao(b, 2.9, true)); }
        b.caixa(2.2, .015, 9, OURO, X.pano, 0, 0, 13.6); b.caixa(2, .02, 9, AZ, X.pano, 0, .002, 13.6); b.caixa(2.2, .015, 6.2, OURO, X.pano, 0, 0, -5.6); b.caixa(2, .02, 6.2, AZ, X.pano, 0, .002, -5.6);
        for (const [x, z, g, o] of [[-5.6, 1.2, 1.4, { faz: 'mesa', roupa: '#6b2f3a', barba: true }], [-5.4, 3.4, 1.9, { veste: true, roupa: '#33291f', faz: 'solta' }], [5.7, 6.3, -2.2, { faz: 'livro', longo: true }], [2.4, 14.4, PI, { veste: true, faz: 'reza', longo: true }]]) b.em({ x, z, g }, () => L.gente(b, o));
        for (const [x, z] of [[-5, 13.6], [5, 13.6], [-5, 11.6], [5, 11.6]]) b.em({ x, z }, () => L.banco(b, 2.6, '#5a4030'));
        b.luz(0, 10.6, 2, '#fff0d6', 62, { alcance: 40, treme: 0, sombra: true }); b.luz(0, 5.4, zd + 3, '#ffd79a', 13, { alcance: 18, treme: .3 }); for (const x of [-1, 1]) b.luz(x * 5.4, 4, 9, '#ffc888', 9, { alcance: 13 });
        b.entrada = [0, p / 2 - 1.7]; b.olha = [0, 3.4, -p / 2]; b.clima = { ceu: '#c3d0ee', chao: '#8a8274', amb: .6 };
        b.lugares = { dono: [3.2, 4 * ALT + 2, zd + .3, -1.4, 2.6] };
        b.ponto('coruja', 'A coruja', 'O livro aberto, o mapa, o tabuleiro, a coruja e a lâmpada são os símbolos de **Wisz**. ✦ Os olhos desta ficam acesos a noite toda, e juiz nenhum gosta de sentar de frente para eles.', 0, 5.2, zd - .8, 0, 5.4);
        b.ponto('tabuleiro', 'Três jogadas à frente', 'Um general derrotado três vezes sonhou com uma mulher de olhos claros que apagava um movimento no mapa e desenhava outro. Acordou sabendo que devia pensar na jogada depois da próxima, e venceu. ✦ A partida do tabuleiro é a dele, parada antes da última jogada. Pode andar entre as peças.', 0, 1.9, tz, 0, 5.6);
        b.ponto('livros', 'As estantes', 'As bibliotecas mais antigas de Lasthope teriam sido fundadas por sábios que receberam em sonho a lista dos livros que deviam ser copiados.', l / 2 - .5, 2.6, 2.8, -2.6, 0);
        b.ponto('juizes', 'Quem espera a vez', 'Conselheiros, generais e juízes de todo o continente vêm consultá-la antes de decidir. ✦ Esperam em pé, e fingem que não ouviram a pergunta do outro.', -5.5, 2.2, 2.3, 1.9, 1.8);
    };

    // ---------- a Casa do Parlamento, em Surass: vinte e um assentos
    SALAS.parlamento = (b, e, op) => {
        const l = 21, p = 19, h = 9, M = '#cfc6b2', VERDE = '#2f5a4a', cz = 3.2;
        const js = [-5.4, 0, 5.4].map(u => janela(u, 1.5, 3.4, 3, { arco: true, cor: '#dfe6df' }));
        comum(b, { parede: [M, X.reboco], piso: ['#9a8a70', X.marmore], teto: ['#6a4a2e', X.tabua], vigas: '#4a2f1c' }, l, p, h, { esq: js, dir: js }, { frente: [], casca: { rodape: '#5a3f28', vaos: { esq: js, dir: js, fundo: [], frente: [porta(0, 2.2, 3.4, { arco: true })] } }, clima: { amb: .62 } });
        for (const j of js) sol(b, -1, -j.u, 1.5, 3, 3.4, l, [1, .92, .74], .14);
        // As duas fileiras em meia-lua: nove na frente, doze atrás, viradas para a balança.
        const fila = (n, r, y, ab) => { for (let i = 0; i < n; i++) { const t = PI + (i - (n - 1) / 2) * ab / (n - 1); b.em({ x: sin(t) * r, z: cz + cos(t) * r, y, g: t + PI }, () => { b.caixa(.95, .5, .7, '#5a3a22', X.tabua); b.caixa(.95, 1.35, .12, '#5a3a22', X.tabua, 0, 0, -.36); b.caixa(.8, .1, .56, VERDE, X.pano, 0, .48, .02); b.caixa(.8, .75, .06, VERDE, X.pano, 0, .55, -.28); b.bola(.06, OURO, X.ouro, 0, 1.4, -.36); b.em({ z: .9 }, () => { b.caixa(1.2, .78, .08, '#6a4428', X.tabua); b.caixa(1.25, .06, .42, '#7a5230', X.madeira, 0, .78, -.1); if (b.acaso() > .4) b.caixa(.26, .02, .2, '#efe6cb', X.liso, b.entre(-.3, .3), .84, -.1); }); b.barra(1.2, 1.6, 0, .25); if (b.acaso() > .3) b.em({ y: .1 }, () => L.gente(b, { pose: 'senta', faz: b.um(['mesa', 'mesa', 'livro']), barba: b.acaso() > .5, longo: b.acaso() > .5, roupa: b.um(['#3f3a4a', '#4a3a30', '#2f4a45', '#5a2f35', '#39455a']) })); }); } };
        for (let i = 0; i < 40; i++) { const g = PI + (i - 19.5) * .068; b.em({ x: sin(g) * 8.9, z: cz + cos(g) * 8.9, g }, () => { b.caixa(.7, .45, 2.8, '#7a5f42', X.tabua); }); }
        for (let i = 0; i < 14; i++) { const g = PI + (i - 6.5) * .2; b.em({ x: sin(g) * 8.9, z: cz + cos(g) * 8.9, g }, () => b.sobe(1.9, 2.8, .44)); }
        fila(9, 5.7, 0, 2.15); fila(12, 8.7, .45, 2.45);
        // A balança de Lecas no meio, sobre o brasão do chão.
        b.em({ z: cz - .6 }, () => {
            b.torno([[2.7, .015], [.001, .015]], 40, VERDE, X.marmore); b.torno([[2.85, .02], [2.7, .02]], 40, OURO, X.ouro);
            b.torno([[.8, 0], [.8, .22], [.6, .3], [.6, .75], [.72, .85], [0, .85]], 20, '#d9d2c2', X.marmore); b.barra(1.5, 1.5);
            b.em({ y: .85 }, () => { b.torno([[.3, 0], [.08, .15], [.06, 1.3], [.12, 1.4], [.05, 1.5], [.05, 1.85], [.1, 1.95], [0, 2.1]], 14, OURO, X.ouro); b.cano([[-1.15, 1.62, 0], [-.5, 1.75, 0], [0, 1.72, 0], [.5, 1.75, 0], [1.15, 1.62, 0]], .045, OURO, X.ouro, 8); for (const x of [-1.15, 1.15]) { for (let k = 0; k < 3; k++) b.cano([[x, 1.62, 0], [x + sin(k * 2.1) * .32, .72, cos(k * 2.1) * .32]], .008, OURO, X.ouro, 4); b.torno([[0, .62], [.24, .65], [.37, .74], [.35, .75], [0, .66]], 18, OURO, X.ouro, x); } });
        });
        // A mesa de quem preside, de costas para a porta, e a cadeira pequena que ninguém explica.
        b.em({ x: 5.6, z: 5.6, g: -2.3 }, () => { b.caixa(2.6, .95, .8, '#5a3a22', X.tabua); b.caixa(2.8, .07, 1, '#7a5230', X.madeira, 0, .95); b.barra(2.7, .9); b.em({ y: 1.02 }, () => { b.caixa(.5, .07, .36, '#6b2b25', X.livro, -.4); b.torno([[.1, 0], [.03, .05], [.03, .18], [.09, .22], [.07, .34], [0, .35]], 10, OURO, X.ouro, .7); L.vela(b, 1, 0, .1, .18); }); b.em({ z: -.9 }, () => L.gente(b, { veste: true, roupa: '#2f3a36', cabelo: '#e4dfd6', barba: true, faz: 'mesa' })); });
        b.em({ x: -7.7, z: 7.2, g: 2.2 }, () => { b.em({ s: .58 }, () => L.cadeira(b, '#8a6238', 1.6, '#6a3f8a')); b.caixa(1.1, .06, 1.1, '#b9ab92', X.marmore, 0, -.05); b.barra(.6, .6); });
        for (const x of [-1, 1]) { b.em({ x: x * 5.6, z: -p / 2 }, () => L.estandarte(b, op.simbolo, VERDE, 1.8, 4.6, 3.2)); b.em({ x: x * 8.4, z: -p / 2 + .02 }, () => L.estante(b, 2.6, 3.2, ['livros', 'rolosDePapel'])); for (const z of [-3, 8]) b.em({ x: x * l / 2, z, g: -x * PI / 2 }, () => L.lampiao(b, 2.5, true)); }
        b.marca(op.simbolo, 0, 5.9, -p / 2 + .04, 2.6, '#c69a4a', .4);
        b.em({ z: cz - 1 }, () => L.lustre(b, 5.4, 1.7, 16, 30, true, true)); b.em({ z: -5.5 }, () => L.lustre(b, 5.4, 1.2, 12, 14, true)); b.luz(0, 3, 7.4, '#ffd9a0', 8, { alcance: 11 });
        b.entrada = [0, p / 2 - 1.3]; b.olha = [0, 2, -4];
        b.lugares = { dono: [5.9, 2.3, 6.1, -1.9, -2.6], reputacao: [sin(PI - .85) * 5.7, 1.9, cz + cos(PI - .85) * 5.7, -1.8, 2], gancho: [-7.7, 1.2, 7.2, 1.9, -.6] };
        b.ponto('balanca', 'A balança de Lecas', '✦ Invoca o nome de **Lecas** na abertura de cada sessão: governar no lugar de alguém sem tomar o lugar de ninguém é literalmente o domínio dela.', 0, 3, cz - .6, 0, 3.4);
        b.ponto('assentos', 'Vinte e um assentos', 'O Parlamento foi criado em 1652 para administrar Surass enquanto **Khaleesi** não tinha idade, e nunca mais desfeito. Foi ele que criou **Arthur II**, e é dele que **Ezequiel** herdou um reino que funciona sozinho. ✦ Nove na frente e doze atrás: nenhum lugar é hereditário.', 0, 2.2, cz - 6.2, 0, 3.6);
    };

    // ---------- a Arena Maior, em Persoutéz
    SALAS.arena = (b, e, op) => {
        const R = 15, F = 7, PEDRA = '#c9b48e', n = 40, q = (t, r, y) => [sin(t) * r, y, cos(t) * r], porta0 = i => i === 0;
        b.sala = { l: (R + F) * 2, p: (R + F) * 2, h: 8, livre: true, dentro: (x, z) => hypot(x, z) < R - .3 || abs(x) < 1.1 && z > 0 && z < R + 4 };
        b.leque(Array.from({ length: n }, (_, i) => q(i / n * 2 * PI, R + .1, 0)), '#d8b67e', X.terra); b.face([-1.4, .005, R + 5], [1.4, .005, R + 5], [1.4, .005, R - .4], [-1.4, .005, R - .4], '#b99a68', X.terra);
        b.torno([[5.2, .012], [5.05, .012]], 48, '#efe6d2', X.reboco);
        // O muro da areia e os degraus da arquibancada, com a torcida.
        for (let i = 0; i < n; i++) {
            const [t0, t1] = [(i - .5) / n * 2 * PI, (i + .5) / n * 2 * PI], tm = i / n * 2 * PI, y0 = porta0(i) ? 2.35 : 0;
            b.face(q(t1, R, y0), q(t0, R, y0), q(t0, R, 2.5), q(t1, R, 2.5), PEDRA, X.bloco, false, [-t1 * R, y0], v => [0, v[1], 0]);
            for (let k = 0; k < 5; k++) { const r0 = R + k * 1.35, r1 = r0 + 1.35, y = 2.5 + k * .62; b.face(q(t0, r0, y), q(t1, r0, y), q(t1, r1, y), q(t0, r1, y), k % 2 ? '#c4ae88' : '#d2be98', X.laje); b.face(q(t1, r1, y), q(t0, r1, y), q(t0, r1, y + .62), q(t1, r1, y + .62), tom(PEDRA, .86), X.bloco, false, [-t1 * r1, y]); for (let j = 0; j < 2; j++) if (b.acaso() > .34) { const t = tm + (j - .5) * PI / n, r = r0 + .85; b.em({ x: sin(t) * r, z: cos(t) * r, y, g: t + PI }, () => plateia(b, b.acaso() > .35)); } }
            b.face(q(t1, R + 6.75, 5.6), q(t0, R + 6.75, 5.6), q(t0, R + 6.75, 7.4), q(t1, R + 6.75, 7.4), PEDRA, X.bloco, false, [-t1 * 21, 0]);
            if (i % 5 === 2) b.em({ x: sin(tm) * (R + 6.6), z: cos(tm) * (R + 6.6), y: 5.6, g: tm + PI }, () => { b.cano([[0, 0, 0], [0, 6, 0]], .06, ESC, X.madeira, 6); const c = b.um(['#a03a30', '#2f5a8a', '#c69a2a', '#3f7a4a']); b.balanca(() => { b.face([0, 4.6, .02], [2, 4.5, .1], [1.9, 5.7, .1], [0, 5.9, .02], c, X.pano); b.face([2, 4.5, .1], [0, 4.6, .02], [0, 5.9, .02], [1.9, 5.7, .1], c, X.pano); }); });
        }
        b.torno([[R - .05, 2.42], [R - .05, 2.62], [R + .3, 2.62]].reverse(), n, '#8a5a34', X.madeira);
        for (let i = 0; i < 16; i++) { const t = (i + .5) / 16 * 2 * PI; b.em({ x: sin(t) * R, z: cos(t) * R, g: t + PI }, () => i % 2 ? b.em({ y: 1.5, z: .06 }, () => L.escudo(b, .42, b.um(['#7a2f2a', '#2f4a6a', '#8a6a24', '#3f5a3a']))) : b.caixa(.5, 2.5, .3, tom(PEDRA, .92), X.bloco, 0, 0, .05)); }
        // O túnel de quem entra.
        for (const s of [-1, 1]) { b.face(...(s < 0 ? [[-1.4, 0, R + 5], [-1.4, 0, R - .3], [-1.4, 2.4, R - .3], [-1.4, 2.4, R + 5]] : [[1.4, 0, R - .3], [1.4, 0, R + 5], [1.4, 2.4, R + 5], [1.4, 2.4, R - .3]]), tom(PEDRA, .8), X.bloco); b.caixa(.4, 2.5, .5, '#8a5a34', X.madeira, s * 1.3, 0, R - .1); }
        b.noTeto(() => b.face([-1.4, 2.4, R - .3], [1.4, 2.4, R - .3], [1.4, 2.4, R + 5], [-1.4, 2.4, R + 5], '#6a4a2e', X.tabua)); b.em({ z: R + 4.8, g: PI }, () => { b.face([-1.4, 0, 0], [1.4, 0, 0], [1.4, 2.4, 0], [-1.4, 2.4, 0], '#5c3a20', X.tabua); b.em({ x: -.9 }, () => L.lampiao(b, 1.9, true)); });
        // A luta da vez.
        for (const [x, z, g, c, k] of [[-1.05, -.3, PI / 2 - .2, '#7a2f2a', 1], [1.05, .2, -PI / 2 - .2, '#2f4a6a', -1]]) b.em({ x, z, g }, () => { L.gente(b, { roupa: c, faz: 'espada', barba: k > 0, longo: k < 0, s: 1.08 }); b.em({ x: .2, y: 1.13, z: .48 }, () => L.escudo(b, .32, c)); b.barra(.7, .7); });
        // A mesa de inscrição e o mestre de arena.
        b.em({ x: 5.4, z: 9.6, g: -2.4 }, () => { L.mesa(b, 2.4, .9, undefined, '#7a2f2a'); b.em({ y: .8 }, () => { b.caixa(.6, .06, .42, '#4a2f1e', X.livro, -.3); b.caixa(.56, .02, .39, '#efe6cb', X.liso, -.3, .06); for (let i = 0; i < 12; i++) b.rolo(.035, .014, OURO, X.ouro, .4 + (i % 4) * .09, floor(i / 4) * .012, b.entre(-.1, .1), 8); }); b.em({ z: -.85 }, () => L.gente(b, { s: 1.12, barba: true, roupa: '#33302e', cabelo: '#4a4440', faz: 'mesa' })); b.em({ x: 1.6, z: -.6 }, () => { b.caixa(.7, 1.1, .3, ESC, X.tabua); for (const x of [-.2, 0, .2]) b.em({ x, y: .5, z: .2, r: x }, () => L.espada(b, 1)); b.barra(.8, .5); }); });
        // Os nomes dos campeões, na pedra.
        b.em({ x: sin(PI) * (R - .05), z: cos(PI) * (R - .05) }, () => { b.caixa(6, 2.2, .3, '#d9cdb4', X.marmore, 0, .2, .1); b.caixa(6.2, .16, .4, OURO, X.ouro, 0, 2.4, .1); for (let c = 0; c < 6; c++) for (let i = 0; i < 9; i++) b.caixa(b.entre(.4, .75), .06, .02, c === 5 && i < 7 ? '#a03a30' : '#5a4a3a', X.liso, -2.5 + c, .42 + i * .2, .26); b.barra(6, .6, 0, .2); });
        for (const [x, z] of [[-7, 6], [7.4, -4], [-6, -7]]) b.em({ x, z, g: b.acaso() * 3 }, () => { b.cano([[0, 0, 0], [0, 1.9, 0]], .07, ESC, X.madeira); b.cano([[-.6, 1.4, 0], [.6, 1.4, 0]], .05, ESC, X.madeira); b.torno([[.12, .7], [.28, .95], [.25, 1.4], [.1, 1.6]], 9, '#c4a468', X.palha, 0, 0, 0, true); b.bola(.16, '#c4a468', X.palha, 0, 1.78); b.barra(.6, .6); });
        ceu(b, '#79a8de'); solAlto(b, -16, 30, 10, '#ffe8bd', 2.7);
        b.entrada = [0, R + 3]; b.olha = [0, 2.2, 0]; b.clima = { ceu: '#c3d6ee', chao: '#a88a58', amb: .66 };
        b.lugares = { dono: [6, 2.3, 10.2, -1.9, -2.4], oferta: [5, 1.35, 9.3, -1.5, -1.6], gancho: [2.5, 2.3, -R + .5, -.2, 3.2] };
        b.ponto('luta', 'A luta da vez', '✦ Não há classe, título nem carta de recomendação: paga-se, luta-se, e o registro do resultado é imediato e público.', 0, 2.3, 0, 1.6, 4);
        b.ponto('campeoes', 'A parede dos campeões', '✦ Todo campeão, todo ano, desde a fundação. ✦ Um nome aparece seguido demais na última coluna, e já houve quem pedisse para raspar.', -1.2, 2.3, -R + .5, 0, 3.4);
        b.ponto('torcida', 'A arquibancada', 'A cidade cresceu em anéis em volta do circuito de torneios. ✦ Em Persoutéz não se pergunta de que rua alguém é, e sim de que lado senta.', -R + .3, 3.4, 1, 4, 0);
    };

    // ---------- os Bem Guardados, em Salar: os mortos deitados no sal
    SALAS.sal = (b, e, op) => {
        const l = 15, p = 24, h = 5.4, SAL = '#e9e6e2', ROSA = '#e6cfc6';
        b.sala = { l, p, h, livre: true, dentro: (x, z) => abs(x) < l / 2 - .2 && abs(z) < p / 2 - .2 };
        // O salão foi cortado dentro da camada de sal: as paredes têm as marcas do corte.
        const parede = (comp, buracos = []) => { const n = Math.round(comp / 1.5); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const u = -comp / 2 + (i + .5) * comp / n; if (buracos.some(v => abs(v - u) < .8) && k < 2) continue; b.caixa(comp / n, h / 3, .5, tom(k === 1 ? ROSA : SAL, .94 + .08 * b.acaso()), X.marmore, u, k * h / 3, -.25 + b.entre(-.06, .06)); } };
        for (const [x, z, g, c] of [[0, -p / 2, 0, l], [-l / 2, 0, PI / 2, p], [l / 2, 0, -PI / 2, p]]) b.em({ x, z, g }, () => parede(c)); b.em({ z: p / 2, g: PI }, () => { parede(l, [0]); b.face([-1, 0, -.3], [1, 0, -.3], [1, 3.7, -.3], [-1, 3.7, -.3], '#fff3da', X.luz); });
        b.face([-l / 2, 0, p / 2], [l / 2, 0, p / 2], [l / 2, 0, -p / 2], [-l / 2, 0, -p / 2], '#dedad4', X.terra); for (const x of [-1, 1]) for (const z of [-1, 1]) b.caixa(.6, h, .6, tom(SAL, .96), X.marmore, x * (l / 2 + .15), 0, z * (p / 2 + .15));
        const claros = [-6.5, .5, 7];
        b.noTeto(() => { let z = -p / 2; for (const c of [...claros, 99]) { const f = min(p / 2, c - .8); b.face([-l / 2, h, z], [l / 2, h, z], [l / 2, h, f], [-l / 2, h, f], '#d5d0ca', X.marmore); if (c > 50) break; for (const s of [-1, 1]) b.face(...(s < 0 ? [[-l / 2, h, f], [-1.2, h, f], [-1.2, h, f + 1.6], [-l / 2, h, f + 1.6]] : [[1.2, h, f], [l / 2, h, f], [l / 2, h, f + 1.6], [1.2, h, f + 1.6]]), '#d5d0ca', X.marmore); z = f + 1.6; b.face([-1.2, h + .4, f], [1.2, h + .4, f], [1.2, h + .4, f + 1.6], [-1.2, h + .4, f + 1.6], '#fff2d6', X.luz); } });
        for (const z of claros) b.feixe([[-1.2, h, z - .8], [1.2, h, z - .8], [1.2, h, z + .8], [-1.2, h, z + .8]], [[-1.7, .02, z - 1.6], [2.4, .02, z - 1.6], [2.4, .02, z + 1.4], [-1.7, .02, z + 1.4]], [1, .93, .78], .12);
        for (const x of [-1, 1]) for (const z of [-8, -2.9, 2.9, 8]) b.em({ x: x * 2.9, z, g: .3 * x * z }, () => { b.torno([[.75, 0], [.52, .5], [.46, 2.6], [.55, 4.2], [.95, h]], 7, tom(SAL, 1.02), X.marmore); b.barra(1, 1); });
        // As covas rasas: o sal cobre até o peito, e o rosto fica.
        const PANOS = ['#8a3f3a', '#3f5f7a', '#b98a3a', '#5a4a7a', '#4f7a5a', '#a0623a'], cova = (x, z, g, i) => b.em({ x, z, g }, () => {
            b.caixa(1.35, .34, 2.5, tom(SAL, .97), X.marmore); b.caixa(1.15, .04, 2.3, '#f6f4f1', X.reboco, 0, .33); b.barra(1.4, 2.5);
            b.em({ y: .4, z: .9, i: -PI / 2, s: .98 }, () => { const pele = b.um(['#b99a80', '#a5856a', '#c9ad92', '#8f7058']); b.bola(.115, pele, X.liso, 0, 1.66, .06, [.88, 1.13, .95], 14); b.bola(.02, pele, X.liso, 0, 1.65, .175, [.8, 1.2, 1], 6); b.bola(.135, b.um(['#d9d4ca', '#4a3a30', '#8f8a85', '#2a1d17']), X.liso, 0, 1.72, .01, [.95, .95, .9], 12); for (const s of [-1, 1]) b.caixa(.045, .008, .006, '#5a4636', X.liso, s * .04, 1.68, .165); b.torno([[.21, 1.05], [.2, 1.35], [.07, 1.5]], 12, PANOS[i % 6], X.pano, 0, 0, .02, true); for (const s of [-1, 1]) b.cano([[s * .2, 1.38, .06], [s * .25, 1.15, .12], [s * .06, 1.04, .22]], [.06, .05, .04], PANOS[i % 6], X.pano, 7); });
            b.bola(.5, '#fbfaf8', X.reboco, 0, .36, .55, [.95, .42, 1.55], 14); for (let k = 0; k < 7; k++) b.bola(b.entre(.06, .13), '#fbfaf8', X.reboco, b.entre(-.5, .5), .38, b.entre(-1.05, 1.05), [1, .6, 1], 6);
            if (i % 3 === 0) { b.torno([[.05, 0], [.075, .03], [.06, .15], [.02, .2]], 7, '#ffc77a', X.luz, .5, .36, -.95); b.fogo(.5, .5, -.95, .16); } if (i % 3 === 1) for (let k = 0; k < 5; k++) b.bola(.045, b.um(['#d05a5a', '#e3b83a', '#c98ad0']), X.pano, -.45 + k * .05, .4, -1 + (k % 2) * .07, [1, .7, 1], 6);
        });
        let i = 0; for (const x of [-1, 1]) for (const z of [-9.6, -5.6, 0, 5.6]) cova(x * 5.4, z, 0, i++); cova(-1.1, -9.6, 0, i++); cova(1.1, -9.6, 0, i++);
        // Quem veio conversar.
        for (const [x, z, g, o] of [[-3.95, 0, -PI / 2, { faz: 'mesa', longo: true }], [3.95, 5.3, PI / 2, { faz: 'solta', barba: true }], [3.9, -5.9, PI / 2, { faz: 'livro' }]]) b.em({ x, z, g }, () => { b.caixa(.5, .42, .5, '#d5d0ca', X.marmore); b.barra(.5, .5); L.gente(b, { pose: 'senta', ...o }); });
        b.em({ x: 1.2, z: 3.4, g: .35 }, () => L.gente(b, { veste: true, roupa: '#7a4a3a', capuz: '#e6dccb', faz: 'reza', pele: '#8f5f40' }));
        for (const [x, z] of [[-6.6, 9.8], [6.6, 9.9], [-6.7, -2.8], [6.7, 2.6]]) b.em({ x, z }, () => { for (let k = 0; k < 4; k++) b.bola(b.entre(.3, .6), '#f7f5f2', X.reboco, b.entre(-.4, .4), .1, b.entre(-.5, .5), [1.2, .7, 1.2], 9); b.barra(1.1, 1.2); });
        b.em({ x: -4.4, z: 10.4, g: PI }, () => { L.mesa(b, 1.6, .7, '#8a6a4a'); b.em({ y: .785 }, () => A.naPrateleira(b, 'velas', 1.4, .3)); });
        b.luz(0, h - .4, 3.4, '#fff0d4', 19, { alcance: 24, treme: 0, sombra: true }); b.luz(0, h - .5, -6.5, '#ffeacb', 6, { alcance: 15, treme: 0 });
        b.entrada = [0, p / 2 - 1.4]; b.olha = [0, 1.1, -p / 2]; b.clima = { ceu: '#e9e4ee', chao: '#b59a8a', amb: .5 };
        b.lugares = { dono: [1.2, 2.1, 3.4, .7, 2.2], reputacao: [-4.4, 1.5, 10.2, 1.7, -1.4] };
        b.ponto('visita', 'A visita', '✦ Não se enterra e não se queima: deita-se, cobre-se de sal e visita-se. As famílias vêm conversar com um parente que ainda parece o parente.', -4.6, 1.5, 0, 1.9, 1.5);
        b.ponto('antigos', 'O setor mais antigo', 'Os mortos de Salar, deitados no sal. Alguns têm séculos e ainda têm rosto.', 0, 1.2, -9.4, 0, 3.3);
        b.ponto('corte', 'As paredes de sal', '✦ O salão foi aberto cortando a camada, placa por placa. ✦ A faixa rosada no meio é de um ano em que choveu.', l / 2 - .3, 2.7, -2.8, -2.6, 0);
    };

    A.SALAS_DE_DENTRO = Object.keys(SALAS);
})(typeof window === 'undefined' ? globalThis : window);
