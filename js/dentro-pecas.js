// As peças dos interiores em 3D: a malha, as paredes com vão, os móveis e a gente. Só contas, sem a Three.js: roda também nos testes.
// Medidas em metros, y para cima. Cada face leva cor, matéria (MATERIAS, desenhadas em js/dentro-cena.js) e a posição nela, em metros.
// A forma e a arrumação das salas são desenho da página: não são cânone.
(function (raiz) {
    const A = raiz.Aedros;
    const { PI, sin, cos, min, max, hypot, floor, sqrt, abs } = Math;
    const X = A.MATERIAS = { liso: 0, madeira: 1, bloco: 2, reboco: 3, marmore: 4, laje: 5, pano: 6, rocha: 7, metal: 8, brasa: 9, vidro: 10, livro: 11, terra: 12, azulejo: 13, tabua: 14, palha: 15, ouro: 16, luz: 17, ceu: 18, folha: 19, casca: 20, moedas: 21, relva: 22 };
    const cores = new Map(), rgb = c => { if (typeof c !== 'string') return c; if (!cores.has(c)) cores.set(c, [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))); return cores.get(c); };
    const tom = A.tomDe = (c, k) => rgb(c).map(v => max(0, min(255, v * k)));

    A.obraDeDentro = texto => {
        let h = 2166136261;
        for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
        const acaso = () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
        const nova = () => ({ pos: [], nor: [], cor: [], jan: [], viva: [], idx: [] });
        // copa: o que some de cima, como o teto, mas faz sombra no chão.
        const malhas = { fixo: nova(), teto: nova(), copa: nova() };
        let G = malhas.fixo, viva = 0, m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
        const b = { malhas, acaso, semear: n => { h = n; }, entre: (a, c) => a + (c - a) * acaso(), um: l => l[floor(acaso() * l.length)], luzes: [], fogos: [], feixes: [], marcas: [], aguas: [], barras: [], pisos: [], pontos: [], chuva: null, segredos: [], moedas: [], relva: [], gente: 0, modelos: [], pessoas: [] };

        // ---------- posição
        const ponto = b.onde = (x, y, z) => [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]];
        const vezes = (p, q) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) r.push(p[i * 4] * q[j] + p[i * 4 + 1] * q[4 + j] + p[i * 4 + 2] * q[8 + j] + (j === 3 ? p[i * 4 + 3] : 0)); return r; };
        // g gira em pé, i inclina para a frente, r tomba de lado, s aumenta.
        b.em = ({ x = 0, y = 0, z = 0, g = 0, i = 0, r = 0, s = 1 }, f) => {
            const antes = m;
            m = vezes(m, [cos(g) * s, 0, sin(g) * s, x, 0, s, 0, y, -sin(g) * s, 0, cos(g) * s, z]);
            if (i) m = vezes(m, [1, 0, 0, 0, 0, cos(i), -sin(i), 0, 0, sin(i), cos(i), 0]);
            if (r) m = vezes(m, [cos(r), -sin(r), 0, 0, sin(r), cos(r), 0, 0, 0, 0, 1, 0]);
            f();
            m = antes;
            return b;
        };
        b.noTeto = f => { G = malhas.teto; f(); G = malhas.fixo; };
        b.naCopa = f => { G = malhas.copa; f(); G = malhas.fixo; };
        b.balanca = f => { viva = .1 + acaso() * 6; f(); viva = 0; };

        // ---------- faces
        const vert = (p, n, c, mat, u, v) => {
            const q = ponto(...p), s = hypot(m[0], m[4], m[8]) || 1;
            G.pos.push(...q);
            G.nor.push((m[0] * n[0] + m[1] * n[1] + m[2] * n[2]) / s, (m[4] * n[0] + m[5] * n[1] + m[6] * n[2]) / s, (m[8] * n[0] + m[9] * n[1] + m[10] * n[2]) / s);
            G.cor.push(...rgb(c), mat); G.jan.push(u, v); G.viva.push(viva);
            return G.pos.length / 3 - 1;
        };
        const menos = (a, c) => [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
        const normal = (p, q, r) => { const a = menos(q, p), c = menos(r, p), n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]], t = hypot(...n) || 1; return n.map(v => v / t); };
        // Quatro cantos no sentido anti-horário para quem vê. ao: o veio corre no segundo lado.
        b.face = (p, q, r, s, c, mat = 0, ao = false, o = [0, 0], para = null) => {
            const n = normal(p, q, r), l = hypot(...menos(q, p)), a = hypot(...menos(s, p)), uv = [[0, 0], [l, 0], [l, a], [0, a]].map(([u, v]) => ao ? [v + o[1], u + o[0]] : [u + o[0], v + o[1]]);
            // para: a parede curva olha para esse ponto, sem quina entre uma face e outra.
            const k = [p, q, r, s].map((v, i) => { if (para) { const d = menos(para(v), v), t = hypot(...d) || 1; return vert(v, d.map(w => w / t), c, mat, ...uv[i]); } return vert(v, n, c, mat, ...uv[i]); });
            G.idx.push(k[0], k[1], k[2], k[0], k[2], k[3]);
            return b;
        };
        b.leque = (pts, c, mat = 0) => {
            const n = normal(pts[0], pts[1], pts[2]), eixo = abs(n[1]) > .5 ? [0, 2] : abs(n[0]) > .5 ? [2, 1] : [0, 1], k = pts.map(p => vert(p, n, c, mat, p[eixo[0]], p[eixo[1]]));
            for (let i = 2; i < k.length; i++) G.idx.push(k[0], k[i - 1], k[i]);
            return b;
        };
        b.caixa = (l, a, p, c, mat = 0, x = 0, y = 0, z = 0) => {
            const [x0, x1, y0, y1, z0, z1] = [x - l / 2, x + l / 2, y, y + a, z - p / 2, z + p / 2], o = [x * 3.1 + z, y * 1.7];
            b.face([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], c, mat, a > l, o);
            b.face([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], c, mat, a > l, o);
            b.face([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], c, mat, a > p, o);
            b.face([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], c, mat, a > p, o);
            b.face([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], c, mat, p > l, o);
            return b.face([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], c, mat, p > l, o);
        };
        // Perfil [[raio, altura]...] de baixo para cima. liso: sem quina entre um anel e outro.
        b.torno = (perfil, n, c, mat = 0, x = 0, y = 0, z = 0, liso = false) => {
            const inc = perfil.slice(1).map((q, i) => { const dr = q[0] - perfil[i][0], dy = q[1] - perfil[i][1], t = hypot(dr, dy) || 1; return [dy / t, -dr / t]; });
            const nos = perfil.map((_, i) => { const a = inc[max(0, i - 1)], d = inc[min(inc.length - 1, i)], t = hypot(a[0] + d[0], a[1] + d[1]) || 1; return [(a[0] + d[0]) / t, (a[1] + d[1]) / t]; });
            let v = 0;
            for (let i = 0; i < inc.length; i++) {
                const [r0, y0] = perfil[i], [r1, y1] = perfil[i + 1], larg = 2 * PI * max(r0, r1, .02), v1 = v + hypot(r1 - r0, y1 - y0), k = [];
                for (let j = 0; j <= n; j++) {
                    const t = j / n * 2 * PI, [s, q] = [sin(t), cos(t)], [n0, n1] = liso ? [nos[i], nos[i + 1]] : [inc[i], inc[i]];
                    k.push(vert([x + s * r0, y + y0, z + q * r0], [s * n0[0], n0[1], q * n0[0]], c, mat, j / n * larg, v), vert([x + s * r1, y + y1, z + q * r1], [s * n1[0], n1[1], q * n1[0]], c, mat, j / n * larg, v1));
                }
                for (let j = 0; j < n; j++) { const q = j * 2; if (r0 > 1e-4) G.idx.push(k[q], k[q + 2], k[q + 3]); if (r1 > 1e-4) G.idx.push(k[q], k[q + 3], k[q + 1]); }
                v = v1;
            }
            return b;
        };
        b.rolo = (r, a, c, mat = 0, x = 0, y = 0, z = 0, n = 12) => b.torno([[0, 0], [r, 0], [r, a], [0, a]], n, c, mat, x, y, z);
        b.bola = (r, c, mat = 0, x = 0, y = 0, z = 0, e = [1, 1, 1], n = 12) => {
            const k = [], L = max(5, floor(n * .6));
            for (let i = 0; i <= L; i++) for (let j = 0; j <= n; j++) { const a = i / L * PI - PI / 2, t = j / n * 2 * PI, q = [cos(a) * sin(t), sin(a), cos(a) * cos(t)], w = [q[0] / e[0], q[1] / e[1], q[2] / e[2]], s = hypot(...w); k.push(vert([x + q[0] * r * e[0], y + q[1] * r * e[1], z + q[2] * r * e[2]], w.map(v => v / s), c, mat, t * r, a * r)); }
            for (let i = 0; i < L; i++) for (let j = 0; j < n; j++) { const q = i * (n + 1) + j; if (i) G.idx.push(k[q], k[q + 1], k[q + n + 2]); if (i < L - 1) G.idx.push(k[q], k[q + n + 2], k[q + n + 1]); }
            return b;
        };
        // Um cano que passa pelos pontos, com o raio de cada um.
        b.cano = (pts, r, c, mat = 0, n = 7) => {
            const k = [], raio = i => Array.isArray(r) ? r[i] : r;
            let lado = null, v = 0;
            pts.forEach((p, i) => {
                const d = menos(pts[min(i + 1, pts.length - 1)], pts[max(0, i - 1)]), t = hypot(...d) || 1, e = d.map(w => w / t), ref = lado || (abs(e[1]) > .9 ? [1, 0, 0] : [0, 1, 0]);
                const f = e[0] * ref[0] + e[1] * ref[1] + e[2] * ref[2], s = ref.map((w, j) => w - e[j] * f), q = hypot(...s) || 1, a = lado = s.map(w => w / q), o = [e[1] * a[2] - e[2] * a[1], e[2] * a[0] - e[0] * a[2], e[0] * a[1] - e[1] * a[0]];
                if (i) v += hypot(...menos(p, pts[i - 1]));
                const anel = [];
                for (let j = 0; j <= n; j++) { const w = j / n * 2 * PI, nn = [0, 1, 2].map(z => a[z] * cos(w) + o[z] * sin(w)); anel.push(vert(p.map((z, y) => z + nn[y] * raio(i)), nn, c, mat, ...(mat === X.casca ? [j / n * 2 * PI * raio(i), v] : [v, j / n * 2 * PI * raio(i)]))); }
                k.push(anel);
            });
            for (let i = 1; i < k.length; i++) for (let j = 0; j < n; j++) G.idx.push(k[i - 1][j], k[i - 1][j + 1], k[i][j + 1], k[i - 1][j], k[i][j + 1], k[i][j]);
            b.bola(raio(0), c, mat, ...pts[0], [1, 1, 1], 6);
            return b.bola(raio(pts.length - 1), c, mat, ...pts[pts.length - 1], [1, 1, 1], 6);
        };

        // Um modelo pronto (js/modelos.js), de base no chão e centro em x, z. l, a e p pedem o tamanho em metros; o que falta segue o que foi pedido.
        // cru: fica na origem que veio com ele. lava: tira a cor de fábrica. Devolve onde ficam os pavios, ou null se o modelo não veio.
        b.modelo = (nome, o = {}) => {
            const mo = A.modelo?.(nome);
            if (!mo) return null;
            const [x0, y0, z0, x1, y1, z1] = mo.b, l = o.l && o.l / (x1 - x0), a = o.a && o.a / (y1 - y0), p = o.p && o.p / (z1 - z0), e = l || a || p || 1, [sx, sy, sz] = [l || e, a || e, p || e];
            let pavios = [];
            b.em(o, () => {
                const c = o.cru ? [0, 0, 0] : [-(x0 + x1) / 2 * sx, -y0 * sy, -(z0 + z1) / 2 * sz], M = vezes(m, [sx, 0, 0, c[0], 0, sy, 0, c[1], 0, 0, sz, c[2]]);
                b.modelos.push({ nome, m: M, cor: o.cor ? rgb(o.cor) : /Vine/.test(nome) ? [92, 134, 58] : null, lava: o.lava || 0, viva, grupo: G === malhas.teto ? 'teto' : G === malhas.copa ? 'copa' : 'fixo', livre: Boolean(o.livre), so: o.so || null, caixa: mo.b });
                pavios = (mo.pavios || []).map(q => [q[0] * sx + c[0], q[1] * sy + c[1], q[2] * sz + c[2]]);
                if (o.aceso) for (const q of pavios) b.fogo(q[0], q[1] + .045, q[2], .1);
            });
            return pavios;
        };

        // ---------- o que não é malha
        b.luz = (x, y, z, cor, f, o = {}) => { const [px, py, pz] = ponto(x, y, z); b.luzes.push({ x: px, y: py, z: pz, cor, f, alcance: o.alcance || 14, treme: o.treme ?? 1, sombra: Boolean(o.sombra), nome: o.nome, queda: o.queda }); return b; };
        // tipo: 0 chama, 1 vapor, 2 magia.
        b.fogo = (x, y, z, tam, tipo = 0, cor = [1, .55, .16]) => { const [px, py, pz] = ponto(x, y, z); b.fogos.push({ x: px, y: py, z: pz, tam, tipo, cor, sorte: acaso() }); return b; };
        // Um feixe de luz que cai de um retângulo (de) até outro (ate).
        b.feixe = (de, ate, cor, f) => { b.feixes.push({ de: de.map(p => ponto(...p)), ate: ate.map(p => ponto(...p)), cor, f }); return b; };
        // Um símbolo da wiki pintado numa face que olha para +z. deitada: no chão, virado para quem entra.
        b.marca = (simbolo, x, y, z, tam, cor, brilho = 0, deitada = false) => { const p = deitada ? [[-1, 0, 1], [1, 0, 1], [1, 0, -1], [-1, 0, -1]] : [[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0]]; b.marcas.push({ simbolo, cor, brilho, cantos: p.map(q => ponto(x + q[0] * tam / 2, y + q[1] * tam / 2, z + q[2] * tam / 2)) }); return b; };
        b.agua = (l, p, x, y, z, cor, o = {}) => { b.aguas.push({ cantos: [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => ponto(x + i * l / 2, y, z + j * p / 2)), cor, ...o }); return b; };
        // O que não deixa passar, e o chão mais alto.
        const base = (l, p, x, z) => { const [cx, , cz] = ponto(x, 0, z); return { x: cx, z: cz, l, p, g: Math.atan2(m[2], m[0]) }; };
        b.barra = (l, p, x = 0, z = 0) => { b.barras.push(base(l, p, x, z)); return b; };
        b.sobe = (l, p, h, x = 0, z = 0) => { b.pisos.push({ ...base(l, p, x, z), h: ponto(x, h, z)[1] }); return b; };
        b.ponto = (id, nome, texto, x, y, z, dx = 0, dz = 1.8, vai = null) => { const p = ponto(x, y, z), d = ponto(x + dx, 0, z + dz); b.pontos.push({ id, nome, texto, x: p[0], y: p[1], z: p[2], de: [d[0], d[2]], vai }); return b; };
        return b;
    };

    // ---------- as salas por fora: paredes que só existem para quem está dentro, e por isso somem na vista de cima
    const L = A.PECAS_DE_DENTRO = {};
    // vaos: { u, l, y, a, arco, tipo: 'janela' | 'porta' | 'vazio', cor }. A parede fica em z = 0, olhando para +z, com u ao longo dela.
    L.parede = (b, comp, alt, cor, mat, vaos = []) => {
        const F = .34, moldura = tom(cor, .8);
        let u = -comp / 2;
        const pano = (u0, u1, y0, y1) => { if (u1 - u0 > .001 && y1 - y0 > .001) b.face([u0, y0, 0], [u1, y0, 0], [u1, y1, 0], [u0, y1, 0], cor, mat, false, [u0 + 50, y0]); };
        for (const v of [...vaos].sort((p, q) => p.u - q.u)) {
            const u0 = v.u - v.l / 2, u1 = v.u + v.l / 2, y0 = v.y, y1 = v.y + v.a, r = v.l / 2, n = 10;
            pano(u, u0, 0, alt); pano(u0, u1, 0, y0); pano(u0, u1, y1, alt);
            // bico: o arco em ponta, de duas curvas que se encontram no alto.
            const H = r * 1.5, Q = (r * r + H * H) / (2 * r), T = Math.asin(H / Q), alto = v.bico ? H : r;
            const curva = v.bico ? Array.from({ length: n + 1 }, (_, i) => { const k = i / n * 2, d = k <= 1 ? 1 : -1, t = (k <= 1 ? k : 2 - k) * T; return [v.u + d * (r - Q + cos(t) * Q), y1 - H + sin(t) * Q]; }) : v.arco ? Array.from({ length: n + 1 }, (_, i) => [v.u + cos(i / n * PI) * r, y1 - r + sin(i / n * PI) * r]) : [[u1, y1], [u0, y1]];
            if (v.arco) { b.leque([[u1, y1, 0], ...curva.slice(0, n / 2 + 1).reverse().map(p => [...p, 0])], cor, mat); b.leque([[u0, y1, 0], ...curva.slice(n / 2).reverse().map(p => [...p, 0])], cor, mat); }
            const volta = [[u1, y0], ...curva, [u0, y0]];
            for (let i = 1; i < volta.length; i++) { const [p, q] = [volta[i - 1], volta[i]]; if (hypot(p[0] - q[0], p[1] - q[1]) > 1e-3) b.face([...q, 0], [...q, -F], [...p, -F], [...p, 0], moldura, mat); }
            b.face([u0, y0, 0], [u1, y0, 0], [u1, y0, -F], [u0, y0, -F], moldura, mat);
            if (v.tipo === 'porta') {
                if (L.folhaDaPorta?.(b, v, F)) { u = u1; continue; }
                b.caixa(v.l, v.a, .08, v.cor || '#5c3a20', X.tabua, v.u, y0, -F + .04);
                for (const y of [.35, v.a - (v.arco ? alto + .1 : .4)]) b.caixa(v.l * .92, .09, .03, '#2e2c2b', X.metal, v.u, y0 + y, -F + .09);
                b.bola(.045, '#c69a4a', X.ouro, v.u + v.l * .36, y0 + 1.02, -F + .13);
            } else if (v.tipo !== 'vazio') {
                b.face([u0, y0, -F + .02], [u1, y0, -F + .02], [u1, y1, -F + .02], [u0, y1, -F + .02], v.cor || '#cfe2ee', X.vidro);
                if (L.folhaDaJanela?.(b, v, F)) { u = u1; continue; }
                for (const k of v.l > 1.1 ? [-.17, .17] : [0]) b.caixa(.05, v.a, .06, '#3c2c1e', X.madeira, v.u + k * v.l, y0, -F + .06);
                for (let y = .7; y < v.a - .2; y += .7) b.caixa(v.l, .05, .06, '#3c2c1e', X.madeira, v.u, y0 + y, -F + .06);
                if (!v.arco) b.caixa(v.l + .3, .07, .3, '#6a4a2c', X.madeira, v.u, y0 - .07, .02);
            }
            u = u1;
        }
        pano(u, comp / 2, 0, alt);
        return b;
    };
    // o: l, p, h, parede: [cor, matéria], piso, teto (ou null), vaos: { fundo, frente, esq, dir }
    L.casca = (b, o) => {
        const { l, p, h, vaos = {} } = o, [c, mat] = o.parede;
        for (const [nome, x, z, g, comp] of [['fundo', 0, -p / 2, 0, l], ['frente', 0, p / 2, PI, l], ['esq', -l / 2, 0, PI / 2, p], ['dir', l / 2, 0, -PI / 2, p]]) b.em({ x, z, g }, () => {
            L.parede(b, comp, h, c, mat, vaos[nome] || []);
            if (o.rodape) for (let u = -comp / 2, vs = [...(vaos[nome] || []).filter(v => v.y < .3).sort((a, d) => a.u - d.u), { u: comp / 2, l: 0 }]; vs.length;) { const v = vs.shift(), f = v.u - v.l / 2; if (f - u > .05) b.caixa(f - u, .24, .06, o.rodape, X.madeira, (u + f) / 2, 0, .03); u = v.u + v.l / 2; }
        });
        b.face([-l / 2, 0, p / 2], [l / 2, 0, p / 2], [l / 2, 0, -p / 2], [-l / 2, 0, -p / 2], ...o.piso);
        if (o.teto) b.noTeto(() => b.face([-l / 2, h, -p / 2], [l / 2, h, -p / 2], [l / 2, h, p / 2], [-l / 2, h, p / 2], ...o.teto));
        if (o.vigas) b.noTeto(() => { for (let z = -p / 2 + 1.2; z < p / 2 - .4; z += 2.4) { b.caixa(l, .3, .26, o.vigas, X.madeira, 0, h - .32, z); for (const s of [-1, 1]) b.em({ x: s * (l / 2 - .5), y: h - .95, z, r: s * .8 }, () => b.caixa(.16, 1.05, .16, o.vigas, X.madeira)); } });
        b.sala = { l, p, h, dentro: (x, z) => abs(x) < l / 2 && abs(z) < p / 2 };
        return b;
    };

    // ---------- móveis
    const MAD = '#7a5230', ESC = '#523420', FERRO = '#4a4a4e', LATAO = '#c69a4a', FOGO = '#ffb06a';
    L.mesaRedonda = (b, r = .62, c = MAD, pano) => { b.torno([[.3, 0], [.3, .06], [.09, .1], [.08, .68], [.2, .72]], 10, ESC, X.madeira); b.rolo(r, .06, pano || c, pano ? X.pano : X.tabua, 0, .72, 0, 20); if (pano) b.torno([[r + .05, .5], [r + .01, .785]], 20, pano, X.pano); return b.barra(r * 1.7, r * 1.7); };
    L.mesa = (b, l = 2.2, p = .85, c = MAD, pano) => { b.caixa(l, .07, p, c, X.tabua, 0, .71); for (const x of [-1, 1]) { for (const z of [-1, 1]) b.caixa(.1, .71, .1, ESC, X.madeira, x * (l / 2 - .14), 0, z * (p / 2 - .12)); b.caixa(.07, .07, p - .3, ESC, X.madeira, x * (l / 2 - .14), .2, 0); } if (pano) { b.caixa(l * .92, .015, p * .5, pano, X.pano, 0, .78); } return b.barra(l, p); };
    L.banco = (b, l = 2, c = ESC) => { b.caixa(l, .06, .32, c, X.tabua, 0, .42); for (const x of [-1, 1]) b.caixa(.07, .42, .28, ESC, X.madeira, x * (l / 2 - .18)); return b.barra(l, .32); };
    L.banqueta = b => { b.rolo(.19, .05, MAD, X.tabua, 0, .46); for (let i = 0; i < 3; i++) b.cano([[sin(i * 2.1) * .11, .46, cos(i * 2.1) * .11], [sin(i * 2.1) * .19, 0, cos(i * 2.1) * .19]], .024, ESC, X.madeira, 5); return b.barra(.34, .34); };
    L.cadeira = (b, c = MAD, alta = 1, estofo) => { b.caixa(.48, .06, .46, c, X.madeira, 0, .43); if (estofo) b.caixa(.42, .05, .4, estofo, X.pano, 0, .49); for (const x of [-.2, .2]) { b.caixa(.06, .43, .06, ESC, X.madeira, x, 0, .19); b.caixa(.06, .95 * alta, .06, ESC, X.madeira, x, 0, -.2); } b.caixa(.46, .3 * alta, .04, estofo || c, estofo ? X.pano : X.madeira, 0, .6 * alta + .04, -.2); if (alta > 1.2) for (const x of [-.2, .2]) b.bola(.05, LATAO, X.ouro, x, .95 * alta + .03, -.2); return b.barra(.48, .48); };
    L.barril = (b, s = 1, c = '#7d5633') => { b.torno([[0, 0], [.27, 0], [.34, .25], [.36, .45], [.34, .65], [.27, .9], [.25, .9], [.25, .86], [0, .86]].map(([r, y]) => [r * s, y * s]), 14, c, X.tabua); for (const [y, r] of [[.14, .315], [.72, .33]]) b.torno([[r * s, y * s], [(r + .012) * s, (y + .035) * s], [r * s, (y + .07) * s]], 14, FERRO, X.metal); return b.barra(.66 * s, .66 * s); };
    L.barrilDeitado = (b, r = .42) => { b.em({ y: r, z: -.5, i: PI / 2 }, () => b.torno([[0, 0], [r * .8, 0], [r, .35], [r, .65], [r * .8, 1], [r * .76, 1], [r * .76, .96], [0, .96]], 16, '#7d5633', X.tabua).torno([[r * .88, .12], [r * .9, .17], [r * .92, .2]], 16, FERRO, X.metal).torno([[r * .92, .8], [r * .9, .84], [r * .87, .9]], 16, FERRO, X.metal)); b.cano([[0, r * .62, .48], [0, r * .62, .62]], .025, LATAO, X.ouro, 6); return b.cano([[0, r * .74, .58], [0, r * .5, .6]], .02, LATAO, X.ouro, 6); };
    L.caixote = (b, s = .8, c = '#8a6540') => { b.caixa(s, s, s, c, X.tabua); for (const x of [-1, 1]) for (const z of [-1, 1]) b.caixa(.08, s + .02, .08, tom(c, .7), X.madeira, x * (s / 2 - .03), 0, z * (s / 2 - .03)); for (const y of [0, s - .08]) for (const z of [-1, 1]) b.caixa(s, .08, .04, tom(c, .75), X.madeira, 0, y, z * (s / 2 + .01)); return b.barra(s, s); };
    L.saco = (b, c = '#b69a6a') => { b.torno([[0, 0], [.24, .01], [.31, .16], [.29, .4], [.18, .58], [.07, .64], [.12, .74], [0, .7]], 10, c, X.pano, 0, 0, 0, true); return b.barra(.5, .5); };
    L.bau = (b, c = '#6d4426') => { b.caixa(.95, .42, .5, c, X.tabua); b.em({ y: .42 }, () => { const n = 8, q = Array.from({ length: n + 1 }, (_, i) => [cos(i / n * PI) * .25, sin(i / n * PI) * .2]); for (let i = 1; i <= n; i++) b.face([-.475, q[i - 1][1], q[i - 1][0]], [.475, q[i - 1][1], q[i - 1][0]], [.475, q[i][1], q[i][0]], [-.475, q[i][1], q[i][0]], c, X.tabua); b.leque(q.map(p => [.475, p[1], p[0]]), c, X.madeira); b.leque([...q].reverse().map(p => [-.475, p[1], p[0]]), c, X.madeira); }); for (const x of [-.33, .33]) b.caixa(.07, .44, .52, FERRO, X.metal, x); b.caixa(.12, .14, .04, LATAO, X.ouro, 0, .34, .26); return b.barra(.95, .5); };
    L.cama = (b, manta = '#7a3f45') => { b.caixa(1.05, .34, 2.05, ESC, X.tabua, 0, .1); b.caixa(.96, .16, 1.95, '#d9cdb4', X.pano, 0, .42); b.caixa(1, .09, 1.35, manta, X.pano, 0, .55, .3); b.bola(.3, '#efe7d6', X.pano, 0, .64, -.74, [1.1, .33, .62]); b.caixa(1.15, 1.05, .08, MAD, X.tabua, 0, 0, -1.03); b.caixa(1.15, .62, .08, MAD, X.tabua, 0, 0, 1.03); return b.barra(1.15, 2.1); };
    L.vela = (b, x, y, z, a = .16, luz = true) => { b.rolo(.028, a, '#efe3c4', X.liso, x, y, z, 7); return luz ? b.fogo(x, y + a + .05, z, .1) : b; };
    L.castical = (b, a = 1.4, aceso = true) => { b.torno([[.17, 0], [.17, .04], [.03, .09], [.025, a * .5], [.045, a * .53], [.025, a * .56], [.022, a - .04], [.09, a]], 10, LATAO, X.ouro); L.vela(b, 0, a, 0, .2, aceso); return b.barra(.3, .3); };
    // Lampião de parede, preso em z = 0.
    L.lampiao = (b, y = 2.1, aceso = true, luz = 0) => { b.caixa(.1, .26, .03, FERRO, X.metal, 0, y - .1, .015); b.cano([[0, y, .02], [0, y + .08, .16], [0, y + .02, .24]], .015, FERRO, X.metal, 5); b.torno([[.05, 0], [.08, .03], [.07, .2], [.02, .26]], 8, aceso ? '#ffc77a' : '#5a5d60', aceso ? X.luz : X.metal, 0, y - .26, .24); if (aceso) b.fogo(0, y - .14, .24, .12); return luz && aceso ? b.luz(0, y - .1, .5, FOGO, luz) : b; };
    L.lustre = (b, y, r = .8, n = 8, f = 9, aceso = true, sombra = false) => { b.noTeto(() => { b.torno([[r - .05, 0], [r + .05, 0], [r + .05, .07], [r - .05, .07], [r - .05, 0]], 24, ESC, X.madeira, 0, y); for (const g of [0, PI / 2]) b.em({ y: y + .02, g }, () => b.caixa(r * 2, .05, .07, ESC, X.madeira)); for (let i = 0; i < 4; i++) b.cano([[sin(i * PI / 2) * r, y + .06, cos(i * PI / 2) * r], [0, y + .8, 0]], .012, FERRO, X.metal, 4); b.cano([[0, y + .8, 0], [0, y + 3, 0]], .014, FERRO, X.metal, 4); for (let i = 0; i < n; i++) L.vela(b, sin(i / n * 2 * PI) * r, y + .07, cos(i / n * 2 * PI) * r, .13, aceso); }); return aceso ? b.luz(0, y - .15, 0, FOGO, f, { sombra, treme: .5 }) : b; };
    L.lareira = (b, c = '#8d8478', aceso = true, f = 16) => {
        b.caixa(.45, 1.5, .8, c, X.bloco, -.85, 0, .4); b.caixa(.45, 1.5, .8, c, X.bloco, .85, 0, .4); b.caixa(2.15, .4, .8, tom(c, 1.05), X.bloco, 0, 1.3, .4); b.caixa(2.4, .1, .95, ESC, X.madeira, 0, 1.7, .45);
        b.em({ y: 1.8 }, () => { const q = [[-1, 0, .8], [1, 0, .8], [.6, 1.6, .5], [-.6, 1.6, .5]]; b.face(...q, c, X.bloco); b.face([1, 0, .8], [1, 0, 0], [.6, 1.6, 0], [.6, 1.6, .5], c, X.bloco); b.face([-1, 0, 0], [-1, 0, .8], [-.6, 1.6, .5], [-.6, 1.6, 0], c, X.bloco); b.caixa(1.2, 4, .5, c, X.bloco, 0, 1.6, .25); });
        b.caixa(1.3, .06, .75, '#2a2522', X.bloco, 0, 0, .38); b.face([-.63, 0, .02], [.63, 0, .02], [.63, 1.3, .02], [-.63, 1.3, .02], '#1b1614', X.bloco);
        for (const [x, z, g] of [[-.15, .35, .3], [.18, .45, -.35], [0, .3, 1.4]]) b.em({ x, y: .13, z, g, r: PI / 2 }, () => b.rolo(.075, .8, '#3a2416', X.madeira, 0, -.4, 0, 8));
        if (aceso) { b.bola(.32, '#ff6a1e', X.brasa, 0, .06, .38, [1.2, .3, .7]); for (const [x, t] of [[-.2, .55], [.02, .8], [.22, .5]]) b.fogo(x, .16 + t * .42, .4, t); b.luz(0, .75, 1.05, '#ff8a3a', f, { alcance: 13, sombra: true }); }
        return b.barra(2.2, 1.7, 0, 0);
    };
    L.tapete = (b, l, p, c, beira = LATAO) => { b.caixa(l, .015, p, beira, X.pano); return b.caixa(l - .24, .012, p - .24, c, X.pano, 0, .008); };
    L.coluna = (b, a, r = .35, c = '#d9d2c2', mat = X.marmore) => { b.caixa(r * 3, .22, r * 3, tom(c, .92), mat); b.torno([[r * 1.35, .22], [r * 1.4, .32], [r * 1.12, .42], [r, .5], [r * .97, a * .4], [r * .86, a - .62], [r * 1.05, a - .54], [r * .95, a - .48], [r * 1.5, a - .22]], 18, c, mat, 0, 0, 0, false); b.caixa(r * 3.2, .22, r * 3.2, tom(c, .96), mat, 0, a - .22); return b.barra(r * 2.9, r * 2.9); };
    L.estandarte = (b, simbolo, c, l = 1.1, a = 2.6, y = 2, tinta = '#f0c25a') => { b.cano([[-l / 2 - .12, y + a, .1], [l / 2 + .12, y + a, .1]], .025, LATAO, X.ouro, 6); b.face([-l / 2, y + .3, .08], [l / 2, y + .3, .08], [l / 2, y + a, .08], [-l / 2, y + a, .08], c, X.pano); b.leque([[-l / 2, y + .3, .08], [0, y, .08], [l / 2, y + .3, .08]], c, X.pano); return simbolo ? b.marca(simbolo, 0, y + a * .58, .1, l * .72, tinta, .55) : b; };

    // Prateleiras com mercadoria. Encosta em z = 0.
    const NA_PRATELEIRA = {
        livros(b, l, a) { for (let x = -l / 2 + .04; x < l / 2 - .06;) { const e = b.entre(.045, .105), h = a * b.entre(.62, .92); if (b.acaso() > .08) { const c = b.um(['#6b2b25', '#28483d', '#2c3b5a', '#7a5a2a', '#4a2f45', '#8a7a5a', '#3a3029']); b.face([x, 0, .1], [x + e, 0, .1], [x + e, h, .1], [x, h, .1], c, X.livro, true, [x * 7, 0]); b.face([x, h, .1], [x + e, h, .1], [x + e, h, -.1], [x, h, -.1], '#d9cba8', X.liso); } x += e + .004; } },
        rolosDePapel(b, l) { for (let x = -l / 2 + .09; x < l / 2 - .06; x += .15) for (const y of [.06, .175]) if (b.acaso() > .2) b.em({ x: x + y * .4, y, i: PI / 2 }, () => b.torno([[0, .24], [.055, .24], [.055, 0]], 6, b.um(['#e6d9b6', '#d8c79c', '#efe6cb']), X.liso, 0, -.12)); },
        potes(b, l, a) { for (let x = -l / 2 + .14; x < l / 2 - .08; x += .22) { const r = b.entre(.06, .085), h = b.entre(.5, .72) * a; b.torno([[0, 0], [r, .01], [r * 1.1, h * .5], [r * .7, h * .86], [r * .8, h * .9], [r * .8, h], [0, h]], 9, b.um(['#a8744a', '#c9b48c', '#6f8a8c', '#8a4f3a', '#b9a878']), X.liso, x, 0, 0, false); } },
        garrafas(b, l, a) { for (let x = -l / 2 + .1; x < l / 2 - .06; x += .15) { const h = b.entre(.6, .82) * a; b.torno([[0, 0], [.045, 0], [.048, h * .55], [.016, h * .72], [.016, h], [0, h]], 8, b.um(['#2f5f3d', '#6a3420', '#3a4f7a', '#8a6a2a', '#27433f']), X.metal, x); } },
        pocoes(b, l, a) { for (let x = -l / 2 + .12; x < l / 2 - .08; x += .19) { const c = b.um(['#5ad1a8', '#e0607a', '#7a8cff', '#f0b84a', '#b06af0', '#6fd0ee']), r = b.entre(.05, .075), h = a * .6; b.torno([[0, 0], [r * .7, 0], [r, r], [r * .7, r * 1.9], [.018, r * 2.4], [.018, h], [0, h]], 9, c, b.acaso() > .55 ? X.luz : X.metal, x, 0, 0, true); b.rolo(.022, .035, '#7a5a38', X.liso, x, h, 0, 6); } },
        caixas(b, l, a) { for (let x = -l / 2 + .2; x < l / 2 - .1; x += .34) b.caixa(b.entre(.2, .3), a * b.entre(.35, .7), .24, b.um(['#8a6540', '#6d4c30', '#a07a4c', '#7c6a50']), X.tabua, x); },
        botas(b, l) { for (let x = -l / 2 + .15; x < l / 2 - .1; x += .29) { const c = b.um(['#4a2f1e', '#6b4526', '#2e2620', '#8a5c34']); for (const d of [0, .11]) { b.torno([[.045, 0], [.042, .1], [.055, .27]], 8, c, X.liso, x + d, .02, -.03); b.bola(.05, c, X.liso, x + d, .04, .05, [.85, .7, 1.7], 8); b.caixa(.085, .02, .24, '#1d1713', X.liso, x + d, 0, .02); } } },
        chapeus(b, l) { for (let x = -l / 2 + .22; x < l / 2 - .14; x += .42) { const c = b.um(['#3d3530', '#7a4a2a', '#2f4a45', '#8a6f45', '#6a2f3a']); b.torno([[0, 0], [.18, 0], [.185, .015], [.1, .035], [.092, .15], [.06, .18], [0, .175]], 14, c, X.pano, x); b.torno([[.104, .035], [.1, .07]], 14, LATAO, X.pano, x); } },
        rolos(b, l) { for (let x = -l / 2 + .13; x < l / 2 - .08; x += .2) for (const y of [.08, .23]) if (y < .1 || b.acaso() > .35) b.em({ x: x + (y > .1 ? .08 : 0), y, i: PI / 2 }, () => b.rolo(.078, .32, b.um(['#8a3040', '#2f5f73', '#c79a45', '#4f6a3a', '#d9cbb0', '#5b3f73', '#b0603a']), X.pano, 0, -.16, 0, 10)); },
        velas(b, l) { for (let x = -l / 2 + .1; x < l / 2 - .05; x += .11) b.rolo(b.entre(.024, .036), b.entre(.12, .27), b.um(['#f2e8cf', '#e6d2a4', '#d9b27a', '#b9524a', '#8fae9a']), X.liso, x, 0, b.entre(-.05, .05), 7); },
        joias(b, l) { b.caixa(l - .1, .03, .26, '#3b1f33', X.pano); for (let x = -l / 2 + .15; x < l / 2 - .1; x += .18) { const c = b.um(['#e0506a', '#58c8a0', '#6aa8f5', '#f2c14e', '#d9e4f0']); if (b.acaso() > .5) { b.torno([[.035, 0], [.05, .012], [.035, .025], [.022, .012], [.035, 0]], 12, LATAO, X.ouro, x, .035); b.bola(.017, c, X.luz, x, .055, .035, [1, 1, 1], 6); } else { b.torno([[0, 0], [.05, 0], [.035, .12], [.045, .2], [0, .24]], 8, '#cdbfa8', X.pano, x, .03); b.bola(.02, c, X.luz, x, .16, .045, [1, 1.2, .6], 6); } } },
        vasos(b, l, a) { for (let x = -l / 2 + .18; x < l / 2 - .1; x += .3) { const r = b.entre(.08, .11), h = a * b.entre(.6, .85); b.torno([[0, 0], [r * .6, 0], [r * 1.1, h * .4], [r * .55, h * .78], [r * .75, h], [r * .6, h - .01]], 12, b.um(['#b9603f', '#3f7d86', '#d8c9a8', '#6a5a8a', '#4f7a55']), X.metal, x, 0, 0, true); } },
        paes(b, l) { for (let x = -l / 2 + .16; x < l / 2 - .08; x += .25) { const c = b.um(['#c98a45', '#b57434', '#d9a35c']); if (b.acaso() > .5) b.bola(.1, c, X.reboco, x, .07, 0, [1, .72, 1.35], 9); else b.bola(.085, c, X.reboco, x, .06, 0, [.7, .62, 1.9], 9); } }
    };
    L.mercadoria = NA_PRATELEIRA;
    L.estante = (b, l, a, tem, o = {}) => {
        const n = o.andares || max(2, floor(a / .42)), f = (a - .12) / n, c = o.cor || MAD, p = .36;
        b.caixa(l, a, .04, tom(c, .55), X.tabua, 0, 0, .03);
        for (const x of [-1, 1]) b.caixa(.06, a + .06, p, ESC, X.madeira, x * (l / 2 - .03), 0, p / 2);
        b.caixa(l + .1, .08, p + .06, ESC, X.madeira, 0, a, p / 2);
        for (let i = 0; i < n; i++) { b.caixa(l - .1, .04, p - .02, c, X.madeira, 0, .1 + i * f, p / 2); const que = NA_PRATELEIRA[Array.isArray(tem) ? tem[i % tem.length] : tem]; b.em({ y: .141 + i * f, z: p / 2 }, () => que(b, l - .14, f - .08)); }
        return b.barra(l, p, 0, p / 2);
    };
    L.balcao = (b, l, c = MAD, topo = '#8f6238') => { b.caixa(l, .95, .55, c, X.tabua); b.caixa(l + .16, .08, .74, topo, X.madeira, 0, .95); for (let x = -l / 2 + .06; x < l / 2; x += (l - .12) / max(1, Math.round(l / 1.1))) b.caixa(.09, .95, .6, ESC, X.madeira, x); return b.barra(l + .1, .7); };
    L.caneca = (b, x, y, z) => { b.torno([[0, 0], [.05, 0], [.046, .12], [.038, .12], [.038, .1], [0, .1]], 9, '#8a6238', X.madeira, x, y, z); b.rolo(.037, .012, '#f0e4c4', X.liso, x, y + .1, z, 8); return b.cano([[x + .045, y + .1, z], [x + .085, y + .06, z], [x + .045, y + .025, z]], .009, ESC, X.madeira, 4); };
    L.prato = (b, x, y, z) => { b.torno([[0, 0], [.06, 0], [.11, .02], [.105, .022], [0, .012]], 12, '#c9bda4', X.liso, x, y, z); return b.bola(.05, b.um(['#a8662f', '#7a4a2a', '#c9963f']), X.reboco, x, y + .03, z, [1.1, .6, .8], 7); };
    L.bigorna = b => { b.rolo(.3, .5, '#5a3d26', X.madeira, 0, 0, 0, 10); b.caixa(.3, .1, .24, '#55565c', X.metal, 0, .5); b.caixa(.17, .12, .15, '#55565c', X.metal, 0, .6); b.caixa(.52, .14, .2, '#6b6d75', X.metal, .02, .72); b.em({ x: .28, y: .8, r: -PI / 2 }, () => b.torno([[.075, 0], [.02, .26], [0, .27]], 9, '#6b6d75', X.metal)); return b.barra(.8, .6); };
    L.espada = (b, a = 1) => { b.caixa(.055, a * .74, .012, '#c3cad3', X.metal, 0, a * .26); b.leque([[-.0275, a, .006], [.0275, a, .006], [0, a + .08, 0]], '#c3cad3', X.metal); b.caixa(.24, .035, .04, LATAO, X.ouro, 0, a * .24); b.rolo(.017, a * .2, '#3b2418', X.liso, 0, a * .05, 0, 6); return b.bola(.03, LATAO, X.ouro, 0, a * .03, 0, [1, 1, 1], 7); };
    L.escudo = (b, r = .34, c = '#7a2f2a') => { b.em({ i: PI / 2 }, () => b.torno([[r, 0], [r * .96, .03], [r * .5, .075], [0, .09]], 18, c, X.tabua, 0, 0, 0, true).torno([[r + .02, -.01], [r + .02, .03], [r * .93, .045]], 18, FERRO, X.metal).bola(.08, LATAO, X.ouro, 0, .09, 0, [1, .6, 1], 9)); return b; };
    L.alaude = (b, c = '#b0733a') => { b.bola(.2, c, X.madeira, 0, .22, 0, [.82, 1.1, .36], 14); b.rolo(.045, .012, '#2a1a10', X.liso, 0, .22, .068, 10); b.caixa(.05, .5, .035, ESC, X.madeira, 0, .4, .02); b.caixa(.075, .15, .03, ESC, X.madeira, 0, .88, 0); for (const x of [-.015, -.005, .005, .015]) b.caixa(.002, .75, .002, '#efe6cb', X.liso, x, .15, .078); return b; };
    L.caldeirao = (b, r = .38, c = '#5ad1a8', aceso = true) => { b.torno([[r * .4, .14], [r * .85, .26], [r, .5], [r * .86, .74], [r * .95, .78], [r * .84, .79], [r * .8, .7]], 16, '#2d2d31', X.metal, 0, 0, 0, true); b.rolo(r * .84, .01, c, aceso ? X.luz : X.metal, 0, .68, 0, 16); for (let i = 0; i < 3; i++) b.cano([[sin(i * 2.1) * r * .6, .3, cos(i * 2.1) * r * .6], [sin(i * 2.1) * r * .85, 0, cos(i * 2.1) * r * .85]], .03, '#2d2d31', X.metal, 5); if (aceso) { b.fogo(0, .13, 0, .4); b.fogo(0, 1.15, 0, .7, 1, [.3, .55, .45]); b.luz(0, 1, .2, c, 4, { alcance: 6 }); } return b.barra(r * 2.1, r * 2.1); };
    L.escora = (b, l, a, c = '#6b4a2e') => { for (const x of [-1, 1]) b.em({ x: x * l / 2, r: x * .05 }, () => b.caixa(.24, a, .24, c, X.madeira)); return b.caixa(l + .7, .26, .3, tom(c, .9), X.madeira, 0, a - .05); };
    L.vaso = (b, s = 1, folha = '#4f7a3f') => { b.torno([[0, 0], [.16, 0], [.22, .3], [.19, .32], [0, .28]].map(([r, y]) => [r * s, y * s]), 12, '#a5593a', X.liso); for (let i = 0; i < 9; i++) { const g = i * 2.4, k = b.entre(.18, .34) * s; b.cano([[0, .28 * s, 0], [sin(g) * k * .5, .28 * s + k * 1.5, cos(g) * k * .5], [sin(g) * k * 1.2, .28 * s + k * 1.6, cos(g) * k * 1.2]], [.012 * s, .035 * s, .006 * s], folha, X.liso, 5); } return b.barra(.4 * s, .4 * s); };
    // Um tanque no chão, com degrau em volta.
    L.tanque = (b, l, p, cor, pedra = '#b9ab92') => { const e = .3, a = .48; for (const s of [-1, 1]) { b.caixa(l + e * 2, a, e, pedra, X.marmore, 0, 0, s * (p / 2 + e / 2)); b.caixa(e, a, p, pedra, X.marmore, s * (l / 2 + e / 2)); } b.agua(l, p, 0, a - .1, 0, cor); for (let i = 0; i < 3; i++) b.fogo(b.entre(-l, l) * .3, a + .55, b.entre(-p, p) * .3, 1.5, 1, [.1, .1, .095]); return b.barra(l + e * 2, p + e * 2); };

    // ---------- gente, sem nome. pose: 'pe' ou 'senta'. As mãos fazem o que se pede: 'solta', 'mesa', 'martelo', 'espada', 'livro', 'caneca', 'punhos', 'conjura', 'reza'.
    const PELES = ['#e3b48f', '#c98f66', '#a86f4a', '#7c4e33', '#f0c9a8', '#8f5f40'], CABELOS = ['#2a1d17', '#4a2f1e', '#7a4f2a', '#8f8a85', '#b98a4a', '#1a1716', '#803c22'], PANOS = ['#6b3a34', '#3d5566', '#5b6b3e', '#8a6b3c', '#4b3f5e', '#7a5a45', '#35504a', '#9a7a58'];
    L.gente = (b, o = {}) => b.balanca(() => {
        const pele = o.pele || b.um(PELES), cab = o.cabelo || b.um(CABELOS), roupa = o.roupa || b.um(PANOS), calca = o.calca || b.um(['#3a2f28', '#4a4038', '#2f3338']), senta = o.pose === 'senta', faz = o.faz || 'solta', s = o.s || b.entre(.95, 1.05);
        b.gente++;
        b.em({ s, y: senta ? -.44 : 0 }, () => {
            const q = .92;
            if (senta) for (const x of [-.1, .1]) { b.cano([[x, q, -.02], [x * 1.15, q + .01, .4], [x * 1.15, .53, .45]], [.095, .08, .06], calca, X.pano); b.bola(.065, '#2b1d15', X.liso, x * 1.15, .5, .5, [.85, .7, 1.7], 8); }
            else if (o.veste) b.torno([[.27, 0], [.25, .35], [.19, .85], [.175, 1]], 14, roupa, X.pano, 0, .02, 0, true);
            else for (const x of [-.1, .1]) { b.cano([[x, .95, 0], [x * 1.05, .5, .015], [x * 1.1, .1, 0]], [.095, .075, .058], calca, X.pano); b.bola(.065, '#2b1d15', X.liso, x * 1.1, .055, .045, [.85, .8, 1.7], 8); }
            b.em({}, () => {
                b.torno([[.185, .82], [.17, 1], [.2, 1.2], [.205, 1.34], [.15, 1.45], [.06, 1.5]], 14, roupa, X.pano, 0, 0, 0, true);
                b.torno([[.182, .97], [.186, 1], [.18, 1.04]], 14, '#33231a', X.liso);
                if (o.avental) b.face([-.13, .55, .215], [.13, .55, .215], [.12, 1.32, .205], [-.12, 1.32, .205], o.avental, X.pano);
                b.cano([[0, 1.46, 0], [0, 1.56, .005]], .055, pele, X.liso, 8);
                b.bola(.112, pele, X.liso, 0, 1.655, .01, [.88, 1.13, .98], 14);
                b.bola(.02, pele, X.liso, 0, 1.64, .122, [.8, 1.2, 1], 6);
                for (const x of [-1, 1]) { b.bola(.0105, '#1d1512', X.liso, x * .037, 1.672, .107, [1, 1.25, .5], 6); b.bola(.022, pele, X.liso, x * .1, 1.65, .01, [.5, 1.1, .9], 6); }
                if (o.capuz) { b.bola(.15, o.capuz, X.pano, 0, 1.675, -.035, [.95, 1.12, .95], 12); b.torno([[.24, 1.36], [.19, 1.47], [.1, 1.54]], 12, o.capuz, X.pano, 0, 0, 0, true); }
                else { b.bola(.13, cab, X.liso, 0, 1.712, -.03, [.93, .95, .98], 14); if (o.longo) b.cano([[0, 1.66, -.08], [0, 1.45, -.13], [0, 1.22, -.15]], [.1, .085, .03], cab, X.liso, 8); }
                if (o.bigode) for (const x of [-1, 1]) b.cano([[0, 1.615, .125], [x * .04, 1.61, .128], [x * .075, 1.625, .1]], [.018, .02, .008], cab, X.liso, 6);
                if (o.barba) b.bola(.075, cab, X.liso, 0, 1.575, .065, [.95, 1.1, .7], 9);
                const mao = { solta: [[-.28, 1.1, .02], [-.27, .86, .09]], mesa: [[-.27, 1.1, .12], [-.14, 1.04, .38]], caneca: [[-.29, 1.12, .12], [-.12, 1.26, .33]], martelo: [[-.33, 1.25, .1], [-.27, 1.42, .34]], espada: [[-.33, 1.2, .1], [-.27, 1.34, .36]], livro: [[-.26, 1.1, .12], [-.08, 1.14, .32]], punhos: [[-.3, 1.17, .16], [-.13, 1.36, .4]], conjura: [[-.36, 1.24, .16], [-.36, 1.44, .4]], reza: [[-.25, 1.12, .16], [-.025, 1.27, .26]] };
                for (const x of [-1, 1]) {
                    const par = (faz === 'martelo' || faz === 'espada') && x > 0 ? mao.mesa : faz === 'caneca' && x > 0 ? mao.mesa : mao[faz], [c, t] = par.map(p => [p[0] * -x, p[1], p[2]]);
                    b.cano([[x * .185, 1.38, 0], c, t], [.068, .056, .042], roupa, X.pano, 8); b.bola(.045, pele, X.liso, t[0], t[1], t[2] + .02, [.9, 1, 1.1], 8);
                    if (faz === 'martelo' && x < 0) b.em({ x: t[0], y: t[1], z: t[2], i: .5 }, () => b.rolo(.016, .34, MAD, X.madeira, 0, -.06, 0, 6).caixa(.07, .08, .17, '#5d5f66', X.metal, 0, .24));
                    if (faz === 'caneca' && x < 0) L.caneca(b, t[0], t[1] - .05, t[2] + .06);
                    if (faz === 'espada' && x < 0) b.em({ x: t[0], y: t[1], z: t[2], i: .75 }, () => b.em({ y: -.13 }, () => L.espada(b, 1.05)));
                    if (faz === 'punhos') { b.bola(.075, '#7fd4ff', X.luz, t[0], t[1], t[2] + .03, [1, 1, 1], 9); b.fogo(...[t[0], t[1], t[2] + .03], .42, 2, [.25, .6, 1]); }
                }
                if (faz === 'livro') b.em({ y: 1.15, z: .37, i: -.5 }, () => b.caixa(.3, .025, .2, '#6b2b25', X.livro).caixa(.27, .012, .18, '#efe6cb', X.liso, 0, .025));
            });
        });
    }) || b;
    L.gato = (b, o = {}) => b.balanca(() => {
        const pelo = o.pelo || '#7d7f8c', claro = '#d9d4cc', roupa = o.roupa || '#4a2f73';
        b.gente++;
        for (const x of [-.09, .09]) { b.cano([[x, .5, 0], [x * 1.2, .28, .06], [x * 1.1, .06, -.01]], [.075, .055, .04], pelo, X.pano); b.bola(.05, claro, X.pano, x * 1.1, .04, .04, [.9, .7, 1.7], 8); }
        b.torno([[.19, .34], [.165, .55], [.17, .8], [.12, .96], [.05, 1.02]], 14, roupa, X.pano, 0, 0, 0, true); b.torno([[.172, .55], [.178, .58], [.17, .62]], 14, LATAO, X.ouro);
        b.bola(.15, pelo, X.pano, 0, 1.13, .02, [1.08, .92, .95], 14); b.bola(.06, claro, X.pano, 0, 1.085, .145, [1.2, .75, .7], 9); b.bola(.016, '#d98a8a', X.liso, 0, 1.115, .19, [1.2, .8, .8], 6);
        for (const x of [-1, 1]) { b.em({ x: x * .09, y: 1.22, z: 0, r: -x * .22 }, () => b.torno([[.055, 0], [.03, .08], [0, .14]], 6, pelo, X.pano).torno([[.032, .01], [0, .1]], 5, '#d99a9a', X.pano, 0, 0, .025)); b.bola(.026, '#a6f06a', X.luz, x * .06, 1.155, .143, [1, 1.1, .5], 8); b.bola(.012, '#11140f', X.liso, x * .06, 1.155, .158, [.5, 1.6, .5], 6); for (const y of [0, .025]) b.cano([[x * .05, 1.08 + y * .5, .17], [x * .2, 1.07 + y * 1.6, .13]], .0025, '#f2efe8', X.liso, 3); b.cano([[x * .13, .88, 0], [x * .27, .86, .15], [x * .25, 1.02, .33]], [.05, .042, .035], roupa, X.pano); b.bola(.042, claro, X.pano, x * .25, 1.03, .35, [1, 1, 1], 8); }
        b.cano([[0, .45, -.13], [.05, .3, -.36], [.16, .42, -.55], [.14, .68, -.56], [.05, .78, -.5]], [.04, .042, .04, .034, .02], pelo, X.pano, 7);
        for (const [x, c] of [[-.25, [.45, 1, .5]], [.25, [.8, .5, 1]]]) { b.bola(.055, c.map(v => v * 255), X.luz, x, 1.2, .37, [1, 1, 1], 9); b.fogo(x, 1.2, .37, .24, 2, c); }
    }) || b;

    // ---------- andar: uma grade de um palmo, com folga para o corpo
    const PALMO = A.PALMO = .25, FOLGA = .27;
    const noRetangulo = (q, x, z, f) => { const dx = x - q.x, dz = z - q.z, u = dx * cos(q.g) - dz * sin(q.g), v = dx * sin(q.g) + dz * cos(q.g); return abs(u) < q.l / 2 + f && abs(v) < q.p / 2 + f; };
    A.chaoDe = (b, x, z) => { let h = b.relevo ? b.relevo(x, z) : 0; for (const q of b.pisos) if (q.h > h && noRetangulo(q, x, z, 0)) h = q.h; return h; };
    A.andavel = b => {
        const { l, p, dentro } = b.sala, nx = Math.ceil(l / PALMO) + 1, nz = Math.ceil(p / PALMO) + 1, x0 = -(nx - 1) * PALMO / 2, z0 = -(nz - 1) * PALMO / 2, livre = new Uint8Array(nx * nz), alto = new Float32Array(nx * nz);
        const cabe = (x, z) => [[FOLGA, 0], [-FOLGA, 0], [0, FOLGA], [0, -FOLGA]].every(([i, j]) => dentro(x + i, z + j)) && !b.barras.some(q => noRetangulo(q, x, z, FOLGA));
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * PALMO, z = z0 + j * PALMO; livre[j * nx + i] = cabe(x, z) ? 1 : 0; alto[j * nx + i] = A.chaoDe(b, x, z); }
        const casa = (x, z) => { const i = Math.round((x - x0) / PALMO), j = Math.round((z - z0) / PALMO); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i; }, xz = k => [x0 + k % nx * PALMO, z0 + floor(k / nx) * PALMO];
        // Só vale o que se alcança a pé desde a porta.
        const passo = (a, c) => livre[c] && abs(alto[a] - alto[c]) < .45, VIZ = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
        const vizinhos = (k, f) => { const i = k % nx, j = floor(k / nx); for (const [di, dj] of VIZ) { const u = i + di, v = j + dj; if (u < 0 || v < 0 || u >= nx || v >= nz) continue; const c = v * nx + u; if (passo(k, c) && (!di || !dj || passo(k, j * nx + u) && passo(k, v * nx + i))) f(c, di && dj ? 1.414 : 1); } };
        const perto = (x, z, lista) => { let m = -1, d = 1e9; for (let k = 0; k < nx * nz; k++) if (lista[k]) { const [a, c] = xz(k), q = hypot(a - x, c - z); if (q < d) { d = q; m = k; } } return m; };
        const inicio = perto(b.entrada[0], b.entrada[1], livre), chega = new Uint8Array(nx * nz), fila = [inicio];
        chega[inicio] = 1;
        while (fila.length) vizinhos(fila.pop(), c => { if (!chega[c]) { chega[c] = 1; fila.push(c); } });
        const podeIr = (x, z) => { const k = casa(x, z); return k >= 0 && chega[k] === 1; };
        const reto = (a, c) => { const d = hypot(c[0] - a[0], c[1] - a[1]), n = Math.ceil(d / .1); let h = A.chaoDe(b, ...a); for (let i = 1; i <= n; i++) { const x = a[0] + (c[0] - a[0]) * i / n, z = a[1] + (c[1] - a[1]) * i / n, y = A.chaoDe(b, x, z); if (!podeIr(x, z) || abs(y - h) > .45) return false; h = y; } return true; };
        // Caminho a pé até o ponto livre mais próximo do pedido.
        const rota = (de, ate) => {
            const a = perto(...de, chega), z = perto(...ate, chega), custo = new Float32Array(nx * nz).fill(1e9), veio = new Int32Array(nx * nz).fill(-1), [ax, az] = xz(z), baldes = [[a]];
            custo[a] = 0;
            for (let t = 0; t < baldes.length; t++) for (const k of baldes[t] || []) { if (k === z) { t = baldes.length; break; } if (floor((custo[k] + est(k)) * 2 - base()) > t + 1) continue; vizinhos(k, (c, q) => { if (custo[k] + q < custo[c] - 1e-4) { custo[c] = custo[k] + q; veio[c] = k; const f = max(t, floor((custo[c] + est(c)) * 2 - base())); (baldes[f] ||= []).push(c); } }); }
            function est(k) { const [x, y] = xz(k); return hypot(x - ax, y - az) / PALMO; }
            function base() { return est(a) * 2; }
            const volta = [];
            for (let k = z; k >= 0; k = veio[k]) volta.unshift(xz(k));
            const reta = [de];
            for (let i = 0; i < volta.length;) { let j = volta.length - 1; while (j > i && !reto(reta[reta.length - 1], volta[j])) j--; reta.push(volta[j]); i = j + 1; }
            return reta.slice(1);
        };
        return { podeIr, rota, alcanca: chega.reduce((n, v) => n + v, 0) * PALMO * PALMO, xz, casa };
    };
})(typeof window === 'undefined' ? globalThis : window);
