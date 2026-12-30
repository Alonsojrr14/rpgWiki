// A mobília dos interiores com os modelos prontos (js/modelos.js). Cada peça ocupa o mesmo lugar da que foi desenhada em js/dentro-pecas.js, e volta a ser aquela se os modelos não vierem.
(function (raiz) {
    const A = raiz.Aedros, X = A.MATERIAS, L = A.PECAS_DE_DENTRO, tom = A.tomDe;
    const { PI, sin, cos, min, max, floor, round, abs } = Math;
    const tem = () => Boolean(A.MODELOS?.moveis), verde = () => Boolean(A.MODELOS?.natureza);
    const trocar = (onde, nome, faz) => { const antes = onde[nome]; onde[nome] = (b, ...a) => tem() ? (faz(b, ...a), b) : antes(b, ...a); return antes; };
    const FOGO = '#ffb06a', real = () => Boolean(A.MODELOS?.real);
    // Com o objeto escaneado à mão, ele entra; sem ele, fica o modelo que havia.
    const trocarPorReal = (onde, nome, faz) => { const antes = onde[nome]; onde[nome] = (b, ...a) => real() && faz(b, ...a) !== false ? b : antes(b, ...a); };
    // Uma peça solta para as salas feitas à mão: sem o escaneado, não aparece.
    L.objeto = (b, nome, o = {}, barra) => { if (real() && A.modelo(nome)) { b.modelo(nome, o); if (barra) b.em(o, () => b.barra(...barra)); } return b; };

    trocar(L, 'mesa', (b, l = 2.2, p = .85, c, pano) => { b.modelo('Table_Large', { l, a: .785, p }); if (pano) { b.caixa(l * .9, .012, p * .55, pano, X.pano, 0, .787); for (const s of [-1, 1]) b.caixa(l * .9, .16, .01, pano, X.pano, 0, .63, s * (p / 2 + .012)); } return b.barra(l, p); });
    trocar(L, 'banco', (b, l = 2) => { b.modelo('Bench', { l, a: .48, p: .4 }); return b.barra(l, .32); });
    trocar(L, 'banqueta', b => { b.modelo('Stool', { l: .42, a: .5, p: .42, g: b.acaso() * 6 }); return b.barra(.34, .34); });
    const cadeira = trocar(L, 'cadeira', (b, c, alta = 1, estofo) => { if (alta > 1.2 || estofo) return cadeira(b, c, alta, estofo); b.modelo('Chair_1', { l: .5, a: 1.02 * alta, p: .5 }); return b.barra(.48, .48); });
    trocar(L, 'barril', (b, s = 1) => { b.modelo('Barrel', { l: .72 * s, a: .92 * s, p: .72 * s, g: b.acaso() * 6 }); return b.barra(.66 * s, .66 * s); });
    trocar(L, 'barrilDeitado', (b, r = .42) => { b.em({ y: r, z: -.5, i: PI / 2 }, () => b.modelo('Barrel', { l: r * 2, a: 1, p: r * 2, g: b.acaso() * 6 })); b.cano([[0, r * .62, .48], [0, r * .62, .62]], .025, '#c69a4a', X.ouro, 6); return b.cano([[0, r * .74, .58], [0, r * .5, .6]], .02, '#c69a4a', X.ouro, 6); });
    trocar(L, 'caixote', (b, s = .8) => { b.modelo(b.um(['Crate_Wooden', 'Crate_Wooden', 'Crate_Metal', 'Prop_Crate']), { l: s, a: s, p: s, g: floor(b.acaso() * 4) * PI / 2 }); return b.barra(s, s); });
    trocar(L, 'saco', (b, c) => { b.modelo('Bag', { a: b.entre(.62, .8), g: b.acaso() * 6, cor: b.um(['#ffffff', '#e6d8c0', '#d9c4a0']) }); return b.barra(.5, .5); });
    trocar(L, 'bau', b => { b.modelo('Chest_Wood', { l: .98, a: .62, p: .58 }); return b.barra(.95, .5); });
    trocar(L, 'cama', (b, manta = '#7a3f45') => { b.modelo(b.acaso() > .5 ? 'Bed_Twin1' : 'Bed_Twin2', { l: 1.22, a: .95, p: 2.15 }); b.caixa(.98, .05, 1.02, manta, X.pano, 0, .575, .32); for (const s of [-1, 1]) b.caixa(.012, .2, 1.02, tom(manta, .85), X.pano, s * .49, .4, .32); return b.barra(1.15, 2.1); });
    trocar(L, 'vela', (b, x, y, z, a = .16, luz = true) => { b.modelo(a > .19 ? 'Candle_2' : 'Candle_1', { x, y, z, a, l: .062, p: .062, g: b.acaso() * 6 }); return luz ? b.fogo(x, y + a + .045, z, .1) : b; });
    trocar(L, 'castical', (b, a = 1.4, aceso = true) => { b.modelo('CandleStick_Stand', { a: a + .15, l: .56, p: .56, aceso }); return b.barra(.3, .3); });
    trocar(L, 'lampiao', (b, y = 2.1, aceso = true, luz = 0) => { b.modelo('Lantern_Wall', { y: y - .52, a: .72, l: .22, p: .6, z: .3 }); if (aceso) { b.bola(.05, '#ffc77a', X.luz, 0, y - .36, .49, [1, 1.3, 1], 7); b.fogo(0, y - .34, .49, .15); } return luz && aceso ? b.luz(0, y - .3, .62, FOGO, luz) : b; });
    trocar(L, 'lustre', (b, y, r = .8, n = 8, f = 9, aceso = true, sombra = false) => { b.noTeto(() => { b.modelo('Chandelier', { y: y - .12, l: r * 2.1, p: r * 2.1, a: 1.35, aceso }); b.cano([[0, y + 1.2, 0], [0, y + 3.2, 0]], .014, '#4a4a4e', X.metal, 4); }); return aceso ? b.luz(0, y - .2, 0, FOGO, f, { sombra, treme: .5 }) : b; });
    trocar(L, 'caneca', (b, x, y, z) => b.modelo('Mug', { x, y, z, a: .13, g: b.acaso() * 6 }));
    trocar(L, 'prato', (b, x, y, z) => { b.modelo('Table_Plate', { x, y, z, l: .25, p: .25, a: .018 }); b.modelo(b.um(['Table_Fork', 'Table_Knife', 'Table_Spoon']), { x: x + .17, y, z, p: .19, l: .03, a: .012 }); return b.bola(.05, b.um(['#a8662f', '#7a4a2a', '#c9963f']), X.reboco, x, y + .03, z, [1.1, .6, .8], 7); });
    trocar(L, 'bigorna', b => { b.modelo('Anvil_Log', { a: .9, l: .82, p: .7 }); return b.barra(.8, .6); });
    trocar(L, 'espada', (b, a = 1) => b.modelo('Sword_Bronze', { a: a + .08, lava: 1.9, cor: '#dfe4ea' }));
    trocar(L, 'escudo', (b, r = .34, c = '#7a2f2a') => b.modelo('Shield_Wooden', { y: -r, l: r * 2, a: r * 2, p: .16, z: .07, cor: tom(c, 1.9).map(v => min(255, v + 60)) }));
    trocar(L, 'caldeirao', (b, r = .38, c = '#5ad1a8', aceso = true) => { b.modelo('Cauldron', { l: r * 2.25, p: r * 2.15, a: .8 }); b.rolo(r * .84, .01, c, aceso ? X.luz : X.metal, 0, .66, 0, 16); if (aceso) { b.fogo(0, .1, 0, .4); b.fogo(0, 1.15, 0, .7, 1, [.3, .55, .45]); b.luz(0, 1, .2, c, 4, { alcance: 6 }); } return b.barra(r * 2.1, r * 2.1); });
    const vaso = trocar(L, 'vaso', (b, s = 1, folha) => { if (!verde()) return vaso(b, s, folha); b.modelo('Vase_2', { l: .46 * s, p: .46 * s, a: .36 * s, cor: b.um(['#ffffff', '#d9c0a8', '#a8b8c0']) }); b.modelo(b.um(['Plant_1', 'Plant_1_Big', 'Fern_1', 'Flower_4_Group', 'Flower_3_Group']), { y: .28 * s, a: b.entre(.55, .8) * s, g: b.acaso() * 6, livre: true }); return b.barra(.4 * s, .4 * s); });

    // ---------- o que vai na prateleira
    const N = L.mercadoria, fila = (b, l, passo, faz) => { const n = max(1, floor(l / passo)); for (let i = 0; i < n; i++) faz((i - (n - 1) / 2) * l / n, i); };
    trocar(N, 'livros', (b, l, a) => { for (let x = -l / 2; x < l / 2 - .1;) { const falta = l / 2 - x, h = min(.3, a * .92); if (falta > .75 && b.acaso() > .25) { const c = min(1.02, falta); b.modelo(b.um(['BookGroup_Medium_1', 'BookGroup_Medium_2', 'BookGroup_Medium_3']), { x: x + c / 2, l: c - .02, a: h, p: .22 }); x += c; } else if (b.acaso() > .3) { b.modelo(b.um(['BookGroup_Small_1', 'BookGroup_Small_2', 'BookGroup_Small_3']), { x: x + .125, l: .23, a: h, p: .22 }); x += .25; } else { b.modelo(b.um(['Book_Stack_1', 'Book_Stack_2', 'Book_7']), { x: x + .15, l: .26, g: b.entre(-.2, .2) }); x += .32; } } });
    trocar(N, 'rolosDePapel', (b, l) => fila(b, l, .32, (x, i) => { for (const [d, y] of [[-.06, 0], [.06, 0], [0, .065]]) if (b.acaso() > .2) b.modelo(i % 2 ? 'Scroll_1' : 'Scroll_2', { x: x + d, y, g: PI / 2 + b.entre(-.08, .08), l: .27, a: .07, p: .07, cor: b.um(['#e6d2a8', '#d9c090', '#efe0bd']) }); }));
    trocar(N, 'potes', (b, l, a) => fila(b, l, .24, x => b.modelo(b.um(['Vase_4', 'SmallBottles_1', 'Pot_1_Lid', 'Vase_4']), { x, a: min(.2, a * b.entre(.5, .75)), l: .19, p: .16, g: b.entre(-.5, .5), cor: b.um(['#ffffff', '#e0cdb8', '#c9d4d9', '#e8b89a']) })));
    trocar(N, 'garrafas', (b, l, a) => fila(b, l, .14, x => { if (b.acaso() > .12) b.modelo('Bottle_1', { x: x + b.entre(-.015, .015), z: b.entre(-.04, .04), a: a * b.entre(.72, .9), l: .092, p: .092, lava: 2.6, cor: b.um(['#3f7a4f', '#8a4426', '#46619a', '#b08a34', '#2f5a56']) }); }));
    trocar(N, 'pocoes', (b, l, a) => fila(b, l, .18, x => { const m = b.um(['Potion_1', 'Potion_2', 'Potion_4']), c = b.um([null, null, '#7fe0c0', '#f08098', '#90a0ff', '#ffc860']); b.modelo(m, { x, a: a * b.entre(.55, .75), l: .13, p: .13, g: b.acaso() * 6, ...(c && { lava: 2.4, cor: c }) }); }));
    trocar(N, 'caixas', (b, l, a) => fila(b, l, .36, x => b.modelo(b.um(['Prop_Crate', 'FarmCrate_Empty', 'Pouch_Large', 'Crate_Wooden', 'Chest_Wood']), { x, l: b.entre(.24, .32), p: .24, a: a * b.entre(.45, .7) })));
    trocar(N, 'velas', (b, l) => fila(b, l, .1, x => b.modelo(b.um(['Candle_1', 'Candle_2']), { x, z: b.entre(-.05, .05), a: b.entre(.1, .24), l: .062, p: .062, g: b.acaso() * 6, cor: b.um(['#ffffff', '#ffe2b8', '#f0b0a0', '#b8d8c4']) })));
    trocar(N, 'joias', (b, l) => { b.caixa(l - .1, .03, .26, '#5b2f4f', X.pano); fila(b, l - .15, .19, (x, i) => i % 3 === 0 ? b.modelo('Chalice', { x, y: .03, a: .2, cor: '#ffd98a' }) : i % 3 === 1 ? b.modelo(b.um(['Coin_Pile', 'Coin_Pile_2']), { x, y: .03, l: .16, cor: '#ffe0a0', lava: 2 }) : b.torno([[.035, 0], [.05, .012], [.035, .025], [.022, .012], [.035, 0]], 12, '#c69a4a', X.ouro, x, .035).bola(.017, b.um(['#e0506a', '#58c8a0', '#6aa8f5', '#f2c14e']), X.luz, x, .055, .035, [1, 1, 1], 6)); });
    trocar(N, 'vasos', (b, l, a) => fila(b, l, .32, x => b.modelo(b.um(['Vase_2', 'Vase_4']), { x, l: .24, p: .24, a: a * b.entre(.55, .8), cor: b.um(['#ffffff', '#8fc0c9', '#f0dfc0', '#b9a8d8', '#a8d0ac']) })));

    // ---------- os escaneados, por cima dos de antes
    const COMIDA = [['pao', .16], ['maca', .085], ['batata', .1], ['limao', .075], ['cebola', .085], ['pao', .16]];
    const pano = (b, l, p, y, c) => { b.caixa(l * .9, .012, p * .55, c, X.pano, 0, y); for (const s of [-1, 1]) b.caixa(l * .9, .16, .01, c, X.pano, 0, y - .157, s * (p * .275)); };
    trocarPorReal(L, 'mesa', (b, l = 2.2, p = .85, c, toalha) => { const n = max(1, round(l / 2.4)); for (let i = 0; i < n; i++) b.modelo('mesa', { x: (i - (n - 1) / 2) * l / n, l: l / n, a: .785, p }); if (toalha) pano(b, l, p, .787, toalha); b.barra(l, p); });
    trocarPorReal(L, 'mesaRedonda', (b, r = .6) => { b.modelo('mesa-redonda', { l: r * 2, a: .78, p: r * 2 }); b.barra(r * 1.7, r * 1.7); });
    trocarPorReal(L, 'cadeira', (b, c, alta = 1, estofo) => { if (alta > 1.2) b.modelo('trono', { l: .72, a: 1.45 * alta, p: .66 }); else b.modelo(estofo ? 'poltrona' : 'cadeira', estofo ? { l: .78, a: 1.02, p: .72 } : { l: .54, a: 1.02 * alta, p: .56 }); b.barra(.48, .48); });
    trocarPorReal(L, 'banqueta', b => { b.modelo('banqueta', { l: .42, a: .5, p: .42, g: b.acaso() * 6 }); b.barra(.34, .34); });
    trocarPorReal(L, 'banco', (b, l = 2) => { b.modelo('mesa', { l, a: .47, p: .38 }); b.barra(l, .32); });
    trocarPorReal(L, 'barril', (b, s = 1) => { b.modelo('barril', { l: .72 * s, a: .92 * s, p: .72 * s, g: b.acaso() * 6 }); b.barra(.66 * s, .66 * s); });
    trocarPorReal(L, 'barrilDeitado', (b, r = .42) => { b.em({ y: r, z: -.5, i: PI / 2 }, () => b.modelo('barril', { l: r * 2, a: 1, p: r * 2, g: b.acaso() * 6 })); b.cano([[0, r * .62, .48], [0, r * .62, .62]], .025, '#c69a4a', X.ouro, 6).cano([[0, r * .74, .58], [0, r * .5, .6]], .02, '#c69a4a', X.ouro, 6); });
    trocarPorReal(L, 'caixote', (b, s = .8) => { const g = floor(b.acaso() * 2) * PI; b.modelo('caixote', { l: s, a: s * .5, p: s * .66, g }); b.modelo('caixote', { y: s * .5, l: s * .94, a: s * .47, p: s * .62, g: g + b.entre(-.14, .14) }); b.barra(s, s); });
    trocarPorReal(L, 'bau', b => { b.modelo('bau', { l: .98, a: .6, p: .62 }); b.barra(.95, .5); });
    trocarPorReal(L, 'cama', (b, manta) => { b.modelo('cama', { l: 1.35, a: 1.35, p: 2.15 }); b.barra(1.2, 2.1); });
    trocarPorReal(L, 'caneca', (b, x, y, z) => { b.modelo(b.acaso() > .5 ? 'taca' : 'taca-2', { x, y, z, a: .15, g: b.acaso() * 6 }); });
    trocarPorReal(L, 'prato', (b, x, y, z) => { const [n, l] = b.um(COMIDA); b.modelo('prato', { x, y, z, l: .25, g: b.acaso() * 6 }); b.modelo(n, { x, y: y + .02, z, l, g: b.acaso() * 6 }); });
    trocarPorReal(L, 'vaso', (b, s = 1) => { b.modelo('vaso-de-barro', { l: .46 * s, p: .46 * s, a: .36 * s }); if (!verde()) return; const [n, a] = b.um([['samambaia', .5], ['samambaia-2', .45], ['folhosa', .55], ['folhosa', .5], ['arbusto', .8], ['mato', .8]]); b.modelo(n, { y: .27 * s, a: a * b.entre(.9, 1.15) * s, g: b.acaso() * 6, livre: true }); });
    trocarPorReal(N, 'livros', (b, l, a) => { for (let x = -l / 2; x < l / 2 - .2;) { const c = min(1.05, l / 2 - x); if (c < .35) break; b.modelo('livros', { x: x + c / 2, l: c - .01, a: min(.3, a * b.entre(.8, .94)), p: .2, g: b.acaso() > .5 ? 0 : 0, cor: b.um(['#ffffff', '#e8d0c0', '#c0d0c8', '#d0c4e0']) }); x += c; } });
    trocarPorReal(N, 'potes', (b, l, a) => fila(b, l, .27, x => b.modelo(b.um(['vaso-1', 'vaso-2', 'vaso-3', 'vaso-4', 'jarro', 'panela']), { x, a: min(.26, a * b.entre(.55, .8)), g: b.acaso() * 6 })));
    trocarPorReal(N, 'vasos', (b, l, a) => fila(b, l, .32, x => b.modelo(b.um(['vaso-1', 'vaso-2', 'vaso-3', 'vaso-4']), { x, a: a * b.entre(.6, .85), g: b.acaso() * 6 })));
    trocarPorReal(N, 'caixas', (b, l, a) => fila(b, l, .4, x => { const n = b.um(['cesto', 'cesto-2', 'tigela', 'caixote', 'balde']); b.modelo(n, { x, l: b.entre(.26, .34), g: n === 'caixote' ? 0 : b.acaso() * 6 }); }));

    // ---------- portas e janelas: o vão continua o mesmo, e a madeira é a dos modelos
    const PORTAS = [['Door_1_Flat', 'Door_1_Round'], ['Door_2_Flat', 'Door_2_Round'], ['Door_4_Flat', 'Door_4_Round'], ['Door_8_Flat', 'Door_8_Round']];
    L.folhaDaPorta = (b, v, F) => tem() && !v.bico && (b.modelo(PORTAS[b.sorteDaPorta ??= floor(b.acaso() * 4)][v.arco ? 1 : 0], { x: v.u, y: v.y, z: -F + .06, l: v.l + .02, a: v.a, p: .14, cor: v.cor && '#e8dccf' }), b.modelo(v.arco ? 'DoorFrame_Round_WoodDark' : 'DoorFrame_Flat_WoodDark', { x: v.u, y: v.y, z: -.1, l: v.l + .34, a: v.a + .16, p: .32 }), true);
    L.folhaDaJanela = (b, v, F) => { if (!tem() || v.bico || v.l < .6 || v.l > 2.6 || v.a / v.l > 2.4) return false; b.modelo(v.arco ? (v.l < 1 ? 'Window_Thin_Round1' : 'Window_Wide_Round1') : v.l < 1 ? 'Window_Thin_Flat1' : 'Window_Wide_Flat1', { x: v.u, y: v.y - .06, z: -.1, l: v.l + .2, a: v.a + .16, p: .36 }); return true; };
})(typeof window === 'undefined' ? globalThis : window);
