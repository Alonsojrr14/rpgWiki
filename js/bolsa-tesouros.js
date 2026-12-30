// A casa Bolsa, que não acaba, e os quartos dela: o cofre, as armaduras, as armas, os Tesouros Sagrados e o resto do que Marceline guardou.
// Os Tesouros Sagrados são de Nanatsu no Taizai, de Nakaba Suzuki. A peça é redesenhada aqui; medida que não tem fonte publicada é proporção e está dita na placa.
(function (raiz) {
    const A = raiz.Aedros, X = A.MATERIAS, L = A.PECAS_DE_DENTRO, tom = A.tomDe, { SALAS, comum, porta } = A.OFICINA_DE_SALAS, chapa = A.chapaDeDentro;
    const { PI, sin, cos, min, max, floor, hypot, abs, exp, round } = Math;
    const OURO = '#c69a4a', MAD = '#7a5230', ESC = '#523420', FERRO = '#4a4a4e', ACO = '#b4bcc8', R = A.BOLSA;
    const real = (b, nome, o, barra) => L.objeto?.(b, nome, o, barra), volta = (b, x, y, z) => { b.pontos.at(-1).volta = b.onde(x, y, z); };
    const curva = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

    // ---------- a casa sem fim: um corredor que se repete de 28 em 28 metros, e andares iguais para cima e para baixo
    const QUARTOS = [
        ['cofre', 'O cofre', 'two-coins', '#8a6a1e', 'O banco: ouro, platina, prata, cobre e electro.', -1, 10.5], ['armaduras', 'Armaduras', 'breastplate', '#4a5668', 'Toda armadura que passou pela bolsa, montada em pé.', 1, 10.5],
        ['armas', 'Armas', 'crossed-swords', '#7a2f2a', 'Lâmina, haste, impacto e distância.', -1, 3.5], ['sagrados', 'Tesouros Sagrados', 'star-altar', '#5a3f86', 'As sete armas dos Sete Pecados Capitais, em tamanho real.', 1, 3.5],
        ['pocoes', 'Poções', 'health-potion', '#2f6b5a', 'Poção, óleo e veneno, separados pela cor do lacre.', -1, -3.5], ['livros', 'Livros e mapas', 'spell-book', '#2f4a6a', 'O que não pode ficar na biblioteca de empréstimo.', 1, -3.5],
        ['roupas', 'Roupas', 'hood', '#7a3f6a', 'Capa, bota, chapéu e tecido em rolo.', -1, -10.5], ['reliquias', 'Curiosidades', 'crystal-eye', '#6a5a2f', 'O que não coube em nenhuma outra categoria.', 1, -10.5]
    ];
    // Prateleira cheia, em caixas baratas: há centenas delas e quase todas são vistas de longe.
    const cheia = (b, l, a, n, cor = MAD) => {
        const f = a / n, p = .42;
        b.face([-l / 2, 0, .03], [l / 2, 0, .03], [l / 2, a, .03], [-l / 2, a, .03], tom(cor, .4), X.tabua); for (const s of [-1, 1]) b.caixa(.08, a + .1, p, ESC, X.madeira, s * l / 2, 0, p / 2); b.caixa(l + .2, .14, p + .1, ESC, X.madeira, 0, a, p / 2);
        for (let i = 0; i < n; i++) {
            b.caixa(l, .05, p - .02, cor, X.madeira, 0, i * f, p / 2);
            for (let x = -l / 2 + .12; x < l / 2 - .3;) {
                const w = b.entre(.22, .62), q = b.acaso(), t = min(w, l / 2 - .1 - x), y = i * f + .05, c = x + t / 2, alto = f - .14;
                if (q < .45) b.caixa(t - .03, alto * b.entre(.62, .95), .24, b.um(['#6b2b25', '#28483d', '#2c3b5a', '#7a5a2a', '#4a2f45', '#8a7a5a']), X.livro, c, y, .2);
                else if (q < .62) b.caixa(t - .05, alto * b.entre(.35, .75), .3, b.um(['#8a6540', '#6d4c30', '#a07a4c']), X.tabua, c, y, .2);
                else if (q < .8) { const r = min(.13, t * .4), h = alto * b.entre(.55, .9); b.torno([[r * .6, 0], [r, h * .4], [r * .4, h * .8], [r * .6, h]], 6, b.um(['#b9603f', '#3f7d86', '#d8c9a8', '#6a5a8a', '#4f7a55']), X.metal, c, y, .2, true); }
                else if (q < .93) { const r = min(.12, t * .35); b.torno([[r * .7, 0], [r * .2, .05], [r * .2, alto * .35], [r, alto * .55], [r * .9, alto * .7]], 6, OURO, X.ouro, c, y, .2, true); }
                x += t + .03;
            }
        }
    };
    SALAS['bolsa-casa'] = (b, e, op) => {
        const P = 28, W = 8, V = 3, H = 5.2, PISO = '#8a6a48', PAREDE = '#8a6a50', CLARA = '#d8c49a', ponte = z => abs(((z % 14) + 14) % 14 - 7) < 1.2;
        b.volta = P; b.passoDaLuz = 7; b.semTopo = true;
        b.sala = { l: W * 2, p: P * 3, h: 8, livre: true, dentro: (x, z) => abs(x) < W - .1 && abs(z) < P * 1.5 - .1 && (abs(x) > V + .1 || ponte(z)) };
        const andar = (y, k) => {
            const perto = k === 0;
            for (const s of [-1, 1]) {
                const x0 = s > 0 ? V : -W, x1 = s > 0 ? W : -V;
                b.face([x0, y, P / 2], [x1, y, P / 2], [x1, y, -P / 2], [x0, y, -P / 2], PISO, X.tabua, true); b.face([x0, y - .4, -P / 2], [x1, y - .4, -P / 2], [x1, y - .4, P / 2], [x0, y - .4, P / 2], tom(PISO, .7), X.tabua, true);
                b.em({ x: s * V, y, g: -s * PI / 2 }, () => { b.face([-P / 2, -.4, 0], [P / 2, -.4, 0], [P / 2, 0, 0], [-P / 2, 0, 0], ESC, X.madeira); b.caixa(P, .16, .12, OURO, X.ouro, 0, -.3, .02); });
                // O guarda-corpo, aberto onde há ponte.
                for (const c of [-14, 0, 14]) { const [a, d] = c < 0 ? [-14, -8.2] : c > 0 ? [8.2, 14] : [-5.8, 5.8], m = (a + d) / 2, w = d - a; b.caixa(.12, .09, w, '#6a4428', X.madeira, s * (V + .08), y + 1, m); b.caixa(.08, .06, w, '#6a4428', X.madeira, s * (V + .08), y + .1, m); if (perto) for (let z = a + .2; z < d; z += .5) b.torno([[.03, .1], [.06, .4], [.035, 1]], 4, '#7a5230', X.madeira, s * (V + .08), y, z, true); else b.caixa(.05, .05, w, '#6a4428', X.madeira, s * (V + .08), y + .55, m); }
                // Colunas e arcos na beira do vão.
                for (const z of [-14, -10.5, -3.5, 0, 3.5, 10.5].filter((_, i) => perto || i % 2 === 0)) b.torno(perto ? [[.26, 0], [.26, .3], [.17, .42], [.15, H - 1.3], [.3, H - .8], [.32, H - .4]] : [[.2, 0], [.16, H - 1.3], [.32, H - .4]], perto ? 9 : 5, CLARA, X.marmore, s * (V + .34), y, z, true);
                b.em({ x: s * W, y, g: -s * PI / 2 }, () => {
                    if (perto) return;
                    b.face([-P / 2, 0, 0], [P / 2, 0, 0], [P / 2, H - .4, 0], [-P / 2, H - .4, 0], tom(PAREDE, .55), X.tabua);
                    for (let i = 0; i < 8; i++) b.em({ x: -P / 2 + 1.75 + i * 3.5 }, () => { b.face([-1.83, 0, .3], [-1.67, 0, .3], [-1.67, H - .5, .3], [-1.83, H - .5, .3], ESC, X.madeira); for (let j = 0; j < 4; j++) { b.face([-1.65, .28 + j * 1.02, .31], [1.65, .28 + j * 1.02, .31], [1.65, .36 + j * 1.02, .31], [-1.65, .36 + j * 1.02, .31], MAD, X.madeira); for (let x = -1.6; x < 1.3;) { const w = b.entre(.6, 1.4), h = b.entre(.5, .85); b.face([x, .36 + j * 1.02, .26], [min(1.6, x + w), .36 + j * 1.02, .26], [min(1.6, x + w), .36 + j * 1.02 + h, .26], [x, .36 + j * 1.02 + h, .26], b.um(['#6b2b25', '#28483d', '#2c3b5a', '#7a5a2a', '#c69a4a', '#4a2f45', '#a07a4c', '#6a5a8a']), b.acaso() > .3 ? X.livro : X.metal); x += w + .06; } } });
                });
            }
            for (const z of [-7, 7]) { b.caixa(V * 2, .3, 2.5, PISO, X.tabua, 0, y - .3, z); for (const s of [-1, 1]) { b.caixa(V * 2 + .5, .09, .12, '#6a4428', X.madeira, 0, y + 1, z + s * 1.25); b.caixa(V * 2 + .5, .06, .08, '#6a4428', X.madeira, 0, y + .55, z + s * 1.25); } b.cano([[-V, y - 1.6, z], [-V * .5, y - .6, z], [0, y - .32, z], [V * .5, y - .6, z], [V, y - 1.6, z]], .16, ESC, X.madeira, 5); }
            for (const z of [-10.5, -3.5, 3.5, 10.5]) for (const s of [-1, 1]) { b.torno([[.1, 0], [.16, .1], [.13, .42], [.03, .52]], perto ? 7 : 4, '#ffcf8a', X.luz, s * (V + .34) + s * .38, y + 2.7, z, true); if (perto) b.cano([[s * (V + .34), y + 3.4, z], [s * (V + .72), y + 3.45, z], [s * (V + .72), y + 3.2, z]], .02, OURO, X.ouro, 4); if (perto) b.fogo(s * (V + .72), 2.95, z, .55); }
        };
        for (const c of [0, -1, 1]) b.em({ z: c * P }, () => {
            b.semear(1739);
            for (let k = -3; k <= 4; k++) andar(k * H, k);
            // O andar por onde se anda: oito portas, e entre elas as prateleiras.
            for (const s of [-1, 1]) b.em({ x: s * W, g: -s * PI / 2 }, () => {
                const daqui = QUARTOS.filter(q => q[5] === s).map(q => ({ q, u: q[6] * s })); b.sorteDaPorta = 1;
                L.parede(b, P, H - .4, PAREDE, X.tabua, daqui.map(({ u, q }) => porta(u, 1.7, 2.9, { arco: true, cor: q[3] })));
                for (const { u, q: [id, nome, icone, cor, texto] } of daqui) b.em({ x: u }, () => {
                    b.caixa(.22, 3.3, .3, CLARA, X.marmore, -1.05); b.caixa(.22, 3.3, .3, CLARA, X.marmore, 1.05); b.caixa(2.6, .26, .42, CLARA, X.marmore, 0, 3.3, .1); b.caixa(1.25, 1.25, .1, cor, X.pano, 0, 3.58, .06); b.marca(icone, 0, 4.2, .13, .92, '#ffdf9a', .8); L.tapete(b, 1.9, 1.5, cor);
                    if (!c) { b.ponto(id, nome, texto, 0, 1.85, .2, 0, 1.9, [`${R}-${id}`, 'Abrir a porta']); volta(b, 0, 1.5, 9); }
                });
                for (const u of [-14, -7, 0, 7]) b.em({ x: u }, () => { cheia(b, 4.2, 3.7, 5); b.barra(4.3, .5, 0, .25); });
            });
            // Coisas que boiam no vão, à espera de alguém dizer o que são.
            const BOIA = [['bau', 1, 1.2, -12], ['cabeca-de-cavalo', .7, 2.6, -10.2], ['relogio', 2.2, .4, -3.6], ['gato-de-pedra', .7, 3, -1.6], ['estatua', 1.7, -1.2, .6], ['xadrez', .13, 2.7, 1.2], ['elefante', .6, 1.1, 4.3], ['roca', 1.2, 2.9, 10.4], ['espelho', 1.4, .9, 12.2], ['lanterna', .5, 3.3, -13.2], ['canhao', 1.1, -2, 11]];
            for (const [n, a, y, z] of BOIA) b.em({ x: b.entre(-1.5, 1.5), y, z, g: b.acaso() * 6, r: b.entre(-.4, .4), i: b.entre(-.3, .3) }, () => { if (A.modelo?.(n)) b.modelo(n, { a, livre: true }); else b.caixa(.6, .6, .6, OURO, X.ouro); });
            for (let i = 0; i < 18; i++) { const y = b.entre(-9, 15), z = b.entre(-14, 14); if (abs(((z % 14) + 14) % 14 - 7) > 1.6 || y > 4 || y < -2) b.em({ x: b.entre(-2.2, 2.2), y, z, g: b.acaso() * 6, r: b.acaso() * 6 }, () => i % 3 ? b.caixa(b.entre(.2, .5), b.entre(.06, .4), b.entre(.2, .5), b.um(['#6b2b25', '#2c3b5a', '#8a6540', '#c69a4a']), X.livro) : b.bola(b.entre(.12, .3), b.um(['#c69a4a', '#7a5ab0', '#3f7d86']), X.metal, 0, 0, 0, [1, 1, 1], 8)); }
            // A saída é uma porta em pé no meio da ponte, sem parede nenhuma em volta.
            b.em({ z: -7 }, () => { for (const x of [-.72, .72]) b.caixa(.2, 2.7, .3, ESC, X.madeira, x); b.caixa(1.9, .24, .36, ESC, X.madeira, 0, 2.62); b.face([-.62, 0, .02], [.62, 0, .02], [.62, 2.6, .02], [-.62, 2.6, .02], '#e8b0a0', X.luz); b.face([.62, 0, -.02], [-.62, 0, -.02], [-.62, 2.6, -.02], [.62, 2.6, -.02], '#e8b0a0', X.luz); b.marca(op.simbolo, 0, 3.15, .02, .6, '#ffdf9a', .9); b.fogo(0, 1.4, .15, 2.2, 2, [.3, .16, .14]); b.fogo(0, 1.4, -.15, 2.2, 2, [.3, .16, .14]); b.barra(1.7, .3); if (!c) b.ponto('saida', 'A porta de saída', '✦ Fica em pé no meio da ponte, sem parede nenhuma. Quem desiste de achar o fim do corredor passa por ela de novo em vinte e oito metros.', 0, 1.6, .1, 0, 1, [`${R}&em=casa`, 'Voltar à planície']); });
        });
        for (let i = 0; i < 6; i++) b.luz(0, 3.1, i * 7, '#ffc88a', 17, { alcance: 15, treme: 0 });
        b.entrada = [0, 6.7]; b.olha = [0, 1.5, -8]; b.clima = { ceu: '#d8b890', chao: '#7a5a40', amb: .6, neblina: ['#4a3220', 7, 27.5], fundo: '#4a3220' };
        b.ponto('vao', 'O vão', '✦ Os andares se repetem para cima e para baixo, e o corredor para a frente e para trás. Alguém soltou uma moeda aqui para ouvir bater no fundo. Ainda está ouvindo.', 0, .9, 5.6, 0, .9);
    };

    // ---------- o cofre
    SALAS['bolsa-cofre'] = (b, e, op) => {
        const l = 26, p = 28, h = 16, B = 8.2, Y = 5, ACOE = '#7d8590';
        // Montes de metal: [x, z, altura, largura, cor, tipo da moeda]
        const MONTES = [[-1.5, -8.6, 4.6, 5.2, '#e0a83a', 0], [8.8, -9.2, 3.4, 3.4, '#cdd3dc', 1], [-9.8, -7, 3, 3.2, '#a9b2bf', 2], [-9.6, 2.6, 2.3, 2.9, '#b96f42', 3], [5.2, -1.6, 1.7, 2.6, '#cdb46c', 4]];
        const f = (x, z) => { let y = 1.45 + .34 * sin(x * .42 + 1.1) * cos(z * .36) + .2 * sin(x * .83 + z * .57) + .1 * sin(x * 1.9 - z * 1.3); for (const [a, c, q, w] of MONTES) y += q * exp(-((x - a) ** 2 + (z - c) ** 2) / (w * w)); return y; };
        const qual = (x, z) => { let m = null, v = .36; for (const q of MONTES) { const k = exp(-((x - q[0]) ** 2 + (z - q[1]) ** 2) / (q[3] * q[3] * .9)); if (k > v) { v = k; m = q; } } return m; };
        b.relevo = (x, z) => z < B ? f(x, z) : 0;
        const nor = v => { const d = .15; return [v[0] - (f(v[0] + d, v[2]) - f(v[0] - d, v[2])), v[1] + 2 * d, v[2] - (f(v[0], v[2] + d) - f(v[0], v[2] - d))]; }, G = .5;
        for (let x = -l / 2; x < l / 2; x += G) for (let z = -p / 2; z < B; z += G) { const z1 = min(B, z + G), m = qual(x + G / 2, z + G / 2); b.face([x, f(x, z1), z1], [x + G, f(x + G, z1), z1], [x + G, f(x + G, z), z], [x, f(x, z), z], m ? m[4] : '#e0a83a', X.moedas, false, [x, -z], nor); }
        // As paredes são chapas de aço rebitadas.
        for (const [x, z, g, c] of [[0, -p / 2, 0, l], [-l / 2, 0, PI / 2, p], [l / 2, 0, -PI / 2, p], [0, p / 2, PI, l]]) b.em({ x, z, g }, () => { L.parede(b, c, h, ACOE, X.metal, g === PI ? [{ u: 0, l: 3.4, a: 3.8, y: Y, tipo: 'vazio' }] : []); for (let u = -c / 2; u <= c / 2 + .1; u += c / 6) { if (g === PI && abs(u) < 2) continue; b.caixa(.34, h, .2, tom(ACOE, .75), X.metal, u, 0, .1); for (let y = 1; y < h; y += 1.1) b.bola(.06, tom(ACOE, 1.2), X.metal, u, y, .22, [1, 1, .6], 6); } for (const y of [5.4, 10.6]) if (g !== PI) b.caixa(c, .34, .2, tom(ACOE, .75), X.metal, 0, y, .1); });
        b.noTeto(() => { b.face([-l / 2, h, -p / 2], [l / 2, h, -p / 2], [l / 2, h, p / 2], [-l / 2, h, p / 2], tom(ACOE, .6), X.metal); for (const z of [-9, -3, 3, 9]) b.caixa(l, .5, .4, tom(ACOE, .5), X.metal, 0, h - .5, z); });
        // A sacada por onde se entra, com a escada que some dentro do ouro.
        b.face([-l / 2, 0, B], [l / 2, 0, B], [l / 2, Y - .4, B], [-l / 2, Y - .4, B], '#6a7078', X.metal); b.em({ z: (B + p / 2) / 2 }, () => { b.caixa(l, .4, p / 2 - B, '#8d8478', X.laje, 0, Y - .4); b.sobe(l, p / 2 - B, Y); }); b.caixa(l, .2, .16, OURO, X.ouro, 0, Y - .32, B);
        const DEG = 17, PASSO = .42, ex = l / 2 - 1.5; for (let i = 0; i < DEG; i++) { const y = Y - (i + 1) * (Y - .6) / DEG, z = B - (i + .5) * PASSO; b.caixa(2.4, .12, PASSO + .03, '#6d737c', X.metal, ex, y - .12, z); b.sobe(2.4, PASSO + .04, y, ex, z); } for (const s of [-1, 1]) b.cano([[ex + s * 1.2, Y + .95, B], [ex + s * 1.2, 1.55, B - DEG * PASSO]], .04, OURO, X.ouro, 6); b.barra(.12, DEG * PASSO, ex - 1.25, B - DEG * PASSO / 2);
        const grade = (x0, x1) => { b.caixa(x1 - x0, .07, .07, OURO, X.ouro, (x0 + x1) / 2, Y + 1, B + .12); b.caixa(x1 - x0, .04, .04, OURO, X.ouro, (x0 + x1) / 2, Y + .5, B + .12); for (let x = x0; x <= x1 + .01; x += (x1 - x0) / max(1, round((x1 - x0) / 1.2))) b.rolo(.035, 1, OURO, X.ouro, x, Y, B + .12, 7); b.barra(x1 - x0, .1, (x0 + x1) / 2, B + .12); };
        grade(-l / 2 + .1, -4.1); grade(-2.7, ex - 1.25);
        // A prancha.
        b.caixa(1.1, .1, 5.4, '#c9563f', X.tabua, -3.4, Y + .06, B - 1.2); for (let i = 0; i < 9; i++) b.caixa(1.12, .012, .1, '#efe6cb', X.liso, -3.4, Y + .16, B - 3.7 + i * .3); b.caixa(1.3, .3, .3, FERRO, X.metal, -3.4, Y - .2, B + .1); b.sobe(1.1, 5.4, Y + .16, -3.4, B - 1.2);
        b.mergulho = { de: [-3.4, B - 3.7], ate: [-3.2, -.4] };
        // O medidor de profundidade, na parede da esquerda.
        b.em({ x: -l / 2, z: 1.5, g: PI / 2 }, () => { b.caixa(1, 10, .12, '#efe6cb', X.liso, 0, 1, .24); for (let i = 0; i <= 50; i++) b.caixa(i % 5 ? .28 : .6, .035, .02, i % 10 ? '#2a2320' : '#a03030', X.liso, i % 5 ? .32 : .16, 1.1 + i * .195, .31); b.em({ x: -.75, y: f(-l / 2 + 1, 1.5), z: .34 }, () => b.leque([[-.3, -.2, 0], [.42, 0, 0], [-.3, .2, 0]], '#c03a2a', X.luz)); });
        // A porta do cofre, aberta, redonda, da espessura de uma parede.
        b.em({ y: Y, z: p / 2 }, () => { b.face([1.7, 0, .3], [-1.7, 0, .3], [-1.7, 3.8, .3], [1.7, 3.8, .3], '#e8c89a', X.luz); b.em({ x: 3.7, y: 2.05, z: -.7, g: PI + .25 }, () => b.em({ i: PI / 2 }, () => { b.torno([[1.95, -.3], [1.95, .1], [1.7, .2], [1.7, .32], [1.35, .32], [1.3, .24], [0, .24]], 44, '#9aa2ae', X.metal); b.torno([[0, -.3], [1.95, -.3]], 44, '#7d8590', X.metal); for (let i = 0; i < 12; i++) b.em({ g: i / 12 * 2 * PI }, () => { b.rolo(.09, .12, OURO, X.ouro, 0, .3, 1.52, 9); b.em({ y: -.1, z: 1.9, i: PI / 2 }, () => b.rolo(.1, .3, '#c9d0da', X.metal, 0, 0, 0, 9)); }); b.torno([[.72, .5], [.8, .56], [.72, .62], [.64, .56], [.72, .5]].reverse(), 32, OURO, X.ouro); for (let i = 0; i < 5; i++) b.em({ g: i / 5 * 2 * PI }, () => { b.caixa(.09, .09, .95, OURO, X.ouro, 0, .51, .47); b.bola(.11, OURO, X.ouro, 0, .56, .98, [1, 1, 1], 9); }); b.rolo(.2, .5, OURO, X.ouro, 0, .22, 0, 16); })); b.barra(3.6, 1.5, 3.7, -.6); for (const s of [-1, 1]) b.caixa(.4, 4, .5, OURO, X.ouro, s * 1.9, 0, -.2); b.caixa(4.2, .4, .5, OURO, X.ouro, 0, 3.9, -.2); });
        // As moedas que têm corpo. Embaralhadas, porque o celular leva só as primeiras.
        const solta = (x, z, y, t, deita = .55) => b.moedas.push([x, y, z, b.entre(-deita, deita), b.entre(-deita, deita), b.acaso() * 6, t]);
        for (let i = 0; i < 13500; i++) { const k = b.acaso(), z = B - .1 - (p / 2 + B - .2) * (k * .55 + k * k * .45), x = b.entre(-l / 2 + .1, l / 2 - .1), m = qual(x, z), t = m && b.acaso() < .9 ? m[5] : b.um([0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4]); solta(x, z, f(x, z) + b.entre(.002, .02), t); }
        // Torres de moedas empilhadas na sacada e o que mais boiou até a superfície.
        for (const [x, z, t] of [[-10.6, 10.2, 0], [-10.2, 10.6, 0], [-10.8, 10.9, 1], [-9.7, 10.2, 2], [6.2, 10.4, 0], [6.5, 10.8, 3], [6.9, 10.3, 4], [6.6, 11.3, 0]]) { const n = floor(b.entre(60, 190)); for (let i = 0; i < n; i++) b.moedas.push([x + b.entre(-.004, .004), Y + .003 + i * .0047, z + b.entre(-.004, .004), 0, 0, b.acaso() * 6, t]); }
        for (let i = b.moedas.length - 1; i > 0; i--) { const j = floor(b.acaso() * (i + 1)); [b.moedas[i], b.moedas[j]] = [b.moedas[j], b.moedas[i]]; }
        const boia = (nome, x, z, o, reserva) => b.em({ x, y: f(x, z) - (o.fundo || .08), z, g: o.g || 0, r: o.r || 0, i: o.i || 0 }, () => { if (A.modelo?.(nome)) b.modelo(nome, { a: o.a, l: o.l, livre: true, cor: o.cor, lava: o.lava }); else reserva?.(); });
        for (const [x, z, g, r] of [[-5.6, -4.6, .6, .12], [6.4, 1.6, -.7, -.1], [-6, 5, 2.2, .16], [2.2, -11.5, .2, -.12]]) boia('bau', x, z, { l: 1.1, g, r, fundo: .14 }, () => L.bau(b));
        for (let i = 0; i < 34; i++) { const x = b.entre(-11, 11), z = b.entre(-12, 6.5); boia(b.um(['taca', 'taca-2', 'Chalice', 'jarro', 'Coin_Pile', 'Coin_Pile_2', 'vaso-1', 'Coin_Pile_2']), x, z, { l: b.entre(.18, .42), g: b.acaso() * 6, r: b.entre(-.7, .7), i: b.entre(-.4, .4), fundo: .04, cor: '#ffdf9a' }, () => b.torno([[.07, 0], [.02, .05], [.02, .14], [.09, .2], [.08, .3], [0, .2]], 9, OURO, X.ouro)); }
        for (let i = 0; i < 60; i++) { const x = b.entre(-11.5, 11.5), z = b.entre(-12, 7), s = b.entre(.05, .13), c = b.um(['#e0304a', '#2fb87a', '#3a7af0', '#f0f4ff', '#a04af0']); b.em({ x, y: f(x, z) + s * .5, z, g: b.acaso() * 6, r: b.entre(-.9, .9) }, () => b.torno([[0, -s], [s, .1 * s], [s * .62, s * .5], [0, s * .5]], 8, c, X.metal)); if (i % 5 === 0) b.fogo(x, f(x, z) + s, z, .22, 2, [.8, .8, .9]); }
        // Barras de ouro e platina em pilha, na sacada.
        for (const [x, c] of [[-8, '#e0a83a'], [9.2, '#dfe5ec']]) b.em({ x, y: Y, z: 11.6 }, () => { for (let k = 0; k < 5; k++) for (let i = 0; i < 5 - k; i++) for (const z of [-.3, .3]) b.em({ x: (i - (4 - k) / 2) * .34, y: k * .15, z }, () => chapa(b, [[-.15, 0], [.15, 0]], [[-.11, .14], [.11, .14]], .54, c, X.ouro)); b.barra(1.8, 1.2); });
        for (let i = 0; i < 26; i++) { const x = b.entre(-10, 10), z = b.entre(-12, 6); b.fogo(x, f(x, z) + b.entre(.05, .3), z, b.entre(.1, .24), 2, [1, .85, .5]); }
        b.luz(0, 12.5, -2, '#ffe2b0', 60, { alcance: 34, treme: 0, sombra: true }); b.luz(-7, 6.5, -8, '#ffd08a', 20, { alcance: 18, treme: 0 }); b.luz(8, 6.5, -8, '#dfe8ff', 18, { alcance: 18, treme: 0 }); b.luz(0, 8.2, 10.6, '#ffe0b0', 12, { alcance: 12, treme: 0 }); b.luz(-4, 5.5, 3, '#ffcf7a', 14, { alcance: 14, treme: 0 });
        b.sala = { l, p, h, livre: true, dentro: (x, z) => abs(x) < l / 2 - .2 && abs(z) < p / 2 - .1 }; b.entrada = [-.6, 11.6]; b.olha = [-1.5, 2.4, -7]; b.clima = { ceu: '#fff0d0', chao: '#c08a34', amb: .5 };
        b.ponto('prancha', 'A prancha', '✦ Regra pintada na madeira: um de cada vez, e tira a armadura antes. Mergulhar em moeda dói em qualquer um. Aqui, a bolsa amacia a queda.', -3.4, Y + 1, B - .6, 0, 1.4); b.pontos.at(-1).faz = ['mergulhar', 'Mergulhar nas moedas'];
        b.ponto('medidor', 'O medidor', '✦ Conta a profundidade em palmos. O ponteiro sobe sozinho quando alguém, em algum reino, perde uma moeda que não procura.', -l / 2 + .5, 4.4, 1.5, 2.2, 0);
        b.ponto('ouro', 'O monte de ouro', 'Moedas de ouro, de todo reino que já cunhou uma. ✦ As do fundo têm rosto de rei que os livros não registram.', -1.5, f(-1.5, -6.6) + .9, -7, .2, 2.6);
        b.ponto('platina', 'O monte de platina', 'Platina. ✦ Quem conta para em mil, porque é aí que a pilha escorrega.', 8.6, f(8.6, -7.2) + .9, -7.6, -.8, 2.2);
        b.ponto('prata', 'Prata, cobre e electro', '✦ Os três montes menores são separados por cor, e a bolsa mistura de novo toda noite.', -9.6, f(-9.6, -5.4) + .9, -5.6, 1.4, 1.6);
        b.ponto('porta', 'A porta do cofre', '✦ Doze trancas e nenhuma chave. Só abre pelo lado de fora do lado de dentro.', 3.7, Y + 2.6, p / 2 - 1.1, -1.6, -1.2);
    };

    // ---------- uma armadura completa, em pé. o: elmo 'fechado' | 'pluma' | 'chifres' | 'coroa' | 'aberto'
    const armadura = (b, o = {}) => {
        const c = o.cor || ACO, d = o.debrum || OURO, s = o.s || 1, M = X.metal, E = tom(c, .6);
        b.torno([[.52, 0], [.52, .14], [.46, .18], [0, .18]], 28, '#4a3a30', X.tabua); b.torno([[.53, .13], [.55, .15], [.53, .17]], 28, OURO, X.ouro); b.barra(1, 1);
        b.em({ y: .18, s }, () => {
            for (const x of [-1, 1]) {
                b.bola(.075, c, M, x * .13, .05, .06, [.85, .72, 1.75], 10); b.torno([[.062, .06], [.066, .12], [.085, .32], [.068, .47]], 12, c, M, x * .13, 0, 0, true); b.bola(.08, c, M, x * .13, .5, .02, [1, .9, 1.05], 10); b.torno([[.03, 0], [.045, .02], [.03, .04]], 10, d, X.ouro, x * .13, .48, .085); b.torno([[.078, .53], [.105, .74], [.108, .88]], 12, c, M, x * .13, 0, 0, true);
                // Ombreira em lâminas, braço, cotovelo e manopla.
                for (let k = 0; k < 3; k++) b.bola(.125 - k * .012, k ? E : c, M, x * (.245 + k * .03), 1.38 - k * .06, 0, [1.02, .62, 1.08], 12); b.torno([[.13, 0], [.137, .012], [.13, .024]], 14, d, X.ouro, x * .25, 1.36, 0);
                b.cano([[x * .3, 1.3, 0], [x * .325, 1.1, .02]], .058, c, M, 10); b.bola(.067, c, M, x * .328, 1.07, .015, [1, 1, 1.15], 9); b.cano([[x * .328, 1.03, .03], [x * .27, .86, .16]], [.052, .06], c, M, 10); b.bola(.062, E, M, x * .25, .82, .19, [.9, 1.1, 1], 9);
            }
            // Saia de lâminas, couraça com quina no peito, gola.
            for (let k = 0; k < 4; k++) b.torno([[.205 + k * .012, .97 - k * .055], [.2 + k * .008, 1.03 - k * .055]], 20, k % 2 ? E : c, M, 0, 0, 0, true);
            for (const x of [-1, 1]) b.em({ x: x * .115, y: .82, z: .185, i: -.12 }, () => { chapa(b, [[-.085, -.1], [0, -.14], [.085, -.1]], [[-.085, .1], [0, .1], [.085, .1]], .022, c, M); });
            const n = 28, per = [[.165, 1.0], [.158, 1.06], [.19, 1.2], [.215, 1.33], [.17, 1.43], [.1, 1.48]], q = (k, i) => { const t = i / n * 2 * PI, [r, y] = per[k], quina = 1 + .16 * exp(-(((t + PI) % (2 * PI) - PI) ** 2) * 9) * (k > 0 && k < 4 ? 1 : .3); return [sin(t) * r * 1.08, y, cos(t) * r * .82 * quina]; };
            for (let k = 1; k < per.length; k++) for (let i = 0; i < n; i++) b.face(q(k - 1, i), q(k - 1, i + 1), q(k, i + 1), q(k, i), c, M, false, [0, 0], v => [v[0] * 2.4, v[1] + (v[1] - 1.2) * .5, v[2] * 3]);
            b.torno([[.185, 1.0], [.192, 1.015], [.185, 1.03]], 24, d, X.ouro); b.torno([[.105, 1.45], [.115, 1.47], [.095, 1.53]], 18, d, X.ouro);
            if (o.simbolo) b.marca(o.simbolo, 0, 1.25, .222, .17, o.tinta || '#f0c25a', .4);
            // O elmo.
            b.em({ y: 1.66 }, () => {
                b.torno([[.098, -.15], [.112, -.05], [.118, .05], [.1, .13], [.055, .175], [0, .185]], 22, c, M, 0, 0, .005, true); b.torno([[.1, -.155], [.122, -.15], [.12, -.13], [.1, -.125]], 22, d, X.ouro);
                if (o.elmo !== 'aberto') { for (const x of [-1, 1]) b.em({ x: x * .046, y: .025, z: .112, g: x * .36 }, () => b.caixa(.066, .014, .014, '#0b0a0c', X.liso)); b.caixa(.018, .2, .03, d, X.ouro, 0, -.12, .115); for (let k = 0; k < 4; k++) for (const x of [-1, 1]) b.em({ x: x * (.03 + (k % 2) * .02), y: -.04 - k * .018, z: .108, g: x * .34 }, () => b.bola(.0055, '#0b0a0c', X.liso, 0, 0, .006, [1, 1, .5], 5)); }
                else { b.face([-.062, -.11, .098], [.062, -.11, .098], [.062, .04, .108], [-.062, .04, .108], '#0f0d10', X.liso); b.caixa(.016, .17, .02, d, X.ouro, 0, -.11, .118); }
                if (o.elmo === 'pluma') for (let i = 0; i < 9; i++) b.cano([[0, .17 - i * .004, .04 - i * .018], [0, .3 - i * .012, -.02 - i * .035], [0, .24 - i * .03, -.14 - i * .035]], [.02, .035, .008], o.pluma || '#a8323a', X.pano, 6);
                if (o.elmo === 'chifres') for (const x of [-1, 1]) b.cano([[x * .1, .08, 0], [x * .19, .1, 0], [x * .25, .2, .01], [x * .23, .32, .03]], [.035, .03, .02, .004], '#e8dcc0', X.liso, 8);
                if (o.elmo === 'coroa') { b.torno([[.112, .07], [.122, .07], [.122, .11], [.112, .11]], 22, OURO, X.ouro); for (let i = 0; i < 8; i++) b.em({ g: i * PI / 4 }, () => b.leque([[-.026, .11, .121], [.026, .11, .121], [0, .175, .124]], OURO, X.ouro)); }
            });
            if (o.capa) { const m = 12, pt = (i, k) => { const u = i / m * 2 - 1, y = 1.42 - k * .21, w = .2 + k * .045; return [u * w, y, -.13 - k * .022 - .05 * (1 - u * u) - .022 * sin(i * 2.1 + k * .3) * k * .3]; }; for (let k = 1; k < 7; k++) for (let i = 1; i <= m; i++) { b.face(pt(i, k), pt(i - 1, k), pt(i - 1, k - 1), pt(i, k - 1), o.capa, X.pano); b.face(pt(i - 1, k), pt(i, k), pt(i, k - 1), pt(i - 1, k - 1), tom(o.capa, .7), X.pano); } }
            if (o.espada) b.em({ x: 0, y: .02, z: .36 }, () => { b.em({ y: 1.03, r: PI }, () => L.espada(b, 1)); });
        });
    };
    const salao = (b, l, p, h, o = {}) => comum(b, { parede: [o.parede || '#8a8078', o.mat || X.bloco], piso: [o.piso || '#6f665c', o.chao || X.laje], teto: ['#4a382a', X.tabua], vigas: '#38281c' }, l, p, h, {}, { frente: [], clima: { amb: .68, ...o.clima } });
    SALAS['bolsa-armaduras'] = (b, e, op) => {
        const l = 15, p = 22, h = 6.4; salao(b, l, p, h, { parede: '#7d7a80', clima: { ceu: '#c8d0e4' } }); L.tapete(b, 2.6, p - 3, '#3a4660', OURO);
        const FILA = [{ elmo: 'pluma', capa: '#7a2f35', simbolo: 'lion', espada: true }, { cor: '#4c515c', debrum: '#8a3a3a', elmo: 'chifres', capa: '#2a2430', s: 1.12 }, { cor: '#d9b45a', debrum: '#f4ead0', elmo: 'coroa', capa: '#4b2f6e', simbolo: 'crown', tinta: '#5a2f1a' }, { cor: '#8fa89a', debrum: '#4f6a3a', elmo: 'aberto', simbolo: 'oak-leaf' }, { cor: '#9ab4d0', debrum: '#e8f0f8', elmo: 'pluma', pluma: '#3a6ab0', simbolo: 'trident', capa: '#234a78' }];
        const OUTRA = [{ cor: '#b87a4a', elmo: 'fechado', simbolo: 'anvil', s: .82 }, { cor: '#e4e0dc', debrum: '#b0a4c8', elmo: 'pluma', pluma: '#8a5ac0', capa: '#5a3a8a', simbolo: 'ringed-planet', tinta: '#7a4ac0' }, { cor: '#5a6a52', debrum: '#a8a060', elmo: 'chifres', capa: '#3a4a2a' }, { cor: '#a8343a', elmo: 'fechado', simbolo: 'dragon-head', capa: '#2a1a1c', espada: true }, { cor: '#c8ccd4', elmo: 'aberto', simbolo: 'scales', s: .95 }];
        for (const [s, lista] of [[-1, FILA], [1, OUTRA]]) lista.forEach((o, i) => b.em({ x: s * (l / 2 - 1.7), z: 7.4 - i * 3.5, g: -s * PI / 2 }, () => { armadura(b, o); }));
        // No fundo, a de gigante; do lado, a de criança.
        b.em({ z: -p / 2 + 2 }, () => { armadura(b, { cor: '#8a909c', elmo: 'chifres', capa: '#4a2024', simbolo: 'giant', s: 2.35, debrum: '#c69a4a' }); b.barra(2.4, 1.8); }); b.em({ x: 2.9, z: -p / 2 + 2.6, g: -.4 }, () => armadura(b, { cor: '#c9d4dc', elmo: 'pluma', pluma: '#e0a03a', s: .58 }));
        // Escudos e elmos na parede, e cotas dobradas nos bancos.
        for (const s of [-1, 1]) b.em({ x: s * l / 2, g: -s * PI / 2 }, () => { for (const u of [-5.7, -2.2, 1.3, 4.8]) b.em({ x: u * s, y: 3.6, z: .12 }, () => { if (!A.modelo?.('escudo') || round(u) % 2) L.escudo(b, .48, b.um(['#7a2f2a', '#2f4a6a', '#4f6a3a', '#5a3f7a'])); else b.modelo('escudo', { y: -.6, a: 1.2, livre: true }); }); for (const u of [-9.4, 9.4]) b.em({ x: u }, () => L.lampiao(b, 2.8, true)); });
        for (const z of [3.4, -3.4]) b.em({ z }, () => { b.barra(.01, .01); L.lustre(b, 4.2, 1, 10, 17, true, z > 0); });
        b.em({ x: -3, z: -p / 2 + 2.4, g: .4 }, () => { if (A.modelo?.('Dummy')) { b.modelo('Dummy', { a: 1.75 }); b.barra(.8, .8); } else L.barril(b); }); b.luz(0, 3.6, -p / 2 + 3.8, '#d8e0ff', 12, { alcance: 10, treme: 0 });
        b.olha = [0, 2.6, -p / 2 + 2];
        b.ponto('gigante', 'A armadura de gigante', '✦ Quatro metros e pouco, contando os chifres. A placa diz "vestir sentado".', 0, 3, -p / 2 + 2.6, -.2, 2.9); b.ponto('crianca', 'A menor de todas', '✦ Do tamanho de uma criança de oito anos, com marca de uso. Ninguém na escola aceita catalogar.', 2.9, 1.4, -p / 2 + 2.6, -1, 1.6);
        b.ponto('dourada', 'A dourada', '✦ De um rei que perdeu a aposta e manteve a coroa. A coroa é soldada no elmo.', -(l / 2 - 1.7), 2.15, .4, 1.7, .5); b.ponto('dela', 'A do planeta', '✦ Feita para Marceline por alguém que não perguntou o tamanho. Nunca foi usada.', l / 2 - 1.7, 2.15, 3.9, -1.7, .5);
    };

    // ---------- as armas
    const lanca = (b, a, ponta, cor = ACO) => { b.rolo(.018, a, '#6a4428', X.madeira, 0, 0, 0, 8); b.torno([[.024, a - .14], [.028, a], [.018, a + .02]], 8, OURO, X.ouro); b.em({ y: a }, () => { if (ponta === 'alabarda') { chapa(b, curva(8, t => [.06, .02 + t * .34]), curva(8, t => [.06 + .26 * sin(t * PI) + .05, -.03 + t * .44]), .016, cor, X.metal, true); chapa(b, [[-.03, .12], [-.03, .24]], [[-.24, .19], [-.24, .195]], .016, cor, X.metal); chapa(b, [[-.03, .02], [-.018, .55]], [[.03, .02], [.018, .55]], .02, cor, X.metal); } else if (ponta === 'tridente') { b.caixa(.3, .03, .03, cor, X.metal, 0, .04); for (const x of [-.14, 0, .14]) b.torno([[.014, .04], [.012, .3], [.026, .31], [0, .42]], 6, cor, X.metal, x); } else chapa(b, curva(8, t => [0, t * .38]), curva(8, t => [.055 * sin(min(1, t * 1.6 + .12) * PI * .62) * (1 - t) ** .4 + .001, t * .38]), .022, cor, X.metal, true).em({ g: PI }, () => chapa(b, curva(8, t => [0, t * .38]), curva(8, t => [.055 * sin(min(1, t * 1.6 + .12) * PI * .62) * (1 - t) ** .4 + .001, t * .38]), .022, cor, X.metal, true)); }); };
    const arco = (b, a, cor = '#7a4a2a') => { b.cano(curva(16, t => { const u = t * 2 - 1; return [.26 * (1 - u * u) - .07 * u ** 8, u * a / 2, 0]; }), curva(16, t => .008 + .012 * (1 - (t * 2 - 1) ** 2)), cor, X.madeira, 7); b.cano([[-.07, -a / 2, 0], [-.07, a / 2, 0]], .003, '#efe6cb', X.liso, 4); b.cano([[.26, -.07, 0], [.262, .07, 0]], .026, '#3b2418', X.livro, 8); };
    SALAS['bolsa-armas'] = (b, e, op) => {
        const l = 14, p = 20, h = 6; salao(b, l, p, h, { parede: '#6e5f56', clima: { ceu: '#e0c8b4' } }); L.tapete(b, 2.4, p - 3, '#5e2320', OURO);
        const painel = (x, z, g, larg, faz) => b.em({ x, z, g }, () => { b.caixa(larg, 3.3, .08, '#4a3426', X.tabua, 0, .9, .04); b.caixa(larg + .16, .12, .16, OURO, X.ouro, 0, 4.2, .05); b.caixa(larg + .16, .12, .16, ESC, X.madeira, 0, .82, .05); b.em({ z: .16 }, faz); });
        const D = [-l / 2, PI / 2], E = [l / 2, -PI / 2];
        // Lâminas.
        painel(D[0], 5.8, D[1], 5.4, () => { for (let i = 0; i < 9; i++) b.em({ x: -2.3 + i * .58, y: 1.2 }, () => i === 2 ? real(b, 'estoque', { a: 1.15 }) : i === 6 ? real(b, 'sabre', { a: 1 }) : L.espada(b, 1 + (i % 3) * .18)); for (let i = 0; i < 6; i++) b.em({ x: -1.9 + i * .76, y: 3 }, () => A.modelo?.('adaga') ? real(b, 'adaga', { a: .42 }) : L.espada(b, .4)); });
        // Hastes.
        painel(D[0], -1.2, D[1], 6.2, () => { ['folha', 'alabarda', 'tridente', 'folha', 'alabarda', 'folha', 'tridente', 'alabarda'].forEach((q, i) => b.em({ x: -2.7 + i * .77, y: 1 }, () => lanca(b, 2.2 + (i % 3) * .2, q, b.um([ACO, '#9aa2ae', '#c8b070'])))); });
        // Impacto e machados.
        painel(E[0], 5.8, E[1], 5.4, () => { const l1 = [['martelo-de-guerra', .95], ['maca_de_guerra', .8], ['machado', .8], ['Axe_Bronze', .8], ['Pickaxe_Bronze', .85], ['martelo-de-guerra', 1.05], ['maca_de_guerra', .9]]; l1.forEach(([n, a], i) => { if (!b.modelo(n, { x: -2.2 + i * .73, y: 1.15 + (i % 2) * 1.35, a })) b.em({ x: -2.2 + i * .73, y: 1.2 }, () => { b.rolo(.02, .8, MAD, X.madeira); b.caixa(.26, .16, .12, FERRO, X.metal, 0, .72); }); }); });
        // Distância.
        painel(E[0], -1.2, E[1], 6.2, () => { for (let i = 0; i < 5; i++) b.em({ x: -2.5 + i * 1.2, y: 2.4 }, () => arco(b, 1.3 + (i % 3) * .25, b.um(['#7a4a2a', '#5a3a22', '#a87a4a', '#3f4a5a']))); for (let i = 0; i < 4; i++) b.em({ x: -1.9 + i * 1.2, y: 1.15 }, () => { b.torno([[.08, 0], [.09, .02], [.1, .55], [.09, .56], [.08, .5]], 10, '#5a3624', X.livro); for (let k = 0; k < 6; k++) b.em({ x: sin(k) * .05, z: cos(k) * .05, y: .1, r: sin(k * 2) * .06 }, () => { b.rolo(.005, .7, '#c9a878', X.liso, 0, 0, 0, 4); b.caixa(.04, .1, .004, b.um(['#efe6cb', '#a8323a', '#3a6ab0']), X.pano, 0, .58); }); }); });
        // A espada na pedra, no fundo, sob a luz.
        b.em({ z: -p / 2 + 2.6 }, () => { b.torno([[1.9, 0], [1.9, .18], [1.6, .24], [0, .24]], 32, '#8d8478', X.marmore); if (!b.modelo('pedra', { y: .15, l: 1.7, a: .95, p: 1.3 })) b.bola(.75, '#7d766c', X.rocha, 0, .5, 0, [1.1, .7, .9], 12); b.em({ y: 2.3, r: PI, i: .05, s: 1.55 }, () => { L.espada(b, 1); }); b.fogo(0, 1.5, -.5, 1.5, 2, [.3, .26, .16]); b.barra(3, 3); b.feixe([[-.7, h, -.7], [.7, h, -.7], [.7, h, .7], [-.7, h, .7]], [[-1.4, .1, -1.4], [1.4, .1, -1.4], [1.4, .1, 1.4], [-1.4, .1, 1.4]], [1, .9, .66], .24); });
        // As mesas do meio: katana no suporte e o canhão, porque não coube em lugar nenhum.
        b.em({ x: -2.7, z: -6.2, g: .3 }, () => { L.mesa(b, 1.5, .7); b.em({ y: .79 }, () => { real(b, 'suporte-de-katana', { l: .55 }); b.em({ x: .5, y: .17, r: PI / 2 }, () => real(b, 'katana', { a: 1.02 })); }); }); b.em({ x: 3.3, z: -6.4, g: -.7 }, () => A.modelo?.('canhao') ? real(b, 'canhao', { l: 1.5 }, [1.4, 1.8]) : L.caixote(b, .9));
        b.em({ x: -3, z: 8.6 }, () => A.modelo?.('WeaponStand') ? (b.modelo('WeaponStand', { a: 1.1 }), b.barra(1, .7)) : L.barril(b)); b.em({ x: 3, z: 8.6 }, () => L.bigorna(b));
        for (const z of [4.4, -2.4]) b.em({ z }, () => L.lustre(b, 4, 1, 10, 17, true, z > 0)); b.luz(0, 4.2, -p / 2 + 3, '#ffe8b8', 14, { alcance: 10, treme: 0 }); for (const x of [-1, 1]) b.em({ x: x * 3.4, z: -p / 2 }, () => L.lampiao(b, 2.8, true));
        b.olha = [0, 1.7, -p / 2 + 2.6];
        b.ponto('pedra', 'A espada na pedra', '✦ Sai fácil. O difícil é a bolsa deixar pôr de volta.', 0, 2.5, -p / 2 + 2.7, 0, 2.6); b.ponto('laminas', 'Lâminas', 'Espadas, adagas, um estoque e um sabre. ✦ Ficam por ordem de quem as perdeu.', -l / 2 + .4, 2.4, 5.8, 2.1, 0); b.ponto('hastes', 'Hastes', 'Lanças, alabardas e tridentes. ✦ Na bolsa a maior entra inteira; na taverna, ninguém viu como.', -l / 2 + .4, 2.8, -1.2, 2.1, 0); b.ponto('impacto', 'Impacto', 'Martelos, maças e machados, que quebram o que a lâmina só risca.', l / 2 - .4, 2.4, 5.8, -2.1, 0); b.ponto('distancia', 'Distância', 'Arcos e aljavas. ✦ Se faltar uma flecha na contagem, ela ainda está voando.', l / 2 - .4, 2.6, -1.2, -2.1, 0); b.ponto('katana', 'A katana', '✦ Veio com um bilhete: "devolver depois da batalha". A batalha acabou, o dono também.', -2.7, 1.3, -6.2, .7, 1.5);
    };

    // ---------- os sete Tesouros Sagrados, em tamanho real
    const TESOUROS = {
        // Lostvayne: espada curta e curva.
        lostvayne(b) { const N = 18, dorso = t => [-.012 + .16 * t * t, .2 + t * .56], gume = t => [.062 + .045 * sin(t * PI * .8) + .135 * t * t - .05 * t ** 6, .2 + t * .58]; chapa(b, curva(N, dorso), curva(N, gume), .012, '#d4d9e4', X.metal, true); for (const t of [.2, .36, .52, .68]) { const [a, c] = [dorso(t), gume(t)], x = a[0] * .62 + c[0] * .38, y = a[1] * .62 + c[1] * .38; for (const s of [-1, 1]) b.em({ x, y, z: s * .0068, i: s * PI / 2 }, () => b.torno([[.0125, 0], [0, .0008]], 14, '#3a2a4a', X.liso)); } b.em({ y: .185 }, () => { b.bola(.032, '#4a3a5e', X.metal, 0, 0, 0, [2.2, .8, .9], 12); for (const s of [-1, 1]) b.cano([[s * .05, 0, 0], [s * .1, .015, 0], [s * .115, .045, 0]], [.014, .011, .003], OURO, X.ouro, 7); }); for (let i = 0; i < 9; i++) b.torno([[.0155, i * .017], [.0185, i * .017 + .0085], [.0155, i * .017 + .017]], 10, i % 2 ? '#5a3f7a' : '#3a2a52', X.pano, 0, .025); b.bola(.026, OURO, X.ouro, 0, .015, 0, [1, .9, 1], 10); },
        // Rhitta: machado de uma mão só no nome, lâmina em lua crescente.
        rhitta(b) {
            const Rz = .52, cy = 1.12, lua = (s, r, ab) => { const N = 24, fora = curva(N, t => { const a = (t - .5) * 2 * ab; return [s * (.1 + cos(a) * r), cy + sin(a) * r]; }), dentro = curva(N, t => { const a = (t - .5) * 2 * ab, k = r * (.36 + .62 * abs(t - .5) ** 1.6 * 2.6); return [s * (.1 + cos(a) * k), cy + sin(a) * r * (.3 + .69 * abs(t * 2 - 1) ** 1.3)]; }); chapa(b, dentro, fora, .05, '#d9a441', X.ouro, true); chapa(b, dentro.map(([x, y]) => [x * .99, cy + (y - cy) * .97]), dentro.map(([x, y], i) => { const [u, v] = fora[i]; return [x + (u - x) * .34, y + (v - y) * .34]; }), .066, '#8a2f2a', X.metal); };
            lua(1, Rz, 1.25); lua(-1, Rz * .72, 1.05); b.torno([[.03, 0], [.034, .5], [.03, .9]], 14, '#6a2a26', X.livro); for (let i = 0; i < 12; i++) b.torno([[.032, .1 + i * .05], [.039, .12 + i * .05], [.032, .14 + i * .05]], 12, OURO, X.ouro); b.torno([[.05, .8], [.1, .9], [.13, 1.12], [.1, 1.34], [.05, 1.42], [.02, 1.7], [0, 1.72]], 18, OURO, X.ouro, 0, 0, 0, true); b.bola(.06, OURO, X.ouro, 0, 0, 0, [1, 1, 1], 14);
            // O sol no meio, dos dois lados.
            for (const s of [-1, 1]) b.em({ y: cy, z: s * .1, g: s > 0 ? 0 : PI }, () => { b.em({ i: PI / 2 }, () => b.torno([[.13, 0], [.14, .03], [.1, .06], [0, .075]], 24, '#ffb03a', X.luz)); for (let i = 0; i < 12; i++) b.em({ r: i / 12 * 2 * PI }, () => b.leque([[-.03, .14, .012], [.03, .14, .012], [0, .23 + (i % 2) * .05, .012]], '#ffcf6a', X.ouro)); });
        },
        // Gideon: martelo de um lado, bico do outro, da altura da Diane.
        gideon(b) {
            const H = 9.15, cy = 7.75, AZ = '#7f8a9e'; b.torno([[.34, 0], [.42, .12], [.42, .5], [.24, .7], [.2, 1.1]], 20, OURO, X.ouro); b.torno([[.185, 1], [.21, 3.6], [.185, 6.9]], 20, '#4f3a34', X.madeira, 0, 0, 0, true); for (let i = 0; i < 12; i++) b.torno([[.2, 1.3 + i * .2], [.245, 1.38 + i * .2], [.2, 1.46 + i * .2]], 18, i % 3 ? '#6a3a2c' : OURO, i % 3 ? X.livro : X.ouro); for (const y of [4.1, 5.6]) b.torno([[.2, y], [.29, y + .08], [.29, y + .26], [.2, y + .34]], 18, OURO, X.ouro);
            b.em({ y: cy }, () => {
                b.caixa(1.15, 1.75, 1.35, AZ, X.metal, 0, -.88); b.torno([[.42, .85], [.36, 1.05], [.12, 1.3], [0, H - cy]], 16, OURO, X.ouro); b.torno([[.26, -1.35], [.5, -.95], [.5, -.85]], 16, OURO, X.ouro);
                b.em({ x: .55, r: -PI / 2 }, () => { b.torno([[.66, 0], [.62, .22], [.76, .4], [.95, .56], [.95, 1.22], [.88, 1.3], [0, 1.34]], 8, AZ, X.metal); b.torno([[.97, .62], [1.02, .68], [1.02, .8], [.97, .86]], 8, OURO, X.ouro); b.torno([[.97, 1.02], [1.01, 1.06], [1.01, 1.12], [.97, 1.16]], 8, OURO, X.ouro); });
                chapa(b, curva(10, t => [-.5 - t * 1.55, .62 - t * .72 - .3 * t * t]), curva(10, t => [-.5 - t * 1.55, -.6 + t * .34 - .75 * t * t * (1 - t)]), .66, tom(AZ, .9), X.metal, true); for (const s of [-1, 1]) { b.em({ z: s * .69, g: s > 0 ? 0 : PI }, () => { b.em({ i: PI / 2 }, () => b.torno([[.42, 0], [.42, .07], [.3, .07], [.3, .03], [0, .03]], 28, OURO, X.ouro)); b.em({ y: 0, z: .1 }, () => b.torno([[0, -.2], [.15, 0], [0, .24]], 4, '#5ad0a0', X.luz)); }); }
            });
        },
        // Chastiefol: a lança feita da árvore sagrada.
        chastiefol(b) { const V = '#3f8f72', folha = (s, a0, a, w, c, m, esp = .02) => { const N = 14; for (const k of [-1, 1]) chapa(b, curva(N, t => [0, a0 + t * a]), curva(N, t => [k * s * w * sin(min(1, t * 1.25 + .06) * PI * .72) * (1 - t) ** .55 + k * .001, a0 + t * a]), esp, c, m, true); }; b.torno([[.012, 0], [.021, .1], [.019, 1.55]], 12, '#e8dcc0', X.madeira, 0, 0, 0, true); b.cano(curva(40, t => [sin(t * 26) * .025, .25 + t * 1.2, cos(t * 26) * .025]), .006, V, X.ouro, 5); b.torno([[.02, 0], [.045, .03], [.02, .08], [0, .1]].map(([r, y]) => [r, y - .08]), 10, OURO, X.ouro); folha(1, 1.5, .78, .125, '#dfe8e4', X.metal, .03); folha(1, 1.56, .5, .055, V, X.metal, .04); for (const s of [-1, 1]) { b.em({ y: 1.5, r: s * .72 }, () => folha(1, 0, .34, .05, OURO, X.ouro)); b.em({ y: 1.42, r: s * 1.15 }, () => folha(1, 0, .22, .035, V, X.metal)); } b.bola(.035, '#8affd0', X.luz, 0, 1.52, 0, [1, 1, 1], 12); },
        // Courechouse: quatro partes ligadas por corrente.
        courechouse(b) { const S = .56, partes = [[-.98, .62, .22], [-.4, .34, -.12], [.24, .56, .2], [.86, .28, -.16]], pontas = []; for (const [x, y, r] of partes) b.em({ x, y, r }, () => { b.em({ r: PI / 2 }, () => { b.torno([[0, -S / 2], [.024, -S / 2], [.024, -S / 2 + .06]], 14, '#d8dce4', X.metal); b.torno([[.021, -S / 2 + .06], [.021, S / 2 - .06]], 14, '#a02a2e', X.metal); b.torno([[.024, S / 2 - .06], [.024, S / 2], [0, S / 2]], 14, '#d8dce4', X.metal); for (const k of [-.13, 0, .13]) b.torno([[.022, k - .012], [.026, k], [.022, k + .012]], 14, OURO, X.ouro); }); pontas.push([[x - cos(r) * S / 2, y - sin(r) * S / 2], [x + cos(r) * S / 2, y + sin(r) * S / 2]]); }); for (let i = 1; i < 4; i++) { const [p, q] = [pontas[i - 1][1], pontas[i][0]]; for (let k = 0; k <= 4; k++) { const t = k / 4, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t - .03 * sin(t * PI); b.em({ x, y, g: k % 2 ? PI / 2 : 0 }, () => b.cano(curva(8, u => [cos(u * 2 * PI) * .012, sin(u * 2 * PI) * .017, 0]), .0036, '#c8ccd4', X.metal, 4)); } } },
        // Herritt: dois arcos de luz.
        herritt(b) { for (const s of [-1, 1]) b.em({ x: s * .42, g: s > 0 ? 0 : PI }, () => { for (const [r, c, d] of [[.02, '#e070ff', 0], [.008, '#ffd0ff', .045]]) b.cano(curva(24, t => { const u = t * 2 - 1; return [.3 * (1 - u * u) + .1 * abs(u) ** 6 + d, u * .66, 0]; }), curva(24, t => r * (.35 + .65 * (1 - (t * 2 - 1) ** 2))), c, X.luz, 8); b.cano([[.1, -.66, 0], [.02, 0, 0], [.1, .66, 0]], .003, '#ffe0ff', X.luz, 4); for (const y of [-.36, 0, .36]) b.fogo(.26 - abs(y) * .2, y, 0, .5, 2, [.42, .14, .5]); }); },
        // Aldan: a esfera de cristal.
        aldan(b) { b.bola(.11, '#4a78d8', X.luz, 0, 0, 0, [1, 1, 1], 28); b.bola(.04, '#f2f8ff', X.luz, .035, .04, .078, [1, .8, .6], 12); b.fogo(0, 0, 0, .62, 2, [.24, .4, .85]); for (let i = 0; i < 3; i++) b.em({ g: i * 1.1, r: .5 + i * .5 }, () => b.torno([[.15, 0], [.153, .002], [.156, 0], [.153, -.002], [.15, 0]].reverse(), 40, '#a8c8ff', X.luz)); }
    };
    SALAS['bolsa-sagrados'] = (b, e, op) => {
        const l = 22, p = 25, h = 13; comum(b, { parede: ['#5c5470', X.bloco], piso: ['#6a6478', X.marmore], teto: ['#2c2440', X.tabua], vigas: '#241c30' }, l, p, h, {}, { frente: [], clima: { amb: .5, ceu: '#b8b0e0', chao: '#4a4058' } });
        for (const s of [-1, 1]) for (const z of [-7.5, -1, 5.5]) b.em({ x: s * (l / 2 - .5), z }, () => L.coluna(b, h, .42, '#a89fbf')); L.tapete(b, 3, 13, '#3f2a6a', OURO);
        // Uma régua ao lado de cada peça: cada faixa tem dez centímetros, e a dourada marca o metro.
        const regua = (alto, x, z = 0) => b.em({ x, z }, () => { b.caixa(.09, alto, .02, '#efe6cb', X.liso); for (let i = 0; i < round(alto * 10); i++) if (i % 2 === 0) b.caixa(.092, .1, .022, '#3a3040', X.liso, 0, i * .1); for (let i = 1; i <= alto; i++) b.caixa(.17, .025, .03, OURO, X.ouro, 0, i - .0125); });
        const base = (r, y) => { b.torno([[r, 0], [r, .12], [r * .86, .18], [r * .8, y - .1], [r * .92, y - .04], [r * .92, y], [0, y]], 28, '#8d84a4', X.marmore); b.torno([[r * .93, y - .035], [r * .95, y - .02], [r * .93, y - .005]], 28, OURO, X.ouro); b.barra(r * 1.8, r * 1.8); };
        const peca = (id, x, z, y, o, nome, texto) => b.em({ x, z, g: Math.atan2(-x, 5 - z) * .8 }, () => { base(o.r || .6, y); b.em({ y: y + (o.sobe || .03), ...(o.jeito || {}) }, () => TESOUROS[id](b)); if (o.regua) b.em({ y }, () => regua(o.regua, o.rx ?? .42, -.1)); b.fogo(0, y + (o.meio || .5), -(o.tras || .3), o.halo || 1.4, 2, o.luz); b.ponto(id, nome, texto, 0, y + (o.meio || .5) + (o.alto || .35), .15, 0, (o.r || .6) + 1.25); });
        b.em({ z: -p / 2 + 3.4 }, () => { base(1.7, .5); b.em({ y: .5 }, () => { TESOUROS.gideon(b); regua(9.2, 1.5, -.5); }); b.fogo(0, 8.25, 1.3, 1.1, 2, [.05, .2, .14]); for (const s of [-1, 1]) b.em({ x: s * 5.6, z: -3.4 }, () => L.estandarte(b, op.simbolo, '#3f2a6a', 1.8, 6, 4.4)); b.ponto('gideon', 'Gideon, o Martelo de Guerra', '**Dona:** Diane, o Pecado da Inveja. Martelo de um lado, bico do outro. É da altura dela, que mede 9,15 m, e pesa perto de uma tonelada (998 kg). Os dois números são publicados.', 0, 2.6, 1.2, 0, 3); });
        peca('lostvayne', -5.6, 6.6, 1.05, { regua: .8, rx: .3, meio: .45, luz: [.26, .14, .34] }, 'Lostvayne, a Espada Demoníaca', '**Dono:** Meliodas, o Pecado da Ira. Espada curta e curva. Cria cópias de quem a empunha. Aqui ela tem 78 cm: não há medida publicada, então é proporção.');
        peca('chastiefol', -6.6, .8, .5, { regua: 2.3, rx: .45, meio: 1.6, alto: .1, luz: [.12, .4, .3] }, 'Chastiefol, a Lança Espiritual', '**Dono:** King, o Pecado da Preguiça. Lança feita da árvore sagrada do Reino das Fadas, que muda de forma. Aqui tem 2,3 m, por proporção. Em Aedros a Chastiefol é a lança que chegou a Helinoor. ✦ Esta é a de outro mundo.');
        peca('courechouse', -5.6, -5.2, 1, { r: .85, regua: 1, rx: -1.2, meio: .5, alto: .4, luz: [.4, .12, .12] }, 'Courechouse, o Bastão Sagrado', '**Dono:** Ban, o Pecado da Ganância. Bastão de quatro partes ligadas por corrente. Aqui, esticado, tem perto de 2,4 m, por proporção com os 2,10 m dele.');
        peca('rhitta', 5.6, -5.2, .6, { r: .8, regua: 1.8, rx: .95, meio: 1.1, alto: .75, halo: 2.4, tras: .8, luz: [.5, .32, .08] }, 'Rhitta, o Machado Divino', '**Dono:** Escanor, o Pecado do Orgulho. Machado de uma mão, com lâmina em lua crescente, que guarda o calor do sol. Aqui tem 1,75 m, por proporção: ele mede 1,65 m à noite e 3,25 m ao meio-dia. O peso nunca foi publicado.');
        peca('herritt', 6.6, .8, 1, { r: .75, regua: 1.4, rx: 1.05, sobe: .8, meio: .8, alto: .75, luz: [.34, .12, .42] }, 'Herritt, os Arcos Gêmeos', '**Dono:** Gowther, o Pecado da Luxúria. Dois arcos feitos de luz, que levam mais longe a magia de invadir a mente. Aqui cada um tem 1,3 m, por proporção.');
        peca('aldan', 5.6, 6.6, 1.15, { regua: .5, rx: .34, sobe: .3, meio: .3, luz: [.12, .22, .5] }, 'Aldan, a Estrela da Manhã', '**Dona:** Merlin, o Pecado da Gula. Uma esfera de cristal que ela não precisa segurar. Aqui tem 22 cm, por proporção.');
        for (const x of [-1, 1]) for (const z of [-9, 3.4, 10]) b.em({ x: x * l / 2, z, g: -x * PI / 2 }, () => L.lampiao(b, 3.4, true)); for (let i = 0; i < 30; i++) b.fogo(b.entre(-9, 9), b.entre(1, 10), b.entre(-10, 9), b.entre(.08, .18), 2, b.um([[.8, .6, 1], [1, .85, .5], [.5, .7, 1]]));
        b.luz(0, 10.5, 1, '#e8dcff', 46, { alcance: 28, treme: 0, sombra: true }); b.luz(0, 6, -p / 2 + 7, '#d0ffe8', 20, { alcance: 13, treme: 0 }); b.luz(-7, 3.6, 0, '#ffe0c0', 11, { alcance: 11, treme: 0 }); b.luz(7, 3.6, 0, '#ffe0b0', 11, { alcance: 11, treme: 0 });
        b.olha = [0, 4.6, -p / 2 + 3.4];
    };
    A.TESOUROS_SAGRADOS = Object.keys(TESOUROS);

    // ---------- os depósitos menores: parede inteira de prateleira e as peças boas no meio
    const galeria = (b, op, o) => {
        const l = 12, p = 16, h = 5.4; salao(b, l, p, h, o); L.tapete(b, 2.4, p - 3.4, o.pano, OURO);
        for (const s of [-1, 1]) for (const [i, z] of [-5.2, -1.6, 2, 5.6].entries()) b.em({ x: s * (l / 2 - .02), z, g: -s * PI / 2 }, () => i % 2 ? L.estante(b, 3.2, 3.4, o.tem, { andares: 6 }) : cheiaDe(b, o, 3.2, 3.4));
        for (const z of [3.6, -2.8]) b.em({ z }, () => L.lustre(b, 3.6, .9, 9, 15, true, z > 0)); b.em({ x: -3.6, z: -p / 2 }, () => L.lampiao(b, 2.6, true)); b.em({ x: 3.6, z: -p / 2 }, () => L.lampiao(b, 2.6, true)); b.luz(0, 3, -p / 2 + 2, o.brilho || '#ffd8a0', 9, { alcance: 8, treme: .3 });
    };
    const cheiaDe = (b, o, l, a) => { const N = L.mercadoria, f = a / 5; b.caixa(l, a, .05, tom(MAD, .5), X.tabua, 0, 0, .03); for (const s of [-1, 1]) b.caixa(.09, a + .1, .44, ESC, X.madeira, s * l / 2, 0, .22); b.caixa(l + .2, .14, .5, ESC, X.madeira, 0, a, .24); for (let i = 0; i < 5; i++) { b.caixa(l, .05, .42, MAD, X.madeira, 0, .06 + i * f, .22); b.em({ y: .11 + i * f, z: .22 }, () => N[o.outro[i % o.outro.length]](b, l - .16, f - .1)); } b.barra(l, .44, 0, .22); };
    const plinto = (b, x, z, y, faz) => b.em({ x, z }, () => { b.caixa(.8, .1, .8, '#8d8478', X.marmore); b.caixa(.62, y - .2, .62, '#a59c8b', X.marmore, 0, .1); b.caixa(.76, .1, .76, '#b9b09e', X.marmore, 0, y - .1); b.barra(.8, .8); b.em({ y }, faz); });

    SALAS['bolsa-pocoes'] = (b, e, op) => {
        galeria(b, op, { pano: '#1f4a40', parede: '#5f6a62', tem: ['pocoes', 'garrafas', 'pocoes'], outro: ['pocoes', 'potes', 'garrafas', 'pocoes'], clima: { ceu: '#bfe0d4' }, brilho: '#8affd0' });
        // O frasco grande do fundo, com uma nuvem dentro.
        b.em({ z: -6 }, () => { b.torno([[1.25, 0], [1.25, .2], [1, .3], [0, .3]], 28, '#6a6460', X.marmore); b.torno([[.3, .3], [.92, .62], [1.08, 1.25], [.86, 1.9], [.3, 2.35], [.26, 2.75], [.36, 2.8], [.36, 2.88]], 30, '#3fc89a', X.luz, 0, 0, 0, true); b.torno([[.26, 2.7], [.3, 3], [0, 3.05]], 14, '#8a6238', X.madeira); b.torno([[1.09, 1.18], [1.13, 1.25], [1.09, 1.32]], 30, OURO, X.ouro); b.fogo(0, 1.4, .4, 2.6, 2, [.1, .4, .28]); for (let i = 0; i < 4; i++) b.fogo(b.entre(-.6, .6), 3.2 + i * .3, 0, .9, 1, [.16, .36, .28]); b.barra(2.4, 2.4); });
        b.em({ x: -2.8, z: 0, g: PI / 2 }, () => { L.mesa(b, 2.6, .95); real(b, 'quimica', { y: .79, l: 1.6 }); }); b.em({ x: 3, z: 1.2 }, () => L.caldeirao(b, .42, '#b06af0', true)); b.em({ x: 2.9, z: -3 }, () => { L.barril(b, .9); });
        b.ponto('nuvem', 'O frasco grande', '✦ Clima engarrafado. Pelo rótulo, uma tarde de chuva em Lasthope, safra de 1738.', 0, 1.9, -5, 0, 2.2); b.ponto('mistura', 'A mesa de mistura', '✦ Nada aqui se mistura sem dupla. A outra metade da dupla não precisa estar viva, segundo o regulamento antigo.', -2.8, 1.5, 0, 1.5, 0); b.ponto('caldeirao', 'O caldeirão roxo', '✦ Ferve sem fogo e cheira a biscoito. É assim que pega as pessoas.', 3, 1.4, 1.2, -1.5, 0);
    };
    SALAS['bolsa-livros'] = (b, e, op) => {
        galeria(b, op, { pano: '#243a5c', parede: '#6a5a4c', mat: X.tabua, chao: X.tabua, piso: '#7a5a3e', tem: ['livros', 'livros', 'rolosDePapel'], outro: ['livros', 'livros', 'rolosDePapel', 'livros'], clima: { ceu: '#d8cce8' } });
        // O livro acorrentado, aberto no ar.
        b.em({ z: -5.4 }, () => { b.torno([[.8, 0], [.8, .14], [.3, .25], [.22, .9], [.5, 1.05]], 20, '#5a4a6a', X.marmore); b.em({ y: 1.65, i: -.5 }, () => { for (const s of [-1, 1]) b.em({ r: s * .16 }, () => { b.caixa(.56, .04, .8, '#4a1f3a', X.livro, s * .29); b.caixa(.52, .06, .74, '#efe6cb', X.liso, s * .28, .04); for (let k = 0; k < 8; k++) b.caixa(.38, .004, .02, '#8a6ac0', X.luz, s * .28, .101, -.28 + k * .08); }); }); for (const s of [-1, 1]) b.cano(curva(10, t => [s * (.55 + t * .85), 1.55 - t * 1.5 - .3 * sin(t * PI), .1 * t]), .025, FERRO, X.metal, 5); b.fogo(0, 1.95, 0, 1.7, 2, [.3, .16, .46]); b.barra(1.7, 1.7); });
        b.em({ x: -2.9, z: .2, g: PI / 2 }, () => { L.mesa(b, 2.6, 1.1); b.face([-1, .8, .42], [1, .8, .42], [1, .8, -.42], [-1, .8, -.42], '#e4d4a8', X.livro); b.marca('treasure-map', 0, .806, 0, .8, '#6a4a2a', 0, true); real(b, 'bussola', { x: .8, y: .8, l: .16 }); L.vela(b, -1.1, .79, -.3, .2); }); b.em({ x: 2.9, z: -.2, g: -PI / 2 }, () => { L.mesa(b, 2, .9); b.em({ y: .79 }, () => { for (let i = 0; i < 7; i++) b.caixa(.3, .06, .22, b.um(['#6b2b25', '#28483d', '#2c3b5a', '#7a5a2a']), X.livro, -.5 + b.entre(-.03, .03), i * .062); real(b, 'xadrez', { x: .45, l: .5 }); }); }); real(b, 'escada', { x: 4.6, z: 7.1, a: 2.6, g: .1 }, [.6, .5]);
        b.ponto('acorrentado', 'O livro acorrentado', '✦ A corrente não é para o livro não fugir. É para ele não ler quem passa.', 0, 2.2, -5.2, 0, 2); b.ponto('mapa', 'O mapa', '✦ Mostra onde está quem o olha. Aqui dentro mostra uma bolsa, e dentro dela um mapa.', -2.9, 1.3, .2, 1.6, 0); b.ponto('pilha', 'A pilha de devolução', '✦ Sete livros e uma partida pela metade. As brancas jogam, e é a vez de alguém que já saiu.', 2.9, 1.5, -.2, -1.6, 0);
    };
    SALAS['bolsa-roupas'] = (b, e, op) => {
        galeria(b, op, { pano: '#5a2a4c', parede: '#7a6470', mat: X.reboco, chao: X.tabua, piso: '#6e4f3a', tem: ['rolos', 'chapeus', 'botas'], outro: ['botas', 'rolos', 'chapeus', 'rolos'], clima: { ceu: '#ecd4e4' } });
        const manequim = (x, z, g, cor, faixa, longa) => b.em({ x, z, g }, () => { b.torno([[.24, 0], [.22, .05], [.03, .1], [.03, .8]], 12, ESC, X.madeira); b.torno(longa ? [[.42, .12], [.34, .5], [.2, .98], [.19, 1.06], [.235, 1.3], [.17, 1.46], [.06, 1.53]] : [[.27, .74], [.2, .98], [.19, 1.06], [.235, 1.3], [.17, 1.46], [.06, 1.53]], 24, cor, X.pano, 0, 0, 0, true); b.torno([[.2, .99], [.212, 1.03], [.2, 1.07]], 20, faixa, X.pano); for (const s of [-1, 1]) b.cano([[s * .2, 1.38, 0], [s * .3, 1.1, .03], [s * .31, .84, .08]], [.075, .062, .07], cor, X.pano, 9); b.bola(.052, ESC, X.madeira, 0, 1.6); b.barra(.7, .7); });
        for (const [x, z, g, c, f, q] of [[-2.7, 3.2, 1.1, '#7a2f45', '#d8b46a', 1], [-2.7, .6, 1.4, '#2f4f73', '#c8ccd4', 0], [-2.7, -2, 1.5, '#e4dcd0', '#8a6ac0', 1], [2.7, 3.2, -1.1, '#3f5a3a', '#6a4428', 0], [2.7, .6, -1.4, '#c98a3a', '#5a2a1a', 1], [2.7, -2, -1.5, '#1f1c26', '#a8323a', 1]]) manequim(x, z, g, c, f, q);
        // A capa do fundo, de céu estrelado, no espelho.
        b.em({ z: -6.2 }, () => { b.torno([[1.1, 0], [1.1, .15], [0, .15]], 26, '#6a4a5e', X.marmore); manequim(-.05, 0, 0, '#2a2460', OURO, 1); const m = 14, pt = (i, k) => { const t = PI + (i / m - .5) * 3.4, w = .3 + k * .075; return [sin(t) * w, 1.62 - k * .235, cos(t) * w * .8 + .015 * sin(i * 2) * k]; }; for (let k = 1; k < 7; k++) for (let i = 1; i <= m; i++) { b.face(pt(i - 1, k), pt(i, k), pt(i, k - 1), pt(i - 1, k - 1), '#2a2468', X.pano); b.face(pt(i, k), pt(i - 1, k), pt(i - 1, k - 1), pt(i, k - 1), '#7a5ac0', X.pano); } for (let i = 0; i < 16; i++) b.fogo(b.entre(-.6, .6), b.entre(.3, 1.6), b.entre(-.2, .45), .12, 2, [.8, .8, 1]); b.barra(2, 2); });
        real(b, 'espelho', { x: 2.5, y: .9, z: -7.88, a: 2 });
        b.ponto('capa', 'A capa de céu', '✦ Pano cortado de uma noite. Esquenta como noite de verão e tem bolso, o que é raro em capa.', 0, 1.9, -5.9, 0, 2.2); b.ponto('manequins', 'Os manequins', '✦ Trocam de roupa entre si quando a porta fecha. Só não acertam os botões.', -2.7, 1.8, .6, 1.5, 0); b.ponto('preta', 'A roupa preta', '✦ Ainda guarda o cheiro de quem usou: fumaça, chuva e cerveja do Espadas e Javalis.', 2.7, 1.8, -2, -1.5, 0);
    };
    SALAS['bolsa-reliquias'] = (b, e, op) => {
        galeria(b, op, { pano: '#4f4420', parede: '#6c6454', tem: ['vasos', 'joias', 'caixas'], outro: ['joias', 'vasos', 'caixas', 'velas'], clima: { ceu: '#e4dcc0' } });
        const P = [[-2.8, 4, 'busto', .7], [2.8, 4, 'gato-de-pedra', .75], [-2.8, 1.2, 'cabeca-de-cavalo', .7], [2.8, 1.2, 'elefante', .55], [-2.8, -1.6, 'relogio-de-bolso', .3], [2.8, -1.6, 'cavalinho', .6]];
        for (const [x, z, n, a] of P) plinto(b, x, z, 1, () => b.em({ g: -Math.sign(x) * .9 }, () => A.modelo?.(n) ? b.modelo(n, { a }) : b.bola(.22, OURO, X.ouro, 0, .25)));
        // Uma porta de outro mundo, encostada e trancada.
        b.em({ z: -6.7 }, () => { b.torno([[1.5, 0], [1.5, .12], [0, .12]], 30, '#7a705c', X.marmore); const n = 40, anel = (r, z) => i => { const t = i / n * 2 * PI; return [sin(t) * r, 1.95 + cos(t) * r, z]; }; b.cano(curva(n, t => anel(1.55, 0)(t * n)), .17, '#6a6270', X.metal, 9); b.cano(curva(n, t => anel(1.34, .06)(t * n)), .05, OURO, X.ouro, 7); for (let i = 0; i < 9; i++) { const t = i / 9 * 2 * PI; b.em({ x: sin(t) * 1.55, y: 1.95 + cos(t) * 1.55, z: .12, r: -t }, () => b.caixa(.2, .26, .14, i === 4 ? '#3a3440' : '#ffb03a', i === 4 ? X.metal : X.luz, 0, -.13)); } b.leque(curva(n, t => anel(1.32, .01)(-t * n)).slice(0, n), '#14101e', X.metal); b.fogo(0, 1.95, .2, 1.6, 2, [.06, .05, .12]); b.barra(3, 1.2); });
        real(b, 'canhao', { x: -3, z: 6.8, g: .5, l: 1.3 }, [1.2, 1.4]); b.em({ x: 2.6, z: -4.4 }, () => L.bau(b)); real(b, 'roca', { x: -2.7, z: -4.4, a: 1.3 }, [1, .8]);
        b.ponto('portal', 'O arco apagado', 'O multiverso não existe mais. ✦ Este arco é de quando existia: oito das nove luzes ainda acendem. Ninguém aqui quer achar a nona.', 0, 2.1, -6.3, 0, 2.2); b.ponto('relogio', 'O relógio de bolso', '✦ Anda para trás, e só um pouco mais devagar do que deveria.', -2.8, 1.7, -1.6, 1.4, .4); b.ponto('gato', 'O gato de pedra', '✦ A ficha dele diz "não é estátua". A ficha tem marca de unha.', 2.8, 2.1, 4, -1.4, .4); b.ponto('elefante', 'O elefante de madeira', '✦ De um mundo em que o animal existia desse tamanho e era temido.', 2.8, 1.8, 1.2, -1.4, .4);
    };
    A.SALAS_DE_DENTRO = Object.keys(SALAS);
})(typeof window === 'undefined' ? globalThis : window);
