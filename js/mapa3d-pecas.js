// As peças do mapa em 3D: as marcas das localidades (os mesmos tipos de js/mapa-desenhos.js), árvores, cristais e barcos.
// Cada peça é uma malha só, com a cor em cada vértice. O raio de uma marca é 1, e ela cresce até o tamanho do lugar.
(function () {
    const A = window.Aedros, T = window.TRES;
    const { PI, sin, cos, sqrt } = Math;
    const PAREDE = '#ead9b5', SOMBRA = '#cdb78c', TELHA = '#b0593c', ESCURA = '#8a4331', PEDRA = '#b9b3a4', MADEIRA = '#7a5230', OURO = '#e8b54a', LUZ = '#ffc56a';

    // luz: quanto a peça acende. Negativo só acende de noite, positivo brilha sempre.
    function obra() {
        const partes = [], finas = [], cor = new T.Color();
        let alvo = partes;
        const por = (g, c, x = 0, y = 0, z = 0, giro = 0, luz = 0) => {
            g = g.index ? g.toNonIndexed() : g;
            if (giro) g.rotateY(giro);
            g.translate(x, y, z);
            const n = g.attributes.position.count, cores = new Float32Array(n * 3), luzes = new Float32Array(n).fill(luz);
            cor.set(c);
            for (let i = 0; i < n; i++) cores.set([cor.r, cor.g, cor.b], i * 3);
            g.deleteAttribute('uv');
            g.setAttribute('color', new T.BufferAttribute(cores, 3));
            g.setAttribute('luz', new T.BufferAttribute(luzes, 1));
            alvo.push(g);
            return o;
        };
        // Telhado de duas águas: um prisma deitado.
        const cumeeira = (l, h, p) => {
            const [x, z] = [l / 2, p / 2], v = [-x, 0, z, x, 0, z, 0, h, z, x, 0, -z, -x, 0, -z, 0, h, -z, x, 0, z, x, 0, -z, 0, h, -z, x, 0, z, 0, h, -z, 0, h, z, -x, 0, -z, -x, 0, z, 0, h, z, -x, 0, -z, 0, h, z, 0, h, -z];
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.BufferAttribute(new Float32Array(v), 3));
            g.computeVertexNormals();
            return g;
        };
        const girar = (x, z, a) => [x * cos(a) + z * sin(a), -x * sin(a) + z * cos(a)];
        const o = {
            por,
            // O que só aparece de perto: porta, chaminé, ameia. De longe a peça é desenhada sem isso.
            fino: faz => { alvo = finas; faz(); alvo = partes; return o; },
            caixa: (c, x, y, z, l, h, p, a = 0, luz = 0) => por(new T.BoxGeometry(l, h, p), c, x, y + h / 2, z, a, luz),
            cil: (c, x, y, z, r0, r1, h, n = 8, luz = 0) => por(new T.CylinderGeometry(r1, r0, h, n), c, x, y + h / 2, z, 0, luz),
            cone: (c, x, y, z, r, h, n = 8, a = 0, luz = 0) => por(new T.ConeGeometry(r, h, n), c, x, y + h / 2, z, a, luz),
            casa: (x, z, l, p, h, a = 0, telha = TELHA, parede = PAREDE, y = 0) => {
                por(new T.BoxGeometry(l, h + .3, p), parede, x, y + h / 2 - .15, z, a);
                por(cumeeira(l * 1.16, p * .62, p * 1.1), telha, x, y + h, z, a);
                const na = (u, w) => { const [dx, dz] = girar(u, w, a); return [x + dx, z + dz]; };
                return o.fino(() => {
                    for (const s of [-1, 1]) for (const f of [1, -1]) { const [u, w] = na(s * l * .3, f * (p / 2 + .004)); por(new T.PlaneGeometry(l * .13, h * .3), LUZ, u, y + h * .62, w, a + (f < 0 ? PI : 0), -1); }
                    const [u, w] = na(0, p / 2 + .005), [cx, cz] = na(l * .24, -p * .12);
                    por(new T.PlaneGeometry(l * .17, h * .6), '#4a2f1c', u, y + h * .3, w, a);
                    por(new T.BoxGeometry(l * 1.04, h * .16, p * 1.05), PEDRA, x, y + h * .05, z, a);
                    por(new T.BoxGeometry(l * .1, p * .42, l * .1), '#8d7f74', cx, y + h + p * .5, cz, a);
                });
            },
            torre: (x, z, r, h, telha = ESCURA, parede = SOMBRA, y = 0) => { o.cil(parede, x, y - .2, z, r, r * .92, h + .2, 8); o.cone(telha, x, y + h, z, r * 1.32, r * 2.2, 8); return o.fino(() => o.cil(parede, x, y + h - r * .3, z, r * 1.0, r * 1.18, r * .3, 8).caixa(LUZ, x, y + h * .66, z, r * .3, r * .6, r * 1.95, .4, -1).caixa(LUZ, x, y + h * .4, z, r * 1.98, r * .5, r * .26, .4, -1)); },
            anel: (x, z, r, n, faz) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; faz(x + cos(a) * r, z + sin(a) * r, a, i); } return o; },
            pronta: () => { const g = T.mergeGeometries([...partes, ...finas]); g.userData.grossa = partes.reduce((n, p) => n + p.attributes.position.count, 0); return g; }
        };
        return o;
    }

    const MARCAS = {
        capital() {
            const o = obra();
            o.anel(0, 0, .93, 9, (x, z, a, i) => { if (i !== 2) o.torre(x, z, .085, .34, TELHA, PAREDE); });
            for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * 2 * PI, l = 2 * .93 * sin(PI / 9); o.caixa(PAREDE, cos(a) * .875, -.1, sin(a) * .875, .07, .32, l, -a).fino(() => { for (let k = -2; k <= 2; k++) o.caixa(PAREDE, cos(a) * .895 - sin(a) * k * l * .17, .2, sin(a) * .895 + cos(a) * k * l * .17, .035, .06, l * .09, -a); }); }
            o.caixa(SOMBRA, 0, 0, 0, .44, .34, .44).torre(0, 0, .15, .8, ESCURA, PAREDE);
            for (const [x, z] of [[-.22, -.22], [.22, -.22], [-.22, .22], [.22, .22]]) o.torre(x, z, .075, .5, ESCURA, PAREDE);
            o.cil(MADEIRA, 0, 1.1, 0, .012, .012, .34, 5).caixa(OURO, .1, 1.32, 0, .2, .11, .012);
            for (const [r, n, d] of [[.47, 9, .2], [.7, 15, 0]]) o.anel(0, 0, r, n, (x, z, a, i) => o.casa(x, z, .17, .13, .11 + (i % 3) * .03, -a + PI / 2 + d, i % 4 ? TELHA : ESCURA));
            return o.fino(() => { for (const a of [.6, 2.4, 4.4]) o.casa(cos(a) * .58, sin(a) * .58, .1, .16, .2, -a, '#4d6076'); }).pronta();
        },
        cidade() {
            const o = obra().torre(0, 0, .13, .62).casa(.22, .05, .3, .2, .22, .3, ESCURA);
            for (const [r, n] of [[.42, 7], [.74, 13]]) o.anel(0, 0, r, n, (x, z, a, i) => o.casa(x, z, .22, .16, .13 + (i % 3) * .03, -a + PI / 2 + i, i % 3 ? TELHA : ESCURA));
            return o.pronta();
        },
        vila() {
            const o = obra().torre(.04, -.04, .1, .48, ESCURA, PAREDE);
            for (const [x, z, a, e] of [[-.45, .1, .2, 1.1], [.42, .22, -.4, 1], [-.12, .48, .1, 1.1], [.2, -.5, .5, 1], [-.5, -.42, -.3, .9], [.66, -.22, 1.2, .9], [-.72, .5, 1, .8], [.52, .66, .3, .8]]) o.casa(x, z, .3 * e, .21 * e, .17 * e, a, x * z > 0 ? TELHA : ESCURA);
            return o.pronta();
        },
        aldeia() {
            const o = obra();
            for (const [x, z, a, e, t] of [[-.36, 0, .3, 1.15, TELHA], [.32, .3, -.4, 1.05, '#a5813f'], [.22, -.44, .9, 1, '#a5813f'], [-.3, .6, 1.4, .9, ESCURA], [.72, -.08, 1.1, .85, '#a5813f']]) o.casa(x, z, .36 * e, .25 * e, .18 * e, a, t);
            return o.pronta();
        },
        distrito() {
            const o = obra();
            for (const [x, z, a, e] of [[-.4, -.1, 0, 1.1], [.12, .06, 0, 1.3], [.58, -.1, 0, 1], [-.3, .52, 0, 1], [.32, .56, 0, 1.1], [-.1, -.56, 0, 1], [.45, -.56, 0, .9]]) o.casa(x, z, .3 * e, .24 * e, .3 * e, a, [ '#4d6076', TELHA, '#5d7085', ESCURA][Math.round(x * 10 + z * 10 + 40) % 4]);
            return o.pronta();
        },
        posto() {
            const o = obra().cil(PEDRA, 0, -.2, 0, .3, .24, 1.05, 8).cil(PAREDE, 0, .8, 0, .31, .31, .12, 8);
            o.anel(0, 0, .27, 6, (x, z, a) => o.caixa(PAREDE, x, .92, z, .1, .1, .1, -a));
            return o.caixa(LUZ, 0, .5, 0, .1, .16, .55, 0, -1).casa(.62, .2, .36, .24, .18, .5).pronta();
        },
        fazenda() {
            const o = obra().casa(-.34, -.2, .56, .34, .26, .25, '#9c3d2a').casa(-.6, .42, .3, .22, .17, 1.2, '#a5813f');
            for (let i = 0; i < 6; i++) o.caixa(i % 2 ? '#d9b545' : '#b8952f', .22 + i * .12, 0, .1, .07, .07, 1.2, .25);
            return o.pronta();
        },
        passagem: () => obra().caixa(PEDRA, -.5, -.1, 0, .3, .8, .4).caixa(PEDRA, .5, -.1, 0, .3, .8, .4).caixa(PEDRA, 0, .55, 0, 1.4, .26, .46).caixa(LUZ, -.5, .35, .21, .1, .14, .02, 0, -1).caixa(LUZ, .5, .35, .21, .1, .14, .02, 0, -1).pronta(),
        minas() {
            const o = obra().cone('#7d6b58', 0, -.15, -.2, .95, 1.0, 7, .4).cone('#6b5b4b', .55, -.15, .05, .5, .55, 6, 1);
            o.caixa('#17100a', -.05, -.05, .42, .34, .36, .3).caixa('#d9a04a', -.24, -.05, .58, .06, .42, .06).caixa('#d9a04a', .14, -.05, .58, .06, .42, .06).caixa('#d9a04a', -.05, .34, .58, .5, .07, .08);
            return o.caixa(LUZ, -.05, .06, .575, .2, .16, .01, 0, -1).casa(-.62, .55, .3, .22, .17, .6).pronta();
        },
        ruina() {
            const o = obra();
            for (const [x, z, h, a] of [[-.55, -.2, .6, .2], [-.2, -.48, .3, .2], [.22, -.52, .8, 0], [.6, -.1, .42, -.3], [.44, .44, .22, .5], [-.44, .46, .5, .3], [0, .1, .12, .7]]) o.caixa(x > .2 ? '#a7a193' : PEDRA, x, -.1, z, .16, h + .1, .16 + (h * .4), a);
            o.cil(PEDRA, -.05, -.05, -.05, .1, .09, .5, 7).cil('#a7a193', .22, 0, .14, .1, .1, .16, 7);
            return o.pronta();
        },
        santuario() {
            const o = obra().cil(SOMBRA, 0, -.1, 0, .82, .78, .18, 12).cil(PAREDE, 0, .08, 0, .4, .4, .36, 10);
            o.anel(0, 0, .58, 8, (x, z) => o.cil(PAREDE, x, .08, z, .055, .05, .4, 6)).cil(SOMBRA, 0, .46, 0, .68, .68, .07, 12);
            o.por(new T.SphereGeometry(.42, 12, 6, 0, 2 * PI, 0, PI / 2), OURO, 0, .53, 0).cil(OURO, 0, .92, 0, .02, .02, .26, 5);
            return o.caixa(LUZ, 0, .12, 0, .84, .24, .16, 0, -1).pronta();
        },
        baixo() {
            const o = obra();
            o.torre(0, 0, .14, .74, '#6a3f86', '#7f7088');
            for (const [r, n] of [[.44, 8], [.76, 14]]) o.anel(0, 0, r, n, (x, z, a, i) => o.casa(x, z, .21, .15, .14 + (i % 3) * .05, -a + PI / 2 + i * .4, i % 3 ? '#5a2c45' : '#7a3550', '#9c8a86'));
            for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI + .3; o.cil('#4a3a3c', cos(a) * .95, 0, sin(a) * .95, .02, .02, .22, 4).por(new T.IcosahedronGeometry(.055, 0), '#ffb347', cos(a) * .95, .27, sin(a) * .95, 0, 1.6); }
            return o.pronta();
        },
        toca() {
            const o = obra();
            for (const [x, z, a, e] of [[-.4, 0, .3, 1.1], [.3, .35, -.4, 1], [.25, -.42, .9, 1], [-.25, .6, 1.4, .8]]) o.casa(x, z, .34 * e, .24 * e, .19 * e, a, '#5a2c45', '#9c8a86');
            return o.cil('#4a3a3c', 0, 0, 0, .03, .03, .34, 4).por(new T.IcosahedronGeometry(.09, 0), '#ffb347', 0, .4, 0, 0, 1.6).pronta();
        },
        boca() {
            const o = obra().cil(PEDRA, 0, -.1, 0, .82, .74, .34, 10).cil('#0b0810', 0, .2, 0, .54, .54, .06, 10);
            for (const x of [-.16, .16]) o.caixa('#e2a94f', x, .1, 0, .06, 1.25, .06);
            for (let i = 0; i < 4; i++) o.caixa('#e2a94f', 0, .38 + i * .24, 0, .32, .05, .05);
            return o.pronta();
        }
    };

    const copa = (c0, c1, tronco) => { const o = obra().cil(tronco, 0, -.1, 0, .09, .07, .5, 5); return o.por(new T.IcosahedronGeometry(.46, 0).scale(1, .92, 1), c0, 0, .72, 0).por(new T.IcosahedronGeometry(.3, 0), c1, .2, .98, .12, .7).pronta(); };
    const cristal = (c, luz) => { const o = obra(); for (const [x, z, r, h, t] of [[0, 0, .2, 1.5, .1], [.3, .1, .13, .9, .7], [-.28, .16, .15, 1.05, -.5], [.05, -.3, .1, .7, .2]]) o.por(new T.ConeGeometry(r, h, 5).rotateZ(-x * .8).rotateX(z * .8), c, x, h * .44, z, t, luz); return o.pronta(); };
    const cogumelo = c => { const o = obra(); for (const [x, z, r, h] of [[0, 0, .46, .95], [.5, .16, .24, .5], [-.36, .34, .2, .4]]) o.cil('#b2aab2', x, -.05, z, r * .22, r * .16, h, 6).por(new T.SphereGeometry(r, 8, 4, 0, 2 * PI, 0, PI / 2).scale(1, .78, 1), c, x, h * .92, z, 0, .55); return o.pronta(); };
    // A árvore de baixo é raiz que desceu: o tronco sobe e se abre para o teto.
    const raiz = (tronco, folha) => { const o = obra().cil(tronco, 0, -.1, 0, .2, .1, .8, 6).cil(tronco, 0, .7, 0, .1, .17, .8, 6); for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; o.por(new T.CylinderGeometry(.03, .07, .8, 4).rotateZ(-.8).translate(.34, 0, 0), tronco, 0, 1.62, 0, a).por(new T.IcosahedronGeometry(.22, 0), folha, cos(a) * .56, 1.78, -sin(a) * .56, 0, .35); } return o.pronta(); };
    const tufo = c => { const o = obra(); for (const [x, z, r] of [[0, 0, .3], [.34, .1, .2], [-.28, .2, .22], [.08, -.3, .2]]) o.por(new T.IcosahedronGeometry(r, 0).scale(1, .6, 1), c, x, r * .3, z, x * 3, .6); return o.pronta(); };

    // De longe cada árvore é um tufo só: a mata inteira cabe na conta.
    // Com as árvores prontas (js/modelos.js), a de longe divide o material com elas: aponta para o quadro branco da textura.
    const branca = g => { if (A.FOTOS_DO_MAPA) { const n = g.attributes.position.count, uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) uv.set([.625, .5], i * 2); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.userData.folha = true; } return g; };
    const pronta = nome => A.FOTOS_DO_MAPA && A.arvoreDoMapa(nome);
    const LONGE = {
        arvore: () => branca(obra().por(new T.IcosahedronGeometry(.5, 0).scale(1, 1.1, 1), '#557f30', 0, .68, 0).pronta()),
        pinheiro: () => branca(obra().cone('#5c8480', 0, .15, 0, .44, 1.2, 5).pronta())
    };
    const MATO = {
        arvore: () => pronta('arvore') || copa('#4f7a2c', '#6d963a', '#5b4026'),
        pinheiro: () => pronta('pinheiro') || (() => { const o = obra().cil('#4b3a2a', 0, -.1, 0, .08, .07, .4, 5); return o.cone('#3f6660', 0, .2, 0, .44, .8, 6).cone('#5f8a86', 0, .66, 0, .32, .72, 6, .5).cone('#e3eef0', 0, 1.1, 0, .17, .36, 6).pronta(); })(),
        'cogumelo-azul': () => cogumelo('#56d6e0'), 'cogumelo-verde': () => cogumelo('#88e280'), 'cogumelo-ambar': () => cogumelo('#f4b254'), 'cogumelo-rubro': () => cogumelo('#ec6040'), 'cogumelo-rosa': () => cogumelo('#e87cc4'),
        'cristal-roxo': () => cristal('#9654e0', .7), 'cristal-azul': () => cristal('#548ce8', .7), 'cristal-claro': () => cristal('#bed6e8', .3), 'cristal-brasa': () => cristal('#e25c2c', .8),
        'raiz-palida': () => raiz('#b8b4a4', '#d6f0ce'), 'raiz-ouro': () => raiz('#8a6844', '#ecba5c'), 'raiz-roxa': () => raiz('#7d5474', '#e284ce'), 'raiz-agua': () => raiz('#6a8880', '#6cdece'),
        coral: () => { const o = obra(); for (const [x, z, h, a] of [[0, 0, .9, 0], [.22, .1, .6, .5], [-.2, .12, .7, -.5], [.04, -.24, .5, .3]]) o.por(new T.CylinderGeometry(.05, .09, h, 5).rotateZ(-a), '#f48a8e', x, h * .45, z).por(new T.IcosahedronGeometry(.12, 0), '#ffbeb0', x + sin(a) * h * .5, h * .92, z, 0, .3); return o.pronta(); },
        viga: () => obra().caixa(MADEIRA, -.45, -.1, 0, .14, 1, .14).caixa(MADEIRA, .45, -.1, 0, .14, 1, .14).caixa('#9a6b40', 0, .86, 0, 1.3, .16, .18).pronta(),
        'tufo-ouro': () => tufo('#e2c454'), 'tufo-verde': () => tufo('#82ce70')
    };

    const ANDANTES = {
        carroca: () => obra().caixa(MADEIRA, 0, .16, 0, 1, .28, .56).por(new T.CylinderGeometry(.3, .3, .92, 8, 1, false, 0, PI).rotateZ(PI / 2).rotateX(-PI / 2), '#efe4c8', 0, .44, 0).caixa('#5a3f28', .86, .12, 0, .5, .36, .2).caixa('#5a3f28', 1.14, .4, 0, .16, .22, .14).pronta(),
        barco: () => obra().por(new T.CylinderGeometry(.34, .16, 1.5, 6, 1).rotateZ(PI / 2).scale(1, .6, .9), '#8a4f26', 0, .1, 0).caixa('#3a2614', .05, .1, 0, .05, 1.35, .05).por(new T.ConeGeometry(.52, 1, 3).scale(1, 1, .12).rotateY(PI / 2).rotateY(PI / 2), '#fff3d6', .12, .92, 0, 0, 0).pronta()
    };

    // Ponte do mapa: tabuleiro, guarda-corpo e pilares ao longo do traçado.
    const ponte = (trechos, cor = '#b9a98c', guarda = '#8d7f68') => {
        const o = obra();
        for (const p of trechos) for (let i = 1; i < p.length; i++) {
            const [a, b] = [p[i - 1], p[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / 1.1)), giro = -Math.atan2(b[1] - a[1], b[0] - a[0]);
            for (let k = 0; k < n; k++) {
                const f = (k + .5) / n, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, l = d / n + .02;
                o.caixa(cor, x, a[2] - .1, z, l, .14, .56, giro).caixa(guarda, x, a[2] - 1.4, z, .18, 1.32, .5, giro);
                for (const s of [-1, 1]) o.caixa(guarda, x + sin(giro) * s * .27, a[2] + .02, z + cos(giro) * s * .27, l, .12, .06, giro);
            }
        }
        return o.pronta();
    };

    const feitas = new Map();
    const buscar = caderno => nome => { const k = nome; if (!feitas.has(k)) feitas.set(k, (caderno[nome] || caderno.aldeia || caderno.arvore)()); return feitas.get(k); };
    const distantes = new Map(), buscarLonge = nome => { if (!distantes.has(nome)) distantes.set(nome, LONGE[nome]()); return distantes.get(nome); };
    A.PECAS_3D = { marca: buscar(MARCAS), mato: buscar(MATO), perto: nome => /^(arvore|pinheiro)$/.test(nome) && A.FOTOS_DO_MAPA ? buscar({ [`${nome}-perto`]: () => pronta(`${nome}-perto`) })(`${nome}-perto`) : null, longe: nome => LONGE[nome] && buscarLonge(nome), andante: buscar(ANDANTES), ponte, marcas: Object.keys(MARCAS), matos: Object.keys(MATO), obra };
})();
