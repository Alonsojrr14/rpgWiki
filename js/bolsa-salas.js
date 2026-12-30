// O domínio de Marceline, dentro da bolsa: a planície, a oficina, a escola, o chalé e as casas. Só entra na página de quem tocou na bolsa.
// A forma dos prédios é desenho desta página. O que foi inventado nos textos leva ✦.
(function (raiz) {
    const A = raiz.Aedros, X = A.MATERIAS, L = A.PECAS_DE_DENTRO, tom = A.tomDe, { SALAS, ESTILOS, comum, sol, barda, janela, porta } = A.OFICINA_DE_SALAS;
    const { PI, sin, cos, min, max, floor, hypot, abs, exp, atan2, round } = Math;
    const OURO = '#c69a4a', MAD = '#7a5230', ESC = '#523420', FERRO = '#4a4a4e', COURO = '#8a5a34', QUENTE = '#ffd590', R = A.BOLSA;
    const real = (b, nome, o, barra) => L.objeto?.(b, nome, o, barra);
    const volta = (b, x, y, z) => { b.pontos.at(-1).volta = b.onde(x, y, z); };
    // Uma chapa entre duas linhas [x, y], com espessura; fio: a segunda linha é o gume.
    const chapa = A.chapaDeDentro = (b, P, Q, esp, cor, mat, fio = false) => {
        const e = esp / 2, f = fio ? .002 : e;
        for (let i = 1; i < P.length; i++) {
            let [p, q, s, r] = [P[i - 1], P[i], Q[i - 1], Q[i]];
            const frente = [[...p, e], [...q, e], [...r, f], [...s, f]], tras = frente.map(([x, y, z]) => [x, y, -z]), area = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) + (r[0] - p[0]) * (s[1] - p[1]) - (r[1] - p[1]) * (s[0] - p[0]);
            const [a, c] = area > 0 ? [frente, [...tras].reverse()] : [[...frente].reverse(), tras];
            b.face(...a, cor, mat); b.face(...c, cor, mat);
            const beira = (u, v, h) => { const l = [[...u, h], [...u, -h], [...v, -h], [...v, h]]; b.face(...(area > 0 ? l : l.reverse()), cor, mat); };
            beira(p, q, e); if (!fio) beira(s, r, -e);
        }
        return b;
    };

    // ---------- casa vista de fora: quatro paredes que olham para a rua, empena e telhado
    const casaDeFora = (b, o) => {
        const { l, p, h, cor, mat = X.reboco, telha = '#8a4a34', frente = [], lado = [], tras = [], ripas = true } = o, topo = l * .74;
        for (const [x, z, g, c, v] of [[0, p / 2, 0, l, frente], [0, -p / 2, PI, l, tras], [-l / 2, 0, -PI / 2, p, lado], [l / 2, 0, PI / 2, p, lado]]) b.em({ x, z, g }, () => {
            L.parede(b, c, h, cor, mat, v);
            if (ripas) { for (const u of [-1, 1]) b.caixa(.2, h, .14, ESC, X.madeira, u * (c / 2 - .06), 0, .02); b.caixa(c, .18, .14, ESC, X.madeira, 0, h - .16, .02); }
            let u = -c / 2; for (const q of [...v.filter(q => q.y < .5).sort((a, d) => a.u - d.u), { u: c / 2, l: 0 }]) { const f = q.u - q.l / 2; if (f - u > .1) b.caixa(f - u, .42, .2, '#8f887c', X.bloco, (u + f) / 2, 0, .02); u = q.u + q.l / 2; }
        });
        for (const s of [-1, 1]) b.em({ z: s * p / 2, g: s > 0 ? 0 : PI }, () => { b.leque([[-l / 2, h, 0], [l / 2, h, 0], [0, h + topo, 0]], cor, mat); if (ripas) { b.caixa(.16, topo * .9, .12, ESC, X.madeira, 0, h, .02); for (const k of [-1, 1]) b.em({ x: k * l * .27, y: h, z: .02, r: k * .62 }, () => b.caixa(.13, topo * .52, .1, ESC, X.madeira)); } });
        const casa = l <= 5 ? 'Roof_RoundTiles_4x6' : l <= 7 ? (p > 8.5 ? 'Roof_RoundTiles_6x10' : 'Roof_RoundTiles_6x8') : 'Roof_RoundTiles_8x10', m = A.modelo?.(casa);
        if (m) b.modelo(casa, { cru: true, y: h + .06, l: l * 1.36, a: topo * 1.36, p: p * 1.24, cor: telha });
        else { const q = topo / (l / 2), B = l / 2 + .5; for (const s of [-1, 1]) b.em({ g: s > 0 ? 0 : PI }, () => { b.face([B, h - .5 * q, p / 2 + .5], [B, h - .5 * q, -p / 2 - .5], [0, h + topo + .06, -p / 2 - .5], [0, h + topo + .06, p / 2 + .5], '#8a4a34', X.tabua); b.face([0, h + topo, p / 2 + .5], [0, h + topo, -p / 2 - .5], [B, h - .5 * q - .1, -p / 2 - .5], [B, h - .5 * q - .1, p / 2 + .5], ESC, X.tabua); }); }
        if (o.chamine) { b.em({ x: l * .3, z: -p * .22 }, () => { if (!b.modelo('Prop_Chimney', { y: h + topo * .25, a: topo * .95, l: .85, p: .85 })) b.caixa(.7, topo, .7, '#8f6a5a', X.bloco, 0, h); b.fogo(0, h + topo * 1.35, 0, 1.4, 1, [.2, .18, .2]); }); }
        b.barra(l + .3, p + .3);
    };

    // ---------- a planície
    SALAS.bolsa = (b, e, op) => {
        const D = 39, PEDRA = '#b9b0a0', VERDE = '#5f8436';
        b.sala = { l: D * 2, p: D * 2, h: 14, livre: true, dentro: (x, z) => hypot(x, z) < D - .4 };
        // O chão: plano onde se anda, e morros até a costura da bolsa.
        const alt = (x, z) => { const r = hypot(x, z), k = max(0, r - D + 1); return k ** 1.18 * .1 * (1 + .55 * sin(x * .045 + 1) * cos(z * .06)) + min(1, k / 12) * (1.4 * sin(x * .11 + z * .05) + 1.1 * cos(z * .13 - x * .04)); };
        const nor = v => { const d = .6, dx = alt(v[0] + d, v[2]) - alt(v[0] - d, v[2]), dz = alt(v[0], v[2] + d) - alt(v[0], v[2] - d); return [v[0] - dx, v[1] + 2 * d, v[2] - dz]; };
        const RAIOS = [0, 10, 20, 30, 38, 42, 47, 53, 60, 69, 80, 94, 112, 134], N = 72, P = (r, i) => { const t = i / N * 2 * PI, x = sin(t) * r, z = cos(t) * r; return [x, r > D - 1 ? alt(x, z) : 0, z]; };
        const anel = k => { for (let i = 0; i < N; i++) { const q = [P(RAIOS[k - 1], i), P(RAIOS[k], i), P(RAIOS[k], i + 1), P(RAIOS[k - 1], i + 1)]; b.face(...q, tom(VERDE, 1 - k * .012), X.relva, false, [0, 0], nor); } };
        for (let k = 1; k < 5; k++) anel(k); b.noTeto(() => { for (let k = 5; k < RAIOS.length; k++) anel(k); });
        // Caminhos de terra e a praça de pedra.
        const trilha = (x0, z0, x1, z1, l, y = .014, cor = '#a58a62', mat = X.terra) => { const d = hypot(x1 - x0, z1 - z0); b.em({ x: x0, z: z0, y, g: atan2(x1 - x0, z1 - z0) }, () => b.face([-l / 2, 0, d], [l / 2, 0, d], [l / 2, 0, 0], [-l / 2, 0, 0], cor, mat, true)); };
        trilha(0, 37, 0, -21, 3.2); trilha(-13, 3, 13, 3, 2.6, .018); for (const s of [-1, 1]) { for (const z of [12.5, 20.5, 28.5]) trilha(0, z, s * 7.6, z, 1.7, .02); trilha(s * 1, -13, s * 26, -13, 1.9, .017); trilha(s * 26, -13, s * 29.5, 18, 1.9, .016); }
        b.torno([[5.4, .034], [.001, .034]], 48, PEDRA, X.laje, 0, 0, 3); b.torno([[5.75, 0], [5.75, .1], [5.35, .1], [5.35, .03]], 48, tom(PEDRA, 1.12), X.marmore, 0, 0, 3);
        // No meio da praça, o planeta com anel, que é o sinal dela.
        b.em({ z: 3 }, () => {
            b.torno([[1.5, 0], [1.5, .3], [1.25, .38], [1.25, .7], [1.4, .8], [0, .8]], 32, PEDRA, X.marmore); b.barra(2.6, 2.6);
            b.em({ y: 2.35 }, () => { b.bola(.85, '#7a5ab0', X.metal, 0, 0, 0, [1, 1, 1], 28); b.em({ r: .42, i: .2 }, () => { b.torno([[1.15, 0], [1.2, .03], [1.75, .03], [1.8, 0], [1.75, -.03], [1.2, -.03], [1.15, 0]].reverse(), 56, OURO, X.ouro); b.torno([[1.92, 0], [1.96, .015], [2, 0], [1.96, -.015], [1.92, 0]].reverse(), 56, OURO, X.ouro); }); });
            b.fogo(0, 2.35, 0, 1.7, 2, [.22, .1, .4]); for (let i = 0; i < 9; i++) b.fogo(sin(i * .7) * 1.7, 1.2 + i * .28, cos(i * .7) * 1.7, .12, 2, [.8, .6, 1]);
        });
        b.ponto('praca', 'O planeta com anel', 'O sinal de Marceline, a Deusa do Multiverso. ✦ Flutua dois palmos acima da pedra e gira só quando ninguém está olhando.', 0, 3.4, 3, 2.2, 3);

        // ---------- a escola: pedra, arco em ponta, contraforte e torre, como as faculdades de lá
        const CAL = '#c3b79f', TELHA = '#465062';
        b.em({ z: -29 }, () => {
            const l = 27, p = 11, h = 7.6, jan = (u, l2 = 1.5, a = 4, y = 1.9) => janela(u, l2, a, y, { arco: true, bico: true, cor: QUENTE }), lat = [-3.4, 0, 3.4].map(u => jan(u, 1.3));
            for (const [x, z, g, c, v] of [[0, p / 2, 0, l, [-11.6, -8.7, -5.8, 5.8, 8.7, 11.6].map(u => jan(u))], [0, -p / 2, PI, l, []], [-l / 2, 0, -PI / 2, p, lat], [l / 2, 0, PI / 2, p, lat]]) b.em({ x, z, g }, () => {
                L.parede(b, c, h, CAL, X.bloco, v); b.caixa(c + .3, .5, .35, tom(CAL, .86), X.bloco, 0, 0, .1); b.caixa(c + .3, .24, .4, tom(CAL, 1.1), X.marmore, 0, h - .1, .08);
                for (let u = -c / 2 + .4; u < c / 2; u += 1.05) b.caixa(.6, .55, .34, CAL, X.bloco, u, h + .14, .05);
                for (const q of v) { b.caixa(q.l + .5, .14, .24, tom(CAL, 1.12), X.marmore, q.u, q.y - .14, .06); for (const s of [-1, 1]) b.cano([[q.u + s * (q.l / 2 + .1), q.y, .05], [q.u + s * (q.l / 2 + .1), q.y + q.a - q.l * .75, .05], [q.u + s * q.l * .36, q.y + q.a - q.l * .28, .05], [q.u, q.y + q.a + .16, .05]], .075, tom(CAL, 1.14), X.marmore, 6); }
            });
            // Contrafortes entre as janelas, com pináculo.
            for (const u of [-13.2, -10.15, -7.25, -4.35, 4.35, 7.25, 10.15, 13.2]) b.em({ x: u, z: p / 2 + .3 }, () => { b.caixa(.7, 4.2, 1, tom(CAL, .95), X.bloco); b.caixa(.6, 2.7, .6, CAL, X.bloco, 0, 4.2, -.18); b.torno([[.36, 0], [.36, .4], [.3, .45], [0, 1.9]], 4, tom(CAL, 1.1), X.marmore, 0, 6.9 + 1.2, -.15); b.caixa(.5, 1.25, .5, CAL, X.bloco, 0, 6.9, -.15); });
            // O telhado de ardósia, de duas águas ao comprido.
            const topo = h + 5.2;
            for (const g of [0, PI]) b.em({ g }, () => b.face([-l / 2 + .2, h, p / 2 - .5], [l / 2 - .2, h, p / 2 - .5], [l / 2 - .2, topo, 0], [-l / 2 + .2, topo, 0], TELHA, X.tabua));
            for (const s of [-1, 1]) b.em({ x: s * (l / 2 - .2), g: s * PI / 2 }, () => b.leque([[-p / 2 + .5, h, 0], [p / 2 - .5, h, 0], [0, topo, 0]], CAL, X.bloco));
            b.caixa(l - .3, .18, .3, tom(TELHA, .7), X.metal, 0, topo - .06);
            for (const x of [-9, -5.6, 5.6, 9]) b.em({ x, y: h + .9, z: p / 2 - 1.6 }, () => { b.caixa(1.3, 1.5, 1.4, CAL, X.bloco, 0, 0, -.3); b.face([-.4, .3, .41], [.4, .3, .41], [.4, 1.25, .41], [-.4, 1.25, .41], QUENTE, X.vidro); b.leque([[-.8, 1.5, .45], [.8, 1.5, .45], [0, 2.4, .45]], CAL, X.bloco); for (const k of [-1, 1]) b.face(...(k > 0 ? [[.85, 1.45, .5], [.85, 1.45, -1.6], [0, 2.45, -1.6], [0, 2.45, .5]] : [[-.85, 1.45, -1.6], [-.85, 1.45, .5], [0, 2.45, .5], [0, 2.45, -1.6]]), TELHA, X.tabua); });
            // A torre do meio, com a porta e o relógio parado na hora da reza.
            b.em({ z: p / 2 - .6 }, () => {
                const t = 6.6, H = 17.5;
                for (const [g, v] of [[0, [porta(0, 2.5, 4.1, { arco: true, bico: true, cor: '#5a3420' })]], [PI / 2, [jan(0, 1.1, 3.4, 9)]], [-PI / 2, [jan(0, 1.1, 3.4, 9)]], [PI, []]]) b.em({ g }, () => b.em({ z: t / 2 }, () => {
                    L.parede(b, t, H, CAL, X.bloco, v);
                    for (const y of [5.2, 11, H - .1]) b.caixa(t + .4, .26, .4, tom(CAL, 1.1), X.marmore, 0, y, .06);
                    for (let u = -t / 2 + .45; u < t / 2; u += 1.14) b.caixa(.66, .9, .4, CAL, X.bloco, u, H + .16, .06);
                    if (g !== PI) b.em({ y: 14.2, z: .06 }, () => { b.em({ i: PI / 2 }, () => { b.torno([[1.55, 0], [1.55, .16], [1.35, .16], [1.35, .08]], 40, OURO, X.ouro); b.torno([[1.36, .1], [0, .1]], 40, '#f6ecd0', X.luz); }); for (let i = 0; i < 12; i++) b.em({ r: -i / 12 * 2 * PI, z: .12 }, () => b.caixa(i % 3 ? .05 : .1, .22, .02, '#2a2320', X.liso, 0, 1.06)); for (const [c, w, k] of [[.72, .11, 4.45 / 12], [1.05, .07, 27 / 60]]) b.em({ r: -k * 2 * PI, z: .15 }, () => b.caixa(w, c, .03, '#2a2320', X.liso, 0, -.12)); b.bola(.09, OURO, X.ouro, 0, 0, .17); });
                    // O vitral alto, por cima da porta.
                    if (g === 0) b.em({ y: 6, z: .04 }, () => { const arco = [[-1, 0], [-1, 2.9], [-.78, 3.6], [-.4, 4.2], [0, 4.6], [.4, 4.2], [.78, 3.6], [1, 2.9], [1, 0]]; b.leque([...arco].reverse().map(([x, y]) => [x, y, 0]), '#ffd9a8', X.vidro); b.cano(arco.map(([x, y]) => [x * 1.06, y, .04]), .11, tom(CAL, 1.14), X.marmore, 6); b.caixa(2.5, .18, .3, tom(CAL, 1.14), X.marmore, 0, -.16, .06); for (const x of [-.36, .36]) b.caixa(.07, 3.6, .08, '#3c3a3e', X.metal, x, 0, .02); for (const y of [.9, 1.8, 2.7]) b.caixa(2, .06, .08, '#3c3a3e', X.metal, 0, y, .02); });
                    if (g === 0) { b.em({ z: .1 }, () => { for (const s of [-1, 1]) b.cano([[s * 1.45, 0, 0], [s * 1.45, 2.2, 0], [s * .95, 3.4, 0], [0, 4.4, 0]], .16, tom(CAL, 1.14), X.marmore, 8); }); b.marca(op.simbolo, 0, 4.98, .03, .8, '#5a4a7a', .2); }
                }));
                for (const x of [-1, 1]) for (const z of [-1, 1]) b.em({ x: x * t / 2, z: z * t / 2 }, () => { b.caixa(.95, H + 1, .95, tom(CAL, .97), X.bloco); b.torno([[.62, 0], [.62, .3], [.46, .4], [0, 3.2]], 8, tom(CAL, 1.1), X.marmore, 0, H + 1); b.bola(.13, OURO, X.ouro, 0, H + 4.2); });
                b.torno([[4.2, 0], [.2, 5.4], [0, 5.5]], 4, TELHA, X.tabua, 0, H + .1); b.barra(7.6, 7.6);
                for (const s of [-1, 1]) b.em({ x: s * 2.2, z: t / 2 + .05 }, () => L.lampiao(b, 2.7, true));
                b.em({ z: t / 2 }, () => { b.ponto('escola', 'A escola', 'Um prédio de pedra com torre, como as faculdades dos Estados Unidos. Lá dentro, o auditório desce em degraus até quem dá a aula. ✦ O relógio da torre está parado às 16:27, a hora da reza.', 0, 2.2, .5, 0, 2.4, [`${R}-escola`, 'Entrar na escola']); volta(b, 0, 1.4, 22); });
            });
            b.barra(l + 1, p + 1);
        });

        // ---------- a oficina
        b.em({ x: -17.4, z: 3, g: PI / 2 }, () => {
            casaDeFora(b, { l: 8, p: 9, h: 3.8, cor: '#8f8a80', mat: X.bloco, telha: '#7d86a0', chamine: true, frente: [porta(0, 2, 2.9, { arco: true, cor: '#6a4a86' }), janela(-2.7, 1.2, 1.4, 1.2, { cor: QUENTE }), janela(2.7, 1.2, 1.4, 1.2, { cor: QUENTE })], lado: [janela(-2, 1.3, 1.5, 1.2, { cor: QUENTE }), janela(2, 1.3, 1.5, 1.2, { cor: QUENTE })] });
            b.em({ z: 4.6 }, () => { b.marca(op.simbolo, 0, 5.3, .16, 1.5, '#d9b4ff', .9); real(b, 'canhao', { x: 3.1, z: 1.4, g: .6, l: 1.7 }, [1.4, 1.6]); b.em({ x: -4, z: .1 }, () => L.barril(b)); b.em({ x: -3.2, z: .8 }, () => L.caixote(b, .8)); b.em({ x: 1.5, z: .05 }, () => L.lampiao(b, 2.2, true)); b.modelo('Workbench', { x: -5.6, z: .8, l: 1.9 }); b.barra(2, 1, -5.6, .8);
                b.ponto('oficina', 'A oficina de Marceline', 'Onde ela trabalha. Foi numa oficina que Marceline criou Emma, o experimento M01, em 12 de outubro de 1740.', 0, 2, .2, 0, 2.2, [`${R}-oficina`, 'Entrar na oficina']); volta(b, 0, 1.4, 9); });
        });

        // ---------- a casa Bolsa: uma bolsa de couro do tamanho de uma casa
        b.em({ x: 17.6, z: 3, g: -PI / 2 }, () => {
            const n = 56, per = [[3.2, 0], [4.15, .55], [4.6, 1.7], [4.45, 3.2], [3.7, 4.6], [2.6, 5.6], [1.55, 6.25], [1.32, 6.7], [1.7, 7.35], [2.35, 8.1], [2.5, 8.45], [2.25, 8.35], [1.4, 7.2], [.001, 7]];
            const raio = (k, i) => { const t = i / n * 2 * PI, [r, y] = per[k], g = min(1, max(0, (y - 3) / 3)); return r * (1 + (.012 + .075 * g) * sin(t * 14) + .03 * sin(t * 3 + y)); }, q = (k, i) => { const t = i / n * 2 * PI, r = raio(k, i); return [sin(t) * r, per[k][1], cos(t) * r]; };
            const N2 = (k, i) => { const a = q(k, i + 1), c = q(k, i - 1), d = q(min(per.length - 1, k + 1), i), f = q(max(0, k - 1), i), u = [a[0] - c[0], a[1] - c[1], a[2] - c[2]], v = [d[0] - f[0], d[1] - f[1], d[2] - f[2]], w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], h = hypot(...w) || 1; return w.map(z => z / h); };
            for (let k = 1; k < per.length; k++) for (let i = 0; i < n; i++) { const c = [[k - 1, i], [k - 1, i + 1], [k, i + 1], [k, i]], mapa = new Map(c.map(([a, j]) => { const p = q(a, j), m = N2(a, j); return [p.join(), p.map((v, z) => v + m[z])]; })); b.face(...c.map(([a, j]) => q(a, j)), k > 9 ? '#4a2f1e' : k === 6 || k === 7 ? tom(COURO, .85) : COURO, X.livro, false, [i / n * 26, per[k - 1][1]], v => mapa.get(v.join()) || [v[0] * 2, v[1], v[2] * 2]); }
            // Cordão no pescoço, com as pontas caídas, e a costura da frente.
            for (const y of [6.38, 6.56]) b.cano(Array.from({ length: 41 }, (_, i) => { const t = i / 40 * 2 * PI; return [sin(t) * 1.5, y + .04 * sin(t * 5), cos(t) * 1.5]; }), .085, '#d8b46a', X.pano, 7);
            for (const s of [-1, 1]) { b.cano([[s * .2, 6.45, 1.5], [s * .55, 5.9, 2.4], [s * .9, 4.8, 3.75], [s * 1, 3.9, 4.35], [s * 1.05, 3.4, 4.62]], .08, '#d8b46a', X.pano, 7); b.em({ x: s * 1.05, y: 3.05, z: 4.68 }, () => { b.bola(.16, OURO, X.ouro, 0, .3); b.torno([[.05, .25], [.17, -.25], [.1, -.27]], 10, '#d8b46a', X.pano); }); }
            // A porta e as janelas, encaixadas no couro.
            b.em({ z: 5.2 }, () => {
                b.em({ y: 0 }, () => { L.parede(b, 2.3, 3, '#6a4a2e', X.tabua, [porta(0, 1.6, 2.6, { arco: true, cor: '#7a3f2a' })]); for (const s of [-1, 1]) b.face(...(s > 0 ? [[1.15, 0, 0], [1.15, 0, -1.9], [1.15, 3, -1.9], [1.15, 3, 0]] : [[-1.15, 0, -1.9], [-1.15, 0, 0], [-1.15, 3, 0], [-1.15, 3, -1.9]]), '#6a4a2e', X.tabua); b.caixa(2.7, .2, 2.1, ESC, X.madeira, 0, 2.95, -.8); });
                b.caixa(2.2, .1, 1, PEDRA, X.laje, 0, 0, .5); b.marca('swap-bag', 0, 3.75, -.44, 1, '#ffd98a', .9);
                for (const s of [-1, 1]) b.em({ x: s * 1.55, z: -.78 }, () => L.lampiao(b, 2.4, true));
                b.ponto('casa', 'A casa Bolsa', 'Uma casa em forma de bolsa. Por fora dá para dar a volta nela em quarenta passos. Por dentro é infinita, e guarda, por categoria, tudo o que Marceline pôs na bolsa.', 0, 1.9, .35, 0, 2.3, [`${R}-casa`, 'Entrar na casa Bolsa']); volta(b, 0, 1.4, 9);
            });
            for (const s of [-1, 1]) for (const [t, y] of [[.85, 2.1], [1.75, 3.1]]) b.em({ g: s * t }, () => b.em({ z: 4.5 - (y - 2) * .1, y }, () => { b.em({ i: PI / 2 }, () => b.torno([[.55, 0], [.55, .16], [.42, .16], [.42, .05]], 20, ESC, X.madeira).torno([[.43, .08], [0, .08]], 20, QUENTE, X.luz)); b.caixa(.06, .84, .06, ESC, X.madeira, 0, -.42, .12); b.caixa(.84, .06, .06, ESC, X.madeira, 0, -.03, .12); }));
            b.barra(8.4, 8.4); b.barra(6, 9.4); b.barra(9.4, 6);
        });

        // ---------- as casas da avenida, cada uma com um propósito
        const CASAS = [['taverna', 'A Caneca Sem Fundo', '#d8c6a4', 'beer-stein', '✦ Taverna. Dá para ouvir a cantoria daqui.', 'Entrar na taverna', -1, 12.5], ['forja', 'A forja', '#9a948a', 'anvil', '✦ Ferraria. A fumaça sobe reto até a boca da bolsa.', 'Entrar na forja', 1, 12.5], ['padaria', 'A padaria', '#e2cda0', 'bread', '✦ Padaria dos chalés. O cheiro chega antes da porta.', 'Entrar na padaria', -1, 20.5], ['botica', 'A botica', '#c4d0b8', 'health-potion', '✦ Boticário. O vaso da entrada já foi um aluno desatento, segundo os alunos.', 'Entrar na botica', 1, 20.5], ['biblioteca', 'A biblioteca', '#d9cbb8', 'spell-book', '✦ Empréstimo por sete dias. O livro volta sozinho no oitavo.', 'Entrar na biblioteca', -1, 28.5], ['banho', 'A casa de banho', '#c2d3d3', 'waves', '✦ Banhos. Toalha é por conta da casa.', 'Entrar nos banhos', 1, 28.5]];
        for (const [id, nome, cor, icone, texto, vai, s, z] of CASAS) b.em({ x: s * 11.4, z, g: -s * PI / 2 }, () => {
            const pedra = id === 'forja' || id === 'banho'; casaDeFora(b, { l: 6, p: 7, h: 3.1, cor, mat: pedra ? X.bloco : X.reboco, ripas: !pedra, chamine: /taverna|forja|padaria/.test(id), telha: { taverna: '#ffffff', forja: '#8890a0', padaria: '#ffe0b8', botica: '#a8d0b0', biblioteca: '#c0a8d8', banho: '#a0c8d8' }[id], frente: [porta(0, 1.3, 2.3, { arco: id !== 'forja', cor: '#6a4226' }), janela(-1.95, 1.05, 1.25, 1, { cor: QUENTE }), janela(1.95, 1.05, 1.25, 1, { cor: QUENTE })], lado: [janela(-1.5, 1.1, 1.3, 1, { cor: QUENTE }), janela(1.5, 1.1, 1.3, 1, { cor: QUENTE })] });
            b.em({ z: 3.5 }, () => {
                // A tabuleta, de lado para a rua, com o sinal da casa.
                b.cano([[.95, 2.95, 0], [.95, 2.95, .95]], .03, FERRO, X.metal, 6); b.caixa(.05, .72, .72, '#4a3020', X.tabua, .95, 2.14, .52); for (const k of [-1, 1]) b.em({ x: .95 + k * .035, y: 2.5, z: .52, g: k * PI / 2 }, () => b.marca(icone, 0, 0, 0, .56, '#ffd98a', .6));
                b.caixa(1.7, .1, .7, PEDRA, X.laje, 0, 0, .35); for (const k of [-1, 1]) b.em({ x: k * 2.6, z: .55 }, () => L.vaso(b, 1.25)); b.em({ x: -.95 }, () => L.lampiao(b, 2.15, true));
                b.ponto(id, nome, texto, 0, 1.8, .2, 0, 1.9, [`${R}-${id}`, vai]); volta(b, 0, 1.3, 8);
            });
        });

        // ---------- os chalés dos alunos
        [[-30.5, -14, 1], [-32, -4, 1], [-32, 6.5, 1], [-29.5, 17, 1], [30.5, -14, -1], [32, -4, -1], [32, 6.5, -1], [29.5, 17, -1]].forEach(([x, z, s], i) => b.em({ x, z, g: s * PI / 2 + (z > 10 ? s * .25 : z < -10 ? -s * .15 : 0) }, () => {
            casaDeFora(b, { l: 4.6, p: 5.4, h: 2.35, cor: '#7a5638', mat: X.tabua, telha: b.um(['#a8b8a0', '#d0b090', '#b0a0c0', '#90a8b8']), frente: [porta(-.7, 1.05, 2.05, { cor: b.um(['#3f6a8a', '#8a3f4a', '#5a7a3f', '#8a6a2a']) }), janela(1.1, .95, .95, 1, { cor: i % 3 ? QUENTE : '#5a6a80' })], lado: [janela(0, 1.1, 1, 1, { cor: QUENTE })] });
            b.em({ z: 2.7 }, () => { b.caixa(4.4, .16, 1.5, MAD, X.tabua, 0, 0, .75); b.sobe(4.4, 1.5, .16, 0, .75); for (const k of [-1, 1]) { b.caixa(.12, 2.3, .12, ESC, X.madeira, k * 2.1, .16, 1.42); b.barra(.2, .2, k * 2.1, 1.42); } b.caixa(4.4, .14, .14, ESC, X.madeira, 0, 2.42, 1.42); b.em({ x: 1.3, y: .16, z: .5 }, () => L.banco(b, 1.3)); b.fogo(-1.5, 2.1, 1.4, .16);
                if (i === 0) { b.ponto('chale', 'Um chalé dos alunos', 'Os chalés onde moram os alunos da escola. Este está com a porta encostada.', -.7, 1.8, .15, 0, 2.6, [`${R}-chale`, 'Entrar no chalé']); volta(b, 0, 1.3, 9); } });
        }));
        // Alunos pela planície.
        const ROUPA = ['#4b3f7e', '#5a3a6e', '#35506a', '#6b2f4a'], aluno = (x, z, g, o) => b.em({ x, z, g }, () => L.gente(b, { veste: true, longo: b.acaso() > .5, roupa: b.um(ROUPA), ...o }));
        aluno(-2.6, -9, .6, { faz: 'livro' }); aluno(-1.7, -8.3, -2.3, { faz: 'mesa' }); aluno(3, -16.5, 2.8, { faz: 'solta' }); aluno(-7.2, 5.3, 1.8, { faz: 'conjura' }); aluno(6.8, 8.7, -2, { faz: 'caneca', veste: false }); aluno(25.5, -8, -1.2, { faz: 'livro' }); aluno(1.9, 17, 3, { faz: 'solta' }); aluno(-24.8, 9, 1.4, { faz: 'conjura' });
        for (const [x, z, g] of [[-6.6, 7.2, 2.4], [6.6, -1.2, -.8], [-6.4, -1.4, .8]]) b.em({ x, z, g }, () => { L.banco(b, 1.8); b.caixa(1.8, .45, .06, MAD, X.tabua, 0, .5, -.17); });
        for (const [x, z] of [[-2.4, 33], [2.4, 33], [-2.4, 24.5], [2.4, 24.5], [-2.4, 16.5], [2.4, 16.5], [-2.4, 9.3], [2.4, 9.3], [-2.4, -6.5], [2.4, -6.5], [-2.4, -15.5], [2.4, -15.5]]) b.em({ x, z }, () => { b.torno([[.16, 0], [.16, .12], [.06, .2], [.05, 2.5], [.09, 2.55]], 10, FERRO, X.metal); b.torno([[.09, 2.55], [.15, 2.65], [.13, 2.95], [.03, 3.05]], 8, '#ffd9a0', X.luz); b.torno([[.2, 2.95], [.03, 3.15]], 8, FERRO, X.metal); b.fogo(0, 2.8, 0, .42); b.barra(.3, .3); });

        // ---------- árvores, mato e os balões
        const VERDES = ['#ffffff', '#e8f0c8', '#cfe8c0', '#f0e0ff', '#e4c8f4'], arv = (x, z, s) => { const q = b.um(['CommonTree_1', 'CommonTree_2', 'CommonTree_5']), y = hypot(x, z) > D - 1 ? alt(x, z) - .15 : 0, g = b.acaso() * 6; if (!b.modelo(q, { x, y, z, g, s, cru: true, cor: b.um(VERDES), livre: true })) b.em({ x, y, z }, () => { b.cano([[0, 0, 0], [.1, 2 * s, 0], [0, 3.6 * s, 0]], [.28 * s, .2 * s, .12 * s], '#7a5a3e', X.casca, 7); b.bola(1.9 * s, '#5f8a3c', X.folha, 0, 4.6 * s, 0, [1.2, .9, 1.2], 9); }); };
        for (const [x, z, s] of [[-21, -9, 1.1], [21, -8.5, 1.2], [-6.4, -13.8, .9], [8.5, -15.6, 1], [-21.5, 13.5, 1.2], [21.5, 14, 1.1], [-20.5, 24, 1], [20.5, 24.5, 1.2], [-6, 33.6, .9], [6.2, 33.4, 1], [-20, -24, 1.2], [20.5, -24, 1.1]]) { arv(x, z, s); b.barra(.8, .8, x, z); }
        b.noTeto(() => { for (let i = 0; i < 46; i++) { const g = i * 2.4 + b.acaso() * .4, r = b.entre(D + 3, D + 40); arv(sin(g) * r, cos(g) * r, b.entre(1, 1.9)); } });
        const casa = (x, z) => b.barras.some(q => { const dx = x - q.x, dz = z - q.z; return abs(dx * cos(q.g) - dz * sin(q.g)) < q.l / 2 + .25 && abs(dx * sin(q.g) + dz * cos(q.g)) < q.p / 2 + .25; }), rua = (x, z) => abs(x) < 1.9 || hypot(x, z - 3) < 5.9 || abs(z - 3) < 1.6 && abs(x) < 14 || abs(x) < 9 && [12.5, 20.5, 28.5].some(q => abs(z - q) < 1.1) || abs(z + 13) < 1.2 && abs(x) < 26.5 || abs(abs(x) - 26 - (z + 13) * .113) < 1.3 && z > -14 && z < 19;
        for (let i = 0; i < 26000 && b.relva.length < 17000; i++) { const g = b.acaso() * 2 * PI, r = (D + 8) * b.acaso() ** .62, x = sin(g) * r, z = cos(g) * r; if (rua(x, z) || r < D && casa(x, z)) continue; b.relva.push([x, r > D - 1 ? alt(x, z) : 0, z, b.entre(.55, 1.25), b.acaso()]); }
        if (A.modelo?.('Flower_3_Group')) for (let i = 0; i < 90; i++) { const g = b.acaso() * 2 * PI, r = D * b.acaso() ** .6, x = sin(g) * r, z = cos(g) * r; if (rua(x, z) || casa(x, z)) continue; b.modelo(b.um(['Flower_3_Group', 'Flower_4_Group', 'Clover_1', 'Mushroom_Common', 'Grass_Wispy_Short', 'Fern_1']), { x, z, a: b.entre(.25, .5), g: b.acaso() * 6, livre: true }); }
        for (const [x, z, s] of [[-24, -7, 1.1], [23.5, 11, 1.3], [-14, -17.5, .9], [14.5, 34, 1]]) { b.modelo(b.um(['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3']), { x, y: -.05, z, l: s * 1.6, g: b.acaso() * 6 }); b.barra(s * 1.5, s * 1.5, x, z); }
        b.noTeto(() => { for (let i = 0; i < 24; i++) { const g = i * 2.4, r = 7 + (i * 5 % 30), y = 7 + (i * 7 % 19); b.em({ x: sin(g) * r, y, z: cos(g) * r - 4 }, () => b.balanca(() => { const s = b.entre(.42, .75), c = b.um(['#ffb45a', '#ff8f6a', '#c89aff', '#8ad8ff', '#ffd98a']); b.torno([[.3 * s, 0], [.72 * s, .5 * s], [.85 * s, 1.1 * s], [.6 * s, 1.65 * s], [0, 1.85 * s]], 12, c, X.luz, 0, 0, 0, true); b.fogo(0, .2 * s, 0, s * 1.3, 2, [.5, .28, .1]); })); } });
        b.ponto('baloes', 'Os balões', 'Às 20:02, quem segue Marceline acende um balão e solta. No alto eles viram aurora. ✦ Os que somem de vista em Aedros aparecem aqui.', -6.6, 1.5, 7.2, 1.4, -1.6);

        // ---------- a boca da bolsa, lá no alto, e a corda que desce dela
        b.noTeto(() => b.em({ y: 74, z: 14, i: .12 }, () => {
            const n = 48, borda = (r, y, i, d) => { const t = i / n * 2 * PI, k = r * (1 + d * sin(t * 12)); return [sin(t) * k, y + d * 9 * cos(t * 12), cos(t) * k]; }, per = [[12, 0, 0], [15, -1.6, .03], [21, -.5, .05], [30, 5, .06], [44, 16, .05]];
            for (let k = 1; k < per.length; k++) for (let i = 0; i < n; i++) { const [p, q] = [per[k - 1], per[k]]; b.face(borda(...p.slice(0, 2), i, p[2]), borda(...p.slice(0, 2), i + 1, p[2]), borda(...q.slice(0, 2), i + 1, q[2]), borda(...q.slice(0, 2), i, q[2]), tom(COURO, 1.15 - k * .13), X.livro); }
            b.leque(Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI; return [sin(t) * 12.4, .3, cos(t) * 12.4]; }).reverse(), '#ffcf8a', X.luz);
            b.cano(Array.from({ length: 49 }, (_, i) => { const t = i / 48 * 2 * PI; return [sin(t) * 16.5, -1.9 + .5 * sin(t * 6), cos(t) * 16.5]; }), .55, '#d8b46a', X.pano, 7);
        }));
        b.noTeto(() => b.cano([[.3, 73, 18], [.8, 50, 24], [-.2, 26, 31], [.2, 8, 35], [0, 1, 35.6]], [.3, .16, .08, .05, .05], '#d8b46a', X.pano, 7)); b.bola(.17, '#d8b46a', X.pano, 0, .95, 35.6); b.barra(.3, .3, 0, 35.6);
        b.feixe([[-7, 72, 10], [7, 72, 10], [7, 72, 24], [-7, 72, 24]], [[-3.4, 0, 29], [3.4, 0, 29], [3.4, 0, 37.5], [-3.4, 0, 37.5]], [1, .8, .5], .15);
        b.ponto('corda', 'A corda', '✦ Uma corda desce da boca da bolsa até aqui. Puxe duas vezes e ela puxa de volta.', 0, 1.6, 35.6, 0, -1.8, ['surass/surass/taverna-espadas-e-javalis', 'Subir para a taverna']);

        b.luz(34, 40, 46, '#ffcf9a', 2.7, { queda: 0, alcance: 170, treme: 0, sombra: true }); b.luz(0, 2.6, 5.5, '#b48aff', 7, { alcance: 11, treme: .4 }); b.luz(-12, 2.6, 3, '#ffbf7a', 7, { alcance: 9 }); b.luz(11.2, 2.6, 3, '#ffbf7a', 7, { alcance: 9 }); b.luz(0, 3, -20.5, '#ffc98a', 8, { alcance: 10 });
        b.firmamento = { alto: '#2a2a72', baixo: '#e08a78', sol: [.55, .2, .75] };
        b.entrada = [0, 33.6]; b.olha = [0, 3.6, 0]; b.clima = { ceu: '#a9a4dc', chao: '#7a7048', amb: .74, neblina: ['#b88088', 46, 175], fundo: '#241f4a' };
    };

    // ---------- a oficina de Marceline
    SALAS['bolsa-oficina'] = (b, e, op) => {
        const l = 13, p = 14, h = 5.4;
        comum(b, { parede: ['#8f8a80', X.bloco], piso: ['#7a5a3c', X.tabua], teto: ['#5a4030', X.tabua], vigas: '#3f2a1c' }, l, p, h, { esq: [janela(-2.6, 1.7, 2.3, 1.2, { arco: true, cor: '#d9b8e0' }), janela(2.6, 1.7, 2.3, 1.2, { arco: true, cor: '#d9b8e0' })] }, { frente: [], clima: { amb: .5, ceu: '#c8bce8', chao: '#5a4438' } });
        for (const z of [-2.6, 2.6]) sol(b, -1, -z, 1.7, 1.2, 2.3, l, [1, .74, .72], .2);
        // A bancada comprida do fundo, com o que ela estava montando.
        b.em({ z: -p / 2 + 1 }, () => {
            for (const x of [-3.2, 0, 3.2]) if (!b.modelo(x ? 'Workbench' : 'Workbench_Drawers', { x, l: 3, a: .95, p: 1.1 })) b.em({ x }, () => L.mesa(b, 3, 1.1)); b.barra(9.6, 1.2);
            b.em({ y: .96 }, () => {
                real(b, 'quimica', { x: 3.4, z: -.1, l: 1.7 }); real(b, 'relogio-de-bolso', { x: -.9, z: .25, l: .12 }); real(b, 'bussola', { x: -1.3, z: .2, l: .13 }); real(b, 'martelo', { x: -2.2, z: .2, l: .3, g: .7 }); b.caixa(.5, .035, .38, '#4a2f45', X.livro, .2, 0, .15); b.caixa(.46, .02, .34, '#efe6cb', X.liso, .2, .035, .15);
                L.vela(b, 1.25, 0, 0, .2); L.vela(b, -3.9, 0, -.1, .16); for (let i = 0; i < 7; i++) b.em({ x: -3.3 + b.entre(-.6, .9), z: b.entre(-.1, .4), g: b.acaso() * 6 }, () => b.torno([[.05, 0], [.075, 0], [.075, .02], [.05, .02], [.05, 0]].reverse(), 9, b.um([OURO, '#8a8d95', '#a8683f']), X.ouro));
                // O protótipo: o mesmo planeta, do tamanho de uma maçã, ainda sem anel.
                b.em({ x: 1.9, z: .1 }, () => { b.torno([[.12, 0], [.03, .05], [.03, .2]], 10, OURO, X.ouro); b.bola(.13, '#7a5ab0', X.metal, 0, .36); b.fogo(0, .36, 0, .45, 2, [.3, .14, .5]); });
            });
        });
        b.ponto('bancada', 'A bancada', '✦ Um planeta pequeno, sem o anel, e as peças do anel ao lado, por ordem de tamanho. Falta uma.', 1.9, 1.5, -p / 2 + 1, -.4, 1.7);
        // O quadro de ferramentas e a espingarda dela.
        b.em({ z: -p / 2 }, () => { b.caixa(5.4, 1.7, .06, '#4f3a28', X.tabua, -2.2, 1.7, .03); b.modelo('Peg_Rack', { x: -3.8, y: 2.2, z: .1, l: 1.6 }); for (const [n, x, y, a, r] of [['martelo', -.9, 2.1, .4, 0], ['machado', -1.4, 2, .6, 0], ['escada', 0, 0, 0, 0]].slice(0, 2)) real(b, n, { x, y, z: .12, a, r });
            b.em({ x: -2.5, y: 2.95, z: .14, r: -.06 }, () => { b.em({ r: PI / 2 }, () => { b.rolo(.026, 1.05, '#6b6d75', X.metal, .02, -.95); b.rolo(.026, 1.05, '#6b6d75', X.metal, -.03, -.95); }); b.caixa(.62, .11, .06, '#6a3a22', X.madeira, .1, -.09); chapa(b, [[.35, .02], [.6, -.02], [.95, .01]], [[.35, -.09], [.62, -.13], [.98, -.2]], .055, '#6a3a22', X.madeira); b.cano([[.24, -.08, 0], [.28, -.17, 0], [.36, -.16, 0], [.38, -.07, 0]], .01, OURO, X.ouro, 5); }); });
        b.ponto('espingarda', 'A espingarda', 'A Espingarda de Marceline. ✦ Está limpa, carregada e pendurada fora do alcance de aluno.', -2.5, 3.2, -p / 2 + .2, .2, 2.5);
        // A mesa do projeto M01, com a lousa atrás.
        b.em({ x: 1.6, z: 1, g: .1 }, () => {
            b.torno([[.5, 0], [.5, .08], [.18, .2], [.16, .7], [.5, .82]], 16, '#6b6d75', X.metal); b.caixa(1.05, .1, 2.2, '#b9b2a4', X.marmore, 0, .82); b.caixa(.9, .06, 2, '#4b3f6e', X.pano, 0, .92); b.bola(.22, '#efe7d6', X.pano, 0, 1.02, -.78, [1.4, .4, .8]); b.barra(1.2, 2.4);
            for (const s of [-1, 1]) for (const z of [-.9, .9]) b.em({ x: s * .75, z }, () => { b.torno([[.12, 0], [.03, .06], [.025, 1.75], [.09, 1.8]], 8, OURO, X.ouro); b.torno([[.07, 1.8], [.11, 1.95], [.05, 2.15], [0, 2.3]], 6, s * z > 0 ? '#b48aff' : '#7fd4ff', X.luz); b.fogo(0, 2.02, 0, .42, 2, s * z > 0 ? [.45, .25, .75] : [.2, .5, .7]); b.barra(.25, .25); });
            b.torno([[.72, 0], [.78, .02], [.78, .05], [.72, .05], [.72, 0]].reverse(), 40, OURO, X.ouro, 0, 2.6); b.cano([[0, h, 0], [0, 2.7, 0]], .015, FERRO, X.metal, 4); for (const g of [0, PI / 2]) b.em({ y: 2.62, g }, () => b.caixa(1.46, .03, .03, OURO, X.ouro));
        });
        b.ponto('m01', 'A mesa do projeto M01', 'Em 12 de outubro de 1740, tentando salvar Emily, Marceline criou Emma: o experimento M01. ✦ A mesa veio inteira para dentro da bolsa. Alguém forrou, e alguém trocou o travesseiro.', 1.6, 1.4, 1, -1.5, .4);
        b.em({ x: 5, z: -2.4, g: -.9 }, () => { if (A.modelo?.('lousa')) real(b, 'lousa', { a: 1.95 }, [1.5, .6]); else { b.caixa(1.6, 1.2, .06, '#2c3a34', X.liso, 0, .7); b.barra(1.6, .4); } });
        b.ponto('lousa', 'A lousa', '✦ Uma conta de espaço dobrado, apagada e refeita. No canto, em letra menor: "não pôr uma bolsa dentro da outra". ✦ A frase foi sublinhada três vezes.', 5, 1.7, -2.4, -1.4, 1.1);
        // A poltrona, a caneca ainda quente e os livros que ela deixou.
        b.em({ x: -4.4, z: 3.4, g: 2.1 }, () => { L.tapete(b, 2.8, 2.6, '#4b3f7e', '#c9a3ff'); L.cadeira(b, MAD, 1, '#5a3a6e'); b.em({ x: .95, z: .1 }, () => { L.mesaRedonda(b, .36); L.caneca(b, 0, .785, .05); b.fogo(0, 1.12, .05, .3, 1, [.35, .33, .36]); b.em({ x: -.15, y: .785, z: -.12, g: .5 }, () => b.caixa(.24, .05, .32, '#2f5f63', X.livro)); }); });
        b.ponto('caneca', 'A caneca', 'Uma geração depois da guerra, Marceline está desaparecida. ✦ A caneca ainda está quente. Já estava quente ontem, e na semana passada.', -4.1, 1.2, 2.7, 1.5, .4);
        barda(b, ['livros', 'rolosDePapel', 'livros', 'potes'], 2.6, l / 2 - .02, 3.6, -PI / 2, { a: 2.8 }); barda(b, ['livros', 'caixas', 'livros'], 2.4, l / 2 - .02, .9, -PI / 2, { a: 2.8 });
        b.ponto('manual', 'Os cadernos', 'O diário dela e o manual do projeto M01 moram nesta estante. O livro de alquimia que Norki lhe deu também, com o marca-página que vira monóculo.', l / 2 - .35, 1.9, 3.6, -1.7, 0);
        b.em({ x: -l / 2 + .7, z: -4.6 }, () => { L.barril(b, .9); }); b.em({ x: -5.3, z: -1.4, g: .3 }, () => L.caixote(b, .9)); b.em({ x: -5.2, z: -.2 }, () => L.saco(b)); real(b, 'relogio', { x: 3.6, z: p / 2 - .35, g: PI, a: 2.2 }, [.65, .5]); real(b, 'gato-de-pedra', { x: -3.4, z: p / 2 - .6, g: 2.7, a: .6 }, [.5, .5]);
        for (let i = 0; i < 4; i++) b.em({ x: -1.5 + i * 1.7, y: 3.6 + (i % 2) * .5, z: 4.2 - i * .8 }, () => b.balanca(() => { b.torno([[.1, 0], [.26, .18], [.3, .4], [.2, .6], [0, .68]], 12, ['#ffb45a', '#c89aff', '#8ad8ff', '#ff8f6a'][i], X.luz, 0, 0, 0, true); b.fogo(0, .1, 0, .6, 2, [.4, .25, .15]); }));
        b.luz(1.6, 3.6, .6, '#e0b0ff', 13, { alcance: 13, sombra: true, treme: .2 }); b.luz(-3.6, 2.2, 3.2, '#ffb870', 9, { alcance: 9 }); b.luz(1.2, 2, -p / 2 + 1.7, '#ffc080', 9, { alcance: 9 });
        b.olha = [.6, 1.4, -3];
    };

    // ---------- a escola: o auditório em degraus
    SALAS['bolsa-escola'] = (b, e, op) => {
        const l = 24, p = 21, h = 9.5, cz = -6.4, R0 = 5, PASSO = 1.25, FILAS = 8, ALT = .42, CAL = '#cdc2ab', RT = R0 + PASSO * FILAS, js = [-5, -.6, 3.8].map(u => janela(u, 1.5, 3.6, 4.6, { arco: true, bico: true, cor: '#ffdca0' }));
        comum(b, { parede: [CAL, X.bloco], piso: ['#8a6a48', X.tabua], teto: ['#5a3f28', X.tabua], vigas: '#3f2a1c' }, l, p, h, {}, { frente: [], casca: { rodape: null, vaos: { esq: js.map(j => ({ ...j, u: -j.u })), dir: js, fundo: [], frente: [porta(0, 1.8, 2.9, { y: ALT * FILAS, arco: true, bico: true, cor: '#4a2c1c' })] } }, clima: { amb: .6 } });
        for (const j of js) sol(b, -1, j.u, 1.5, 4.6, 3.6, l, [1, .86, .62], .13);
        const raio = (x, z) => hypot(x, z - cz); b.relevo = (x, z) => { const r = raio(x, z); return r < R0 ? 0 : min(FILAS, Math.ceil((r - R0) / PASSO)) * ALT; };
        const preso = (r, t) => { const x = sin(t) * r, z = cz + cos(t) * r; return [max(-l / 2, min(l / 2, x)), max(-p / 2, min(p / 2, z))]; }, N = 64;
        for (let f = 1; f <= FILAS; f++) for (let i = 0; i < N; i++) {
            const r0 = R0 + (f - 1) * PASSO, r1 = f === FILAS ? 22 : r0 + PASSO, y = f * ALT, [a, c] = [i, i + 1].map(k => (k / N - .5) * 2 * PI), [p0, p1, q0, q1] = [preso(r0, a), preso(r0, c), preso(r1, a), preso(r1, c)];
            b.face([p1[0], y - ALT, p1[1]], [p0[0], y - ALT, p0[1]], [p0[0], y, p0[1]], [p1[0], y, p1[1]], '#5f4630', X.tabua); b.face([p0[0], y, p0[1]], [q0[0], y, q0[1]], [q1[0], y, q1[1]], [p1[0], y, p1[1]], f % 2 ? '#84664a' : '#7c5f44', X.tabua);
        }
        // Bancadas em arco, com três corredores que descem.
        const CORR = [-1.02, 0, 1.02], livre = (t, r) => CORR.every(c => abs(t - c) * r > .95), gente = [];
        for (let f = 1; f < FILAS; f++) { const r = R0 + (f - .34) * PASSO, y = f * ALT, m = max(10, round(r * 3.4 / 1.05)); for (let i = 0; i < m; i++) { const t = (i + .5) / m * 3.3 - 1.65, [x, z] = [sin(t) * r, cz + cos(t) * r]; if (!livre(t, r) || abs(x) > l / 2 - .6 || z > p / 2 - .5) continue; b.em({ x, z, y, g: t + PI }, () => { const w = 3.3 / m * r + .02; b.caixa(w, .07, .4, '#6a4428', X.madeira, 0, .72, .42); b.caixa(w, .72, .05, '#7a5230', X.tabua, 0, 0, .6); b.caixa(w, .06, .36, '#5a3a22', X.madeira, 0, .42, -.12); b.caixa(w, .42, .05, '#5a3a22', X.tabua, 0, .0, -.1); if (b.acaso() > .72) b.caixa(.28, .03, .2, b.um(['#efe6cb', '#6b2b25', '#2c3b5a']), X.livro, b.entre(-.2, .2), .79, .4); b.barra(w, .95, 0, .2); }); gente.push([x, z, y, t]); } }
        for (let k = 0; k < 17; k++) { const [x, z, y, t] = gente[(k * 23 + 5) % gente.length]; b.em({ x: x + sin(t) * .1, z: z + cos(t) * .1, y, g: t + PI }, () => L.gente(b, { pose: 'senta', faz: k % 3 ? 'mesa' : 'livro', longo: k % 2 === 0, veste: false, roupa: b.um(['#4b3f7e', '#5a3a6e', '#35506a', '#6b2f4a']) })); }
        // Lá embaixo: o estrado, a mesa, as lousas e quem dá a aula.
        b.em({ z: -p / 2 }, () => { b.caixa(12, 3.3, .1, '#5a3a22', X.tabua, 0, 1.1, .05); for (const x of [-3.85, 0, 3.85]) b.caixa(3.6, 2.8, .06, '#24332d', X.liso, x, 1.35, .13); b.caixa(12.2, .12, .3, MAD, X.madeira, 0, 1.05, .2);
            // A aula de hoje, em giz: um espaço dobrado dentro do outro.
            const giz = (pts, c = '#e8e6dc') => b.cano(pts.map(([x, y]) => [x, y, .175]), .013, c, X.luz, 4), roda = (x, y, r, c) => giz(Array.from({ length: 21 }, (_, i) => [x + cos(i / 20 * 2 * PI) * r, y + sin(i / 20 * 2 * PI) * r]), c);
            for (const [r, d] of [[1.05, 0], [.72, .12], [.45, .2], [.24, .24], [.1, .26]]) roda(-3.85 + d, 2.75 - d * .4, r); giz([[-.9, 3.6], [-1.3, 2.7], [-1.1, 1.8], [0, 1.6], [1.1, 1.8], [1.3, 2.7], [.9, 3.6]], '#f0c070'); giz([[-.9, 3.6], [-.35, 3.45], [.35, 3.45], [.9, 3.6]], '#f0c070'); for (const x of [-.6, 0, .6]) giz([[x, 3.3], [x * .8, 2.6], [x * .5, 2]], '#b8d8e8'); for (let k = 0; k < 6; k++) giz([[2.5, 3.7 - k * .38], [2.5 + 1.4 + (k * 7 % 5) * .25, 3.7 - k * .38]]); giz([[2.5, 1.45], [5.2, 1.45]], '#f0a0a0');
            b.marca(op.simbolo, 0, 6.6, .06, 2.4, '#8a6ab0', .5); for (const x of [-7.6, 7.6]) b.em({ x }, () => L.estandarte(b, op.simbolo, '#3d2f6e', 1.6, 4, 3.6)); });
        b.em({ z: cz - 1.9 }, () => { b.caixa(2.8, .9, .8, '#5a3a22', X.tabua); b.caixa(3, .07, .95, MAD, X.madeira, 0, .9); b.barra(3, 1); b.em({ y: .97 }, () => { real(b, 'bussola', { x: -.4, l: .16 }); b.modelo('Bag', { x: .75, a: .5, cor: '#d9b48a' }) || b.torno([[0, 0], [.2, .01], [.26, .14], [.16, .4], [.1, .46], [.15, .54]], 12, COURO, X.livro, .75, 0, 0, true); b.caixa(.36, .06, .28, '#6b2b25', X.livro, -1); L.vela(b, -1.35, 0, .1, .2); }); });
        b.em({ x: -.5, z: cz + .1 }, () => L.gente(b, { veste: true, roupa: '#3f2f63', faz: 'conjura', cabelo: '#8f8a85', s: 1.04 }));
        real(b, 'lousa', { x: 5.2, z: cz - 1.4, g: -.7, a: 1.9 }, [1.5, .6]); b.em({ x: -5, z: cz - 1.2 }, () => { b.torno([[.3, 0], [.25, .08], [.05, .14], [.05, .75], [.22, .85]], 12, ESC, X.madeira); b.bola(.42, '#3f6f7f', X.livro, 0, 1.25, 0, [1, 1, 1], 20); b.em({ y: 1.25, r: .4 }, () => b.torno([[.47, -.02], [.49, 0], [.47, .02], [.45, 0], [.47, -.02]].reverse(), 28, OURO, X.ouro)); b.barra(.9, .9); });
        for (const [x, z, f, s] of [[0, -3.6, 26, true], [-5.2, 2.4, 13], [5.2, 2.4, 13]]) b.em({ x, z }, () => L.lustre(b, z < 0 ? 6.2 : 6.6, 1.3, 14, f, true, s));
        b.entrada = [0, p / 2 - 1.1]; b.olha = [0, 1.2, cz - 1]; b.clima = { ceu: '#e0d6e8', chao: '#6b5138', amb: .66 };
        b.ponto('aula', 'Quem dá a aula', '✦ Hoje é espaço dobrado, primeira parte. A voz chega igual à última fileira: a sala foi feita para isso, e a turma do fundo ainda não descobriu.', -.5, 2.15, cz + .1, 1.6, 2);
        b.ponto('mesa', 'A bolsa em cima da mesa', '✦ Material de aula. É uma bolsa comum, das que cabem pouco mais de sessenta e quatro pés cúbicos. ✦ Aqui dentro, abrir uma dessas é a única regra que expulsa.', .75, 1.7, cz - 1.9, .4, 2.1);
        b.ponto('fileiras', 'As fileiras', 'O auditório desce em degraus até o professor, como nas faculdades. ✦ Os nomes riscados na madeira são de turmas que ainda não chegaram.', 1.5, 5 * ALT + 1.1, cz + 10.3, -1.5, 0);
        b.ponto('lousas', 'A lousa', '✦ Cinco círculos, um dentro do outro, e uma bolsa por cima. A linha vermelha embaixo diz onde a conta sempre dá errado.', -3.85, 2.9, -p / 2 + .3, .6, 2);
    };

    // ---------- um chalé, com as duas camas
    SALAS['bolsa-chale'] = (b, e, op) => {
        const l = 7.6, p = 7.4, h = 3.6;
        comum(b, { parede: ['#8a6442', X.tabua], piso: ['#7a5638', X.tabua], teto: ['#6b4a2e', X.tabua], vigas: '#4a2f1c' }, l, p, h, { fundo: [janela(0, 1.6, 1.5, 1.1, { cor: '#c8a8d8' })], dir: [janela(.6, 1.2, 1.2, 1.2, { cor: '#e0b0a8' })] }, { frente: [], clima: { amb: .56 } });
        b.feixe([[-.8, 2.6, -p / 2], [.8, 2.6, -p / 2], [.8, 1.1, -p / 2], [-.8, 1.1, -p / 2]], [[-1, 0, -.6], [1.4, 0, -.6], [1.2, 0, -2.4], [-.8, 0, -2.4]], [.95, .72, .8], .2);
        b.em({ x: -l / 2 + .85, z: -p / 2 + 1.35 }, () => L.cama(b, '#4b3f7e')); b.em({ x: l / 2 - .85, z: -p / 2 + 1.35 }, () => L.cama(b, '#8a3f4a'));
        b.em({ z: -p / 2 + .55 }, () => { L.mesa(b, 2.4, .8); b.em({ y: .79 }, () => { L.vela(b, 0, 0, -.1, .2); b.em({ x: -.6, z: .05, g: .2 }, () => b.caixa(.4, .03, .28, '#4a2f45', X.livro).caixa(.36, .02, .25, '#efe6cb', X.liso, 0, .03)); for (let i = 0; i < 4; i++) b.caixa(.26, .05, .2, b.um(['#6b2b25', '#28483d', '#2c3b5a']), X.livro, .7, i * .052, -.1); real(b, 'relogio-de-bolso', { x: .25, z: .15, l: .09 }); }); b.em({ x: -.5, z: .95, g: PI }, () => L.cadeira(b)); });
        b.em({ x: -l / 2, z: 1.2, g: PI / 2 }, () => L.estante(b, 1.8, 2, ['livros', 'potes', 'caixas'])); b.em({ x: l / 2, z: 2.3, g: -PI / 2 }, () => L.lareira(b, '#8d8478', true, 12)); L.tapete(b, 2.6, 2.4, '#5b3f73', '#d9b46a');
        b.em({ x: l / 2 - .85, z: .25, g: .1 }, () => L.bau(b)); b.em({ x: -l / 2 + .85, z: 0 }, () => L.bau(b)); real(b, 'cavaquinho', { x: -l / 2 + .28, y: .02, z: 2.6, g: PI / 2, a: .75, i: -.14 }); real(b, 'xadrez', { x: .3, y: .02, z: .2, l: .5, g: .3 });
        b.em({ x: -1.3, z: .5, g: 1.9 }, () => L.gente(b, { pose: 'pe', faz: 'livro', roupa: '#4b3f7e', longo: true }));
        for (let i = 0; i < 3; i++) b.em({ x: [-2.9, 2.6, .5][i], y: [2.5, 2.7, 2.9][i], z: [2.4, -1.4, 1.6][i] }, () => b.balanca(() => { b.torno([[.07, 0], [.19, .13], [.22, .3], [.14, .44], [0, .5]], 12, ['#ffb45a', '#8ad8ff', '#c89aff'][i], X.luz, 0, 0, 0, true); b.fogo(0, .1, 0, .4, 2, [.4, .25, .15]); }));
        b.luz(0, 2.7, .4, '#ffc890', 8, { alcance: 9, treme: .4 });
        b.ponto('camas', 'As duas camas', '✦ Uma está arrumada com esquadro. A outra é de quem dorme até o sino.', -l / 2 + .85, 1.1, -p / 2 + 1.35, 1.4, .6); b.ponto('escrivaninha', 'A lição de casa', '✦ "Descreva três coisas que não se deve guardar numa bolsa sem fundo." A resposta tem quatro, e a quarta é "outra bolsa".', -.6, 1.25, -p / 2 + .6, .9, 1.6); b.ponto('balao', 'O balão no teto', '✦ Entrou pela janela na noite passada. A luz ainda não acabou, então ninguém teve coragem de soltar.', .5, 2.9, 1.6, .4, .9);
    };

    // ---------- as casas com propósito: as salas de sempre, com os textos daqui
    const T = (dono, oferta, gancho, quando) => ({ dono: `✦ ${dono}`, oferta: `✦ ${oferta}`, gancho: `✦ ${gancho}`, quando: `✦ ${quando}` });
    const CASAS = {
        taverna: [{}, T('Serve no balcão alguém que já foi aluno e nunca quis ir embora.', 'Uma caneca por hora, à vontade. Ela não esvazia, mas quem bebe sim.', 'Uma mesa fica sempre posta para onze.', 'Abre quando a aula acaba. Fecha quando a aula começa.')],
        forja: [{ armas: true }, T('Conserta de tudo, menos o que a dona da oficina quebrou de propósito.', 'Amolar, soldar, desamassar. Alma de espada se cobra à parte.', 'Uma lâmina encomendada espera na parede há mais tempo do que a forja existe.', 'O fogo não apaga. Quem apaga é o ferreiro, e volta de manhã.')],
        botica: [{}, T('Quem atende prova uma gota de cada frasco antes de vender.', 'Poção de cura, tinta que some e xarope para tosse de dragão.', 'O caldeirão do canto está na mesma receita desde o começo do semestre.', 'Aberta em dia de prova, por precaução.')],
        padaria: [{}, T('Amassa o pão de olhos fechados e reclama de quem compara.', 'Pão, torta e um biscoito em forma de planeta que vende antes do almoço.', 'Alguém leva seis pães toda noite e deixa a conta em moeda de outro mundo.', 'Abre antes do sol, se é que aquilo é um sol.')],
        biblioteca: [{}, T('Sabe onde está cada livro, inclusive os que ainda não voltaram.', 'Dois livros por aluno, sete dias.', 'Uma ficha de empréstimo está em nome de Marceline, e a data não bate com nenhum calendário.', 'Silêncio o dia todo. À noite os livros conversam.')],
        banho: [{ tanques: 3 }, T('Entrega a toalha e guarda os óculos.', 'Três tanques: morno, quente e o que ninguém explica.', 'No fundo do tanque maior dá para ver outro teto.', 'Lotado depois da aula de forja.')]
    };
    for (const [id, [o, textos]] of Object.entries(CASAS)) SALAS[`bolsa-${id}`] = (b, e, op) => { SALAS[id](b, ESTILOS.Capital, { ...op, ...o, gente: true }); b.textos = textos; if (id === 'biblioteca') b.lugares.gancho[3] = 1.1; b.clima.ceu = '#cfc4e4'; };
})(typeof window === 'undefined' ? globalThis : window);
