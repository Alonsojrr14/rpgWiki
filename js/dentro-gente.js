// A gente dos interiores com os personagens prontos (js/modelos.js): escolhe corpo, roupa, cabelo e movimento, junta todos em poucas malhas e move os ossos.
// Sem os modelos, continua a gente desenhada em js/dentro-pecas.js. Ninguém aqui é personagem da história: quem tem nome é o ponto que a sala mostra.
(function (raiz) {
    const A = raiz.Aedros, X = A.MATERIAS, L = A.PECAS_DE_DENTRO, tom = A.tomDe;
    const { PI, sin, cos, min, max, floor, hypot, abs, round } = Math;
    const PELES = ['#e3b48f', '#c98f66', '#a86f4a', '#7c4e33', '#f0c9a8', '#8f5f40'], CABELOS = ['#2a1d17', '#4a2f1e', '#7a4f2a', '#8f8a85', '#b98a4a', '#1a1716', '#803c22'], PANOS = ['#8a4a42', '#4f6d84', '#6f824c', '#a8854c', '#66567e', '#9a7a5c', '#4a7066', '#b89470', '#c9bda4', '#7a5a45'];
    // Em cima da cintura e embaixo dela. pausa: segundos parado entre uma vez e outra.
    const JEITOS = {
        parado: ['parado', 'parado'], conversa: ['conversa', 'conversa'], bracos: ['bracos', 'bracos'], apoio: ['apoio', 'apoio'], caneca: ['bebe', 'parado', 4], martelo: ['martelo', 'parado', .15], espada: ['espada', 'espada'], livro: ['carrega', 'parado'], punhos: ['guarda', 'guarda', 2.2], conjura: ['conjura', 'conjura'], 'conjura-parado': ['conjura', 'parado'], reza: ['reza', 'parado'],
        'senta-parado': ['senta', 'senta'], 'senta-conversa': ['senta-conversa', 'senta-conversa'], 'senta-caneca': ['bebe', 'senta', 5], 'senta-livro': ['carrega', 'senta'], 'senta-conjura': ['conjura', 'senta'], 'senta-reza': ['reza', 'senta'], 'senta-martelo': ['martelo', 'senta', .3]
    };
    const antiga = L.gente;
    L.gente = (b, o = {}) => {
        if (!A.MODELOS?.gente) return antiga(b, o);
        const senta = o.pose === 'senta', faz = o.faz || 'solta', homem = o.homem ?? (o.barba || o.bigode ? true : o.longo ? b.acaso() < .15 : b.acaso() < .5), s = homem ? 'm' : 'f', veste = Boolean(o.veste || o.capuz), cota = !veste && !o.avental && Boolean(o.guarda);
        let jeito = faz === 'solta' ? (senta ? 'parado' : b.um(['parado', 'conversa', 'bracos'])) : faz === 'mesa' ? b.um(['conversa', 'parado']) : faz;
        if (veste && jeito === 'conjura') jeito = 'conjura-parado';
        if (senta) jeito = `senta-${JEITOS[`senta-${jeito}`] ? jeito : 'parado'}`;
        // O rosto, a pele e o cabelo: cinco rostos por sexo (jovem, mais velho, negro, asiático e mestiço), cinco peles, e o fio na cor pedida.
        const cab = o.cabelo || b.um(CABELOS), n16 = (c, i) => parseInt(c.slice(i, i + 2), 16), claro = n16(cab, 1) - n16(cab, 5) > 55, tomPele = o.pele || b.um(claro ? PELES.slice(0, 3) : PELES), verde = n16(tomPele, 3) > n16(tomPele, 1), escura = !verde && n16(tomPele, 1) < 150, grisalho = abs(parseInt(cab.slice(1, 3), 16) - parseInt(cab.slice(5, 7), 16)) < 45 && parseInt(cab.slice(1, 3), 16) > 110, velho = grisalho || (!o.cabelo && b.acaso() < .25), r = o.rosto || (escura ? b.um(['c', 'c', 'e']) : velho ? 'b' : b.um(['a', 'a', 'd', 'e']));
        const foto = `pele-${s}-${escura ? 5 : velho ? (homem && grisalho ? 4 : 3) : homem ? b.um([1, 2]) : /^#[89a-f]/.test(cab) && parseInt(cab.slice(3, 5), 16) < 90 ? 4 : b.um([1, 2])}`;
        const fio = o.penteado || (homem ? (o.longo ? 'medio' : b.um(['short02', 'curto', 'short04', 'curto', 'medio'])) : b.um(['liso', 'tranca', 'rabo', 'coque', 'cacho']));
        const pecas = [`cabeca-${s}-${r}`, `maos-${s}`, `${cota ? 'cota' : veste ? 'habito' : homem ? o.traje || (o.avental ? 'camisa' : b.um(['camisa', 'tunica', 'tunica'])) : o.traje || b.um(['vestido', 'vestido', 'blusa'])}-${s}`];
        if (o.capuz) pecas.push(`gorro-${s}`); else { pecas.push(`${fio}-${s}-${r}`); if (veste) pecas.push(`gola-${s}`); }
        if ((o.barba || o.bigode || (homem && b.acaso() < .3)) && homem) pecas.push(`barba-m-${r}`);
        const e = o.s || b.entre(.96, 1.04);
        b.gente++;
        b.em({ s: e }, () => {
            const M = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(v => b.onde(...v)), O = b.onde(0, 0, 0);
            b.pessoas.push({ sexo: s, pecas, jeito, fase: b.acaso() * 9, roda: b.entre(.85, 1.1), pele: foto, olho: !escura && b.acaso() < .4 ? 'olho-claro' : 'olho', tom: verde ? '#' + [1, 3, 5].map((i, k) => min(255, round(n16(tomPele, i) * [1.15, 1.4, 1.3][k])).toString(16).padStart(2, '0')).join('') : '#ffffff', cabelo: cab, espectro: Boolean(o.espectro), roupa: o.roupa || b.um(PANOS), capuz: o.capuz || null, estampa: b.acaso(), traz: { caneca: ['Mug', .13], martelo: ['martelo'], espada: ['Sword_Bronze', 1.1], livro: ['Book_7', .3] }[faz] || null, magia: faz === 'punhos' ? [.25, .6, 1] : faz === 'conjura' && !senta ? o.magia || b.um([[.45, 1, .5], [.8, .5, 1], [1, .75, .3]]) : null, olha: !/reza|livro|apoio|martelo|espada/.test(jeito), fala: /conversa/.test(jeito) ? 1 : 0, dorme: /reza/.test(jeito), giro: [0, 0], m: [0, 1, 2].flatMap(i => [M[0][i] - O[i], M[1][i] - O[i], M[2][i] - O[i], O[i]]) });
            // O avental não veio pronto: é um pano preso nos ossos, feito em panoDaRoupa.
            const eu = b.pessoas.at(-1);
            if (o.avental) (eu.panos ||= []).push(['avental', o.avental]);
        });
        return b;
    };
    // O gato da Ordem: a mesma ossada e os mesmos movimentos, com cabeça, patas e cauda de gato.
    const gatoAntigo = L.gato;
    L.gato = (b, o = {}) => {
        if (!A.MODELOS?.gente?.modelos['gato-cabeca']) return gatoAntigo(b, o);
        b.gente++;
        b.em({ s: o.s || .8 }, () => {
            const O = b.onde(0, 0, 0), M = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(v => b.onde(...v));
            b.pessoas.push({ sexo: 'm', gato: true, pecas: ['gato-cabeca', 'gato-corpo', 'habito-m', 'gola-m'], jeito: 'conjura-parado', fase: 1.3, roda: .9, pele: 'pele-m-1', olho: 'olho', tom: '#ffffff', cabelo: '#ffffff', espectro: false, roupa: o.roupa || '#5a3f8c', capuz: null, estampa: 0, traz: null, magia: [.55, 1, .5], magia2: [.8, .5, 1], olha: true, fala: 0, dorme: false, giro: [0, 0], m: [0, 1, 2].flatMap(i => [M[0][i] - O[i], M[1][i] - O[i], M[2][i] - O[i], O[i]]) });
        });
        return b;
    };

    // ---------- os ossos. Giro em quaternion [x, y, z, w]; a conta é a mesma do esqueleto que veio com os modelos.
    const mul = (r, o, a, p, b, q) => { const [ax, ay, az, aw] = [a[p], a[p + 1], a[p + 2], a[p + 3]], [bx, by, bz, bw] = [b[q], b[q + 1], b[q + 2], b[q + 3]]; r[o] = aw * bx + ax * bw + ay * bz - az * by; r[o + 1] = aw * by - ax * bz + ay * bw + az * bx; r[o + 2] = aw * bz + ax * by - ay * bx + az * bw; r[o + 3] = aw * bw - ax * bx - ay * by - az * bz; };
    const girar = (q, i, x, y, z) => { const [a, b, c, w] = [q[i], q[i + 1], q[i + 2], q[i + 3]], t = 2 * (b * z - c * y), u = 2 * (c * x - a * z), v = 2 * (a * y - b * x); return [x + w * t + b * v - c * u, y + w * u + c * t - a * v, z + w * v + a * u - b * t]; };
    function esqueleto(G) {
        const n = G.ossos.length, pais = G.pais, embaixo = G.ossos.map(o => /^(root|pelvis|thigh|calf|foot|ball)/.test(o));
        const corpo = s => { const { giro, onde } = G[s], q = new Float32Array(n * 4), t = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const p = pais[i]; if (p < 0) { q.set(giro.slice(0, 4)); t.set(onde.slice(0, 3)); continue; } mul(q, i * 4, q, p * 4, giro, i * 4); const v = girar(q, p * 4, onde[i * 3], onde[i * 3 + 1], onde[i * 3 + 2]); for (let k = 0; k < 3; k++) t[i * 3 + k] = v[k] + t[p * 3 + k]; } return { onde, q, t }; };
        const PESCOCO = G.ossos.indexOf('neck_01'), CABECA = G.ossos.indexOf('Head'), olhar = new Float32Array(4), C = { m: corpo('m'), f: corpo('f') }, PV = G.ossos.indexOf('pelvis'), q = new Float32Array(n * 4), t = new Float32Array(n * 3), l = new Float32Array(4), s = new Float32Array(4), inv = new Float32Array(4);
        const quadro = (c, seg, volta) => { const D = (c.n - 1) / G.fps, u = volta ? seg % D : min(seg, D), f = max(0, u) * G.fps, i = min(c.n - 2, floor(f)); return [i, f - i]; };
        // Escreve em saida (12 números por osso) a matriz que leva o corpo do descanso até a pose.
        const pose = (sexo, jeito, seg, saida, de, giro) => {
            const [cima, baixo, pausa] = JEITOS[jeito], a = G.clipe(cima), z = G.clipe(baixo), R = C[sexo], Da = (a.n - 1) / G.fps;
            const [ia, fa] = quadro(a, pausa ? min(seg % (Da + pausa), Da) : seg, !pausa), [iz, fz] = quadro(z, baixo === cima && pausa ? min(seg % (Da + pausa), Da) : seg, !(baixo === cima && pausa));
            for (let i = 0; i < n; i++) {
                const c = embaixo[i] ? z : a, k = ((embaixo[i] ? iz : ia) * n + i) * 4, f = embaixo[i] ? fz : fa, w = n * 4;
                for (let j = 0; j < 4; j++) l[j] = c.giros[k + j] * (1 - f) + c.giros[k + w + j] * f;
                const h = hypot(l[0], l[1], l[2], l[3]) || 1; for (let j = 0; j < 4; j++) l[j] /= h;
                const p = pais[i];
                if (p < 0) { q.set(l, 0); t.set([0, 0, 0], 0); }
                else {
                    mul(q, i * 4, q, p * 4, l, 0);
                    let x = R.onde[i * 3], y = R.onde[i * 3 + 1], e = R.onde[i * 3 + 2];
                    if (i === PV) { const g = r => (z.pelve[iz * 3 + r] * (1 - fz) + z.pelve[iz * 3 + 3 + r] * fz) / 8000, prop = hypot(x, y, e) / hypot(...G.descanso); [x, y, e] = [g(0) * prop, g(1) * prop, g(2) * prop]; }
                    const v = girar(q, p * 4, x, y, e); for (let j = 0; j < 3; j++) t[i * 3 + j] = v[j] + t[p * 3 + j];
                    // Quem olha para a visita vira um pouco o pescoço e o resto com a cabeça.
                    if (giro && (i === PESCOCO || i === CABECA)) { const k = i === CABECA ? .3 : .2, a = giro[0] * k, c = giro[1] * k; olhar[0] = cos(a) * sin(c); olhar[1] = sin(a) * cos(c); olhar[2] = -sin(a) * sin(c); olhar[3] = cos(a) * cos(c); mul(s, 0, olhar, 0, q, i * 4); q.set(s, i * 4); }
                }
                inv[0] = -R.q[i * 4]; inv[1] = -R.q[i * 4 + 1]; inv[2] = -R.q[i * 4 + 2]; inv[3] = R.q[i * 4 + 3];
                mul(s, 0, q, i * 4, inv, 0);
                const [bx, by, bz, bw] = s, d = girar(s, 0, R.t[i * 3], R.t[i * 3 + 1], R.t[i * 3 + 2]), o = de + i * 12;
                saida[o] = 1 - 2 * (by * by + bz * bz); saida[o + 1] = 2 * (bx * by - bz * bw); saida[o + 2] = 2 * (bx * bz + by * bw); saida[o + 3] = t[i * 3] - d[0];
                saida[o + 4] = 2 * (bx * by + bz * bw); saida[o + 5] = 1 - 2 * (bx * bx + bz * bz); saida[o + 6] = 2 * (by * bz - bx * bw); saida[o + 7] = t[i * 3 + 1] - d[1];
                saida[o + 8] = 2 * (bx * bz - by * bw); saida[o + 9] = 2 * (by * bz + bx * bw); saida[o + 10] = 1 - 2 * (bx * bx + by * by); saida[o + 11] = t[i * 3 + 2] - d[2];
            }
            return { q, t };
        };
        return { n, pose, osso: nome => G.ossos.indexOf(nome) };
    }

    // A saia e o avental: anéis em volta das pernas em descanso, cada ponto puxado pela cintura em cima e pela coxa e pela canela do seu lado embaixo.
    const panos = {};
    function panoDaRoupa(G, qual, sexo) {
        const k = qual + sexo;
        if (panos[k]) return panos[k];
        const saia = qual === 'saia', E = nome => G.ossos.indexOf(nome), [PV, CL, CR, KL, KR] = ['pelvis', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r'].map(E), NA = saia ? 28 : 12, alturas = saia ? [1.09, 1.04, .97, .88, .74, .58, .42, .26, .1] : [1.13, 1.04, .95, .84, .72, .6, .5], pos = [], nor = [], osso = [], peso = [], idx = [], pq = sexo === 'f' ? .92 : 1;
        for (const y of alturas) { const t = max(0, min(1, (1.04 - y) / .94)), rx = (saia ? .185 + .095 * t ** .7 : .2 + .05 * t) * pq, rz = (saia ? .15 + .09 * t ** .7 : .172 + .05 * t) * pq; for (let i = 0; i <= NA; i++) {
            const g = saia ? i / NA * 2 * PI : (i / NA - .5) * 2, dobra = saia ? 1 + .035 * t * sin(g * 7) : 1, x = sin(g) * rx * dobra, z = cos(g) * rz * dobra + .01, h = hypot(sin(g) / rx, cos(g) / rz);
            pos.push(x, y, z); nor.push(sin(g) / rx / h * 120, 18, cos(g) / rz / h * 120);
            const desce = max(0, min(1, (1.0 - y) / .3)) * .85, lado = max(0, min(1, .5 + x / .3)), abaixo = max(0, min(1, (.6 - y) / .25)), c = desce * (1 - abaixo), n = desce * abaixo, w = [c * lado, c * (1 - lado), n * lado, n * (1 - lado)].map(v => Math.round(v * 255));
            // Só quatro ossos por ponto: a cintura entra no lugar do menor.
            const l = [[CL, w[0]], [CR, w[1]], [KL, w[2]], [KR, w[3]]].sort((p, q) => q[1] - p[1]).slice(0, 3), resto = 255 - l.reduce((q, v) => q + v[1], 0); l.push([PV, resto]); for (const [o, v] of l) { osso.push(o); peso.push(v); }
        } }
        for (let j = 0; j + 1 < alturas.length; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, d = a + NA + 1; idx.push(a, d, a + 1, a + 1, d, d + 1); }
        const n = pos.length / 3;
        return panos[k] = { n, t: idx.length, pos: new Float32Array(pos), nor: new Int8Array(nor), uv: new Float32Array(n * 2).map((_, i) => pos[(i >> 1) * 3 + i % 2]), osso: new Uint8Array(osso), peso: new Uint8Array(peso), idx: new Uint16Array(idx) };
    }

    // O maior passo de um ponto do rosto ao piscar ou falar, em metros.
    const GESTO = A.GESTO_DO_ROSTO = .03;
    // Junta a gente de uma sala: uma malha por pele, os ossos de todos numa tabela só.
    A.juntarGente = pessoas => {
        const G = A.MODELOS?.gente;
        if (!G || !pessoas.length) return null;
        const E = esqueleto(G), por = new Map(), hex = c => typeof c === 'string' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : c;
        pessoas.forEach((p, k) => { for (const nome of p.pecas) for (const [peca, o] of G.modelos[nome]?.m || []) { const pele = p.espectro ? 'espectro' : peca === 'pele' ? p.pele : peca === 'olho' ? p.olho : peca; if (p.espectro && /^(sobr|cilio)/.test(peca)) continue; const cor = pele.startsWith('pele') ? p.tom : pele.startsWith('olho') ? '#ffffff' : /^(fio|sobrancelha|cilio)/.test(pele) ? p.cabelo : (nome.startsWith('gorro') && p.capuz) || p.roupa, g = por.get(pele) || por.set(pele, { pele, n: 0, t: 0, de: [] }).get(pele); g.n += o.n; g.t += o.t; g.de.push([k + (p.fala ? .2 : p.dorme ? .4 : 0), o.dono.malha(o), hex(cor), /^pel[eo]/.test(pele) && /cabeca/.test(nome) && p.pecas.some(q => q.startsWith('habito')) ? (p.sexo === 'm' ? 1.512 : 1.428) : 0]); } });
        pessoas.forEach((p, k) => { for (const [qual, cor] of p.panos || []) { const o = panoDaRoupa(G, qual, p.sexo), g = por.get('pano') || por.set('pano', { pele: 'pano', n: 0, t: 0, de: [] }).get('pano'); g.n += o.n; g.t += o.t; g.de.push([k, o, hex(cor)]); } });
        const malhas = [...por.values()].map(g => {
            const pos = new Float32Array(g.n * 3), nor = new Int8Array(g.n * 4), uv = new Float32Array(g.n * 2), cor = new Uint8Array(g.n * 4), osso = new Uint8Array(g.n * 4), peso = new Uint8Array(g.n * 4), dono = new Float32Array(g.n), mexe = g.de.some(q => q[1].mexe) ? new Int8Array(g.n * 8) : null, idx = g.n > 65535 ? new Uint32Array(g.t) : new Uint16Array(g.t);
            let v = 0, t = 0;
            for (const [k, o, c, gola] of g.de) { pos.set(o.pos, v * 3); uv.set(o.uv, v * 2); osso.set(o.osso, v * 4); peso.set(o.peso, v * 4); dono.fill(k, v, v + o.n); for (let i = 0; i < o.n; i++) { nor.set([o.nor[i * 3], o.nor[i * 3 + 1], o.nor[i * 3 + 2], 0], (v + i) * 4); if (o.cor) cor.set([o.cor[i * 3], o.cor[i * 3 + 1], o.cor[i * 3 + 2], 255], (v + i) * 4); else cor.set([...c, 255], (v + i) * 4); if (o.mexe) for (let j = 0; j < 6; j++) mexe[(v + i) * 8 + j + (j > 2 ? 1 : 0)] = max(-127, min(127, o.mexe[i * 6 + j] * o.em / GESTO)); } for (let i = 0; i < o.idx.length; i++) idx[t + i] = v + o.idx[i];
                // O hábito é fechado no pescoço: a pele que fica embaixo dele não se desenha, senão fura o pano quando o braço levanta.
                if (gola) for (let i = 0; i < o.idx.length; i += 3) if ([0, 1, 2].every(j => { const a = o.idx[i + j] * 3; return o.pos[a + 1] < gola + .036 * min(1, abs(o.pos[a]) / .07); })) idx[t + i + 1] = idx[t + i + 2] = idx[t + i];
                v += o.n; t += o.idx.length; }
            return { pele: g.pele, pos, nor, uv, cor, osso, peso, dono, mexe, idx };
        });
        const tabela = new Float32Array(pessoas.length * E.n * 12), local = new Float32Array(E.n * 12), maos = ['hand_r', 'hand_l'].map(E.osso);
        // Com muita gente, cada quadro move só uma parte, em rodízio.
        let vez = 0;
        const cabeca = A.MODELOS.gente.ossos.indexOf('Head');
        const mover = (seg, todos, visita) => { const partes = todos ? 1 : max(1, Math.ceil(pessoas.length / 7)); vez++; pessoas.forEach((p, k) => {
            if (k % partes !== vez % partes) return;
            const m = p.m, de = k * E.n * 12;
            // A visita perto chama o olhar; longe ou atrás, a cabeça volta ao lugar, devagar.
            let quer = [0, 0];
            if (visita && p.olha) { const x = visita[0] - m[3], y = visita[1] - m[7], z = visita[2] - m[11], d = hypot(x, z), e2 = m[0] * m[0] + m[4] * m[4] + m[8] * m[8], lx = (x * m[0] + y * m[4] + z * m[8]) / e2, lz = (x * m[2] + y * m[6] + z * m[10]) / e2, g = Math.atan2(lx, lz); if (d < 5 && d > .3 && abs(g) < 1.5) quer = [max(-1, min(1, g)), max(-.35, min(.4, Math.atan2((p.rosto ? p.rosto[1] : m[7] + 1.6) - visita[1], d)))]; }
            for (let j = 0; j < 2; j++) p.giro[j] += (quer[j] - p.giro[j]) * (todos ? 1 : .06 * partes);
            const r = E.pose(p.sexo, p.jeito, seg * p.roda + p.fase, local, 0, p.olha ? p.giro : null);
            for (let i = 0; i < E.n * 12; i += 12) for (let a = 0; a < 3; a++) for (let c = 0; c < 4; c++) tabela[de + i + a * 4 + c] = m[a * 4] * local[i + c] + m[a * 4 + 1] * local[i + 4 + c] + m[a * 4 + 2] * local[i + 8 + c] + (c === 3 ? m[a * 4 + 3] : 0);
            // Onde está o meio do rosto, na sala: é de lá que a pessoa olha.
            { const v = girar(r.q, cabeca * 4, 0, .09, 0), l = [0, 1, 2].map(j => r.t[cabeca * 3 + j] + v[j]); p.rosto = [0, 1, 2].map(j => m[j * 4] * l[0] + m[j * 4 + 1] * l[1] + m[j * 4 + 2] * l[2] + m[j * 4 + 3]); }
            if (p.traz) { const mao = maos[p.traz[0] === 'Mug' ? 1 : 0]; p.mao = { q: [...r.q.subarray(mao * 4, mao * 4 + 4)], t: [...r.t.subarray(mao * 3, mao * 3 + 3)] }; }
            // A magia sai da palma: um palmo adiante do pulso.
            if (p.magia) p.maos = maos.map(o => { const v = girar(r.q, o * 4, 0, .11, 0), l = [0, 1, 2].map(j => r.t[o * 3 + j] + v[j]); return [0, 1, 2].map(j => m[j * 4] * l[0] + m[j * 4 + 1] * l[1] + m[j * 4 + 2] * l[2] + m[j * 4 + 3]); });
        }); };
        mover(0, true);
        // A sombra é tirada uma vez só, com cada um como está ao abrir.
        const sombra = () => { const pos = [], idx = []; for (const g of malhas) { const base = pos.length / 3; for (let i = 0; i < g.dono.length; i++) { const P = [0, 0, 0]; for (let j = 0; j < 4; j++) { const w = g.peso[i * 4 + j] / 255; if (!w) continue; const o = (floor(g.dono[i] + .5) * E.n + g.osso[i * 4 + j]) * 12; for (let a = 0; a < 3; a++) P[a] += w * (tabela[o + a * 4] * g.pos[i * 3] + tabela[o + a * 4 + 1] * g.pos[i * 3 + 1] + tabela[o + a * 4 + 2] * g.pos[i * 3 + 2] + tabela[o + a * 4 + 3]); } pos.push(...P); } for (const i of g.idx) idx.push(base + i); } return { pos: new Float32Array(pos), idx: new Uint32Array(idx) }; };
        return { malhas, tabela, ossos: E.n, mover, sombra, pessoas };
    };
})(typeof window === 'undefined' ? globalThis : window);
