// As salas dos interiores em 3D. As comuns mudam com o tipo do lugar, o reino e o nome dele; o templo de Laxus e a sede da Flor de Lis são feitos à mão.
// Os textos das salas comuns são os do lugar. Os das salas feitas à mão vêm dos livros, e o que foi inventado leva ✦.
(function (raiz) {
    const A = raiz.Aedros, X = A.MATERIAS, L = A.PECAS_DE_DENTRO, tom = A.tomDe;
    const { PI, sin, cos, min, max, floor, hypot, abs } = Math;
    const ESTILOS = {
        Capital: { parede: ['#d8c6a4', X.reboco], piso: ['#7d5a3a', X.tabua], teto: ['#6b4a2e', X.tabua], vigas: '#4a2f1c', pedra: '#a39a8a' },
        'Minério': { parede: ['#8d8880', X.bloco], piso: ['#77726a', X.laje], teto: ['#4d3a2a', X.tabua], vigas: '#382619', pedra: '#7d786f' },
        Agricultura: { parede: ['#dfcba0', X.reboco], piso: ['#8a6a45', X.tabua], teto: ['#7a5a38', X.tabua], vigas: '#5a3c22', pedra: '#a89a80' },
        'Portuário': { parede: ['#c9cfc8', X.reboco], piso: ['#6f5a45', X.tabua], teto: ['#5d4a38', X.tabua], vigas: '#3f3228', pedra: '#8f979a' },
        Deserto: { parede: ['#dbb27c', X.reboco], piso: ['#c08a5a', X.azulejo], teto: ['#8a6238', X.tabua], vigas: '#6b4526', pedra: '#c49a6a' },
        Norte: { parede: ['#7a5638', X.tabua], piso: ['#6a4c34', X.tabua], teto: ['#4f3826', X.tabua], vigas: '#38261a', pedra: '#8a8f96' }
    };
    const janela = (u, l = 1.1, a = 1.5, y = 1.1, o = {}) => ({ u, l, a, y, ...o }), porta = (u = 0, l = 1.3, a = 2.35, o = {}) => ({ u, l, a, y: 0, tipo: 'porta', ...o });
    // Luz do dia que entra por uma janela da parede esquerda (s = -1) ou direita (s = 1).
    const sol = (b, s, z, l, y, a, larg, cor = [1, .86, .62], f = .16) => { const x = s * larg / 2, d = -s * (y + a) * .85; b.feixe([[x, y + a, z - l / 2], [x, y + a, z + l / 2], [x, y, z + l / 2], [x, y, z - l / 2]], [[x + d, 0, z - l / 2 + .5], [x + d, 0, z + l / 2 + .5], [x - s * y * .85, 0, z + l / 2 + .5], [x - s * y * .85, 0, z - l / 2 + .5]], cor, f); };
    const comum = (b, e, l, p, h, vaos, o = {}) => { L.casca(b, { l, p, h, parede: e.parede, piso: e.piso, teto: e.teto, vigas: e.vigas, rodape: e.parede[1] === X.reboco ? '#5a3f28' : null, vaos: { frente: [porta(0, 1.3, 2.35), ...(o.frente || [janela(-l * .32), janela(l * .32)])], ...vaos }, ...o.casca }); b.entrada = [0, p / 2 - 1]; b.olha = o.olha || [0, 1.4, -p / 2]; b.clima = { ceu: '#cfd8e6', chao: '#6b5138', amb: .62, ...o.clima }; };
    const barda = (b, tem, l, x, z, g, o) => b.em({ x, z, g }, () => L.estante(b, l, o?.a || 2.1, tem, o));

    const SALAS = {
        taverna(b, e, op) {
            const l = b.entre(10, 12), p = b.entre(12, 14), h = 4, lado = b.um([-1, 1]), pisos = [-p * .16, p * .2];
            const vaos = pisos.map(z => janela(z * -lado, 1.3, 1.5));
            comum(b, e, l, p, h, { [lado > 0 ? 'esq' : 'dir']: vaos });
            for (const z of pisos) sol(b, -lado, z, 1.3, 1.1, 1.5, l);
            b.em({ x: lado * l / 2, z: .3, g: -lado * PI / 2 }, () => L.lareira(b, e.pedra, op.gente));
            // O balcão, com os barris atrás.
            b.em({ z: -p / 2 + 2.3, x: -lado * .8 }, () => { L.balcao(b, 4.8); for (const x of [-1.6, -.4, 1.1]) L.caneca(b, x, 1.03, b.entre(-.1, .15)); L.prato(b, .4, 1.03, .1); if (op.gente) b.em({ z: -.75, x: .3 }, () => L.gente(b, { avental: '#d8ccb4', faz: 'mesa' })); });
            barda(b, ['garrafas', 'potes', 'garrafas'], 2.6, -lado * 2.2, -p / 2 + .02, 0);
            for (const x of [.3, 1.35, 2.4]) b.em({ x: lado * x, z: -p / 2 + .6 }, () => { b.caixa(.95, .3, 1, '#4a2f1c', X.madeira); b.em({ y: .3 }, () => L.barrilDeitado(b)); if (x < 2) b.em({ y: 1.1, x: lado * .5 }, () => L.barrilDeitado(b, .38)); b.barra(1, 1.2); });
            const mesas = [[-lado * l * .3, -p * .06], [-lado * l * .3, p * .25], [lado * l * .1, p * .1], [lado * l * .27, p * .34]];
            mesas.forEach(([x, z], i) => b.em({ x, z, g: b.entre(-.3, .3) }, () => {
                const comprida = i === 0 && !op.jogo, cheia = op.gente && i !== 3;
                if (comprida) { L.mesa(b, 2.5, .85, undefined, op.toalha && '#d9cdb8'); for (const s of [-1, 1]) b.em({ z: s * .78 }, () => L.banco(b, 2.2)); }
                else { L.mesaRedonda(b, .68, undefined, op.jogo ? '#2f6b4a' : op.toalha ? '#d9cdb8' : null); for (let k = 0; k < 4; k++) b.em({ g: k * PI / 2 + .4 }, () => b.em({ z: 1.02, g: PI }, () => op.toalha ? L.cadeira(b) : L.banqueta(b))); }
                L.vela(b, 0, .79, 0, .14, op.gente);
                const lugares = comprida ? [[-.6, -.78, 0], [.5, .78, PI], [.6, -.78, 0]] : [0, 1, 2].map(k => { const g = k * PI / 2 + .4; return [sin(g) * 1.02, cos(g) * 1.02, g + PI]; });
                lugares.forEach(([a, c, g], k) => { b.em({ x: a * .5, z: c * .42, y: comprida ? .78 : .785 }, () => { if (op.jogo) for (let n = 0; n < 4; n++) b.em({ g: g + b.entre(-.3, .3), x: n * .05 }, () => b.caixa(.07, .004, .1, n % 2 ? '#efe6cb' : '#8a2f35', X.liso, 0, n * .004)); else k % 2 ? L.prato(b, 0, 0, 0) : L.caneca(b, 0, 0, 0); }); if (cheia && b.acaso() > .18) b.em({ x: a, z: c, g }, () => L.gente(b, { pose: 'senta', faz: k === 1 ? 'caneca' : 'mesa', barba: b.acaso() > .5, longo: b.acaso() > .6 })); });
                if (i === 3) b.canto = b.onde(0, .9, 0);
            }));
            b.em({ z: p * .06 }, () => L.lustre(b, 2.75, .85, 8, op.gente ? 12 : 0, op.gente));
            if (op.cama) b.em({ x: -lado * (l / 2 - .65), z: -p / 2 + 1.1 }, () => { for (let i = 0; i < 11; i++) b.caixa(1.2, .09, .34, '#6b4a2e', X.tabua, 0, .3 + i * .33, 3.1 - i * .32); b.cano([[lado * .58, 1.2, 3.2], [lado * .58, 4.4, 0]], .04, '#4a2f1c', X.madeira); for (let i = 0; i < 6; i++) b.cano([[lado * .58, .3 + i * .6, 3.1 - i * .58], [lado * .58, 1.25 + i * .58, 3.1 - i * .56]], .025, '#4a2f1c', X.madeira, 5); b.barra(1.3, 3.8, 0, 1.4); });
            else b.em({ x: -lado * (l / 2 - .5), z: -p / 2 + 3 }, () => { L.barril(b); b.em({ z: .8 }, () => L.barril(b, .9)); });
            b.em({ x: lado * l / 2, z: p * .36, g: -lado * PI / 2 }, () => L.lampiao(b, 2.1, op.gente, 3));
            b.lugares = { dono: [-lado * .8 + .3, 1.95, -p / 2 + 1.55, 0, 2.1], oferta: [-lado * 1.9, 1.35, -p / 2 + 2.3, 0, 1.5], gancho: [lado * l * .27, 1.2, p * .34, -lado * 1.3, 0], quando: [0, 2.6, p / 2 - .3, 0, -2] };
        },
        forja(b, e, op) {
            const l = b.entre(9, 10.5), p = b.entre(10, 12), h = 4.6, s = b.um([-1, 1]), pedra = { ...e, parede: [e.pedra, X.bloco], piso: [tom(e.pedra, .72), X.laje] };
            comum(b, pedra, l, p, h, { [s > 0 ? 'esq' : 'dir']: [janela(s * p * .1, 1.6, 1.6, 1.3)] }, { clima: { amb: .5, chao: '#7a4a30' } });
            sol(b, -s, -p * .1, 1.6, 1.3, 1.6, l);
            b.em({ x: s * l * .16, z: -p / 2 }, () => {
                b.caixa(2.6, .85, 1.5, e.pedra, X.bloco, 0, 0, .75); b.caixa(2.2, .1, 1.1, '#241d1a', X.bloco, 0, .83, .8);
                for (const x of [-1.12, 1.12]) b.caixa(.36, 1.5, 1.3, e.pedra, X.bloco, x, .85, .65);
                b.em({ y: 2.35 }, () => { const q = [[-1.4, 0, 1.45], [1.4, 0, 1.45], [.6, 1.5, .8], [-.6, 1.5, .8]]; b.face(...q, e.pedra, X.bloco); b.face([1.4, 0, 1.45], [1.4, 0, 0], [.6, 1.5, 0], [.6, 1.5, .8], e.pedra, X.bloco); b.face([-1.4, 0, 0], [-1.4, 0, 1.45], [-.6, 1.5, .8], [-.6, 1.5, 0], e.pedra, X.bloco); b.caixa(1.2, 3, .8, e.pedra, X.bloco, 0, 1.5, .4); });
                b.barra(2.7, 3, 0, 0);
                if (op.gente) { b.bola(.75, '#ff6a1e', X.brasa, 0, .88, .8, [1.05, .22, .6]); for (const [x, t] of [[-.35, .7], [0, 1.05], [.38, .75]]) b.fogo(x, .98 + t * .4, .8, t); b.luz(0, 1.7, 1.8, '#ff7f30', 26, { alcance: 14, sombra: true }); }
                b.em({ x: 1.95, z: .9, y: .7, r: PI / 2 }, () => b.torno([[.1, 0], [.42, .25], [.45, .5], [.42, .8], [.12, 1.2]], 14, '#5a3524', X.pano).torno([[.03, -.3], [.08, 0]], 8, '#4a4a4e', X.metal)); b.caixa(.5, .7, .5, '#523420', X.madeira, 1.95 - .5, 0, .9); b.barra(1.4, .9, 1.9, .9);
            });
            b.em({ x: s * l * .02, z: -p / 2 + 3.1, g: s * .4 }, () => { L.bigorna(b); if (op.gente) { b.caixa(.4, .03, .05, '#ff8a3a', X.brasa, -.1, .86); b.fogo(-.1, .95, 0, .28); } });
            if (op.gente) { b.em({ x: s * l * .02 - s * .75, z: -p / 2 + 3.2, g: s * 1.7 }, () => L.gente(b, { faz: 'martelo', avental: '#5a3a26', barba: true, s: 1.08 })); b.em({ x: -s * l * .3, z: p * .12, g: s * 1.2 }, () => L.gente(b, { faz: 'mesa', avental: '#6b4a30' })); }
            b.em({ x: -s * (l / 2 - .55), z: p * .16, g: s * PI / 2 }, () => { L.mesa(b, 2.8, .9); b.em({ y: .79, x: -.6, r: PI / 2 - .05, g: .3 }, () => L.espada(b, .95)); b.caixa(.3, .09, .2, '#6b6d75', X.metal, .5, .79); b.em({ x: 1, y: .79 }, () => b.torno([[0, 0], [.13, 0], [.16, .1], [.1, .22], [0, .25]], 12, '#8a8d95', X.metal, 0, 0, 0, true)); });
            b.em({ x: s * (l / 2 - .7), z: p * .02 }, () => { b.caixa(.8, .55, 1.6, '#6b4a2e', X.tabua); b.agua(.66, 1.44, 0, .5, 0, '#2f5a63'); b.barra(.85, 1.65); });
            b.em({ x: s * l / 2, z: p * .27, g: -s * PI / 2 }, () => { const n = op.armas ? 5 : 3; b.caixa(n * .62, .1, .06, '#4a2f1c', X.madeira, 0, 2.35, .04); b.caixa(n * .62, .1, .06, '#4a2f1c', X.madeira, 0, 1.4, .04); for (let i = 0; i < n; i++) b.em({ x: (i - (n - 1) / 2) * .6, y: 1.25, z: .1 }, () => i % 2 ? b.em({ y: .6 }, () => L.escudo(b, .27, b.um(['#7a2f2a', '#2f4f6a', '#4f6a3a']))) : b.em({ y: 1.35, r: PI }, () => L.espada(b, 1.1))); });
            barda(b, op.armas ? ['caixas', 'botas'] : 'caixas', 2, -s * l * .3, -p / 2 + .02, 0, { a: 1.7 });
            for (const [x, z] of [[.42, .4], [.33, .43]]) b.em({ x: -s * l * x, z: p * z - .3 }, () => L.barril(b, b.entre(.8, 1)));
            b.em({ x: -s * l / 2, z: -p * .28, g: s * PI / 2 }, () => L.lampiao(b, 2.2, op.gente, 4));
            b.lugares = { dono: [-s * .6, 1.9, -p / 2 + 3.2, -s * .4, 2.2], oferta: [s * (l / 2 - .3), 2.5, p * .27, -s * 2.2, 0], gancho: [-s * (l / 2 - .6), 1.3, p * .16, s * 1.7, 0], quando: [0, 2.6, p / 2 - .3, 0, -2] };
        },
        loja(b, e, op) {
            const l = b.entre(7.5, 9), p = b.entre(8.5, 10), h = 3.5, tem = op.tem, s = b.um([-1, 1]);
            comum(b, e, l, p, h, {}, { frente: [janela(-l * .3, 1.7, 1.7, .8), janela(l * .3, 1.7, 1.7, .8)] });
            for (const u of [-l * .3, l * .3]) b.feixe([[u - .85, 2.5, p / 2], [u + .85, 2.5, p / 2], [u + .85, .8, p / 2], [u - .85, .8, p / 2]], [[u - .7, 0, p / 2 - 2.6], [u + 1, 0, p / 2 - 2.6], [u + 1, 0, p / 2 - .8], [u - .7, 0, p / 2 - .8]], [1, .88, .66], .17);
            b.em({ x: s * .6, z: -p / 2 + 2.1 }, () => { L.balcao(b, 3.6); b.em({ x: -1.2, y: 1.03 }, () => { b.caixa(.3, .04, .2, '#c69a4a', X.ouro); b.cano([[0, .04, 0], [0, .42, 0]], .015, '#c69a4a', X.ouro, 5); b.caixa(.44, .02, .02, '#c69a4a', X.ouro, 0, .4); for (const x of [-.2, .2]) b.torno([[0, 0], [.08, .015], [.075, .03]], 12, '#c69a4a', X.ouro, x, .16).cano([[x, .4, 0], [x, .18, 0]], .003, '#c69a4a', X.ouro, 3); }); b.caixa(.4, .04, .3, '#efe6cb', X.livro, .9, 1.03); L.vela(b, 1.35, 1.03, 0, .2, op.gente); if (op.gente) b.em({ z: -.7 }, () => L.gente(b, { faz: 'mesa', longo: b.acaso() > .5, avental: b.acaso() > .5 ? '#c9bda4' : null })); });
            const larg = (l - .6) / 3;
            for (const k of [-1, 0, 1]) barda(b, tem[(k + 1) % tem.length] === 'joias' ? ['joias', 'vasos'] : tem, larg - .1, k * larg, -p / 2 + .02, 0, { a: 2.35 });
            for (const x of [-1, 1]) for (const [i, z] of [-p * .12, p * .15].entries()) barda(b, tem[(i + (x > 0 ? 1 : 0)) % tem.length], 2.1, x * (l / 2 - .02), z + .3, -x * PI / 2, { a: 2 });
            // A mesa do meio mostra o que a casa tem de melhor.
            b.em({ x: -s * l * .1, z: p * .16, g: .12 }, () => { L.mesa(b, 1.9, .95, undefined, '#6b3a45'); const que = tem[0]; b.em({ y: .8 }, () => { b.em({ z: -.16 }, () => A.naPrateleira(b, que, 1.6, .34)); b.em({ z: .2 }, () => A.naPrateleira(b, tem[tem.length - 1], 1.6, .3)); }); });
            if (op.roupa) for (const x of [-1, 1]) b.em({ x: x * l * .27, z: p * .33, g: -x * .5 + PI }, () => { b.torno([[.2, 0], [.18, .05], [.025, .1], [.025, .8]], 10, '#4a2f1c', X.madeira); b.torno([[.3, .45], [.2, .9], [.19, 1.05], [.23, 1.3], [.16, 1.48], [.05, 1.54]], 14, x > 0 ? '#2f4f73' : '#8a3040', X.pano, 0, 0, 0, true); b.bola(.05, '#4a2f1c', X.madeira, 0, 1.6); b.barra(.6, .6); });
            if (op.tear) b.em({ x: s * l * .24, z: p * .3, g: -s * .6 }, () => { for (const x of [-.8, .8]) for (const z of [-.5, .5]) b.caixa(.1, 1.7, .1, '#523420', X.madeira, x, 0, z); for (const [y, z] of [[1.65, -.5], [1.65, .5], [.7, .5], [.3, -.5]]) b.caixa(1.7, .1, .1, '#6b4a2e', X.madeira, 0, y, z); b.face([-.7, .8, .5], [.7, .8, .5], [.7, 1.2, -.45], [-.7, 1.2, -.45], '#b0603a', X.pano); for (let i = 0; i < 16; i++) b.cano([[-.7 + i * .093, 1.2, -.45], [-.7 + i * .093, 1.65, -.5]], .004, '#efe6cb', X.liso, 3); b.barra(1.8, 1.2); });
            if (op.luzes && op.gente) for (let i = 0; i < 14; i++) L.vela(b, -s * l * .1 + b.entre(-.8, .8), .81, p * .16 + b.entre(-.35, .35), b.entre(.12, .3));
            if (op.gente) b.em({ x: s * l * .2, z: p * .02, g: PI - s * .3 }, () => L.gente(b, { veste: b.acaso() > .5, longo: true }));
            b.em({ z: 0 }, () => L.lustre(b, 2.5, .55, 6, op.gente ? 13 : 0, op.gente, true));
            for (const x of [-1, 1]) b.em({ x: x * l / 2, z: p * .4, g: -x * PI / 2 }, () => L.lampiao(b, 2.1, op.gente, x === s ? 4 : 0));
            b.lugares = { dono: [s * .6, 1.85, -p / 2 + 1.4, 0, 2], oferta: [-s * l * .1, 1.25, p * .16, 0, 1.5], gancho: [s * 1.5, 1.35, -p / 2 + 2.1, 0, 1.6], quando: [0, 2.6, p / 2 - .3, 0, -2] };
        },
        botica(b, e, op) {
            const l = b.entre(7.5, 8.5), p = b.entre(8.5, 10), h = 3.7, s = b.um([-1, 1]);
            comum(b, { ...e, piso: [tom(e.pedra, .8), X.laje] }, l, p, h, { [s > 0 ? 'esq' : 'dir']: [janela(-s * p * .22, 1.2, 1.6, 1.1, { arco: true })] }, { clima: { amb: .55, ceu: '#bcd6cf', chao: '#5a4a50' } });
            sol(b, -s, p * .22, 1.2, 1.1, 1.6, l, [.8, 1, .82], .14);
            b.em({ x: -s * .5, z: -p / 2 + 2.1 }, () => { L.balcao(b, 3.4, '#5a4030'); b.em({ y: 1.03, x: .9 }, () => A.naPrateleira(b, 'pocoes', 1.2, .4)); b.em({ x: -.9, y: 1.03 }, () => b.torno([[0, 0], [.08, 0], [.12, .13], [.1, .14], [0, .05]], 12, '#cfc8b8', X.marmore).cano([[.03, .06, 0], [.12, .24, .04]], .02, '#cfc8b8', X.marmore)); if (op.gente) b.em({ z: -.7 }, () => L.gente(b, { faz: 'mesa', veste: true, roupa: '#35504a', longo: true })); });
            for (const k of [-1, 0, 1]) barda(b, ['potes', 'pocoes', 'garrafas', 'pocoes', 'livros'], (l - .8) / 3, k * (l - .6) / 3, -p / 2 + .02, 0, { a: 2.4 });
            barda(b, ['pocoes', 'potes'], 2.4, s * (l / 2 - .02), -p * .08, -s * PI / 2, { a: 2.2 });
            b.em({ x: s * (l / 2 - 1.3), z: p * .24 }, () => L.caldeirao(b, .42, b.um(['#5ad1a8', '#b06af0', '#6fd0ee']), op.gente));
            b.em({ x: -s * (l / 2 - .6), z: -p * .1, g: s * PI / 2 }, () => { L.mesa(b, 2.2, .9); b.em({ y: .79 }, () => { b.bola(.13, '#9fd8c8', X.metal, -.5, .28, 0); b.cano([[-.5, .4, 0], [-.35, .58, 0], [0, .5, 0], [.2, .2, 0]], .018, '#9fd8c8', X.metal, 6); b.torno([[0, 0], [.09, 0], [.1, .1], [.03, .2]], 10, '#d6a84a', X.luz, .22, 0); b.rolo(.07, .1, '#4a4a4e', X.metal, -.5, 0, 0, 8); if (op.gente) b.fogo(-.5, .14, 0, .13); b.caixa(.34, .04, .26, '#6b2b25', X.livro, .75, 0, .1); }); });
            // Ervas secando nas vigas.
            b.noTeto(() => { for (let i = 0; i < 13; i++) b.em({ x: b.entre(-l * .4, l * .4), y: h - .4, z: b.entre(-p * .3, p * .35) }, () => { b.cano([[0, .4, 0], [0, -.1, 0]], .006, '#8a7a5a', X.liso, 3); const c = b.um(['#6b7f45', '#8a7a3f', '#7a5a7f', '#9a6a4a', '#55703f']); for (let k = 0; k < 6; k++) b.cano([[0, -.1, 0], [sin(k) * .07, -.35, cos(k) * .07], [sin(k) * .13, -.55, cos(k) * .13]], [.008, .03, .008], c, X.palha, 4); }); });
            for (const z of [.38, .12]) b.em({ x: -s * (l / 2 - .5), z: p * z }, () => L.vaso(b, b.entre(1, 1.4), b.um(['#4f7a3f', '#3f7a5f', '#7a8a3f'])));
            b.em({ z: p * .05 }, () => L.lustre(b, 2.6, .5, 5, op.gente ? 11 : 0, op.gente, true));
            b.lugares = { dono: [-s * .5, 1.85, -p / 2 + 1.4, 0, 2], oferta: [-s * .5 + .9, 1.4, -p / 2 + 2.1, 0, 1.6], gancho: [-s * (l / 2 - .6), 1.4, -p * .1, s * 1.6, 0], quando: [0, 2.6, p / 2 - .3, 0, -2] };
        },
        biblioteca(b, e, op) {
            const l = b.entre(10, 12), p = b.entre(13, 15), h = 5, tem = op.papel ? ['livros', 'rolosDePapel', 'rolosDePapel'] : ['livros'];
            comum(b, e, l, p, h, { fundo: [janela(0, 2, 2.9, 1.2, { arco: true })] }, { clima: { amb: .58 } });
            b.feixe([[-1, 4.1, -p / 2], [1, 4.1, -p / 2], [1, 1.2, -p / 2], [-1, 1.2, -p / 2]], [[-1, 0, -p / 2 + 5], [1.3, 0, -p / 2 + 5], [1.3, 0, -p / 2 + 1.6], [-1, 0, -p / 2 + 1.6]], [1, .88, .68], .2);
            for (const x of [-1, 1]) { const n = floor((p - 1) / 2.5); for (let i = 0; i < n; i++) barda(b, tem, 2.4, x * (l / 2 - .02), -p / 2 + 1.7 + i * 2.5, -x * PI / 2, { a: 3.4 }); barda(b, tem, l / 2 - 2.1, x * (l / 4 + .8), -p / 2 + .02, 0, { a: 3.4 }); }
            for (const x of [-1, 1]) for (const z of [-p * .16, p * .1]) b.em({ x: x * l * .285, z }, () => { for (const g of [0, PI]) b.em({ g, z: g ? -.01 : .01 }, () => L.estante(b, 2.3, 2.2, tem)); });
            for (const [i, z] of [-p * .22, p * .08, p * .32].entries()) b.em({ z, x: i === 2 ? -l * .2 : 0 }, () => {
                L.mesa(b, i === 2 ? 2 : 1.6, 1, '#6a4428'); b.em({ y: .79, x: .3, g: .2 }, () => b.caixa(.42, .03, .3, '#4a2f45', X.livro).caixa(.19, .02, .26, '#efe6cb', X.liso, -.1, .03).caixa(.19, .02, .26, '#efe6cb', X.liso, .1, .03)); for (let k = 0; k < 4; k++) b.caixa(.26, .05, .2, b.um(['#6b2b25', '#28483d', '#2c3b5a', '#7a5a2a']), X.livro, -.55 + b.entre(-.03, .03), .79 + k * .052, -.2); L.vela(b, -.15, .79, -.25, .2, op.gente);
                b.em({ z: .85, g: PI }, () => L.cadeira(b)); if (op.gente && i < 2) b.em({ z: .85, x: .1, g: PI }, () => L.gente(b, { pose: 'senta', faz: 'mesa', veste: true, longo: i === 1 }));
            });
            b.em({ x: -l / 2 + .75, z: p * .24, r: -.17 }, () => { for (const z of [-.22, .22]) b.caixa(.06, 3.3, .05, '#523420', X.madeira, 0, 0, z); for (let i = 1; i < 10; i++) b.caixa(.05, .04, .42, '#6b4a2e', X.madeira, 0, i * .32); });
            b.em({ x: l * .22, z: p * .36 }, () => { b.torno([[.22, 0], [.2, .06], [.04, .12], [.04, .7], [.2, .78]], 12, '#523420', X.madeira); b.bola(.36, '#3f6f7f', X.livro, 0, 1.15, 0, [1, 1, 1], 18); b.em({ y: 1.15, r: .4 }, () => b.torno([[.4, -.02], [.42, 0], [.4, .02], [.38, 0], [.4, -.02]], 24, '#c69a4a', X.ouro)); b.barra(.8, .8); });
            if (op.gente) b.em({ x: l * .08, z: -p * .4, g: .3 }, () => L.gente(b, { faz: 'livro', veste: true, roupa: '#4b3f5e', barba: true, cabelo: '#b9b4ab' }));
            for (const z of [-p * .1, p * .25]) b.em({ z }, () => L.lustre(b, 3.4, .7, 8, op.gente ? 11 : 0, op.gente, z < 0));
            b.lugares = { dono: [l * .08, 1.95, -p * .4, 0, 1.8], oferta: [.2, 1.2, -p * .22, 1.3, .9], gancho: [-l / 2 + .4, 2, p * .1, 1.9, 0], quando: [0, 2.6, p / 2 - .3, 0, -2] };
        },
        padaria(b, e, op) {
            const l = b.entre(7.5, 9), p = b.entre(8.5, 9.5), h = 3.6, s = b.um([-1, 1]), frio = op.peixe || op.carne;
            comum(b, { ...e, piso: [frio ? '#9aa3a3' : tom(e.pedra, .95), frio ? X.azulejo : X.laje] }, l, p, h, { [s > 0 ? 'esq' : 'dir']: [janela(-s * p * .15, 1.3, 1.4)] }, { frente: [janela(-l * .3, 1.6, 1.5, .9), janela(l * .3, 1.6, 1.5, .9)] });
            sol(b, -s, p * .15, 1.3, 1.1, 1.4, l);
            b.em({ x: -s * .7, z: -p / 2 + 2.6 }, () => {
                L.balcao(b, 4, frio ? '#8a8f8c' : undefined, frio ? '#cfd6d4' : undefined);
                if (op.peixe) for (let i = 0; i < 9; i++) b.em({ x: -1.6 + i * .4, y: 1.08, g: b.entre(-.3, .3) }, () => { const c = b.um(['#8fa6b5', '#b57f6a', '#9fb0a0']); b.bola(.09, c, X.metal, 0, 0, 0, [.55, .4, 2], 10); b.leque([[0, .01, -.16], [.07, .01, -.27], [-.07, .01, -.27]].reverse(), c, X.metal); });
                else if (op.carne) for (let i = 0; i < 6; i++) b.bola(.11, b.um(['#a84a42', '#b9665a', '#8f3a36']), X.liso, -1.5 + i * .6, 1.1, b.entre(-.08, .08), [1.4, .65, 1], 9);
                else { b.em({ y: 1.03, z: .08 }, () => A.naPrateleira(b, 'paes', 3.6, .3)); }
                if (op.gente) b.em({ z: -.8, x: .4 }, () => L.gente(b, { faz: op.carne ? 'martelo' : 'mesa', avental: '#e6dfd0' }));
            });
            if (frio) { b.caixa(l - 1.2, .1, .1, '#4a4a4e', X.metal, 0, 2.5, -p / 2 + .35); for (let x = -l / 2 + 1; x < l / 2 - .8; x += .55) b.em({ x, y: 2.5, z: -p / 2 + .35 }, () => { b.cano([[0, 0, 0], [0, -.15, .03], [0, -.2, 0]], .01, '#4a4a4e', X.metal, 4); if (op.peixe) b.bola(.1, b.um(['#8fa6b5', '#7f97a8', '#b08a78']), X.metal, 0, -.55, 0, [.75, 3, .5], 10); else b.torno([[0, 0], [.09, .06], [.15, .22], [.08, .5], [.03, .62], [0, .64]], 10, b.um(['#9a4a3a', '#b0604a', '#7a3a2f']), X.liso, 0, -.85, 0, true); }); for (const [x, z] of [[.36, .2], [.36, .33]]) b.em({ x: s * l * x, z: p * z }, () => L.barril(b, .9)); }
            else b.em({ x: s * l * .3, z: -p / 2 }, () => {
                b.bola(1.25, '#c98a62', X.bloco, 0, .9, .3, [1, 1.05, 1.05], 18); b.caixa(2.5, .95, 1.6, e.pedra, X.bloco, 0, 0, .8); b.barra(2.6, 3.2);
                b.em({ z: 1.42 }, () => { b.caixa(1.3, .95, .25, '#a0694a', X.bloco, 0, .9); b.face([-.42, 1, .13], [.42, 1, .13], [.42, 1.55, .13], [-.42, 1.55, .13], op.gente ? '#ff7a2a' : '#1b1614', op.gente ? X.brasa : X.liso); if (op.gente) { b.fogo(-.1, 1.25, .16, .45); b.fogo(.18, 1.2, .16, .35); b.luz(0, 1.35, .9, '#ff8a3a', 17, { sombra: true, alcance: 11 }); } });
                b.em({ x: -1.6, z: .5, r: .08 }, () => b.rolo(.025, 2, '#8a6540', X.madeira, 0, 0, 0, 6).caixa(.32, .4, .03, '#8a6540', X.madeira, 0, 1.9));
            });
            if (!frio) { barda(b, 'paes', 2.3, -s * l * .27, -p / 2 + .02, 0, { a: 2, andares: 4 }); for (const z of [-p * .02, p * .13, p * .27]) b.em({ x: s * (l / 2 - .5), z: z + .3 }, () => L.saco(b)); barda(b, 'paes', 2, -s * (l / 2 - .02), -p * .12, s * PI / 2, { a: 1.7, andares: 3 }); }
            b.em({ x: -s * l * .2, z: p * .22 }, () => { L.mesa(b, 1.7, .9); b.em({ y: .79 }, () => A.naPrateleira(b, frio ? 'potes' : 'paes', 1.4, .3)); });
            if (op.gente) b.em({ x: s * l * .06, z: p * .06, g: PI + s * .2 }, () => L.gente(b, { longo: true, veste: true }));
            b.em({ z: p * .06 }, () => L.lustre(b, 2.6, .5, 6, op.gente ? 11 : 0, op.gente, Boolean(frio)));
            b.lugares = { dono: [-s * .7 + .4, 1.85, -p / 2 + 1.8, 0, 2.2], oferta: [-s * 1.9, 1.35, -p / 2 + 2.6, 0, 1.5], gancho: [-s * l * .2, 1.2, p * .22, s * 1.5, 0], quando: [0, 2.6, p / 2 - .3, 0, -2] };
        },
        oficina(b, e, op) {
            const l = b.entre(8.5, 10), p = b.entre(10, 11.5), h = 4, s = b.um([-1, 1]);
            comum(b, e, l, p, h, { esq: [janela(-p * .2, 1.5, 1.6), janela(p * .15, 1.5, 1.6)] });
            for (const z of [-p * .2, p * .15]) sol(b, -1, -z, 1.5, 1.1, 1.6, l);
            b.em({ x: l / 2 - .6, z: -p * .12, g: -PI / 2 }, () => { L.mesa(b, 3.6, 1, '#8f6238'); b.caixa(.35, .18, .3, '#4a4a4e', X.metal, -1.3, .79, .25); b.caixa(1.1, .06, .16, '#c49a62', X.madeira, .2, .79); b.em({ x: .9, y: .79, z: .1 }, () => { for (let i = 0; i < 12; i++) b.bola(.04, '#d9b57a', X.palha, b.entre(-.3, .3), .02, b.entre(-.25, .25), [1, .6, 1], 5); }); });
            b.em({ x: l / 2, z: -p * .12, g: -PI / 2 }, () => { b.caixa(3, 1.1, .05, '#6b4a2e', X.tabua, 0, 1.35, .03); for (let i = 0; i < 8; i++) b.em({ x: -1.3 + i * .37, y: 1.55, z: .1 }, () => i % 3 === 0 ? b.rolo(.018, .5, '#8a6238', X.madeira, 0, 0, 0, 6).caixa(.22, .1, .07, '#5d5f66', X.metal, 0, .45) : i % 3 === 1 ? b.face([-.09, .1, 0], [.09, .1, 0], [.04, .72, 0], [-.04, .72, 0], '#aab0b8', X.metal).caixa(.14, .13, .04, '#6b4526', X.madeira) : b.caixa(.04, .4, .02, '#aab0b8', X.metal, 0, .25).rolo(.022, .22, '#8a6238', X.madeira, 0, .02, 0, 6)); });
            if (op.gente) b.em({ x: l / 2 - 1.6, z: -p * .1, g: PI / 2 }, () => L.gente(b, { faz: 'martelo', avental: '#6b4a30', barba: b.acaso() > .4 }));
            if (op.alaudes) { for (let i = 0; i < 6; i++) b.em({ x: -l * .35 + i * l * .14, y: 1.35, z: -p / 2 + .12 }, () => L.alaude(b, b.um(['#b0733a', '#8a4a26', '#c99a55', '#6b3a22']))); b.caixa(l * .85, .07, .08, '#4a2f1c', X.madeira, 0, 2.35, -p / 2 + .05); }
            else b.em({ x: -s * l * .16, z: -p / 2 + .7 }, () => { for (let i = 0; i < 15; i++) b.em({ y: .08 + floor(i / 5) * .16, z: (i % 5 - 2) * .21 }, () => b.caixa(3.4 + b.entre(-.2, .2), .12, .18, b.um(['#b98d58', '#a87c48', '#c79d68']), X.madeira)); b.barra(3.6, 1.2); });
            b.em({ x: -l * .12, z: p * .1, g: .3 }, () => { // A peça em obra: uma roda, ou a caixa de um alaúde.
                for (const x of [-.55, .55]) { b.caixa(.1, .08, 1, '#6b4a2e', X.madeira, x, .62); for (const z of [-.4, .4]) b.em({ x, z, i: z * .4 }, () => b.caixa(.07, .64, .07, '#6b4a2e', X.madeira)); }
                if (op.alaudes) b.em({ y: .7, z: .5, i: -PI / 2, s: 1.25 }, () => L.alaude(b)); else b.em({ y: .74 }, () => { b.torno([[.62, 0], [.7, 0], [.7, .09], [.62, .09], [.62, 0]], 28, '#8a6238', X.madeira); b.rolo(.12, .16, '#6b4526', X.madeira, 0, -.03); for (let i = 0; i < 10; i++) b.em({ g: i * PI / 5 }, () => b.caixa(.05, .05, .55, '#a87c48', X.madeira, 0, .02, .36)); }); b.barra(1.5, 1.5);
            });
            for (const [x, z] of [[-.38, .36], [-.28, .4]]) b.em({ x: l * x, z: p * z }, () => L.caixote(b, b.entre(.55, .75)));
            barda(b, ['potes', 'caixas', 'garrafas'], 2, l * .3, -p / 2 + .02, 0, { a: 1.8 });
            for (let i = 0; i < 16; i++) b.bola(.05, '#d9b57a', X.palha, b.entre(-l * .35, l * .35), .012, b.entre(-p * .3, p * .3), [1.2, .3, 1], 5);
            b.em({ z: -p * .02 }, () => L.lustre(b, 2.75, .6, 6, op.gente ? 13 : 0, op.gente, true));
            b.em({ x: l / 2, z: p * .28, g: -PI / 2 }, () => L.lampiao(b, 2.1, op.gente, 4));
            b.lugares = { dono: [l / 2 - 1.6, 1.9, -p * .1, -1.3, 1.2], oferta: [-l * .12, 1.2, p * .1, 1.3, .8], gancho: [l / 2 - .5, 1.2, -p * .24, -1.7, 0], quando: [0, 2.6, p / 2 - .3, 0, -2] };
        },
        armazem(b, e, op) {
            const l = b.entre(11, 13), p = b.entre(14, 17), h = 5.4;
            comum(b, e, l, p, h, { esq: [-p * .25, p * .1].map(z => janela(z, 1.2, 1, 3.4)), dir: [-p * .1, p * .25].map(z => janela(z, 1.2, 1, 3.4)) });
            for (const z of [-p * .1, p * .25]) sol(b, -1, z, 1.2, 3.4, 1, l, undefined, .2);
            const pilha = (x, z, que) => b.em({ x, z }, () => { if (que === 0) for (const [i, j, k] of [[0, 0, 0], [.95, 0, .05], [0, 0, .95], [.95, 0, 1], [.1, .87, .1], [.9, .87, .7], [.4, 1.74, .4]]) b.em({ x: i - .47, y: j, z: k - .47, g: b.entre(-.1, .1) }, () => L.caixote(b, .86, b.um(['#8a6540', '#a07a4c', '#7a5636']))); else if (que === 1) { for (const [i, k] of [[-.4, -.4], [.4, -.38], [-.4, .4], [.42, .42]]) b.em({ x: i, z: k }, () => L.barril(b)); b.em({ y: .92 }, () => L.barril(b)); } else for (let i = 0; i < 11; i++) b.em({ x: (i % 4 - 1.5) * .5 + (i > 7 ? .5 : i > 3 ? .25 : 0) - .1, y: i > 7 ? .7 : i > 3 ? .35 : 0, z: b.entre(-.15, .15), g: b.acaso() * 6, s: .95 }, () => L.saco(b, b.um(['#b69a6a', '#c4ab7c', '#a3875a']))); });
            let k = floor(b.acaso() * 3);
            for (const x of [-l * .36, l * .36]) for (const z of [-p * .38, -p * .2, 0, p * .19]) pilha(x, z, k++ % 3);
            pilha(-l * .08, -p * .4, 0); pilha(l * .12, -p * .38, 1);
            // O guincho, com um fardo no ar.
            b.noTeto(() => { b.caixa(l, .36, .34, '#4a2f1c', X.madeira, 0, h - .7, -p * .06); }); b.cano([[0, h - .6, -p * .06], [0, 2.7, -p * .06]], .025, '#a08a5a', X.palha, 5); b.em({ y: 1.95, z: -p * .06, g: .5 }, () => { L.caixote(b, .75); for (const g of [0, PI / 2]) b.em({ g }, () => b.caixa(.8, .8, .05, '#a08a5a', X.palha, 0, -.02)); });
            b.em({ x: l * .16, z: p * .2, g: -.3 }, () => { L.mesa(b, 1.5, .8); b.em({ y: .79 }, () => b.caixa(.4, .05, .3, '#4a2f45', X.livro).caixa(.2, .1, .1, '#c69a4a', X.ouro, .5)); L.vela(b, -.5, .79, 0, .2, op.gente); if (op.gente) b.em({ z: -.7 }, () => L.gente(b, { faz: 'mesa' })); });
            if (op.gente) b.em({ x: -l * .13, z: p * .05, g: .9 }, () => L.gente(b, { faz: 'solta', barba: true }));
            for (const z of [-p * .22, p * .2]) b.em({ z }, () => L.lustre(b, 3.4, .7, 6, op.gente ? 15 : 0, op.gente, z < 0));
            b.lugares = { dono: [l * .16, 1.9, p * .2 - .6, .1, 2.2], oferta: [-l * .36, 1.9, 0, 2.2, 0], gancho: [0, 2.2, -p * .06, 0, 2.2], quando: [0, 2.6, p / 2 - .3, 0, -2] };
        },
        mina(b, e, op) {
            const l = 6, p = 26, h = 3.6, R = '#6f665c', furo = z => sin(z * .33) * .6, n = 34, m = 12;
            b.sala = { l, p, h, livre: true, dentro: (x, z) => abs(z) < p / 2 && abs(x - furo(z)) < 2.35 };
            const anel = (z, i) => { const t = i / m * PI, bo = 1 + (sin(z * 5.1 + i * 2.3) + sin(z * 2.7 - i * 4.1)) * .055; return [furo(z) - cos(t) * 2.65 * bo, max(0, sin(t) * h * bo * .95), z]; };
            const teto = i => i > 2 && i <= m - 3;
            for (let j = 0; j < n; j++) for (let i = 1; i <= m; i++) { const a = -p / 2 + j / n * p, c = -p / 2 + (j + 1) / n * p, f = () => b.face(anel(c, i - 1), anel(a, i - 1), anel(a, i), anel(c, i), R, X.rocha, false, [-c, i * .75], v => [furo(v[2]), 1.3, v[2]]); if (teto(i)) b.noTeto(f); else f(); }
            b.face([-4, 0, p / 2], [4, 0, p / 2], [4, 0, -p / 2], [-4, 0, -p / 2], '#574b40', X.terra);
            for (const s of [-1, 1]) b.em({ z: s * p / 2, g: s > 0 ? PI : 0 }, () => b.face([-4, 0, 0], [4, 0, 0], [4, 4.4, 0], [-4, 4.4, 0], s > 0 ? '#cfe2ee' : '#3d362f', s > 0 ? X.vidro : X.rocha));
            for (let z = -p / 2 + 1.6; z < p / 2; z += 2.9) b.em({ x: furo(z), z }, () => { for (const x of [-1, 1]) b.em({ x: x * 1.95, r: x * .06 }, () => b.caixa(.24, 2.75, .24, '#6b4a2e', X.madeira)); b.noTeto(() => b.caixa(4.4, .28, .28, '#5a3c22', X.madeira, 0, 2.7)); });
            for (let z = -p / 2 + .4; z < p / 2; z += .7) b.caixa(1.25, .07, .2, '#4a3524', X.madeira, furo(z) + .5, 0, z);
            for (const s of [-.42, .42]) b.cano(Array.from({ length: 27 }, (_, i) => { const z = -p / 2 + i; return [furo(z) + .5 + s, .1, z]; }), .035, '#77787d', X.metal, 5);
            b.em({ x: furo(-4) + .5, z: -4, y: .12 }, () => { for (const x of [-.42, .42]) for (const z of [-.4, .4]) b.em({ x, y: .16, z, r: PI / 2 }, () => b.rolo(.16, .06, '#3a3a3e', X.metal, 0, -.03)); b.torno([[.45, .2], [.72, .85], [.68, .86], [.42, .3]], 4, '#5a5a5f', X.metal); for (let i = 0; i < 14; i++) b.bola(.16, b.um(['#6a5f55', '#8a6a3a', '#5a5f6a']), X.rocha, b.entre(-.35, .35), .82 + b.acaso() * .1, b.entre(-.35, .35), [1, .8, 1.1], 6); b.barra(1.3, 1.3); });
            const veio = b.um(['#e0a84a', '#7fb4d9', '#d98a5a']);
            for (let i = 0; i < 26; i++) { const z = b.entre(-p / 2 + 1, p / 2 - 2), s = b.um([-1, 1]), y = b.entre(.3, 2.2), x = furo(z) + s * 2.62 * Math.sqrt(max(.1, 1 - (y / 3.5) ** 2)); b.em({ x, y, z, g: b.acaso() * 6, r: b.entre(-.9, .9) }, () => b.torno([[0, -.1], [.07, 0], [.05, .16], [0, .24]], 5, veio, i % 3 ? X.metal : X.luz)); }
            for (let i = 0; i < 5; i++) { const z = -p / 2 + 2.9 + i * 5.2, s = i % 2 ? 1 : -1; if (z < p / 2 - 2) b.em({ x: furo(z) + s * 1.9, z, y: 0 }, () => { b.cano([[0, 2.15, 0], [-s * .3, 2.15, 0], [-s * .3, 1.95, 0]], .02, '#4a4a4e', X.metal, 5); b.torno([[.07, 0], [.1, .04], [.09, .24], [.03, .3]], 8, op.gente ? '#ffc77a' : '#55585c', op.gente ? X.luz : X.metal, -s * .3, 1.65); if (op.gente) { b.fogo(-s * .3, 1.8, 0, .16); b.luz(-s * .5, 1.8, 0, '#ffa552', 7, { alcance: 9, sombra: i === 1 }); } }); }
            for (const z of [-9.5, 1.5, 7]) b.em({ x: furo(z) - 1.5, z, g: b.acaso() }, () => { if (z > 5) L.caixote(b, .7); else for (let i = 0; i < 9; i++) b.bola(.2, b.um(['#6a5f55', '#7a6f62', '#574f48']), X.rocha, b.entre(-.35, .35), .1 + (i > 5 ? .22 : 0), b.entre(-.35, .35), [1, .8, 1.1], 6); b.barra(.9, .9); });
            if (op.gente) { b.em({ x: furo(-8) - 1.1, z: -8, g: -1.2 }, () => L.gente(b, { faz: 'martelo', barba: true })); b.em({ x: furo(-2.5) - .9, z: -2.6, g: 1.2 }, () => L.gente(b, { faz: 'mesa' })); }
            b.entrada = [furo(p / 2 - 1.4), p / 2 - 1.4]; b.olha = [0, 1.4, -p / 2]; b.clima = { ceu: '#8f97a8', chao: '#4a3a2c', amb: op.gente ? .38 : .7, neblina: ['#14100d', 8, 34] };
            b.lugares = { dono: [furo(-8) - 1, 1.95, -8, .8, 1.8], oferta: [furo(-4) + .5, 1.3, -4, -.9, 1.6], gancho: [furo(-11) + .3, 1.5, -p / 2 + .8, 0, 2.6], quando: [furo(4) - .9, 2.2, 4, .6, 1.8] };
        },
        salao(b, e, op) {
            const l = 12, p = 20, h = 6.6, cor = '#5b2430', pedra = { ...e, parede: [e.pedra, X.bloco], piso: [tom(e.pedra, .85), X.laje] };
            const js = [-.3, -.06, .18].map(k => janela(k * p, 1.2, 2.9, 1.8, { arco: true }));
            comum(b, pedra, l, p, h, { esq: js, dir: js.map(j => ({ ...j, u: -j.u })) }, { frente: [], casca: {}, clima: { amb: .6 } });
            for (const j of js) sol(b, -1, -j.u, 1.2, 1.8, 2.9, l, undefined, .18);
            for (const x of [-1, 1]) for (const z of [-.42, -.18, .06, .3]) b.em({ x: x * (l / 2 - .5), z: z * p }, () => { b.caixa(.6, h, .6, tom(e.pedra, 1.12), X.bloco); b.barra(.6, .6); b.em({ g: -x * PI / 2, z: 0, x: -x * .3 }, () => L.lampiao(b, 2.5, op.gente, z === -.18 ? 5 : 0)); });
            b.noTeto(() => { for (const z of [-.42, -.18, .06, .3]) for (const s of [-1, 1]) b.cano([[s * (l / 2 - .5), h - 1.6, z * p], [s * 3, h - .5, z * p], [0, h - .15, z * p]], .16, '#4a2f1c', X.madeira, 6); });
            for (const x of [-1, 1]) b.em({ x: x * 3.6, z: -p / 2 }, () => L.estandarte(b, op.simbolo, cor, 1.3, 3, 2.4));
            if (op.circulo) {
                b.torno([[0, .012], [3, .012]].reverse(), 40, '#6b4f36', X.terra, 0, 0, -3.4); for (let i = 0; i < 26; i++) b.em({ x: sin(i / 26 * 2 * PI) * 3.1, z: -3.4 + cos(i / 26 * 2 * PI) * 3.1, g: i }, () => b.bola(.24, tom(e.pedra, b.entre(.8, 1.1)), X.rocha, 0, .05, 0, [1.2, .5, 1], 7));
                for (const s of [-1, 1]) for (const z of [-5.2, -1.6]) b.em({ x: s * 4.3, z, g: PI / 2 }, () => L.banco(b, 2.6));
                if (op.gente) { b.em({ z: -4.2 }, () => L.gente(b, { s: 1.18, roupa: '#4a3a2c', pele: '#6f8a55', cabelo: '#1a1716' })); for (const [x, z, g] of [[-3.9, -.9, 1.2], [4, -5.4, -1.3], [3.9, -1.2, -1.6]]) b.em({ x, z, g }, () => L.gente(b, { barba: true })); }
                b.em({ z: -3.4 }, () => L.lustre(b, 4.2, 1.2, 12, 20, op.gente, true));
                b.lugares = { dono: [0, 2.1, -4.2, 0, 3.2], reputacao: [-4.2, 1.6, -1.6, 1.6, 1], gancho: [0, 3.2, -p / 2 + .3, 0, 2.6] };
            } else {
                L.tapete(b, 2.2, p * .62, cor);
                b.em({ z: -p / 2 + 2 }, () => { b.caixa(7, .18, 4, tom(e.pedra, 1.1), X.bloco); b.caixa(6, .18, 3, tom(e.pedra, 1.15), X.bloco, 0, .18, -.5); b.sobe(7, 4, .18); b.sobe(6, 3, .36, 0, -.5); b.em({ y: .36, z: -.6, s: 1.25 }, () => L.cadeira(b, '#6a4428', 1.7, cor)); });
                b.em({ z: -1.6, x: 0 }, () => { L.mesa(b, 5, 1.4, '#6a4428'); for (const s of [-1, 1]) for (const x of [-1.7, 0, 1.7]) b.em({ x, z: s * 1.15, g: s > 0 ? PI : 0 }, () => L.cadeira(b)); b.face([-.9, .785, .45], [.9, .785, .45], [.9, .785, -.45], [-.9, .785, -.45], '#e0cfa0', X.livro); for (const x of [-1.6, 1.6]) L.vela(b, x, .79, 0, .24, op.gente); b.em({ x: 1.25, y: .79, z: .3 }, () => b.caixa(.3, .05, .2, '#6b2b25', X.livro)); });
                if (op.gente) { b.em({ z: -p / 2 + 3, x: 1.2, y: .36, g: -.25 }, () => L.gente(b, { roupa: '#3d2f4a', cabelo: '#5a5450', barba: true, faz: 'solta' })); b.em({ x: -1.7, z: -.45, g: PI }, () => L.gente(b, { pose: 'senta', faz: 'mesa' })); b.em({ x: 1.7, z: -2.75 }, () => L.gente(b, { pose: 'senta', faz: 'mesa', longo: true })); }
                if (op.musica) b.em({ x: -3.6, z: p * .2, g: 1 }, () => { L.banqueta(b); b.em({ x: .75, z: -.2, y: .28, i: -.16 }, () => L.alaude(b)); b.barra(.5, .4, .75, -.2); });
                for (const x of [-1, 1]) b.em({ x: x * 4.2, z: p * .32 }, () => L.vaso(b, 1.5));
                b.em({ z: -1.6 }, () => L.lustre(b, 4, 1.2, 12, 18, op.gente, true)); b.em({ z: p * .25 }, () => L.lustre(b, 4, .9, 8, 12, op.gente));
                b.lugares = { dono: [1.2, 2.35, -p / 2 + 3, 0, 2.6], oferta: [0, 1.3, -1.6, 0, 2.2], gancho: [3.6, 3.4, -p / 2 + .3, -.6, 4.2], quando: [0, 2.6, p / 2 - .3, 0, -2] };
            }
        },
        templo(b, e, op) {
            const k = op.grande ? 1.35 : 1, l = 11 * k, p = 22 * k, h = 7.5 * k, claro = op.fornalha || op.lamparinas ? '#8f867a' : '#d9d0bd', cor = op.cor, vidro = tom(cor, 1.7);
            const js = op.lamparinas ? [] : [-.32, -.1, .12, .34].map(q => janela(q * p, 1.1 * k, 3.4 * k, 2, { arco: true, cor: vidro }));
            comum(b, { parede: [claro, op.fornalha ? X.bloco : X.marmore], piso: [tom(claro, .82), op.fornalha ? X.laje : X.marmore], teto: [tom(claro, .7), X.bloco] }, l, p, h, { esq: js, dir: js.map(j => ({ ...j, u: -j.u })), fundo: op.fornalha ? [] : [janela(0, 2 * k, 4 * k, 2.6, { arco: true, cor: vidro })] }, { frente: [], casca: { vigas: null, rodape: null, vaos: { esq: js, dir: js.map(j => ({ ...j, u: -j.u })), fundo: op.fornalha || op.lamparinas ? [] : [janela(0, 2 * k, 4 * k, 2.6, { arco: true, cor: vidro })], frente: [porta(0, 2, 3.2, { arco: true })] } }, clima: { amb: op.lamparinas ? .4 : .62, ceu: '#cdd6ea', chao: '#6a5f55' } });
            for (const j of js) sol(b, -1, -j.u, 1.1 * k, 2, 3.4 * k, l, vidro.map(v => .35 + v / 390), .15);
            const cols = [-.34, -.17, 0, .17, .34];
            for (const x of [-1, 1]) for (const z of cols) b.em({ x: x * l * .31, z: z * p }, () => L.coluna(b, h - .02, .34 * k, tom(claro, 1.06), op.fornalha ? X.bloco : X.marmore));
            b.noTeto(() => { for (const z of cols) b.caixa(l, .5, .5, tom(claro, .9), X.marmore, 0, h - .5, z * p); for (const x of [-1, 1]) b.caixa(.5, .4, p, tom(claro, .9), X.marmore, x * l * .31, h - .42); });
            b.em({ z: -p / 2 + 3 * k }, () => { for (let i = 0; i < 3; i++) { const w = l * .52 - i * .7, q = 4.6 * k - i * .7; b.caixa(w, .16, q, tom(claro, .95), X.marmore, 0, i * .16, -.2); b.sobe(w, q, (i + 1) * .16, 0, -.2); } });
            const alto = .48, za = -p / 2 + 2.7 * k;
            if (op.fornalha) b.em({ z: -p / 2 + 1.7, y: alto }, () => { b.torno([[1.7, -.4], [1.75, .4], [1.5, 1], [1.45, 2.4], [1, 3.6], [.8, h]], 20, '#6d655c', X.bloco); b.em({ z: 1.45 }, () => { b.caixa(1.9, 1.7, .5, '#5a534b', X.bloco, 0, -.2); b.face([-.65, .15, .27], [.65, .15, .27], [.65, 1.25, .27], [-.65, 1.25, .27], '#ff7a2a', X.brasa); if (op.gente) { for (const [x, t] of [[-.35, .9], [.05, 1.2], [.4, .85]]) b.fogo(x, .25 + t * .4, .35, t); b.luz(0, 1.1, 1.5, '#ff7a2e', 40, { alcance: 24, sombra: true }); } }); b.barra(3.6, 4); });
            else b.em({ z: za, y: alto }, () => {
                if (op.mesa) { L.mesa(b, 2.6, 1.1, '#6a4428'); b.em({ y: .79 }, () => b.caixa(.7, .02, .45, '#efe6cb', X.liso, 0).caixa(.16, .1, .1, '#c69a4a', X.ouro, .7).caixa(.34, .06, .24, '#6b2b25', X.livro, -.8)); }
                else { b.caixa(2.4, .9, .95, tom(claro, 1.05), X.marmore); b.caixa(2.7, .12, 1.15, tom(claro, 1.1), X.marmore, 0, .9); b.caixa(1, .012, 1.17, cor, X.pano, 0, 1.02); b.face([-.5, .35, .585], [.5, .35, .585], [.5, 1.02, .585], [-.5, 1.02, .585], cor, X.pano); b.marca(op.simbolo, 0, .68, .6, .5, '#f0c25a', .3); b.em({ y: 1.03 }, () => { b.torno([[.09, 0], [.05, .06], [.05, .12], [.24, .24], [.22, .25], [0, .16]], 14, '#c69a4a', X.ouro); if (op.gente) b.fogo(0, .42, 0, .45); }); b.barra(2.7, 1.2); }
                for (const x of [-1.8, 1.8]) b.em({ x: x * k }, () => L.castical(b, 1.5, op.gente));
            });
            b.marca(op.simbolo, 0, op.fornalha ? h * .62 : 2.2 * k + .5, op.fornalha ? -p / 2 + 3.3 : -p / 2 + .06, op.fornalha ? 1.3 : 0.01, '#f0c25a', .8);
            for (const x of [-1, 1]) b.em({ x: x * l * .36, z: -p / 2 }, () => L.estandarte(b, op.simbolo, cor, 1.4 * k, 3.2 * k, 2.2));
            if (!op.agua) L.tapete(b, 1.9 * k, p * .66, cor);
            for (const x of [-1, 1]) for (const q of [-.06, .06, .18, .3]) if (!op.agua) b.em({ x: x * l * .165 + x * .35, z: q * p }, () => { L.banco(b, l * .165, '#6a4428'); b.caixa(l * .165, .5, .06, '#6a4428', X.tabua, 0, .46, .16); });
            if (op.agua) { b.agua(l, p * .74, 0, .2, p * .13, '#2f8f9a'); for (const x of [-1, 1]) for (const z of [-.05, .15]) b.em({ x: x * l * .14, z: z * p }, () => { b.torno([[.3, 0], [.12, .2], [.1, .7], [.4, .95], [.36, .96], [0, .8]], 16, tom(claro, 1), X.marmore); b.barra(.7, .7); if (op.gente) b.fogo(0, 1.15, 0, .5); }); }
            if (op.lamparinas) { for (const x of [-1, 1]) for (let y = 0; y < 6; y++) { b.em({ x: x * l / 2, y: 1 + y * .85, g: -x * PI / 2 }, () => { b.caixa(p * .84, .05, .26, '#4a3a2e', X.madeira, 0, 0, .14); for (let u = -p * .41; u < p * .41; u += .55) { b.torno([[.05, 0], [.075, .03], [.06, .17], [.02, .22]], 7, op.gente ? '#ffc77a' : '#55585c', op.gente ? X.luz : X.metal, u, .05, .14); if (op.gente && b.acaso() > .55) b.fogo(u, .17, .14, .1); } }); } for (const z of [-.2, .15]) for (const x of [-1, 1]) if (op.gente) b.luz(x * l * .4, 2.6, z * p, '#ffb060', 12, { alcance: 16 }); }
            if (op.gente) {
                b.em({ x: op.fornalha ? -1.7 : .9, z: op.fornalha ? -p / 2 + 4.6 : za + 1.05, y: op.fornalha ? .32 : .48, g: op.fornalha ? .5 : -.1 }, () => L.gente(b, { veste: true, roupa: cor, faz: 'reza', longo: true }));
                for (const [x, z] of [[-1, .06], [1, .18], [-1, .3], [1, -.06]]) if (b.acaso() > .25) b.em({ x: x * l * (op.agua ? .1 : .19), z: z * p + (op.agua ? 1 : 0), g: PI }, () => L.gente(b, { pose: op.agua ? 'pe' : 'senta', faz: 'reza', longo: b.acaso() > .5 }));
            }
            b.em({ z: p * .1 }, () => b.luz(0, h * .62, 0, '#ffe0b0', op.fornalha ? 14 : 34 * k, { alcance: 24 * k, treme: 0, sombra: !op.fornalha }));
            if (op.gente && !op.fornalha) b.luz(0, 2.4, za + .9, '#ffb060', 9, { alcance: 9 });
            b.lugares = { dono: [op.fornalha ? -1.7 : .9, 2.45, op.fornalha ? -p / 2 + 4.6 : za + 1.05, 0, 3.4], oferta: [op.fornalha ? 0 : -.6, op.fornalha ? 2.6 : 1.85, op.fornalha ? -p / 2 + 3.2 : za, -.5, 3], gancho: [l * .36, 3, -p / 2 + .4, -.9, 5.2], quando: [0, 3.5, p / 2 - .3, 0, -2.4] };
        },
        banho(b, e, op) {
            const n = op.tanques, l = 11, p = n > 3 ? 19 : 14, h = 4.8, az = '#7fb0ad';
            comum(b, { parede: [tom(e.pedra, 1.2), X.azulejo], piso: ['#b9a88c', X.azulejo], teto: [e.pedra, X.bloco] }, l, p, h, { esq: [-.25, .1].map(z => janela(z * p, 1, 1, 3, { arco: true })), dir: [-.1, .25].map(z => janela(z * p, 1, 1, 3, { arco: true })) }, { frente: [], casca: { vigas: null, rodape: null }, clima: { amb: .68, ceu: '#d3e2e6', neblina: ['#b9c4c2', 7, 42] } });
            for (const z of [-.1, .25]) sol(b, -1, z * p, 1, 3, 1, l, [1, .95, .85], .24);
            const aguas = n === 6 ? ['#5f5a45', '#5a6a55', '#4f7a6a', '#458a80', '#3f9a96', '#4fb4b8'] : ['#4fb4b8', '#4a8a80', '#62604a'];
            for (let i = 0; i < n; i++) { const q = n === 6 ? [(i % 2 ? 1 : -1) * 2.75, p / 2 - 5 - floor(i / 2) * 4.9] : [i === 0 ? 0 : (i === 1 ? -2.75 : 2.75), i === 0 ? -p / 2 + 2.5 : 1.2]; b.em({ x: q[0], z: q[1] }, () => { L.tanque(b, i === 0 && n === 3 ? 6 : 3, i === 0 && n === 3 ? 2.6 : 3, aguas[i]); if (op.gente && b.acaso() > .3) b.em({ x: b.entre(-.7, .7), z: -.9, y: -.55 }, () => L.gente(b, { roupa: '#c98f66', pele: '#c98f66', calca: '#c98f66', s: 1 })); }); }
            for (const x of [-1, 1]) for (const z of [-.42, -.14, .14]) b.em({ x: x * (l / 2 - .45), z: z * p }, () => L.coluna(b, h, .24, '#d6cbb6'));
            b.em({ x: -l / 2 + .5, z: p * .36, g: PI / 2 }, () => { L.banco(b, 2.6); for (let i = 0; i < 4; i++) b.caixa(.4, .1, .28, b.um(['#efe7d6', '#d9e2dd', '#e6d3b8']), X.pano, -.9 + i * .55, .48); });
            b.em({ x: l / 2 - .5, z: p * .36, g: -PI / 2 }, () => barda(b, ['potes', 'velas'], 2, 0, -.4, 0, { a: 1.6 }));
            if (op.gente) b.em({ x: -1.3, z: p * .37, g: .7 }, () => L.gente(b, { avental: '#e6dfd0', faz: 'mesa', longo: true }));
            for (const [x, z] of [[-1, 0], [1, 0], [-1, -.28], [1, -.28]]) b.em({ x: x * l / 2, z: z * p, g: -x * PI / 2 }, () => L.lampiao(b, 2.4, op.gente, z ? 7 : 5));
            b.luz(0, 3.6, p * .1, '#ffe6c4', 24, { alcance: 20, treme: 0, sombra: true });
            b.lugares = { dono: [-1.3, 1.95, p * .37, 1.1, -1.4], oferta: [l / 2 - .6, 1.9, p * .36, -2, 0], gancho: [n === 6 ? 2.75 : 0, 1.3, n === 6 ? p / 2 - 14.8 : -p / 2 + 2.5, n === 6 ? -2.75 : 0, n === 6 ? 0 : 2.6], quando: [0, 2.6, p / 2 - .3, 0, -2] };
        }
    };

    // ---------- o templo que Ezio ergueu para Laxus: o lugar do sonho, com o degrau vazio
    SALAS.laxus = (b, e, op) => {
        const l = 14, p = 32, h = 11, M = '#ddd8cc', az = '#1f3358', ouro = '#c69a4a', zd = -p / 2 + 4.2, R = 2.7;
        const js = [-.36, -.18, 0, .18, .36].map(q => janela(q * p, 1, 5, 2.6, { arco: true, cor: '#b9cdf0' }));
        L.casca(b, { l, p, h, parede: [M, X.marmore], piso: ['#b4b0a8', X.marmore], teto: null, vaos: { esq: js, dir: js, fundo: [], frente: [porta(0, 2.4, 4, { arco: true, cor: '#3a2a20' })] } });
        // A abóbada, aberta em cima do degrau.
        const n = 16, arco = (z, i) => { const t = i / n * PI; return [-cos(t) * l / 2, h + sin(t) * 3.4, z]; };
        b.noTeto(() => {
            const cortes = [p / 2, p * .3, p * .1, -p * .1, zd + R, zd - R, -p / 2];
            for (let k = 1; k < cortes.length; k++) for (let i = 1; i <= n; i++) { const aberto = k === 5 && i > 4 && i <= n - 4; if (!aberto) b.face(arco(cortes[k - 1], i), arco(cortes[k - 1], i - 1), arco(cortes[k], i - 1), arco(cortes[k], i), k % 2 ? '#c4c1ba' : '#b9b6b0', X.marmore); }
            for (const z of [p * .36, p * .18, 0, -p * .18]) b.cano(Array.from({ length: n + 1 }, (_, i) => arco(z, i).map((v, j) => j === 1 ? v - .1 : v * (j ? 1 : .985))), .26, '#d6d1c4', X.marmore, 8);
            for (const z of [zd + R, zd - R]) b.caixa(7.4, .3, .3, ouro, X.ouro, 0, h + 2.32, z);
            b.face([-9, h + 9, zd - 9], [9, h + 9, zd - 9], [9, h + 9, zd + 9], [-9, h + 9, zd + 9], '#a9c4ea', X.ceu);
        });
        for (const s of [-1, 1]) b.em({ z: s * p / 2, g: s > 0 ? PI : 0 }, () => { const q = Array.from({ length: n + 1 }, (_, i) => [cos(i / n * PI) * l / 2, h + sin(i / n * PI) * 3.4, 0]); b.leque(q, M, X.marmore); });
        // Colunas altas.
        const cols = [-.27, -.135, 0, .135, .27, .405].map(q => q * p);
        for (const x of [-1, 1]) for (const z of cols) b.em({ x: x * 4.3, z }, () => { L.coluna(b, h, .52, '#e2ddd1'); b.torno([[.6, .72], [.63, .78], [.6, .84]], 18, ouro, X.ouro); if (abs(z) < 9 && z > -9) b.em({ x: -x * .53, y: 0, g: -x * PI / 2 }, () => { b.cano([[0, 2.7, 0], [0, 2.75, .28]], .03, ouro, X.ouro, 6); b.torno([[.02, 0], [.17, .12], [.15, .13], [0, .06]], 12, ouro, X.ouro, 0, 2.75, .28); b.fogo(0, 3.05, .28, .42); }); });
        for (const [x, z] of [[-3, 4], [3, 4], [-3, -4.4], [3, -4.4]]) b.luz(x, 3.4, z, '#ffb566', 15, { alcance: 13 });
        for (const j of js) sol(b, -1, -j.u, 1, 2.6, 5, l, [.72, .84, 1], .1);
        // O tapete branco, até a escadaria curta.
        b.caixa(2.5, .018, p - 10.4, ouro, X.pano, 0, 0, 2.7); b.caixa(2.3, .024, p - 10.4, '#f3f1ec', X.pano, 0, .001, 2.7);
        const DEG = 5, ALT = .19;
        b.em({ z: zd }, () => {
            for (let i = 0; i < DEG; i++) { const w = 8.4 - i * .55, q = 7 - i * .9; b.caixa(w, ALT, q, i === DEG - 1 ? '#e9e6de' : '#d6d1c5', X.marmore, 0, i * ALT, -.45); b.sobe(w, q, (i + 1) * ALT, 0, -.45); }
            const q0 = -.45 + 3.5; for (let i = 0; i < DEG - 1; i++) { const z = q0 - i * .45; b.caixa(2.3, .02, .46, '#f3f1ec', X.pano, 0, (i + 1) * ALT, z - .23); b.face([-1.15, i * ALT, z + .012], [1.15, i * ALT, z + .012], [1.15, (i + 1) * ALT + .02, z + .012], [-1.15, (i + 1) * ALT + .02, z + .012], '#f3f1ec', X.pano); }
            const y = DEG * ALT;
            b.em({ y, z: -.8 }, () => { b.caixa(2.6, .42, 1.7, '#ece9e2', X.marmore); b.caixa(2.72, .06, 1.82, ouro, X.ouro, 0, .02); b.barra(2.7, 1.8);
                // A marca que o raio deixou: alguém sentado, com o queixo apoiado no punho.
                b.silhueta = { cantos: [[-.8, .43, .7], [.8, .43, .7], [.8, .43, -.78], [-.8, .43, -.78]].map(q => b.onde(...q)) }; });
            for (const x of [-1, 1]) b.em({ x: x * 2.6, y, z: -1.3 }, () => { b.torno([[.34, 0], [.3, .1], [.1, .3], [.09, 1.1], [.42, 1.4], [.38, 1.42], [0, 1.25]], 16, ouro, X.ouro); b.barra(.7, .7); b.fogo(0, 1.75, 0, .85); });
            b.chuva = { x: 0, z: zd, l: 6, p: R * 2, alto: h + 3, chao: y };
            b.feixe([[-3, h + 2.6, -R], [3, h + 2.6, -R], [3, h + 2.6, R], [-3, h + 2.6, R]], [[-2.4, y, -R + .4], [3, y, -R + .4], [3, y, R - .2], [-2.4, y, R - .2]], [.85, .93, 1], .13);
        });
        b.luz(0, h + 1.8, zd + 2.2, '#dfe9ff', 48, { alcance: 30, treme: 0, sombra: true, nome: 'ceu' });
        for (const x of [-1, 1]) b.em({ x: x * 4.6, z: -p / 2 }, () => L.estandarte(b, op.simbolo, az, 1.9, 5.4, 3, '#ffd46a'));
        b.marca(op.simbolo, 0, 7.2, -p / 2 + .05, 3.4, '#d8a441', .35);
        // Bancos, penas consagradas e quem veio.
        for (const x of [-1, 1]) for (const z of [-1, 2.6, 6.2, 9.8]) b.em({ x: x * 2.75, z }, () => { b.caixa(1.9, .42, .45, '#cbc6ba', X.marmore); b.barra(1.9, .45); });
        b.em({ x: 5.7, z: -6.4 }, () => { b.caixa(.9, .95, .9, '#d6d1c5', X.marmore); b.torno([[.1, 0], [.36, .16], [.33, .17], [0, .06]], 16, ouro, X.ouro, 0, .95); for (let i = 0; i < 11; i++) b.em({ y: 1.05, g: i * 2.4, i: .5 + b.acaso() * .5 }, () => { b.face([-.035, 0, 0], [.035, 0, 0], [.045, .42, 0], [-.02, .5, 0], '#f6f4ee', X.pano); b.face([.035, 0, 0], [-.035, 0, 0], [-.02, .5, 0], [.045, .42, 0], '#e6eaf2', X.pano); }); b.barra(1, 1); });
        b.em({ x: 1.95, z: zd + 4.3, g: -.35 }, () => L.gente(b, { veste: true, roupa: '#2c4372', longo: true, cabelo: '#e4dfd6', faz: 'conjura' }));
        for (const [x, z, o] of [[-2.7, 2.75, { faz: 'reza', barba: true }], [2.9, 6.3, { faz: 'reza', longo: true }], [-2.3, 9.9, { faz: 'mesa' }], [-3.2, 9.9, { faz: 'reza', longo: true }]]) b.em({ x, z, g: PI }, () => L.gente(b, { pose: 'senta', ...o }));
        b.em({ x: -5.7, z: 8 }, () => { for (const [i, j, k] of [[0, 0, 0], [.1, .75, 0], [.05, 0, .95]]) b.em({ x: i, y: j, z: k }, () => L.caixote(b, .74)); }); b.em({ x: -5.6, z: 6.6 }, () => L.saco(b)); b.em({ x: -5.2, z: 6.1, g: 2.4 }, () => L.gente(b, { barba: true, faz: 'solta' }));
        b.entrada = [0, p / 2 - 1.6]; b.olha = [0, 2.6, -p / 2]; b.clima = { ceu: '#c6d3ec', chao: '#8a8478', amb: .6 };
        b.ponto('degrau', 'O degrau vazio', 'No sonho de Ezio havia um trono aqui, com Laxus sentado e o queixo apoiado no punho. ✦ No templo de Gawic, Ezio pediu que deixassem o degrau vazio. Um raio caiu nele e deixou na pedra a marca de alguém sentado, na mesma posição.', 0, 2.4, zd - .4, 0, 2.4);
        b.ponto('abobada', 'A abóbada aberta', '✦ A abóbada foi deixada aberta bem em cima do degrau. O rito é no começo do temporal, na hora que ele escolher. Toque em **Temporal** para ver.', 0, 6.4, zd + .4, 0, 6);
        b.ponto('tapete', 'O tapete branco', 'Colunas altas, um tapete branco e uma escadaria curta: ✦ o templo é a cópia do lugar onde o deus recebia Ezio em sonho. Quando chove, chove no tapete.', 0, .5, 3.6, 0, 2.4);
        b.ponto('leitora', 'Íris Lentz', '✦ Leitora do céu. Carregou pedra na obra e viu Ezio, no primeiro temporal, sentar no chão entre os carregadores. Lê o céu antes de viagem, de graça para quem carrega comida.', 1.95, 2.05, zd + 4.3, -.7, 2);
        b.ponto('penas', 'As penas consagradas', '✦ Uma pena consagrada custa 5 pc. Em noite de tempestade, o abrigo é cortesia.', 5.7, 1.85, -6.4, -1.5, 1);
        b.ponto('fieis', 'Os fiéis da obra', 'Ezio ergueu o templo com a ajuda dos fiéis, depois de voltar para casa e antes de ser rei. ✦ Os carreteiros trouxeram a pedra.', -5.5, 1.95, 6.9, 1.9, 0);
    };

    // ---------- a sede da Ordem da Flor de Lis, dentro do monte
    SALAS['flor-de-lis'] = (b, e, op) => {
        const R = 11.5, H = 10.5, ROCHA = '#75716f', LIS = '#e8bd58', roxo = '#3d2a5e', n = 48, tunel = { l: 3, z: R + 7.5 };
        const raio = (t, y) => R * (1 + .035 * sin(t * 5 + y * .8) + .025 * sin(t * 11 + y * 2.1)), polar = (t, y, r = raio(t, y)) => [sin(t) * r, y, cos(t) * r], MEIA = PI / n * 2;
        const vao = [[0, 1.5, 3.1]];
        b.sala = { l: R * 2 + 1, p: (R + 7.6) * 2, h: H, livre: true, dentro: (x, z) => hypot(x, z) < R - .5 || abs(x) < 1.3 && z > 0 && z < tunel.z - .3 };
        // Parede de rocha em anéis e a cúpula, com um olho de luz no alto.
        const niveis = [0, 1.55, 3.1, 4.7, 6.4];
        for (let k = 1; k < niveis.length; k++) for (let i = 0; i < n; i++) { const t0 = (i - .5) * 2 * PI / n, t1 = (i + .5) * 2 * PI / n; if (k <= 2 && (i <= 1 || i === n - 1)) { if (i === 0) continue; const s = i === 1 ? 1 : -1, [a, c] = s > 0 ? [Math.asin(1.5 / R), t1] : [t0, 2 * PI - Math.asin(1.5 / R)]; b.face(polar(c, niveis[k - 1]), polar(a, niveis[k - 1]), polar(a, niveis[k]), polar(c, niveis[k]), ROCHA, X.rocha, false, [-c * R, niveis[k - 1]], v => [0, v[1], 0]); continue; } b.face(polar(t1, niveis[k - 1]), polar(t0, niveis[k - 1]), polar(t0, niveis[k]), polar(t1, niveis[k]), ROCHA, X.rocha, false, [-t1 * R, niveis[k - 1]], v => [0, v[1], 0]); }
        const cupula = (t, a) => [sin(t) * cos(a) * R * 1.02, 6.4 + sin(a) * (H - 5), cos(t) * cos(a) * R * 1.02];
        b.noTeto(() => { for (let j = 0; j < 7; j++) for (let i = 0; i < n; i++) { const t0 = (i - .5) * 2 * PI / n, t1 = (i + .5) * 2 * PI / n, a0 = j / 8 * PI / 2, a1 = (j + 1) / 8 * PI / 2; b.face(cupula(t1, a0), cupula(t0, a0), cupula(t0, a1), cupula(t1, a1), tom(ROCHA, .9), X.rocha, false, [-t1 * R, 6.4 + a0 * R], () => [0, 5, 0]); } for (let i = 0; i < 12; i++) { const t = (i + .5) * PI / 6; b.cano(Array.from({ length: 7 }, (_, j) => cupula(t, j / 8 * PI / 2).map((v, k) => k === 1 ? v - .1 : v * .985)), .17, '#8f8578', X.marmore, 7); } b.torno([[2.15, 0], [2.35, .1], [2.2, .3]], 32, LIS, X.ouro, 0, 6.4 + sin(7 / 16 * PI) * (H - 5) - .16); });
        b.leque(Array.from({ length: n }, (_, i) => { const t = i / n * 2 * PI; return [sin(t) * R * 1.07, 0, cos(t) * R * 1.07]; }), '#8d867b', X.laje);
        // O chão da Ordem: anéis de pedra clara e a flor no meio.
        const anel = (r0, r1, c, m, y = .012) => b.torno([[r1, y], [r0, y]], 64, c, m);
        anel(0.001, 3.5, '#2a2338', X.marmore, .014); anel(3.5, 3.72, LIS, X.ouro, .02); anel(3.72, 5, '#b5ad9d', X.marmore, .012); anel(5, 5.1, LIS, X.ouro, .018);
        b.marca(op.simbolo, 0, .03, 0, 5.2, '#f0b445', .32, true);
        // As colunas e a galeria dos dormitórios.
        for (let i = 0; i < 12; i++) { const t = (i + .5) * PI / 6; b.em({ x: sin(t) * 9.2, z: cos(t) * 9.2, g: t }, () => { L.coluna(b, 6.7, .3, '#b9b0a0'); if (i % 2) b.em({ g: PI, z: -.32 }, () => L.lampiao(b, 2.6, true)); }); }
        for (let i = 0; i < n; i++) { const t0 = (i - .5) * 2 * PI / n, t1 = (i + .5) * 2 * PI / n, q = (t, r, y) => [sin(t) * r, y, cos(t) * r]; if (abs(sin(t0)) < .3 && cos(t0) > 0) continue; b.face(q(t0, 9.6, 3.6), q(t0, 11.9, 3.6), q(t1, 11.9, 3.6), q(t1, 9.6, 3.6), '#5f4630', X.tabua); b.face(q(t0, 9.6, 3.82), q(t1, 9.6, 3.82), q(t1, 11.9, 3.82), q(t0, 11.9, 3.82), '#7a5a3c', X.tabua); b.face(q(t0, 9.6, 3.58), q(t1, 9.6, 3.58), q(t1, 9.6, 3.84), q(t0, 9.6, 3.84), '#4a3220', X.madeira); b.cano([q(t0, 9.65, 4.75), q(t1, 9.65, 4.75)], .05, '#6b4a2e', X.madeira, 6); b.cano([q(t0, 9.65, 3.8), q(t0, 9.65, 4.75)], .03, '#4a3220', X.madeira, 5); }
        for (let i = 2; i < 23; i += 2) { const t = i * PI / 12; b.em({ ...rente(t, .95, 3.8, 6.2), y: 3.84, g: t + PI }, () => { b.caixa(1.25, 2.15, .12, '#5c3a20', X.tabua); b.caixa(1.5, .14, .2, '#8f8578', X.marmore, 0, 2.15); for (const x of [-.7, .7]) b.caixa(.14, 2.15, .2, '#8f8578', X.marmore, x); b.bola(.04, LIS, X.ouro, .45, 1.05, .09); b.marca(op.simbolo, 0, 1.6, .07, .34, '#e8bd58', .4); }); }
        function pos(q) { return { x: q[0], z: q[2] }; }
        // A rocha é torta: o que encosta nela recua até o ponto mais saliente do trecho.
        function rente(t, l, y0, y1) { let r = 99; for (let y = y0; y <= y1 + .01; y += .4) for (let k = -4; k <= 4; k++) { const a = t + k / 4 * l / R; r = min(r, raio(a, y) * cos(a - t)); } return pos(polar(t, 0, r)); }
        for (const i of [3, 5, 7, 9]) { const t = i * PI / 6; b.em({ ...rente(t, .8, 0, 3.4), g: t + PI }, () => L.estandarte(b, op.simbolo, roxo, 1.2, 2.1, 1.1, '#f0c25a')); }
        // O corredor de Koryng: a fenda e a parede de escoras.
        for (const s of [-1, 1]) for (let j = 0; j < 8; j++) { const z0 = R - .9 + j * 1.1, z1 = z0 + 1.1, f = z => s * (1.55 + .16 * sin(z * 2.3 + s)), q = [[f(z0), 0, z0], [f(z1), 0, z1], [f(z1) * .82, 3.2, z1], [f(z0) * .82, 3.2, z0]]; s < 0 ? b.face(q[1], q[0], q[3], q[2], ROCHA, X.rocha, false, [-z1, 0]) : b.face(q[0], q[1], q[2], q[3], ROCHA, X.rocha, false, [z0, 0]); }
        b.face([-1.7, 0, tunel.z], [1.7, 0, tunel.z], [1.7, 0, R - 1], [-1.7, 0, R - 1], '#6d6257', X.terra); b.noTeto(() => b.face([-1.6, 3.15, R - 1], [1.6, 3.15, R - 1], [1.6, 3.15, tunel.z], [-1.6, 3.15, tunel.z], '#5a5450', X.rocha));
        b.em({ z: tunel.z, g: PI }, () => { b.face([-1.7, 0, -.1], [1.7, 0, -.1], [1.7, 3.3, -.1], [-1.7, 3.3, -.1], '#241d18', X.rocha); for (let i = 0; i < 8; i++) b.em({ x: -1.25 + i * .36, r: (i % 2 ? 1 : -1) * .035 }, () => b.rolo(.17, 3.2, b.um(['#8a7f9a', '#7a7390', '#978ba6']), X.madeira, 0, 0, .12, 9)); for (const y of [.8, 2.2]) b.em({ y, r: .05 }, () => b.caixa(3, .22, .2, '#6f6786', X.madeira, 0, 0, .34)); for (let i = 0; i < 6; i++) b.bola(.035, '#b58cff', X.luz, b.entre(-1.1, 1.1), b.entre(.7, 2.5), .32, [1, 1, .5], 6); });
        for (const z of [R + .6, R + 4]) b.em({ z }, () => L.escora(b, 2.5, 2.9)); b.em({ x: -1.4, z: R + 2.4, g: PI / 2 }, () => L.lampiao(b, 2, true, 6));
        // Ao fundo, a mesa da reunião.
        b.em({ z: -6.6 }, () => {
            for (let i = 0; i < 2; i++) { b.rolo(3.3 - i * .45, .17, i ? '#c1b8a6' : '#a9a091', X.marmore, 0, i * .17, 0, 40); b.sobe((3.3 - i * .45) * 1.75, (3.3 - i * .45) * 1.75, (i + 1) * .17); }
            b.em({ y: .34 }, () => {
                b.torno([[.75, 0], [.6, .12], [.4, .3], [.45, .66], [.9, .72]], 20, '#4a2f1c', X.madeira); b.rolo(1.45, .08, '#6a4428', X.tabua, 0, .72, 0, 32); b.torno([[1.45, .71], [1.49, .76], [1.45, .81]], 32, LIS, X.ouro); b.barra(2.5, 2.5);
                for (let i = 0; i < 8; i++) { const t = i * PI / 4 + PI / 8; b.em({ x: sin(t) * 2.05, z: cos(t) * 2.05, g: t + PI }, () => L.cadeira(b, '#5a3a22', 1.35, roxo)); }
                b.em({ y: .81 }, () => { b.em({ g: .5 }, () => { b.torno([[0, 0], [.12, .03], [.16, .12], [.1, .24], [0, .3]], 7, '#7fd4ff', X.luz); }); b.fogo(0, .22, 0, .75, 2, [.3, .7, 1]); for (const [x, z, g] of [[.7, .3, .4], [-.65, .45, 1.1], [.2, -.8, -.4], [-.5, -.5, .2]]) b.em({ x, z, g }, () => b.caixa(.24, .006, .32, '#efe2bd', X.liso).rolo(.045, .012, LIS, X.ouro, .2, 0, 0, 12)); L.vela(b, .95, 0, -.4, .2); L.vela(b, -.95, 0, 0, .16); });
            });
            b.em({ z: -2.75, y: .17, x: .75, g: -.15 }, () => L.gente(b, { veste: true, roupa: '#2b2440', longo: true, cabelo: '#3a241c', faz: 'solta', s: 1.02 }));
        });
        b.luz(0, 2.4, -6.4, '#8fc8ff', 11, { alcance: 9, treme: .4 });
        // À esquerda, quem não conjura como os outros.
        b.em({ x: -6.4, z: .6 }, () => {
            b.torno([[2.2, .016], [0.001, .016]], 40, '#b59a6a', X.terra); b.torno([[2.3, 0], [2.3, .07], [2.14, .07], [2.14, .01]], 40, '#8f8578', X.marmore);
            b.em({ x: -.7, z: -1.1 }, () => { b.rolo(.05, 1.7, '#523420', X.madeira); b.torno([[.1, .75], [.26, .95], [.28, 1.35], [.16, 1.6]], 12, '#c4a468', X.palha, 0, 0, 0, true); b.bola(.15, '#c4a468', X.palha, 0, 1.78); b.caixa(1.15, .09, .09, '#523420', X.madeira, 0, 1.42); b.barra(.6, .6); });
            b.em({ x: .15, z: -.1, g: PI + .62 }, () => L.gente(b, { faz: 'punhos', roupa: '#7a3f35', s: 1.04, pele: '#a86f4a' }));
        });
        b.em({ x: -4.5, z: -3.6, g: .9 }, () => L.gato(b)); b.em({ x: -3.9, z: 3.7, g: -2.3 }, () => L.gente(b, { veste: true, roupa: '#4a5f3e', faz: 'conjura', longo: true })); b.fogo(-4.05, 1.55, 3.3, .5, 2, [.5, 1, .4]);
        b.luz(-5.6, 3.3, 1, '#8fb4ff', 9, { alcance: 8, treme: .5 });
        // À direita, o dormitório de Emma, aberto para o salão.
        b.em({ x: 7.2, z: .4, g: -PI / 2 }, () => {
            L.tapete(b, 2.6, 2, '#5b3f73', LIS); b.em({ x: -1.35, z: -1.1 }, () => L.cama(b, '#4b6a9a')); b.em({ x: 1.45, z: -1.1 }, () => L.cama(b, '#7a4a6a'));
            b.em({ x: .05, z: -1.7 }, () => { L.mesa(b, .9, .6); b.em({ y: .79 }, () => { for (const [x, a, c] of [[-.2, .3, '#7ad0ff'], [-.08, .42, '#a9e2ff'], [.05, .26, '#5ab4f0']]) b.em({ x, r: x }, () => b.torno([[0, 0], [.05, .02], [.045, a * .7], [0, a]], 6, c, X.luz)); b.caixa(.24, .04, .18, '#6b2b25', X.livro, .28); }); b.fogo(-.08, 1.05, 0, .6, 2, [.3, .65, 1]); });
            b.em({ x: -1.35, z: .55 }, () => L.bau(b)); b.em({ x: 2.75, z: -.3, g: -PI / 2 }, () => L.estante(b, 1.7, 1.9, ['livros', 'pocoes']));
            for (const x of [-2.6, 0.05, 2.65]) b.cano([[x, 0, -2.2], [x, 3, -2.2]], .05, '#4a2f1c', X.madeira, 6); b.cano([[-2.7, 2.95, -2.2], [2.75, 2.95, -2.2]], .04, LIS, X.ouro, 6);
            // O espectro de Josh, feito da energia dela.
            b.em({ x: .55, z: -.35, g: .3 }, () => { b.gente++; const c = [38, 104, 168]; b.balanca(() => { b.torno([[.02, .25], [.16, .55], [.2, 1.1], [.22, 1.35], [.06, 1.5]], 14, c, X.luz, 0, 0, 0, true); b.bola(.11, c, X.luz, 0, 1.64, 0, [.9, 1.1, 1]); for (const x of [-1, 1]) b.cano([[x * .18, 1.36, 0], [x * .27, 1.1, .05], [x * .22, .88, .14]], [.06, .05, .03], c, X.luz); }); b.fogo(0, 1.1, 0, 1.5, 2, [.12, .32, .55]); });
            b.em({ x: -.45, z: .35, g: .9 }, () => { L.gente(b, { roupa: '#3f5f4a', longo: true, cabelo: '#7a4f2a', faz: 'solta' }); b.em({ y: 1.24, z: .19 }, () => b.torno([[0, -.1], [.06, 0], [.045, .06], [0, .12]], 6, '#8adcff', X.luz)); });
            b.luz(0, 2.1, -.6, '#8fd0ff', 9, { alcance: 7, treme: .4 });
        });
        // A porta que dá para fora, onde fica a árvore.
        b.em({ ...rente(-PI * .72, 1.25, 0, 3), g: PI * .28 }, () => { const tela = (z, c, pts) => b.leque(pts.map(([x, y]) => [x, y, z]), c, X.luz);
            tela(.05, '#6f9cc6', [[-1.05, 0], [1.05, 0], [1.05, 2.7], [-1.05, 2.7]]); tela(.06, '#857c6b', [[-1.05, 0], [1.05, 0], [1.05, 1.45], [-1.05, 1.45]]); for (const x of [-.85, -.5, .5, .85]) tela(.065, '#4f4030', [[x - .1, .55], [x + .1, .55], [x + .1, .95], [x, 1.06], [x - .1, .95]]); tela(.07, '#a0957f', [[-1.05, 0], [1.05, 0], [.8, .5], [-.8, .5]]);
            b.em({ z: .16 }, () => { b.torno([[.5, 0], [.36, .25], [.27, .7], [.23, 1.3], [.2, 2.2]], 16, '#8a6a4a', X.casca, 0, 0, 0, true); for (const [x, y] of [[-.7, 2.45], [.7, 2.5], [-.3, 2.6]]) b.cano([[0, 1.8, 0], [x * .5, 2.15, 0], [x, y, 0]], [.13, .09, .04], '#8a6a4a', X.casca, 7); });
            for (let i = 0; i < 15; i++) b.bola(b.entre(.26, .42), b.um(['#5f8a3a', '#7a9f45', '#6f9a44']), X.folha, (i / 14 - .5) * 1.6, b.entre(2, 2.45), b.entre(.12, .22), [1, .7, .3], 10); b.fogo(0, .75, .45, .4, 2, [.1, .3, .12]); b.fogo(0, 1.9, .5, 2.4, 2, [.1, .1, .08]); L.escora(b, 2, 2.65, '#7a6a4e'); for (let i = 0; i < 16; i++) b.bola(b.entre(.12, .24), b.um(['#5f8a3a', '#7a9f45', '#4a7332']), X.folha, (i % 2 ? 1 : -1) * b.entre(.8, 1.2), b.entre(1.2, 2.9), b.entre(.1, .3), [1, .8, .7], 8); b.ponto('patio', 'A porta do pátio', 'Dá para fora, num pátio aberto. É lá que fica a árvore gigante.', 0, 1.9, .3, 0, 2.2, ['surass/koryng/entrada-da-flor-de-lis/patio', 'Sair para o pátio']); });
        // As outras entradas, fechadas.
        for (const t of [PI * .72]) b.em({ ...rente(t, 1.25, 0, 3), g: t + PI }, () => { b.face([-1.05, 0, .06], [1.05, 0, .06], [1.05, 2.7, .06], [-1.05, 2.7, .06], '#14100f', X.rocha); L.escora(b, 2, 2.65); b.marca(op.simbolo, 0, 1.6, .1, .8, '#b58cff', 1); });
        // Livros, e as luzes que flutuam sozinhas.
        for (const t of [PI * .86, -PI * .86, PI * .3, -PI * .3]) b.em({ ...rente(t, 1.1, 0, 2.6), g: t + PI }, () => L.estante(b, 1.9, 2.5, 'livros'));
        for (let i = 0; i < 26; i++) { const t = i * 2.4, r = 1.2 + (i % 9) * .75, y = 4 + (i * 7 % 10) * .24; b.em({ x: sin(t) * r, z: cos(t) * r }, () => L.vela(b, 0, y, 0, .22)); }
        for (let i = 0; i < 16; i++) b.fogo(b.entre(-7, 7), b.entre(1.6, 5.5), b.entre(-7, 7), b.entre(.12, .26), 2, b.um([[1, .8, .35], [.6, .5, 1], [.4, .8, 1]]));
        b.luz(0, 5.2, 0, '#ffc98a', 62, { alcance: 24, treme: .25, sombra: true });
        b.feixe([[-1.5, H + .7, -1.5], [1.5, H + .7, -1.5], [1.5, H + .7, 1.5], [-1.5, H + .7, 1.5]], [[-2.3, .02, -2.3], [2.3, .02, -2.3], [2.3, .02, 2.3], [-2.3, .02, 2.3]], [1, .85, .55], .16);
        b.entrada = [0, tunel.z - 1.7]; b.olha = [0, 1.5, 0]; b.clima = { ceu: '#a9a6cc', chao: '#5a4a44', amb: .55, neblina: ['#17131f', 16, 60] };
        b.ponto('fenda', 'A entrada de Koryng', 'Uma das entradas escondidas da sede, na face norte do Monte Koryng, do lado oposto à mina. ✦ Uma fenda de rocha fechada por uma parede de escoras. Abre para quem sabe a ordem das batidas, e a ordem muda toda estação. A madeira das escoras não cresce deste lado do plano feérico.', 0, 2.1, tunel.z - .5, 0, -2);
        b.ponto('flor', 'O salão da Ordem', 'A Ordem da Flor de Lis reúne seres de magia incomum. ✦ Este salão foi aberto dentro do monte. A forma dele é invenção desta página: os livros contam quem vive aqui, não como é a sala.', 0, .7, 0, 0, 4.2);
        b.ponto('mesa', 'A mesa da reunião', 'Ninguém sabia por que foi convocado, nem que os outros também viriam. De todas as vezes que Ezio os chamou, foi a primeira em que ele disse que era urgente. Durante a reunião, James desapareceu.', 0, 2, -5.6, -.2, 3);
        b.ponto('pedra', 'A pedra com a localização', 'O que ficou quando James sumiu: uma pedra com a localização do portal de onde ele pediu ajuda. O destino não estava no grid. Era um acampamento com uma fogueira, e dali se passava para o plano de Caronte.', 0, 1.62, -6.6, 0, 3);
        b.ponto('adalind', 'Adalind Evans II', 'Neta de Adam, criada para herdar a Liga das Sombras. Em 1746 lidera também a Ordem da Flor de Lis. ✦ É ela quem muda a ordem das batidas a cada estação, e só a informa pessoalmente.', .75, 2.35, -9.35, 1.6, 2.6);
        b.ponto('gato', 'O gato bípede', 'Um dos que têm magia fora do comum: um gato que anda em dois pés e conjura.', -4.5, 1.65, -3.6, 1.5, 1.3);
        b.ponto('punhos', 'O humano dos punhos', 'Só conjura pelos punhos, como forma de ataque. Aprende aqui, com uma classe inteira de gente com magia fora do comum.', -6.2, 2.1, .5, 1.9, -1.7);
        b.ponto('emma', 'O dormitório de Emma', 'Ezio mandou Emma para cá quando a magia de Josh começou a sair por ela. Algumas semanas depois James apareceu neste dormitório, contando que esteve com Desty, e a amizade dos dois cresceu ao longo dos meses.', 6.9, 2, -.05, -2.9, -1.3);
        b.ponto('josh', 'O espectro de Josh', 'Marceline salvou a vida de Josh transformando-o no cristal que Emma leva no peito. Passados alguns meses, ele achou um jeito de se materializar como espectro, ao custo de um pouco da energia dela a cada vez.', 7.5, 2.15, .95, -2.2, .6);
        b.ponto('outras', 'As outras entradas', 'Há entradas escondidas espalhadas pelo continente. Os livros só dizem onde fica a de Koryng.', sin(PI * .72) * (R - .6), 2.2, cos(PI * .72) * (R - .6), -1.8, 1.4);
    };

    // Só a mercadoria, sem o móvel.
    A.naPrateleira = (b, que, l, a) => L.mercadoria[que](b, l, a);

    // caminho: reino/localidade/lugar. Devolve a obra pronta: malhas, luzes, pontos e por onde se anda.
    A.erguerSala = ({ sala, op }, caminho, lugar, eixo, simbolo) => {
        const b = A.obraDeDentro(caminho), e = ESTILOS[eixo] || ESTILOS.Capital;
        SALAS[sala](b, e, { ...op, gente: !op.vazia, simbolo, lugar });
        if (b.lugares) {
            const ROTULO = { dono: 'Quem responde', oferta: 'O que tem', gancho: 'Um gancho', reputacao: 'O que dizem', quando: 'Quando' };
            for (const [k, q] of Object.entries(b.lugares)) if (lugar[k]) b.ponto(k, ROTULO[k], lugar[k], ...q);
        }
        b.andar = A.andavel(b);
        return b;
    };
    // Para js/dentro-feitas.js, com as outras salas feitas à mão.
    A.OFICINA_DE_SALAS = { SALAS, ESTILOS, comum, sol, barda, janela, porta };
    A.SALAS_DE_DENTRO = Object.keys(SALAS);
})(typeof window === 'undefined' ? globalThis : window);
