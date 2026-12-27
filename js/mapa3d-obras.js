// As construções das cidades no mapa em 3D: a casa comum, o que cada tipo de lugar tem de seu, muralhas, castelos, praças e cais.
// Roda na oficina (Web Worker), sem a Three.js. Tudo sai numa malha só, e o último número da cor diz de que é feita a face (MATERIA).
// A forma das construções é desenho da página: não é cânone.
(function () {
    const A = self.Aedros, G = A.geometria;
    const { PI, sin, cos, min, max, hypot, sqrt, atan2, abs, floor, round } = Math;

    // 1 a 200 são paredes com janela, em quatro feitios de 50 (enxaimel, pedra, taipa, fundo).
    const MATERIA = { liso: 0, telha: 201, palha: 202, ardosia: 203, terraco: 204, oitao: 205, pedra: 210, tabua: 211, pano: 212, bandeira: 213, noturna: 220, brasa: 221 };
    const FEITIOS = {
        barro: { base: 0, paredes: ['#e8d9b8', '#dfcba4', '#efe4ca', '#d8c199', '#e3c9a0', '#d9cdb8'], tetos: ['#9a6450', '#8a5646', '#a87a62', '#7d5c4e', '#94705a', '#766b66'], teto: 201, parede: '#e6d8b8', nobre: '#8a4a36', pedra: '#aaa292', pau: '#6a4a31' },
        palha: { base: 0, paredes: ['#cdb68e', '#c0a67e', '#d6c19b', '#b79c73'], tetos: ['#a98b50', '#987c45', '#b69a5f', '#8c7142'], teto: 202, parede: '#d3bd97', nobre: '#94774a', pedra: '#a39b8b', pau: '#64472f' },
        pedra: { base: 50, paredes: ['#b5b1a7', '#a5a197', '#c2bdb0', '#989589'], tetos: ['#66707a', '#5a646e', '#757e86', '#525b66', '#6e6a68'], teto: 203, parede: '#b4afa3', nobre: '#4d5b6b', pedra: '#a5a197', pau: '#5c4634' },
        taipa: { base: 100, paredes: ['#e2c08f', '#d5b07d', '#ebcfa2', '#c9a26f'], tetos: ['#d3ae7a', '#c8a16c', '#deba88', '#bd9763'], teto: 204, parede: '#e4c596', nobre: '#3f8f8a', pedra: '#cfa873', pau: '#7a5433' },
        fundo: { base: 150, paredes: ['#8d7d6d', '#7f7063', '#998976', '#746659'], tetos: ['#94809c', '#84708c', '#a58fa8', '#7d6a80', '#9a8078'], teto: 203, parede: '#8f8070', nobre: '#8a62a8', pedra: '#8d818a', pau: '#54402f' }
    };
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const cores = new Map(), tinta = c => { if (typeof c !== 'string') return c; if (!cores.has(c)) cores.set(c, rgb(c)); return cores.get(c); };
    const acaso = (x, y, k = 0) => abs(sin(x * 12.9 + y * 78.2 + k * 37.7) * 43758.5) % 1;

    // A malha cresce conforme precisa. As medidas entram em metros e saem na escala do mapa.
    // vida: quando a cidade é viva, as construções anotam ali onde há gente, fumaça, fonte e o que tapa a passagem.
    function malha(s, vida) {
        let cabe = 1 << 15, v = 0, idx = new Uint32Array(1 << 16), t = 0;
        let pos = new Float32Array(cabe * 3), nor = new Int8Array(cabe * 4), cor = new Uint8Array(cabe * 4), jan = new Int16Array(cabe * 2);
        const maior = (a, n) => { const b = new a.constructor(n); b.set(a); return b; };
        const por = (x, y, z, n, c, a, u, w) => {
            if (v === cabe) { cabe *= 2; pos = maior(pos, cabe * 3); nor = maior(nor, cabe * 4); cor = maior(cor, cabe * 4); jan = maior(jan, cabe * 2); }
            pos[v * 3] = x * s; pos[v * 3 + 1] = y * s; pos[v * 3 + 2] = z * s;
            nor[v * 4] = n[0] * 127; nor[v * 4 + 1] = n[1] * 127; nor[v * 4 + 2] = n[2] * 127;
            cor[v * 4] = c[0]; cor[v * 4 + 1] = c[1]; cor[v * 4 + 2] = c[2]; cor[v * 4 + 3] = a;
            jan[v * 2] = max(-32000, min(32000, u * 64)); jan[v * 2 + 1] = max(-32000, min(32000, w * 64));
            return v++;
        };
        const tri = (a, b, c) => { if (t + 3 > idx.length) idx = maior(idx, idx.length * 2); idx[t++] = a; idx[t++] = b; idx[t++] = c; };
        // Face de três ou quatro cantos, em volta no sentido de quem olha de fora. uv: metros ao longo e para cima.
        const face = (q, c, a, uv) => {
            const [p, r, o] = q, e = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], f = [o[0] - p[0], o[1] - p[1], o[2] - p[2]];
            const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = hypot(...n);
            if (l < 1e-6) return;
            n[0] /= l; n[1] /= l; n[2] /= l;
            const k = q.map((x, i) => por(x[0], x[1], x[2], n, c, a, uv ? uv[i][0] : 0, uv ? uv[i][1] : 0));
            tri(k[0], k[1], k[2]);
            if (k.length > 3) tri(k[0], k[2], k[3]);
        };
        return { s, vida, por, tri, face, pronta: () => ({ pos: pos.slice(0, v * 3), nor: nor.slice(0, v * 4), cor: cor.slice(0, v * 4), jan: jan.slice(0, v * 2), idx: idx.slice(0, t) }) };
    }

    // O canteiro põe peças em volta de um ponto da planta, com a frente (z) virada para o rumo a.
    function canteiro(M, [cx, cy], a, F, e = 1, chao = 0) {
        // Em cidade suspensa, cada construção pisa na altura da plataforma dela.
        if (M.altura) chao += M.altura([cx, cy]);
        const S = sin(a), C = cos(a), em = (x, y, z) => [cx + (x * S + z * C) * e, chao + y * e, cy + (-x * C + z * S) * e];
        const janela = F.base + 1 + floor(acaso(cx, cy) * 50);
        const anotar = (lista, x, y, z, ...mais) => { const q = em(x, y, z); M.vida?.[lista].push([q[0], q[2], ...mais]); return o; };
        const o = {
            F, em,
            // Gente parada: rumo 0 olha para a rua. Tipo 5 é guarda, os outros são o povo (TIPOS, em js/mapa3d-vida.js).
            gente: (x, z, rumo = 0, tipo = floor(acaso(x + cx, z + cy) * 5)) => anotar('gente', x, 0, z, a - rumo, tipo, acaso(cx + x, cy + z, 2)),
            fumo: (x, y, z, f = 1) => anotar('fumo', x, y, z, chao + y * e, f),
            fonte: (x, y, z) => anotar('fontes', x, y, z, chao + y * e),
            tapume: (x, z, r) => anotar('tapumes', x, 0, z, r * e),
            face: (q, c, m = 0, uv) => { M.face(q.map(p => em(...p)), tinta(c), m, uv); return o; },
            // Caixa com o chão em y. giro roda no próprio lugar.
            caixa(c, m, x, y, z, l, h, p, giro = 0, tampa = m >= 1 && m <= 200 ? 0 : m) {
                const gs = sin(giro), gc = cos(giro), k = [[-l / 2, p / 2], [l / 2, p / 2], [l / 2, -p / 2], [-l / 2, -p / 2]].map(([u, w]) => [x + u * gc + w * gs, z - u * gs + w * gc]);
                k.forEach((q, i) => { const r = k[(i + 1) % 4], d = i % 2 ? p : l; const n = m >= 1 && m <= 200 ? max(1, round(d / 2.9)) * 2.9 : d; o.face([[q[0], y, q[1]], [r[0], y, r[1]], [r[0], y + h, r[1]], [q[0], y + h, q[1]]], c, m, [[0, y], [n, y], [n, y + h], [0, y + h]]); });
                return o.face(k.map(q => [q[0], y + h, q[1]]), c, tampa, [[0, 0], [l, 0], [l, p], [0, p]]);
            },
            // Peça comprida de um ponto a outro, em qualquer inclinação: luneta, tábua de casco, escora.
            viga(c, m, a, b, l, h = l) {
                const d = [0, 1, 2].map(i => b[i] - a[i]), n = hypot(...d) || 1, t = hypot(d[0], d[2]) || 1, u = [d[2] / t * l / 2, 0, -d[0] / t * l / 2], v = [-d[0] * d[1] / (t * n) * h / 2, t / n * h / 2, -d[2] * d[1] / (t * n) * h / 2];
                const k = p => [[1, -1], [1, 1], [-1, 1], [-1, -1]].map(([i, j]) => p.map((x, e) => x + u[e] * i + v[e] * j)), A0 = k(a), B0 = k(b);
                for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; o.face([A0[i], B0[i], B0[j], A0[j]].reverse(), c, m, [[0, 0], [h, 0], [h, n], [0, n]]); }
                return o.face(B0.slice().reverse(), c, 0).face(A0, c, 0);
            },
            // Peça de torno: pares [raio, altura], de baixo para cima. Coluna, torre, cúpula, cone, poço.
            torno(c, m, x, z, perfil, n = 10, giro = 0) {
                for (let j = 1; j < perfil.length; j++) {
                    const [r0, y0] = perfil[j - 1], [r1, y1] = perfil[j], w0 = perfil[0][1], sobe = hypot(r1 - r0, y1 - y0), R = max(r0, r1);
                    for (let i = 0; i < n; i++) {
                        const a0 = giro + i / n * 2 * PI, a1 = giro + (i + 1) / n * 2 * PI, u0 = i / n * 2 * PI * R, u1 = (i + 1) / n * 2 * PI * R, w = y1 > y0 ? y0 : y0 - w0;
                        const q = [[x + sin(a0) * r0, y0, z + cos(a0) * r0], [x + sin(a1) * r0, y0, z + cos(a1) * r0], [x + sin(a1) * r1, y1, z + cos(a1) * r1], [x + sin(a0) * r1, y1, z + cos(a0) * r1]], uv = [[u0, w], [u1, w], [u1, w + sobe], [u0, w + sobe]];
                        if (r1 < .01) o.face(q.slice(0, 3), c, m, uv.slice(0, 3)); else if (r0 < .01) o.face([q[0], q[2], q[3]], c, m, [uv[0], uv[2], uv[3]]); else o.face(q, c, m, uv);
                    }
                }
                return o;
            },
            cupula: (c, m, x, y, z, r, alto = 1, n = 12) => o.torno(c, m, x, z, [0, 1, 2, 3, 4].map(i => [cos(i / 4 * PI / 2) * r, y + sin(i / 4 * PI / 2) * r * alto]), n),
            // Telhado de duas águas com beiral. A cumeeira vai no sentido de z, ou no de x com deitado.
            telhado(c, m, x, y, z, l, p, h, { deitado = false, beira = .55, oitao = F.parede, empena = F.base ? 0 : MATERIA.oitao } = {}) {
                const P = deitado ? (u, v, w) => [x + w, v, z - u] : (u, v, w) => [x + u, v, z + w], [L, D] = deitado ? [p, l] : [l, p];
                const a = L / 2 + beira, b = D / 2 + beira * .8, cai = h * beira / (L / 2), agua = hypot(a, h + cai);
                for (const k of [1, -1]) o.face([P(a * k, y - cai, b * k), P(a * k, y - cai, -b * k), P(0, y + h, -b * k), P(0, y + h, b * k)], c, m, [[0, 0], [2 * b, 0], [2 * b, agua], [0, agua]]);
                for (const k of [1, -1]) o.face([P(-L / 2 * k, y, D / 2 * k), P(L / 2 * k, y, D / 2 * k), P(0, y + h, D / 2 * k)], oitao, empena, [[0, 0], [L, 0], [L / 2, h]]);
                // A espessura da beirada, na frente e atrás.
                for (const k of [1, -1]) for (const g of [1, -1]) { const q = [P(a * g, y - cai - .3, b * k), P(0, y + h - .3, b * k), P(0, y + h, b * k), P(a * g, y - cai, b * k)]; o.face(k * g > 0 ? q : q.reverse(), F.pau, 0); }
                return o;
            },
            corpo: (x, z, l, p, h, { y = -1.5, teto = F.nobre, sobe = min(l, p) * .42, deitado = l > p, parede = F.parede } = {}) => {
                o.caixa(parede, janela, x, y, z, l, h - y, p);
                if (F.teto !== MATERIA.terraco) return o.telhado(teto, F.teto, x, h, z, l, p, sobe, { deitado, oitao: parede });
                return o.beiral(parede, x, h, z, l, p);
            },
            beiral: (c, x, y, z, l, p, h = .8, e2 = .45) => { for (const k of [1, -1]) o.caixa(c, 0, x, y, z + k * (p / 2 - e2 / 2), l, h, e2).caixa(c, 0, x + k * (l / 2 - e2 / 2), y, z, e2, h, p - e2 * 2); return o; },
            ameias: (c, x, y, z, l, p, d = 2.2) => { for (const [n, L, vira] of [[max(2, round(l / d)), l, 0], [max(2, round(p / d)), p, 1]]) for (let i = 0; i < n; i++) for (const k of [1, -1]) { const u = (i + .5) / n * L - L / 2, w = k * ((vira ? l : p) / 2 - .35); o.caixa(c, MATERIA.pedra, x + (vira ? w : u), y, z + (vira ? u : w), vira ? .7 : L / n * .55, 1.1, vira ? L / n * .55 : .7); } return o; },
            torre(x, z, r, h, { y = -2, teto = F.nobre, pedra = F.pedra, agulha = 1, n = 10 } = {}) {
                const B = MATERIA, t = F.teto === B.terraco ? 0 : B.ardosia;
                o.torno(pedra, B.pedra, x, z, [[r * 1.12, y], [r, y + (h - y) * .22], [r * .95, h - r * .7], [r * 1.18, h], [r * 1.18, h + r * .3]], n);
                for (let i = 0; i < n; i += 2) { const a = (i + 1) / n * 2 * PI; o.caixa(pedra, B.pedra, x + sin(a) * r * 1.02, h + r * .28, z + cos(a) * r * 1.02, r * .42, r * .36, r * .3, a); }
                for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / n, d = r * .98; o.caixa('#ffc97a', B.noturna, x + sin(a) * d, h * .62, z + cos(a) * d, r * .2, r * .62, r * .1, a); }
                if (F.teto === B.terraco && agulha) return o.cupula(teto, 0, x, h + r * .25, z, r * .98, .95, n);
                return agulha ? o.torno(teto, t, x, z, [[r * 1.12, h + r * .3], [r * .55, h + r * (.3 + 1.05 * agulha)], [0, h + r * (.3 + 2.3 * agulha)]], n) : o.torno(pedra, B.pedra, x, z, [[r * 1.1, h + r * .1], [0, h + r * .11]], n);
            },
            mastro(x, y, z, h, c = '#b8433a') {
                // Na cidade viva a ponta balança: o segundo número do uv leva a escala e o lado para o material.
                const m = M.vida ? MATERIA.bandeira : MATERIA.pano, k = M.vida ? M.s * e * 1000 : 0, p = [[x + .1, y + h, z], [x + .1, y + h - 1.5, z], [x + 2.8, y + h - .75, z]];
                return o.caixa(F.pau, 0, x, y, z, .18, h, .18).face(p, c, m, [[0, k], [0, k], [2.7, k]]).face([p[0], p[2], p[1]], c, m, [[0, -k], [2.7, -k], [0, -k]]);
            },
            luz: (x, y, z, l = .4, h = .55, p = .4, c = '#ffc97a') => o.caixa(c, MATERIA.noturna, x, y, z, l, h, p),
            porta: (x, z, l = 1.6, h = 2.6, giro = 0) => o.caixa(F.pedra, MATERIA.pedra, x, 0, z, l + .7, h + .4, .34, giro).caixa('#4a3120', MATERIA.tabua, x + sin(giro) * .1, 0, z + cos(giro) * .1, l, h, .34, giro),
            degraus: (x, z, l, p, n = 3, c = F.pedra) => { for (let i = 0; i < n; i++) o.caixa(c, MATERIA.pedra, x, -1, z, l + (n - i) * .9, 1 + (i + 1) * .32, p + (n - i) * .9); return o; },
            coluna: (x, y, z, h, r = .42, c = F.pedra) => o.torno(c, 0, x, z, [[r * 1.5, y], [r * 1.4, y + .25], [r, y + .4], [r * .85, y + h - .4], [r * 1.4, y + h - .1], [r * 1.4, y + h]], 7),
            pedra: (x, z, r, c = F.pedra) => { const g = acaso(x + cx, z + cy) * 6; return o.torno(c, 0, x, z, [[r, -.6], [r * .95, r * .35], [r * .5, r * .85], [0, r * .95]], 5, g); },
            arvore: (x, z, r = 1.6) => o.torno(F.pau, 0, x, z, [[.28, -.4], [.2, r * 1.2]], 5).torno(F === FEITIOS.fundo ? '#6a8f7a' : '#5d7f38', 0, x, z, [[0, r * .8], [r * .8, r * 1.1], [r, r * 1.7], [r * .62, r * 2.4], [0, r * 2.75]], 7, x)
        };
        return o;
    }

    const M_ = MATERIA, PANOS = ['#b5483c', '#d9a441', '#4b7f8c', '#6f8a4a', '#8a5a86', '#d8cdb4'];

    // ---------- construções inteiras: tomam o lugar da casa. raio: o que precisam livre em volta.
    const OBRAS = {
        templo: { raio: 15, faz(o, k) {
            const F = o.F, vidro = '#ffd08a';
            o.degraus(0, 0, 15, 26);
            o.corpo(0, -1, 9, 21, 10.5, { y: .5, sobe: 6 });
            for (const s of [-1, 1]) {
                o.caixa(F.parede, 0, s * 6.1, .5, -1, 3.4, 5.4, 19);
                o.face(s > 0 ? [[8.1, 5.7, 8.7], [8.1, 5.7, -10.7], [4.4, 8.4, -10.7], [4.4, 8.4, 8.7]] : [[-8.1, 5.7, -10.7], [-8.1, 5.7, 8.7], [-4.4, 8.4, 8.7], [-4.4, 8.4, -10.7]], F.nobre, F.teto === M_.terraco ? 0 : F.teto, [[0, 0], [19, 0], [19, 4.6], [0, 4.6]]);
                for (let i = 0; i < 5; i++) o.caixa(F.pedra, M_.pedra, s * 8, .4, -9 + i * 4, .9, 5.6, .8).caixa(vidro, M_.noturna, s * 7.76, 1.8, -7 + i * 4 - (i === 4 ? 1 : 0), .12, 2.7, .9);
            }
            o.torno(F.parede, F.base > 0 ? M_.pedra : 0, 0, -11.5, [[4.2, 0], [4.2, 8.5]], 10).torno(F.nobre, F.teto === M_.terraco ? 0 : F.teto, 0, -11.5, [[4.8, 8.3], [0, 12.4]], 10);
            o.caixa(F.pedra, M_.pedra, 0, .3, 10.4, 6.4, 18, 6.4).caixa(F.parede, 0, 0, 18.3, 10.4, 7, .7, 7);
            for (const [x, z, g] of [[0, 13.62, 0], [3.22, 10.4, PI / 2], [-3.22, 10.4, -PI / 2]]) o.caixa(vidro, M_.noturna, x, 13.2, z, 1.6, 3.4, .1, g);
            if (F.teto === M_.terraco) o.cupula(F.nobre, 0, 0, 19, 10.4, 3.3, 1.1).cupula(F.nobre, 0, 0, 10.6, -3, 4.2, .9);
            else o.torno(F.nobre, M_.ardosia, 0, 10.4, [[4.9, 18.9], [2.6, 23], [0, 32]], 4, PI / 4);
            o.torno('#e8b54a', 0, 0, 10.4, [[.12, F.teto === M_.terraco ? 22 : 31], [.12, 34], [.5, 34.4], [0, 35]], 5);
            o.porta(0, 13.6, 2.4, 4.2).gente(-2.4, 17, 2.9).gente(1.6, 17.6, -2.8).gente(3, 16.4, -1.8);
        } },
        sagrado: { raio: 8, faz(o) {
            const F = o.F;
            o.torno(F.pedra, M_.pedra, 0, 0, [[7, -1], [7, .4], [6.3, .4], [6.3, .8], [0, .82]], 14).torno(F.parede, 0, 0, 0, [[3.1, .8], [3.1, 5]], 12);
            for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 2 * PI; o.coluna(sin(a) * 5.2, .8, cos(a) * 5.2, 4.4, .38, F.parede); }
            o.torno(F.pedra, 0, 0, 0, [[5.9, 5.2], [5.9, 5.9], [4.6, 6.1]], 14).cupula(F.nobre, F.teto === M_.terraco ? 0 : M_.ardosia, 0, 6, 0, 4.7, .9, 14).torno('#e8b54a', 0, 0, 0, [[.3, 10], [.12, 11.6], [0, 12]], 5);
            o.caixa('#ffc97a', M_.noturna, 0, .9, 3, 1.5, 2.9, .4);
        } },
        monumento: { raio: 5, faz(o, k) {
            const F = o.F, c = F.base === 150 ? '#a89cae' : '#d2c9b4';
            o.degraus(0, 0, 4.4, 4.4, 3).caixa(c, M_.pedra, 0, .9, 0, 3, 2.2, 3).caixa(c, 0, 0, 3.1, 0, 3.5, .4, 3.5);
            if (k < .5) o.torno(c, M_.pedra, 0, 0, [[1.3, 3.5], [.8, 11.5], [0, 13]], 4, PI / 4).torno('#e8b54a', 0, 0, 0, [[.36, 12.4], [0, 13.6]], 4, PI / 4);
            else o.torno(c, 0, 0, 0, [[.95, 3.5], [.7, 4], [.62, 9.4], [1, 9.8], [1, 10.2]], 9).torno('#e8b54a', 0, 0, 0, [[0, 10.2], [.85, 10.9], [.85, 11.3], [0, 12.1]], 8);
        } },
        estatua: { raio: 4, faz(o) {
            const F = o.F, c = F.base === 150 ? '#9a93a8' : '#8d9a8c';
            o.degraus(0, 0, 3.4, 3.4, 2).caixa(F.pedra, M_.pedra, 0, .6, 0, 2.4, 2.3, 2.4).caixa(F.pedra, 0, 0, 2.9, 0, 2.8, .3, 2.8);
            o.torno(c, 0, 0, 0, [[.95, 3.2], [.6, 4.8], [.52, 5.6], [.82, 6.7], [.3, 7.2], [.26, 7.4]], 8).torno(c, 0, 0, 0, [[0, 7.3], [.42, 7.65], [.42, 8], [0, 8.4]], 7);
            o.caixa(c, 0, .95, 4.9, .3, .3, 2, .34, .1).caixa(c, 0, -.8, 6.1, .6, .3, .3, 1.3).caixa(c, 0, -.8, 3.3, 1.2, .16, 5.4, .16);
        } },
        ruina: { raio: 8, faz(o) {
            const c = o.F.pedra, P = M_.pedra;
            o.caixa(c, P, 0, -1, 0, 11, 1.3, 9);
            for (const [x, z, l, h, p] of [[-5, -3.2, .9, 5.6, 2.4], [-5, .4, .9, 3, 2.8], [-5, 3.6, .9, 1.4, 1.6], [-2.8, -4.2, 3.4, 4.4, .9], [1, -4.2, 2.6, 2.1, .9], [4.6, -4.2, 1.8, 6.4, .9], [5.2, -2.4, .9, 3.4, 2.6]]) o.caixa(c, P, x, .2, z, l, h, p);
            o.coluna(1.4, .3, 1.6, 5, .5).torno(c, 0, 4.2, 2.6, [[.7, .3], [.5, .7], [.48, 2.6], [0, 2.7]], 7).torno(c, 0, -1.8, 2.2, [[.7, .3], [.5, .7], [.48, 1.5], [0, 1.6]], 7);
            o.caixa(c, 0, 1.6, .3, 4.4, 3.6, .8, .8, .5).pedra(-3, 5.6, .8).pedra(5.8, 4.8, 1).pedra(-6.6, 1.5, .7);
        } },
        cemiterio: { raio: 10, faz(o) {
            const F = o.F, c = F.base === 150 ? '#9a90a2' : '#c3bdae';
            for (const [x, z, l, p] of [[0, -8, 17, .5], [-8.3, 0, .5, 16], [8.3, 0, .5, 16], [-5.2, 8, 6.4, .5], [5.2, 8, 6.4, .5]]) o.caixa(F.pedra, M_.pedra, x, -.8, z, l, 2, p);
            for (const x of [-1.7, 1.7]) o.caixa(F.pedra, M_.pedra, x, -.5, 8, .9, 3.6, .9);
            o.corpo(0, -5, 4.4, 5, 3.6, { sobe: 2.6, deitado: false }).porta(0, -2.45, 1.2, 2.3);
            for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const x = -6.6 + i * 2.6 + (i > 2 ? .3 : 0), z = -.6 + j * 2.7; if (abs(x) < .9) continue; const g = (acaso(i, j) - .5) * .4; if ((i + j) % 3) o.caixa(c, 0, x, -.1, z, .9, 1.3 + acaso(j, i) * .5, .24, g); else o.caixa(c, 0, x, -.1, z, .24, 1.9, .22, g).caixa(c, 0, x, 1.1, z, 1, .24, .22, g); }
            o.arvore(-6.6, -6, 1.7).arvore(6.6, -6.2, 1.9);
        } },
        farol: { raio: 6, faz(o) {
            const c = '#e9e2d0';
            o.torno(o.F.pedra, M_.pedra, 0, 0, [[5, -1.5], [4.6, 1.2], [3.4, 1.3]], 12).torno(c, 0, 0, 0, [[3, 1.2], [2.6, 8]], 12).torno('#b8433a', 0, 0, 0, [[2.6, 8], [2.3, 13.5]], 12).torno(c, 0, 0, 0, [[2.3, 13.5], [2.05, 19], [3, 19.6], [3, 20.1]], 12);
            o.torno('#ffd27a', M_.brasa, 0, 0, [[1.4, 20], [1.4, 22.6]], 8).torno('#b8433a', 0, 0, 0, [[2.1, 22.5], [0, 24.8]], 10).porta(0, 2.9, 1.3, 2.4).corpo(5, -1, 5, 6, 3.4);
        } },
        observatorio: { raio: 8, faz(o) {
            const F = o.F;
            o.degraus(0, 0, 9, 9, 2).torre(0, 0, 4.4, 14, { agulha: 0 }).torno(F.parede, 0, 0, 0, [[3.9, 15], [3.9, 16.6]], 14).cupula('#4d7480', M_.liso, 0, 16.6, 0, 4, 1, 14).torno('#c89b4a', 0, 0, 0, [[4.1, 16.4], [4.1, 16.9]], 14);
            // A luneta sai da cúpula, apontada para cima.
            o.viga('#a57c3a', 0, [0, 18.2, 1.6], [0, 21.4, 6], 1.3).viga('#c89b4a', 0, [0, 21, 5.4], [0, 22.6, 7.6], 1);
            o.torre(-5.2, -2.4, 1.6, 9).porta(0, 4.7, 1.5, 2.8);
        } },
        mirante: { raio: 5, faz(o) {
            const F = o.F, T = M_.tabua;
            for (const x of [-1, 1]) for (const z of [-1, 1]) o.caixa(F.pau, T, x * 1.9, -1, z * 1.9, .4, 10, .4);
            for (const y of [2.4, 5.4]) o.caixa(F.pau, T, 0, y, 1.9, 4.2, .28, .28).caixa(F.pau, T, 0, y, -1.9, 4.2, .28, .28).caixa(F.pau, T, 1.9, y, 0, .28, .28, 4.2).caixa(F.pau, T, -1.9, y, 0, .28, .28, 4.2);
            o.caixa('#a5794c', T, 0, 8.4, 0, 5.4, .3, 5.4).beiral('#8a6238', 0, 8.7, 0, 5.4, 5.4, 1, .16).telhado(F.nobre, F.teto === M_.terraco ? M_.palha : F.teto, 0, 11.4, 0, 4.6, 4.6, 1.9).luz(0, 9.8, 0, .5, .7, .5);
            for (const x of [-1, 1]) for (const z of [-1, 1]) o.caixa(F.pau, T, x * 2.1, 8.6, z * 2.1, .24, 2.9, .24);
        } },
        nobre: { raio: 11, faz(o) {
            const F = o.F;
            o.degraus(0, 0, 17, 13, 3).corpo(0, -1.4, 16, 9.6, 9, { y: .6, sobe: 4, deitado: true });
            for (let i = 0; i < 6; i++) o.coluna(-6.25 + i * 2.5, .96, 5.3, 6.4, .44, F.parede);
            o.caixa(F.pedra, 0, 0, 7.36, 4.4, 15.4, .8, 3.2).telhado(F.nobre, F.teto === M_.terraco ? 0 : F.teto, 0, 8.16, 4.4, 15, 3, 2.8, { beira: .3, empena: 0 });
            o.porta(0, 3.45, 2, 3.8).torno(F.parede, 0, 0, -1.4, [[1.7, 11], [1.7, 14.6]], 8).torno(F.nobre, M_.ardosia, 0, -1.4, [[2.2, 14.5], [0, 17.4]], 8).luz(0, 12.6, .3, .9, 1.4, .1).mastro(0, 17, -1.4, 3.4);
        } },
        forte: { raio: 13, faz(o) {
            const F = o.F, P = M_.pedra;
            o.caixa(F.pedra, F.base === 100 ? 120 : 60, 0, -2, -2, 13, 15, 13, 0, P).caixa(F.pedra, P, 0, 13, -2, 14, .8, 14).ameias(F.pedra, 0, 13.8, -2, 14, 14);
            for (const x of [-1, 1]) for (const z of [-1, 1]) o.torre(x * 6.4, -2 + z * 6.4, 2, 17, { agulha: z > 0 ? 1 : .8 });
            o.caixa(F.pedra, P, 0, -1, 6.6, 6, 8, 5).ameias(F.pedra, 0, 7, 6.6, 6, 5, 1.8).porta(0, 9.15, 2.6, 4).mastro(0, 13.8, -2, 6).luz(-2.2, 3, 9.2).luz(2.2, 3, 9.2);
        } },
        mercado: { raio: 10, faz(o, k) {
            const F = o.F, T = M_.tabua;
            for (const x of [-1, 0, 1]) for (const z of [-1, 1]) o.caixa(F.pau, T, x * 5.4, -.5, z * 3, .45, 5, .45);
            o.telhado(F.nobre, F.teto === M_.terraco ? M_.palha : F.teto, 0, 4.4, 0, 13, 7.6, 3.4, { deitado: true, beira: .9, oitao: F.pau, empena: T });
            for (let i = 0; i < 3; i++) o.caixa('#9a7146', T, -4 + i * 4, 0, 0, 2.6, 1, 1.6).caixa(PANOS[(i + floor(k * 6)) % 6], 0, -4 + i * 4, 1, 0, 2.2, .35, 1.2);
            for (let i = 0; i < 6; i++) barraca(o, -7.5 + (i % 3) * 7.5, i < 3 ? 7.4 : -7.4, i < 3 ? 0 : PI, PANOS[(i + floor(k * 7)) % 6]);
        } },
        arena: { raio: 19, faz(o) {
            const F = o.F, n = 20;
            o.torno(F.pedra, M_.pedra, 0, 0, [[17, -1.5], [16.6, 7], [16.6, 7.6], [15.4, 7.6], [15.4, 6], [13.8, 6], [13.8, 4.4], [12.2, 4.4], [12.2, 2.8], [10.6, 2.8], [10.6, .1], [0, .12]], n);
            for (let i = 0; i < n; i++) { const a = (i + .5) / n * 2 * PI; o.caixa(F.parede, 0, sin(a) * 16.9, -.5, cos(a) * 16.9, .8, 8.2, .8, a).caixa('#2a211c', 0, sin(i / n * 2 * PI) * 16.72, .3, cos(i / n * 2 * PI) * 16.72, 1.9, 3.6, .5, i / n * 2 * PI); if (i % 4 === 0) o.mastro(sin(a) * 16.6, 7.6, cos(a) * 16.6, 5, PANOS[i / 4 % 6]); }
            o.torno('#d9bd86', 0, 0, 0, [[10.4, .16], [0, .2]], n);
        } },
        palco: { raio: 7, faz(o, k) {
            const F = o.F, T = M_.tabua, c = PANOS[floor(k * 5)];
            o.caixa('#9a7146', T, 0, -.6, -1.5, 8, 2, 5);
            for (const x of [-3.8, 3.8]) for (const z of [-3.8, .8]) o.caixa(F.pau, T, x, 1.3, z, .3, 4.2, .3);
            o.telhado(c, M_.pano, 0, 5.5, -1.5, 8, 5, 1.8, { deitado: true, oitao: c, empena: M_.pano }).caixa(c, M_.pano, 0, 1.4, -3.9, 7.4, 3.9, .1);
            for (let i = 0; i < 3; i++) o.caixa('#8a6238', T, 0, 0, 3 + i * 1.6, 6, .55, .5);
            varal(o, [-6, 6], [6, 6], 4.4, k);
            for (let i = 0; i < 8; i++) o.gente(-3.2 + (i % 4) * 2.1, 3.9 + floor(i / 4) * 1.7, PI);
            o.gente(.6, -.6, 0);
        } },
        jardim: { raio: 7, faz(o) {
            const F = o.F;
            o.torno(F.pedra, M_.pedra, 0, 0, [[2.2, -.6], [2.2, .9], [1.8, .9], [1.8, .5]], 10).torno('#5fb0c0', 0, 0, 0, [[1.8, .6], [0, .62]], 10).coluna(0, .5, 0, 1.8, .3);
            for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + .3; o.arvore(sin(a) * 5.4, cos(a) * 5.4, 1.2 + acaso(i, 3) * .6); }
            for (let i = 0; i < 4; i++) { const a = i / 4 * 2 * PI; o.caixa('#8a6238', M_.tabua, sin(a) * 3.6, 0, cos(a) * 3.6, 1.7, .55, .5, a); }
        } },
        natureza: { raio: 7, faz(o) { for (const [x, z, r] of [[0, -1, 2.4], [2.6, .6, 1.5], [-2.4, .8, 1.7], [.7, 2.4, .9]]) o.pedra(x, z, r, '#93907f'); for (const [x, z, r] of [[-4.6, -2.4, 2], [4.4, -2.8, 1.8], [-3.8, 4, 1.5], [5.2, 3, 1.7]]) o.arvore(x, z, r); } },
        circulo: { raio: 6, faz(o) { for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, h = 2.4 + acaso(i, 7) * 2; if (i !== 4) o.caixa('#837f78', M_.pedra, sin(a) * 4.6, -.6, cos(a) * 4.6, 1.2, h, .7, a + (acaso(i, 2) - .5) * .5); } o.pedra(0, 0, 1, '#6f6b66'); } },
        tendas: { raio: 7, faz(o, k) { for (const [x, z, r, i] of [[-3.4, -2, 2.6, 0], [3, -2.6, 2.3, 1], [3.4, 3.2, 2, 2], [-3.6, 3.6, 1.8, 3]]) o.torno(PANOS[(i + floor(k * 6)) % 6], M_.pano, x, z, [[r, -.2], [r * .86, 1.6], [0, r * 1.7]], 8).caixa('#3a2a20', 0, x, 0, z + r * .84, .9, 1.7, .3); o.torno('#ff9a3c', M_.brasa, 0, 0, [[.5, 0], [0, 1.2]], 5); for (let i = 0; i < 6; i++) o.pedra(sin(i) * .9, cos(i) * .9, .3); } },
        mina: { raio: 8, faz(o) {
            const T = M_.tabua, F = o.F;
            o.torno('#7d705f', 0, 0, -4, [[7.4, -1], [5.6, 3.4], [2.6, 6.4], [0, 7.2]], 8, .3).caixa('#120d0a', 0, 0, -.5, 1.9, 3, 3.5, 2.2);
            for (const x of [-1.7, 1.7]) o.caixa('#b5813f', T, x, -.5, 3.1, .45, 4, .45);
            o.caixa('#b5813f', T, 0, 3.4, 3.1, 4.4, .5, .6).luz(-1.7, 2.4, 3.4);
            for (const x of [-.6, .6]) o.caixa('#5a5148', 0, x, -.1, 5.6, .16, .22, 6);
            o.caixa('#6b4a2e', T, 0, .3, 6.2, 1.5, 1.1, 2.1).pedra(0, 6.2, .8, '#8b8378').pedra(4.6, 4.4, 1.2, '#8b8378').pedra(5.9, 3.2, .8, '#8b8378');
        } },
        estaleiro: { raio: 10, faz(o) {
            const T = M_.tabua;
            for (let i = 0; i < 7; i++) { const z = -6 + i * 2, l = 2.6 * sqrt(max(.1, 1 - (z / 7.4) ** 2)); for (const s of [-1, 1]) o.caixa('#a5763f', T, s * l, .8, z, .28, 3, .34).caixa('#a5763f', T, s * l * .55, .7, z, l, .3, .34); if (i % 2 === 0) for (const s of [-1, 1]) o.caixa(o.F.pau, T, s * 4.2, -.6, z, .3, 7, .3); }
            o.caixa('#7a5230', T, 0, .4, 0, .5, .5, 14.6);
            // As tábuas do casco, que já fechou embaixo e ainda está aberto em cima.
            for (const s of [-1, 1]) for (const [y, f] of [[1, .74], [1.6, .9], [2.2, 1]]) for (let i = 0; i < 7; i++) { const L = z => s * (2.75 * sqrt(max(0, 1 - (z / 7.2) ** 2)) * f + .12), z0 = -7 + i * 2, z1 = z0 + 2; o.viga('#b98a50', T, [L(z0), y, z0], [L(z1), y, z1], .14, .56); }
            o.caixa(o.F.pau, T, 0, 6.2, 0, 8.7, .3, .3).caixa(o.F.pau, T, 0, 6.2, 6, 8.7, .3, .3).corpo(8, -3, 5, 8, 4);
        } },
        banho: { raio: 9, faz(o) {
            const F = o.F, c = '#5b8f98';
            o.caixa(F.parede, F.base + 9, 0, -1, 0, 13, 6, 11, 0, 0).beiral(F.pedra, 0, 5, 0, 13, 11, .6);
            o.torno(F.parede, 0, 0, 0, [[3.9, 5], [3.9, 6.6]], 14).cupula(c, 0, 0, 6.6, 0, 4, .85, 14).torno('#e8b54a', 0, 0, 0, [[.25, 9.9], [0, 11]], 5);
            for (const x of [-1, 1]) for (const z of [-1, 1]) o.cupula(c, 0, x * 4.6, 5, z * 3.8, 1.5, .9, 9);
            o.porta(0, 5.6, 1.8, 3).torno(F.pedra, M_.pedra, 5.6, -5, [[.8, 5], [.6, 10]], 7).fumo(5.6, 10, -5, 2);
        } },
        ponte: { raio: 8, faz(o) {
            const c = o.F.pedra, P = M_.pedra, n = 8, y = i => 1.2 + sin(i / n * PI) * 2.2;
            for (let i = 0; i < n; i++) { const x = -7 + (i + .5) * 1.75, h = y(i + .5); o.caixa(c, P, x, h - 1, 0, 1.8, 1, 4).caixa(c, P, x, h, 1.8, 1.8, .9, .4).caixa(c, P, x, h, -1.8, 1.8, .9, .4); }
            for (const x of [-6.6, 0, 6.6]) o.caixa(c, P, x, -1.5, 0, 1.6, abs(x) < 1 ? 4 : 2.4, 4.6);
        } },
        armazem: { raio: 10, faz(o) {
            const T = M_.tabua, F = o.F;
            o.caixa('#8a6a48', T, 0, -1, -1, 14, 6.4, 9).telhado(F.nobre, F.teto === M_.terraco ? M_.palha : F.teto, 0, 5.4, -1, 14, 9, 3.6, { deitado: true, oitao: '#8a6a48', empena: T });
            for (const x of [-3.6, 3.6]) o.caixa('#5a3c24', T, x, 0, 3.55, 3, 3.6, .2);
            for (const [x, z, y] of [[-6, 5, 0], [-4.7, 5.2, 0], [-5.4, 5.1, 1.2], [5.6, 5, 0], [0, 4.8, 0]]) o.caixa('#a87d4c', T, x, y, z, 1.2, 1.2, 1.2, x);
            o.caixa(F.pau, T, 8.2, -.5, 4, .5, 7, .5).caixa(F.pau, T, 8.2, 6.2, 5.2, .4, .4, 4.4).caixa('#4a4038', 0, 8.2, 3, 7.1, .08, 3.2, .08).caixa('#a87d4c', T, 8.2, 2, 7.1, 1.1, 1.1, 1.1);
        } }
    };

    function barraca(o, x, z, giro, c) {
        const s = sin(giro), k = cos(giro), P = (u, y, w) => [x + u * k + w * s, y, z - u * s + w * k];
        for (const u of [-1.4, 1.4]) for (const w of [-.9, .9]) { const p = P(u, 0, w); o.caixa(o.F.pau, 0, p[0], -.2, p[2], .14, w > 0 ? 2.4 : 3.1, .14, giro); }
        const q = [P(-1.7, 2.1, 1.4), P(1.7, 2.1, 1.4), P(1.7, 3.1, -1.1), P(-1.7, 3.1, -1.1)], m = P(0, 0, .5);
        o.face(q, c, M_.pano, [[0, 0], [3.4, 0], [3.4, 2.7], [0, 2.7]]).caixa('#9a7146', M_.tabua, m[0], 0, m[2], 2.7, 1, 1, giro).caixa(PANOS[floor(acaso(x, z) * 6)], 0, m[0], 1, m[2], 2.2, .3, .7, giro);
        const v = P(0, 0, -.5), f = P(-.6, 0, 1.9), g = P(.8, 0, 2.1);
        o.gente(v[0], v[2], giro).tapume(x, z, 2.7);
        if (acaso(x, z, 4) < .75) o.gente(f[0], f[2], giro + PI);
        if (acaso(x, z, 6) < .5) o.gente(g[0], g[2], giro + PI - .4);
    }
    // Bandeirolas de um mastro a outro.
    function varal(o, [x0, z0], [x1, z1], h, k = 0) {
        o.caixa(o.F.pau, 0, x0, -.3, z0, .16, h + .4, .16).caixa(o.F.pau, 0, x1, -.3, z1, .16, h + .4, .16);
        const n = max(4, round(hypot(x1 - x0, z1 - z0) / 1.1));
        for (let i = 0; i < n; i++) { const f = (i + .5) / n, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f, y = h - sin(f * PI) * .8, d = .36, u = (x1 - x0) / n * d, w = (z1 - z0) / n * d, t = [[x - u, y, z - w], [x, y - .8, z], [x + u, y, z + w]]; o.face(t, PANOS[(i + floor(k * 6)) % 6], M_.pano).face([...t].reverse(), PANOS[(i + floor(k * 6)) % 6], M_.pano); }
    }

    // ---------- o que cada comércio põe na frente da casa. z = 0 é a parede, x corre ao longo dela, L é o comprimento.
    const placa = (o, x, c, y = 3.3) => o.caixa(o.F.pau, 0, x, y + 1.1, .75, .12, .12, 1.5).caixa(c, 0, x, y, .85, .1, 1, 1).luz(x, y + .3, .22, .3, .45, .3);
    const toldo = (o, L, c) => { const l = min(L * .8, 5.6); o.face([[-l / 2, 2.35, 1.5], [l / 2, 2.35, 1.5], [l / 2, 3.1, .04], [-l / 2, 3.1, .04]], c, M_.pano, [[0, 0], [l, 0], [l, 1.7], [0, 1.7]]); for (const x of [-1, 1]) o.caixa(o.F.pau, 0, x * (l / 2 - .1), -.2, 1.42, .12, 2.6, .12); return o; };
    const barril = (o, x, z, y = 0) => o.torno('#8a5c33', M_.tabua, x, z, [[.36, y], [.46, y + .5], [.36, y + 1], [0, y + 1.01]], 7);
    const loja = c => (o, L, k) => { toldo(o, L, c); placa(o, min(L / 2 - .3, 3.2), c); o.caixa('#9a7146', M_.tabua, 0, 0, .8, min(L * .5, 3), .9, .8).caixa(PANOS[floor(k * 6)], 0, 0, .9, .8, min(L * .42, 2.6), .28, .6).gente(.8, 2, PI); if (k > .5) o.gente(-.7, 2.2, 2.6); };
    const ENFEITES = {
        taverna(o, L) { placa(o, min(L / 2 - .4, 3), '#d9a441'); barril(o, -min(L / 2 - .5, 3.4), .7); barril(o, -min(L / 2 - .5, 3.4) + 1, .65); barril(o, -min(L / 2 - .5, 3.4) + .5, .66, 1); o.caixa('#8a6238', M_.tabua, .3, .75, 1.7, 2, .14, .9).caixa('#6a4a2c', 0, .3, 0, 1.7, .3, .8, .3).caixa('#8a6238', M_.tabua, .3, 0, 2.6, 1.9, .5, .4).gente(-1.1, 1.7, PI / 2).gente(1.8, 1.6, -PI / 2).gente(.5, 3.1, PI).gente(2.6, 2.8, -2); },
        cama(o, L) { placa(o, min(L / 2 - .4, 3), '#4b7f8c'); o.luz(0, 2.8, .3, .4, .6, .4).caixa(o.F.pau, 0, 0, 2.7, 1, 2.8, .2, 2); for (const x of [-1.2, 1.2]) o.caixa(o.F.pau, 0, x, -.2, 1.8, .2, 3, .2); },
        padaria(o, L) { toldo(o, L, '#d9a441'); placa(o, min(L / 2 - .3, 3), '#c98a3c'); const x = -min(L / 2 - .9, 3); o.cupula('#b5876a', 0, x, 0, 1.1, 1.1, .95, 9).torno('#8f6a54', 0, x, .8, [[.3, .8], [.24, 3]], 6).caixa('#ff9a3c', M_.brasa, x, .15, 2.08, .6, .45, .24).fumo(x, 3, .8, 1.3).gente(x + .3, 2.9, PI); },
        ferraria(o, L) { const x = -min(L / 2 - 1.6, 1.6); for (const k of [-1.7, 1.7]) o.caixa(o.F.pau, M_.tabua, x + k, -.3, 2.6, .26, 3, .26); o.face([[x - 2.1, 2.6, 3], [x + 2.1, 2.6, 3], [x + 2.1, 3.7, .02], [x - 2.1, 3.7, .02]], '#6a5a4a', M_.tabua, [[0, 0], [4.2, 0], [4.2, 3.2], [0, 3.2]]).caixa('#6f665c', M_.pedra, x - .7, 0, .8, 1.6, 1.4, 1.3).caixa('#ff7a2a', M_.brasa, x - .7, 1.4, .8, 1.1, .22, .8).torno('#5c544c', M_.pedra, x - .7, .5, [[.6, 1.4], [.42, 9.5]], 6).caixa('#3c3a3c', 0, x + .8, 0, 1.7, .5, .7, .4).caixa('#4c4a4e', 0, x + .8, .7, 1.7, 1.1, .32, .4).fumo(x - .7, 9.5, .5, 2.2).gente(x + .8, 2.5, PI); placa(o, min(L / 2 - .3, 3.2), '#5a5a62'); },
        feno(o, L) { const x = min(L / 2, 4); for (const k of [-1, 0, 1]) o.caixa('#7a5632', 0, x * k, -.2, 2.4, .18, 1.5, .18); o.caixa('#7a5632', 0, 0, .9, 2.4, x * 2, .14, .12).caixa('#7a5632', 0, 0, .4, 2.4, x * 2, .14, .12).torno('#cfa94a', M_.palha, -x * .5, 1.2, [[.9, -.1], [.85, .6], [0, 1.4]], 7); },
        madeira(o, L) { const x = -min(L / 2 - 1.4, 2); for (const [i, y] of [[0, 0], [1, 0], [2, 0], [.5, .5], [1.5, .5], [1, 1]]) o.caixa('#a5763f', M_.tabua, x, y, .5 + i * .55, 2.8, .48, .48); placa(o, min(L / 2 - .3, 3), '#a5763f'); },
        varal(o, L) { const x = min(L / 2, 3.6); for (const k of [-1, 1]) o.caixa(o.F.pau, 0, k * x, -.2, 1.6, .16, 2.9, .16); o.caixa(o.F.pau, 0, 0, 2.55, 1.6, x * 2, .1, .1); for (let i = 0; i < 4; i++) { const u = -x * .72 + i * x * .48; for (const s of [1, -1]) o.face([[u - s * x * .19, .7, 1.6], [u + s * x * .19, .7, 1.6], [u + s * x * .19, 2.55, 1.6], [u - s * x * .19, 2.55, 1.6]], PANOS[(i + 1) % 6], M_.pano); } },
        potes(o, L) { const x = min(L / 2 - .6, 3); for (let i = 0; i < 5; i++) o.torno(['#b5633f', '#c98a5a', '#4b7f8c'][i % 3], 0, -x + i * x * .5, .7 + (i % 2) * .5, [[.2, 0], [.42, .45], [.2, .85], [.28, 1], [0, 1.01]], 7); placa(o, x, '#b5633f'); },
        guarda(o, L) { const x = min(L / 2 - .2, 3.4); for (const k of [-1, 1]) o.caixa('#a3392f', M_.pano, k * x * .7, 2, .12, 1, 3, .08).luz(k * x * .35, 2.5, .3); o.mastro(x, 0, .8, 9).gente(-1.1, .9, 0, 5).gente(1.1, .9, 0, 5); },
        festa(o, L, k) { varal(o, [-min(L / 2, 5), 1.4], [min(L / 2, 5), 1.4], 3.6, k); placa(o, 0, PANOS[floor(k * 6)], 3.8); },
        solene(o, L) { const x = min(L / 2 - .3, 2.2); for (const k of [-1, 1]) o.coluna(k * x, -.2, 1.2, 3.9, .3, o.F.pedra); o.caixa(o.F.pedra, 0, 0, 3.6, .75, x * 2 + 1.2, .4, 1.5).telhado(o.F.nobre, o.F.teto === M_.terraco ? 0 : o.F.teto, 0, 4, .75, x * 2 + 1, 1.4, 1.2, { beira: .2, empena: 0, oitao: o.F.pedra }).degraus(0, .9, x * 2, 1.2, 1); },
        marco(o) { o.caixa(o.F.pedra, M_.pedra, 0, -.4, 1, 1.5, 1, 1.2).caixa('#d2c9b4', 0, 0, .6, 1, 1.1, 1.9, .4).luz(.95, .5, 1, .3, .4, .3).luz(-.95, .5, 1, .3, .4, .3); },
        sinistro(o, L) { for (const k of [-1, 0, 1]) o.caixa('#4a3826', M_.tabua, k * min(L * .2, 1.5), 1.1, .12, 1.7, .24, .1, 0); o.pedra(min(L / 2, 3), 1, .6, '#6f6b66').pedra(-min(L / 2, 2.6), .9, .45, '#6f6b66'); }
    };
    // [tipo, construção inteira, enfeite, toma]. toma: ergue a construção mesmo quando a planta deu uma casa comum ao lugar.
    const TIPOS = [
        [/templo/i, 'templo', 'solene', true], [/santu|sagrado/i, 'sagrado', 'marco', true],
        [/farol/i, 'farol', 0, true], [/observat/i, 'observatorio', 0, true], [/arena/i, 'arena', 'festa', true],
        [/corte|fortific|fortaleza/i, 'forte', 'guarda', true], [/cemit|necr/i, 'cemiterio', 'marco', true], [/estaleiro/i, 'estaleiro', 'madeira', true],
        [/^mercado|^com[eé]rcio/i, 'mercado', 0, true], [/^banho/i, 'banho', 0, true], [/biblioteca|p[uú]blico|institui|guilda/i, 'nobre', 'solene', true],
        [/arquivo|registro|cart[oó]rio|corpora|financ|livraria/i, 'nobre', 'solene'], [/armaz|dep[oó]sito|porto|transporte/i, 'armazem', 'madeira', true],
        [/mirante/i, 'mirante', 0, true], [/ru[ií]na|abandonado/i, 'ruina', 'sinistro', true], [/^(mina|minas|pedreira|extra|t[uú]neis|passagem)/i, 'mina', 'madeira'],
        [/est[aá]tua/i, 'estatua', 'marco', true], [/ponte/i, 'ponte', 0], [/monumento|marco|memorial|hist[oó]rico|obra|batalha/i, 'monumento', 'marco'],
        [/acampamento/i, 'tendas', 'feno', true], [/perigoso|misterioso|amaldi|clandestino|rede/i, 'circulo', 'sinistro'],
        [/natural|floresta|recurso/i, 'natureza', 'madeira'], [/passeio/i, 'jardim', 'festa'], [/jogo|desafio|espet|festa|costume|entreten|treino/i, 'palco', 'festa'],
        [/taverna|cervejaria|restaurante/i, 'mercado', 'taverna'], [/estalagem|abrigo|parada/i, 'tendas', 'cama'], [/padaria/i, 'mercado', 'padaria'],
        [/ferr(aria|eiro)|forja|armeiro|mercen/i, 'armazem', 'ferraria'], [/est[aá]bulo|sela/i, 'armazem', 'feno'], [/carpint|luthier|oficina|of[ií]cio/i, 'armazem', 'madeira'],
        [/tecel|curtume|alfaiat|chapel/i, 'armazem', 'varal'], [/olaria|vidra|po[cç][oõ]es|alquim/i, 'armazem', 'potes'], [/guarda/i, 'mirante', 'guarda'],
        [/botic|ervan/i, 'mercado', loja('#6f8a4a')], [/a[cç]ougue|peix/i, 'mercado', loja('#b5483c')], [/bairro|distrito/i, 0, 0], [/./, 'mercado', loja('#4b7f8c')]
    ];
    const feitioDe = p => p.baixo ? 'fundo' : { neve: 'pedra', areia: 'taipa', serra: p.forma ? 'palha' : 'pedra' }[p.solo] || (p.forma ? 'palha' : 'barro');

    const NOBRES = /templo|forte|nobre|arena/;
    // Escolhe onde vai cada construção, e quais casas saem para dar lugar.
    function reservar(planta) {
        const saem = new Set(), feitas = [], perto = (p, r) => planta.casas.filter(c => G.dist(c.c, p) < r + 7);
        const vias = planta.vias, molhado = p => planta.aguas.some(a => G.dentro(a, p));
        for (const pino of planta.pinos) {
            const [, obra, enfeite, toma] = TIPOS.find(t => t[0].test(pino.tipo)), casa = pino.casa, k = acaso(...pino.p, 5);
            const deForte = planta.fortes.some(f => G.dentro(f.patio, pino.p));
            if (deForte) { pino.alto = 34; continue; }
            const rumo = pino.frente && G.dist(pino.frente, pino.p) > .5 ? G.rumo(pino.p, pino.frente) : 0;
            if (obra && (!casa || toma && !pino.comum) && (!molhado(pino.p) || /farol|porto|estaleiro/i.test(pino.tipo))) {
                const { raio } = OBRAS[obra];
                // Na praça e na rua só cabe o que o vão deixa; no lote, a vizinhança cede até um tanto.
                const vizinhas = perto(pino.p, raio), folga = min(1e9, ...vizinhas.filter(c => c !== casa).map(c => max(0, G.dist(c.c, pino.p) - 5)));
                const via = vias[pino.via], naRua = !casa && !pino.fora && via && via.classe !== 'praca';
                let e = casa ? min(/^grande/i.test(pino.nome) ? 1.5 : 1.15, max(NOBRES.test(obra) ? .95 : .66, sqrt(abs(G.area(casa.p))) * 1.75 / raio) * (/^grande/i.test(pino.nome) ? 1.4 : 1)) : max(.42, min(1, folga / raio));
                if (naRua) e = min(e, max(.42, 8 / raio));
                let p = [pino.p[0], pino.p[1]];
                if (casa && pino.frente) { const d = G.dist(pino.p, pino.frente), quer = raio * e * .86 + (via?.larg || 5) / 2; if (d < quer) p = G.polar(-(quer - d), rumo, p); }
                if (casa) for (const c of planta.casas) if (c === casa || G.dist(c.c, p) < raio * e * .9 && (!c.pino || c.pino.comum)) { saem.add(c); if (c.pino && c.pino !== pino) c.pino.casa = null; }
                feitas.push({ obra, p, rumo, e, k, pino, raio: raio * e });
                pino.novo = p;
            } else if (casa && enfeite) feitas.push({ enfeite, casa, k, pino });
        }
        return { saem, feitas: feitas.filter(f => !f.casa || !saem.has(f.casa)) };
    }

    // A casa comum: parede, telhado de duas águas com beiral no sentido mais comprido, chaminé e água-furtada.
    function casaComum(M, c, F, feitio, fartura) {
        let p = c.p;
        if (G.area(p) < 0) p = [...p].reverse();
        const n = p.length, sorte = acaso(c.c[0], c.c[1]), outra = acaso(c.c[0], c.c[1], 1), parede = tinta(F.paredes[floor(sorte * 97) % F.paredes.length]), teto = tinta(F.tetos[(c.tom ?? 0) * 7 % F.tetos.length + (outra > .8 ? 1 : 0)] || F.tetos[floor(outra * F.tetos.length)]);
        const marca = F.base + 1 + floor(sorte * 49.9), lados = p.map((q, i) => G.dist(q, p[(i + 1) % n])), curto = min(...lados), pinado = c.pino && !c.pino.comum, z = M.altura ? M.altura(c.c) : 0, por = (x, y, ...mais) => M.por(x, y + z, ...mais);
        const andares = 1 + floor(sorte * 1.9 + (lados[0] > 13 ? .5 : 0) + (pinado ? .8 : 0)), h = 2.6 + andares * 3 + outra * .7;
        const N3 = (a, b, l) => [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l];
        for (let i = 0; i < n; i++) {
            const a = p[i], b = p[(i + 1) % n], l = lados[i];
            if (l < .05) continue;
            const N = N3(a, b, l), u = max(1, round(l / 2.9)) * 2.9, m = l < 2 ? MATERIA.liso : marca;
            const k = por(a[0], -1.5, a[1], N, parede, m, 0, -1.5);
            por(b[0], -1.5, b[1], N, parede, m, u, -1.5); por(b[0], h, b[1], N, parede, m, u, h); por(a[0], h, a[1], N, parede, m, 0, h);
            M.tri(k, k + 2, k + 1); M.tri(k, k + 3, k + 2);
        }
        c.topo = h;
        // Beiral: o canto do telhado passa da parede, e desce junto.
        const g = c.c, fora = (q, d) => { const l = G.dist(q, g) || 1; return [q[0] + (q[0] - g[0]) / l * d, q[1] + (q[1] - g[1]) / l * d]; };
        const chamine = (x, z, y, cor = '#8d7f74') => { const o = canteiro(M, [x, z], atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]), F); o.caixa(cor, MATERIA.pedra, 0, y - 2.4, 0, .95, 4, .8).caixa('#4c423c', 0, 0, y + 1.6, 0, 1.15, .22, 1); if (acaso(x, z, 8) < .4) o.fumo(0, y + 1.8, 0, .8 + acaso(z, x) * .5); };
        if (feitio === 'taipa' || n > 6) {
            const teia = p.map(q => por(q[0], h - .5, q[1], [0, 1, 0], teto, MATERIA.terraco, q[0], q[1]));
            for (let i = 1; i < n - 1; i++) M.tri(teia[0], teia[i + 1], teia[i]);
            // Parapeito: a face de dentro do muro que passa do terraço.
            for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; if (lados[i] < .05) continue; const N = N3(b, a, lados[i]), d = G.entre(a, g, .06), e = G.entre(b, g, .06); const k = por(d[0], h - .5, d[1], N, parede, 0, 0, 0); por(e[0], h - .5, e[1], N, parede, 0, 0, 0); por(e[0], h, e[1], N, parede, 0, 0, 0); por(d[0], h, d[1], N, parede, 0, 0, 0); M.tri(k, k + 1, k + 2); M.tri(k, k + 2, k + 3); const t = por(a[0], h, a[1], [0, 1, 0], parede, 0, 0, 0); por(b[0], h, b[1], [0, 1, 0], parede, 0, 0, 0); por(e[0], h, e[1], [0, 1, 0], parede, 0, 0, 0); por(d[0], h, d[1], [0, 1, 0], parede, 0, 0, 0); M.tri(t, t + 2, t + 1); M.tri(t, t + 3, t + 2); }
            if (curto > 5 && sorte * 5 % 1 < fartura) { const o = canteiro(M, g, atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]), F, 1, h - .5); if (outra < .24) o.cupula(outra < .06 ? '#4f9a94' : F.parede, 0, 0, 0, 0, min(2.4, curto * .32), .9, 9); else if (outra < .5) o.caixa(parede, 0, curto * .18, 0, 0, 2.2, 2.1, 2).caixa('#5a3c24', 0, curto * .18, 0, 1, .9, 1.6, .1); else if (outra > .82) { o.face([[-1.8, 1.7, 1.3], [1.8, 1.7, 1.3], [1.8, 2.2, -1.3], [-1.8, 2.2, -1.3]], PANOS[floor(sorte * 6)], MATERIA.pano, [[0, 0], [3.6, 0], [3.6, 2.6], [0, 2.6]]); for (const x of [-1.6, 1.6]) for (const z of [-1.1, 1.1]) o.caixa(F.pau, 0, x, 0, z, .12, z > 0 ? 1.7 : 2.1, .12); } }
            return;
        }
        const pente = { palha: .62, pedra: .56, fundo: .6 }[feitio] || .5, beira = feitio === 'palha' ? .8 : .55;
        if (n === 4) {
            const k = lados[0] + lados[2] > lados[1] + lados[3] ? 1 : 0, sobe = min(5.6, curto * pente), topo = h + sobe, m = i => G.entre(p[i % 4], p[(i + 1) % 4], .5), c1 = m(k), c2 = m(k + 2);
            const comp = G.dist(c1, c2) || 1, ex = [(c1[0] - c2[0]) / comp, (c1[1] - c2[1]) / comp], x1 = [c1[0] + ex[0] * .4, c1[1] + ex[1] * .4], x2 = [c2[0] - ex[0] * .4, c2[1] - ex[1] * .4];
            const cai = beira * .9;
            for (const [i, x, y] of [[k + 1, x1, x2], [k + 3, x2, x1]]) {
                const a = fora(p[i % 4], beira), b = fora(p[(i + 1) % 4], beira), q = G.dist(a, b) || 1, meia = G.projetar(x, a, b).d || 1, l = hypot(sobe + cai, meia), N = [(b[1] - a[1]) / q * (sobe + cai) / l, meia / l, -(b[0] - a[0]) / q * (sobe + cai) / l], y0 = h - cai;
                const e = por(a[0], y0, a[1], N, teto, F.teto, 0, 0);
                por(b[0], y0, b[1], N, teto, F.teto, q, 0); por(y[0], topo, y[1], N, teto, F.teto, q, l); por(x[0], topo, x[1], N, teto, F.teto, 0, l);
                M.tri(e, e + 2, e + 1); M.tri(e, e + 3, e + 2);
                // Água-furtada: uma janela no meio do telhado grande.
                if (i === k + 1 && outra > 1 - .38 * fartura && meia > 3.4 && q > 9 && feitio !== 'palha') { const f = G.entre(G.entre(a, b, .5), G.entre(x, y, .5), .34), o = canteiro(M, f, atan2(N[2], N[0]), F, 1, y0 + (sobe + cai) * .34); o.caixa(parede, 0, 0, -.6, -.8, 1.5, 1.9, 1.8).telhado(teto, F.teto, 0, 1.3, -.8, 1.5, 1.9, .8, { beira: .2, oitao: parede, empena: 0 }).caixa('#e7b978', MATERIA.noturna, 0, .1, .12, .8, .9, .06); }
            }
            for (const [i, x] of [[k, c1], [k + 2, c2]]) {
                const a = p[i % 4], b = p[(i + 1) % 4], q = G.dist(a, b) || 1, N = N3(a, b, q), mat = F.base ? 0 : MATERIA.oitao;
                const e = por(a[0], h, a[1], N, parede, mat, 0, 0);
                por(b[0], h, b[1], N, parede, mat, q, 0); por(x[0], topo, x[1], N, parede, mat, q / 2, sobe);
                M.tri(e, e + 2, e + 1);
            }
            if (sorte * 7 % 1 < .55 * fartura && curto > 3) { const f = G.entre(c1, c2, .22 + outra * .2); chamine(f[0], f[1], topo); }
            c.topo = topo;
        } else {
            const topo = h + min(4.6, curto * .5);
            for (let i = 0; i < n; i++) {
                const a = fora(p[i], beira), b = fora(p[(i + 1) % n], beira), q = G.dist(a, b) || 1, meia = G.projetar(g, a, b).d || 1, alto = topo - h + beira * .8, l = hypot(alto, meia), N = [(b[1] - a[1]) / q * alto / l, meia / l, -(b[0] - a[0]) / q * alto / l];
                const e = por(a[0], h - beira * .8, a[1], N, teto, F.teto, 0, 0);
                por(b[0], h - beira * .8, b[1], N, teto, F.teto, q, 0); por(g[0], topo, g[1], N, teto, F.teto, q / 2, l);
                M.tri(e, e + 2, e + 1);
            }
            if (sorte < .4 * fartura) chamine(g[0], g[1], topo - .6);
            c.topo = topo;
        }
    }

    A.obras3D = (planta, s, viva) => {
        const feitio = feitioDe(planta), F = FEITIOS[feitio], vida = viva ? { gente: [], fumo: [], fontes: [], tapumes: [] } : null, M = malha(s, vida), { saem, feitas } = reservar(planta), P = MATERIA;
        M.altura = planta.altura;
        // A casa inteira fica na altura do meio dela, mesmo em ladeira.
        const naAlturaDe = (p, faz) => { const de = M.altura, z = de && de(p); if (de) M.altura = () => z; faz(); M.altura = de; };
        // Cidade grande demais põe chaminé e janela de telhado em menos casas: a conta de triângulos tem de caber no celular.
        const fartura = min(1, 3200 / planta.casas.length);
        for (const c of planta.casas) {
            // Casa de beira de estrada, longe da cidade, fica fora: o chão alisado não chega lá.
            if (hypot(c.c[0], c.c[1]) > planta.R * 1.28 || saem.has(c)) continue;
            naAlturaDe(c.c, () => casaComum(M, c, F, feitio, fartura));
        }
        const longe = p => !planta.altura && hypot(p[0], p[1]) > planta.R * 1.2, distantes = [];
        for (const f of feitas) {
            if (f.obra) {
                if (longe(f.p)) { distantes.push({ ...f, pino: f.pino.id, nome: f.obra }); continue; }
                OBRAS[f.obra].faz(canteiro(M, f.p, f.rumo, F, f.e), f.k);
                vida?.tapumes.push([f.p[0], f.p[1], f.raio * .8]);
                f.pino.alto = { templo: 36, farol: 26, observatorio: 23, forte: 26, arena: 14, nobre: 21, monumento: 15 }[f.obra] * f.e || 11 * f.e;
            } else {
                // A parede que dá para a rua é a mais perto da frente do lugar.
                const p = f.casa.p, n = p.length, alvo = f.pino.frente || [0, 0];
                let melhor = null;
                for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], l = G.dist(a, b), m = G.entre(a, b, .5); if (l < 3.6) continue; const d = G.dist(m, alvo); if (!melhor || d < melhor.d) melhor = { d, m, l, a: G.rumo(a, b) - PI / 2 }; }
                if (!melhor || longe(melhor.m)) continue;
                if (G.dist(G.polar(1, melhor.a, melhor.m), f.casa.c) < G.dist(melhor.m, f.casa.c)) melhor.a += PI;
                const faz = typeof f.enfeite === 'string' ? ENFEITES[f.enfeite] : f.enfeite;
                naAlturaDe(f.casa.c, () => faz(canteiro(M, melhor.m, melhor.a, F), melhor.l, f.k));
            }
        }

        // ---------- muralha, portões e castelo
        const pedra = F.pedra;
        const muro = (a, b, esp, h, dentro) => {
            const l = G.dist(a, b);
            if (l < .3) return;
            const meio = G.entre(a, b, .5), t = G.rumo(a, b) - PI / 2, vira = G.dist(G.polar(1, t, meio), dentro) > G.dist(meio, dentro) ? t : t + PI, o = canteiro(M, meio, vira, F);
            if (planta.palicada) { o.caixa(F.pau, P.tabua, 0, -2, 0, l + .4, 6.4, .8); for (let i = 0, n = round(l / 1.6); i < n; i++) o.torno(F.pau, P.tabua, (i + .5) / n * l - l / 2, 0, [[.55, 4.2], [0, 5.8]], 4, PI / 4); return; }
            o.caixa(pedra, P.pedra, 0, -2, 0, l + esp * .5, h + 2, esp).caixa(pedra, P.pedra, 0, h - .6, esp / 2 + .12, l + esp * .4, .5, .5);
            for (let i = 0, n = max(1, round(l / 3)); i < n; i++) o.caixa(pedra, P.pedra, (i + .5) / n * l - l / 2, h, esp / 2 - .1, l / n * .56, 1.5, .8);
        };
        for (const linha of planta.muros) for (let i = 1; i < linha.length; i++) muro(linha[i - 1], linha[i], 3.2, 8, [0, 0]);
        for (const t of planta.torres) canteiro(M, t, G.rumo([0, 0], t), F).torre(0, 0, 4.2, 12.5);
        if (planta.muros.length) for (const p of planta.portoes) {
            const o = canteiro(M, p.p, p.a, F);
            for (const k of [-1, 1]) planta.palicada ? o.caixa(F.pau, P.tabua, k * 5.4, -2, 0, 2, 10, 2).telhado(F.nobre, F.teto === P.terraco ? P.palha : F.teto, k * 5.4, 8, 0, 2.4, 2.4, 1.4) : o.torre(k * 6.6, 0, 3.4, 13.5);
            if (planta.palicada) o.caixa(F.pau, P.tabua, 0, 6.2, 0, 10, .8, .8);
            else o.caixa(pedra, P.pedra, 0, 6.4, 0, 9.6, 4, 3.6).ameias(pedra, 0, 10.4, 0, 9.6, 3.6, 2).caixa('#a3392f', P.pano, 0, 6.6, 1.9, 2.2, 3.4, .08);
            for (const k of [-1, 1]) o.luz(k * 3.6, 4.4, 2.2, .5, .7, .5).gente(k * 3.9, 4.4, 0, 5);
        }
        for (const f of planta.fortes) {
            const c = f.patio.reduce((m, q) => [m[0] + q[0] / f.patio.length, m[1] + q[1] / f.patio.length], [0, 0]), lado = max(9, min(26, sqrt(abs(G.area(f.torre))) * .8)), porta = f.lugar && planta.pinos.find(x => x.reg === f.lugar)?.frente, rumo = porta ? G.rumo(c, porta) : G.rumo(f.torre[0], f.torre[1]);
            f.patio.forEach((q, i) => { muro(q, f.patio[(i + 1) % f.patio.length], 3.2, 10, c); canteiro(M, q, G.rumo(c, q), F).torre(0, 0, 4.2, 16); });
            const o = canteiro(M, c, rumo, F), L = lado, janela = (F.base === 100 ? 100 : 50) + 12;
            o.degraus(0, 0, L + 2, L + 2, 2).caixa(pedra, janela, 0, -1, 0, L, 23, L, 0, P.pedra).caixa(pedra, P.pedra, 0, 21.6, 0, L + 1.4, .9, L + 1.4).ameias(pedra, 0, 22.5, 0, L + 1.4, L + 1.4, 2.4);
            o.corpo(0, 0, L * .62, L * .62, 27, { y: 22, sobe: L * .3 }).torre(L * .16, -L * .16, L * .12, 38, { y: 22 });
            for (const x of [-1, 1]) for (const z of [-1, 1]) o.torre(x * L / 2, z * L / 2, L * .13, z > 0 ? 27 : 31);
            o.caixa(pedra, janela + 3, 0, -1, L * .62, L * .56, 10, L * .4, 0, P.pedra).ameias(pedra, 0, 9, L * .62, L * .56, L * .4, 1.9).porta(0, L * .82 + .1, 2.6, 4.4).mastro(L * .16, 38 + L * .26, -L * .16, 4.5);
            for (const x of [-1, 1]) o.caixa('#a3392f', P.pano, x * L * .2, 4, L * .82 + .06, 1.4, 4.4, .08).luz(x * L * .1, 3.4, L * .84);
        }

        // ---------- praça: poço ou fonte no meio, barracas e árvores em volta, onde houver vão
        const ocupado = (p, r) => feitas.some(f => G.dist(f.p || f.casa.c, p) < r + (f.raio || 5)) || planta.casas.some(c => !saem.has(c) && G.dist(c.c, p) < r + 5) || planta.aguas.some(a => G.dentro(a, p));
        for (const v of planta.vias) if (v.classe === 'praca') {
            const p = v.linha, c = G.centro(p), area = abs(G.area(p));
            if (area < 90) continue;
            const o = canteiro(M, c, 0, F), k = acaso(...c, 3);
            if (!ocupado(c, 3)) {
                if (area > 1500) o.torno(pedra, P.pedra, 0, 0, [[5.4, -.6], [5.4, 1], [4.8, 1], [4.8, .5]], 14).torno('#5fb0c0', 0, 0, 0, [[4.8, .62], [0, .64]], 14).coluna(0, .5, 0, 3, .6).torno(pedra, 0, 0, 0, [[.4, 3.3], [2.1, 4], [2.1, 4.3], [0, 4.1]], 12).coluna(0, 4, 0, 1.6, .26).fonte(0, 5.7, 0).tapume(0, 0, 7);
                else { o.tapume(0, 0, 3).torno(pedra, P.pedra, 0, 0, [[1.5, -.6], [1.5, 1], [1.1, 1], [1.1, .3], [0, .3]], 10); for (const x of [-1.3, 1.3]) o.caixa(F.pau, P.tabua, x, 0, 0, .22, 3, .22); o.telhado(F.nobre, F.teto === P.terraco ? P.palha : F.teto, 0, 2.9, 0, 3, 2.2, 1.1, { deitado: true, beira: .3 }); }
            }
            const n = min(16, floor(sqrt(area) / 3.4)), raio = sqrt(area / PI) * .62;
            for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + k, borda = G.polar(raio * (.86 + acaso(i, k) * .24), a, c); if (!G.dentro(p, borda) || ocupado(borda, 2.4) || G.dist(borda, c) < 7) continue; const q = canteiro(M, borda, a + PI, F); if (i % 4 === 3) q.arvore(0, 0, 1.7); else barraca(q, 0, 0, 0, PANOS[(i + floor(k * 6)) % 6]); }
        }

        // ---------- lampiões nas ruas largas
        let postes = 0;
        for (const v of planta.vias) if (['via', 'cais', 'praca'].includes(v.classe)) for (let i = 1, resto = 9; i < v.linha.length && postes < 420; i++) {
            const a = v.linha[i - 1], b = v.linha[i], l = G.dist(a, b), t = G.rumo(a, b);
            for (; resto < l; resto += 27) { const p = G.polar((v.larg || 5) / 2 + .3, t + (postes % 2 ? 1 : -1) * PI / 2, G.entre(a, b, resto / l)); postes++; if (longe(p) || planta.aguas.some(q => G.dentro(q, p)) || planta.rio && G.naLinha(p, planta.rio.linha).d < planta.rio.larg / 2 + 1) continue; canteiro(M, p, t, F).caixa('#3b332e', 0, 0, -.4, 0, .16, 3.5, .16).caixa('#ffc97a', P.noturna, 0, 3.1, 0, .42, .55, .42).caixa('#3b332e', 0, 0, 3.65, 0, .56, .14, .56); }
            resto -= l;
        }

        // ---------- cais e pontes
        for (const q of planta.piers) {
            const o = canteiro(M, G.polar(q.c / 2, q.a, q.p), q.a, F);
            o.caixa('#94704a', P.tabua, 0, .2, 0, q.larg, .4, q.c);
            for (let i = 0, n = max(2, round(q.c / 5)); i <= n; i++) for (const k of [-1, 1]) o.torno(F.pau, 0, k * q.larg / 2, (i / n - .5) * q.c, [[.26, -3], [.26, 1.4], [0, 1.5]], 5);
            for (let i = 0; i < 2; i++) if (acaso(q.p[0], i) > .4) o.caixa('#a87d4c', P.tabua, (i - .5) * q.larg * .4, .6, q.c * (.1 + i * .16), .9, .9, .9, i);
        }
        for (const q of planta.pontes) {
            const o = canteiro(M, q.p, q.a, F), n = 7, y = f => .3 + sin(f * PI) * min(2.4, q.c * .09), L = q.larg, m = planta.palicada || feitio === 'palha' ? [F.pau, P.tabua] : [pedra, P.pedra];
            for (let i = 0; i < n; i++) { const z = ((i + .5) / n - .5) * q.c, h = y((i + .5) / n); o.caixa(m[0], m[1], 0, h - 1, z, L, 1, q.c / n + .1).caixa(m[0], m[1], L / 2, h - .3, z, .5, 1.3, q.c / n + .1).caixa(m[0], m[1], -L / 2, h - .3, z, .5, 1.3, q.c / n + .1); }
            for (const f of q.c > 16 ? [.25, .5, .75] : [.5]) o.caixa(m[0], m[1], 0, -3, (f - .5) * q.c, L + .8, 2.6 + y(f), 1.5);
        }

        // O que fica longe da cidade vai à parte, porque pisa no chão do mapa e não no da planta.
        const soltas = distantes.map(f => { const m = malha(s); OBRAS[f.nome].faz(canteiro(m, [0, 0], f.rumo, F, f.e), f.k); return { p: f.p, id: f.pino, malha: m.pronta() }; });
        return { casas: M.pronta(), vida, soltas, postes, erguidas: feitas.filter(f => f.obra).map(f => f.obra), enfeitadas: feitas.filter(f => f.casa).length };
    };
    A.obras3D.OBRAS = Object.keys(OBRAS);
    A.obras3D.pecas = { malha, canteiro, FEITIOS, MATERIA, tinta, acaso };
    A.obras3D.deQue = tipo => TIPOS.find(t => t[0].test(tipo)).slice(1);
    A.obras3D.provar = (nome, feitio = 'barro') => { const M = malha(1), faz = OBRAS[nome]?.faz || ((o, k) => ENFEITES[nome](o, 9, k)); faz(canteiro(M, [0, 0], PI / 2, FEITIOS[feitio]), .4); return M.pronta(); };
})();
