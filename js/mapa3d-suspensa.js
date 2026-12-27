// Edimos no mapa em 3D: a cidade suspensa no vão da cratera. Roda na oficina (Web Worker), sem a Three.js.
// Primeira parte: pega a planta de sempre (js/planta.js) e a parte em plataformas, com vãos entre elas. Rua que cruza um vão vira ponte.
// Segunda parte: o que segura a cidade. Pilares que sobem do fundo, arcos, pontes de casas, a espiral na parede, guindastes e cabos.
// Está nos livros: a cidade dentro da cratera, as pontes que servem de estrada, as escadarias, os níveis e os doze guindastes. O desenho das peças é da página.
(function () {
    const A = self.Aedros, G = A.geometria, F = A.FORMA_3D;
    const { PI, sin, cos, min, max, hypot, atan2, abs, floor, round, ceil, sqrt } = Math;
    const { malha, canteiro, FEITIOS, MATERIA: P, tinta, acaso } = A.obras3D.pecas, { liso, ruido } = F, C = F.CRATERA;
    const grau = PI / 180;

    // Cada pedaço da cidade principal, em volta do meio: do norte para o oeste, sempre descendo. É a Ladeira dos Quatro Níveis.
    const EM_ESPIRAL = Array.from({ length: 8 }, (_, i) => ({ a: (-108 + i * 45) * grau, h: 2.4 - i * .72 }));

    // ---------- a planta em plataformas. Tudo em metros da planta; s é quanto vale um metro no mapa.
    A.suspender = (planta, chave, s) => {
        const R = planta.R, cidade = planta.solos.length > 0, capital = chave.endsWith('/edimos'), rio = planta.rio;
        planta.muros = []; planta.torres = []; planta.aguas = []; planta.costas = []; planta.pontes = []; planta.piers = []; planta.campos = []; planta.rio = null;

        // Lugar de fora da cidade vem para um mirante perto dela: em volta não há chão.
        for (const p of planta.pinos) {
            const d = hypot(...p.p), k = R * 1.13 / d;
            if (d > R * 1.13) { p.p = [p.p[0] * k, p.p[1] * k]; p.frente = [p.p[0] * .94, p.p[1] * .94]; if (p.casa) { p.casa.pino = null; p.casa = null; } }
        }
        const sedes = capital ? [{ p: [0, 0], h: .5 }, ...EM_ESPIRAL.map(q => ({ p: G.polar(R * .64, q.a), h: q.h }))]
            : cidade ? [{ p: [0, 0], h: 0 }, ...[0, 1, 2, 3].map(i => ({ p: G.polar(R * .62, (i * 90 + acaso(R, 3) * 90) * grau), h: [.42, .16, -.2, -.42][i] }))] : [{ p: [0, 0], h: 0 }];
        for (const q of sedes) q.h /= s;
        const VAZIO = !cidade ? 0 : capital ? 25 : 11, RAMPA = capital ? 50 : 26, DEMAIS = 1.7 / s;
        const torta = p => (ruido(p[0] / 70 + 3, p[1] / 70) - .5) * (capital ? 60 : 34);
        // As duas sedes mais perto do ponto, e quanto falta até a divisa entre elas.
        const entre = p => {
            let a = null, b = null;
            for (const q of sedes) { const d = hypot(q.p[0] - p[0], q.p[1] - p[1]) + (q === sedes[0] ? torta(p) : 0); if (!a || d < a.d) { b = a; a = { q, d }; } else if (!b || d < b.d) b = { q, d }; }
            return { a: a.q, b: b?.q || a.q, folga: b ? (b.d - a.d) / 2 : 1e4 };
        };
        // Vila de encosta sobe em patamares para o lado da parede.
        const degrau = !cidade && planta.vias.find(v => v.nivel !== undefined)?.nivel, passo = 30, sobe = .16 / s;
        const altura = p => {
            if (degrau !== undefined && degrau !== false) { const u = (p[0] * cos(degrau) + p[1] * sin(degrau)) / passo, i = floor(u + .5); return (i + liso(.3, .5, u - i) - (u - i < -.3 ? 1 - liso(-.5, -.3, u - i) : 0)) * sobe; }
            const { a, b, folga } = entre(p);
            if (folga > RAMPA || abs(a.h - b.h) > DEMAIS) return a.h;
            return a.h + (b.h - a.h) * .5 * (1 - folga / RAMPA);
        };

        // Casa em cima do vão sai, menos a que tem nome ou serviço: essa ganha o chão dela.
        const naBeira = cidade ? beiras(planta.solos) : null;
        const cheio = p => { const e = entre(p); return min(naBeira(p) + 5, e.folga - VAZIO); };
        if (cidade) planta.casas = planta.casas.filter(c => c.pino || cheio(c.c) > 3);
        if (rio) planta.casas = planta.casas.filter(c => c.pino || G.naLinha(c.c, rio.linha).d > rio.larg);

        // ---------- o tabuleiro: um campo que vale mais que zero onde há chão
        const longe = cidade ? planta.solos.reduce((m, s) => s.p.reduce((v, p) => max(v, abs(p[0]), abs(p[1])), m), 0) + 14 : 0;
        const n = capital ? 160 : cidade ? 112 : 72, meia = max(R * 1.27, min(longe, R * 1.7)), k = 2 * meia / n, campo = new Float32Array((n + 1) ** 2), em = i => i * k - meia;
        for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) campo[j * (n + 1) + i] = cidade ? cheio([em(i), em(j)]) : -60;
        const juntar = (a, b, raio, serve) => {
            const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy || 1, L = raio + k * 2;
            for (let j = max(0, floor((min(a[1], b[1]) - L + meia) / k)); j <= min(n, (max(a[1], b[1]) + L + meia) / k); j++) for (let i = max(0, floor((min(a[0], b[0]) - L + meia) / k)); i <= min(n, (max(a[0], b[0]) + L + meia) / k); i++) {
                const x = em(i), y = em(j), t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / q)), v = raio - hypot(a[0] + dx * t - x, a[1] + dy * t - y), o = j * (n + 1) + i;
                if (v > campo[o] && (!serve || serve([x, y]))) campo[o] = v;
            }
        };
        const largo = max(k * .95, 5), passa = p => { const { a, b, folga } = entre(p); return folga > RAMPA || abs(a.h - b.h) <= DEMAIS; };
        for (const v of planta.vias) v.linha.forEach((b, i) => {
            const a = v.linha[i - 1] || (v.classe === 'praca' ? v.linha[v.linha.length - 1] : null);
            if (!a || hypot(...a) > R * 1.16 || hypot(...b) > R * 1.16 || !passa(a) || !passa(b) || !passa(G.entre(a, b, .5))) return;
            juntar(a, b, (v.larg || 5) / 2 + largo * .55 + (cidade ? 0 : 3), passa);
        });
        for (const v of planta.vias) if (v.classe === 'praca') { const c = G.centro(v.linha); juntar(c, c, sqrt(abs(G.area(v.linha)) / PI) + 7); }
        if (!cidade) for (const c of planta.casas) if (hypot(...c.c) < R * 1.16) juntar(c.c, c.frente || c.c, 11);
        for (const c of planta.casas) if (c.pino) juntar(c.c, c.frente || c.c, sqrt(abs(G.area(c.p))) * .75 + 5);
        for (const p of planta.pinos) if (!p.casa) juntar(p.p, p.frente && hypot(...p.frente) < R * 1.16 ? p.frente : p.p, p.fora ? 17 : 11);
        // Na borda da grade não há chão: assim toda plataforma tem beirada em volta inteira.
        for (let i = 0; i <= n; i++) for (const o of [i, n * (n + 1) + i, i * (n + 1), i * (n + 1) + n]) campo[o] = min(campo[o], -k * .5);
        if (cidade) planta.casas = planta.casas.filter(c => c.pino || valor(campo, c.c) > 1);
        function valor(g, p) {
            const a = max(0, min(n - .001, (p[0] + meia) / k)), b = max(0, min(n - .001, (p[1] + meia) / k)), i = floor(a), j = floor(b), u = a - i, v = b - j, o = j * (n + 1) + i;
            return (g[o] * (1 - u) + g[o + 1] * u) * (1 - v) + (g[o + n + 1] * (1 - u) + g[o + n + 2] * u) * v;
        }
        const alturas = new Float32Array((n + 1) ** 2);
        for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) alturas[j * (n + 1) + i] = altura([em(i), em(j)]);
        const alto = p => valor(alturas, p), piso = p => valor(campo, p);
        planta.altura = p => alto(p);
        planta.noTabuleiro = p => piso(p) > 1.5;
        planta.arvores = planta.arvores.filter(a => piso(a) > 4 && acaso(a[0], a[1]) < .5);
        for (const v of planta.vias) if (v.classe === 'estrada') v.linha = v.linha.filter(p => hypot(...p) < R * 1.16);
        planta.vias = planta.vias.map(v => v.linha.length > 1 ? v : { ...v, linha: [[0, 0], [.1, 0]] });
        return { n, k, meia, campo, alturas, alto, piso, sedes, R, s, capital, cidade };
    };

    // Distância até o contorno de um punhado de quarteirões: só valem os lados que não têm vizinho.
    function beiras(solos) {
        const lados = new Map(), id = (a, b) => [a, b].map(q => `${round(q[0])},${round(q[1])}`).sort().join('|');
        for (const { p } of solos) p.forEach((a, i) => { const b = p[(i + 1) % p.length], c = id(a, b); lados.set(c, lados.has(c) ? null : [a, b]); });
        const fora = [...lados.values()].filter(Boolean);
        return p => { let d = 1e9; for (const [a, b] of fora) d = min(d, G.projetar(p, a, b).d); return solos.some(s => G.dentro(s.p, p)) ? d : -d; };
    }

    // O chão das plataformas em malha: por cima, por baixo, a espessura e o parapeito em toda beirada.
    function tabuleiro(M, T, X, Y, alt, cores, fundura) {
        const { n, k, meia, campo, alturas } = T, em = i => i * k - meia, e = T.s / M.s, m = n + 1;
        const topo = tinta(cores.topo), lado = tinta(cores.lado), baixo = tinta(cores.baixo), beira = tinta(cores.beira);
        const x = u => X / M.s + u * e, z = v => Y / M.s + v * e, h = a => alt / M.s + a * e, esp = fundura / M.s, cerca = max(1.3 * e, .013 / M.s);
        const cor = (i, j) => { const q = .86 + ruido(i / 5, j / 5) * .28; return topo.map(v => min(255, v * q)); };
        const chapa = q => {
            const cima = q.map(p => M.por(x(p[0]), h(p[2]), z(p[1]), [0, 1, 0], cor(p[0] / k, p[1] / k), P.pedra, p[0] * e % 400, p[1] * e % 400 + 5)), sob = q.map(p => M.por(x(p[0]), h(p[2]) - esp, z(p[1]), [0, -1, 0], baixo, 0, 0, 0));
            for (let i = 1; i + 1 < q.length; i++) { M.tri(cima[0], cima[i + 1], cima[i]); M.tri(sob[0], sob[i], sob[i + 1]); }
        };
        T.beira = [];
        const borda = (a, b) => {
            T.beira.push([a, b]);
            const dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy);
            if (l < .01) return;
            // O lado de fora fica à direita de quem vai de a para b.
            const N = [dy / l, 0, -dx / l], L = l * e, y0 = h(a[2]), y1 = h(b[2]), q = (p, y, u, w, c, mat, nn = N) => M.por(x(p[0]), y, z(p[1]), nn, c, mat, u, w);
            const fora = [q(a, y0 - esp, 0, 0, lado, P.pedra), q(b, y1 - esp, L, 0, lado, P.pedra), q(b, y1 + cerca, L, esp, beira, P.pedra), q(a, y0 + cerca, 0, esp, beira, P.pedra)];
            M.tri(fora[0], fora[1], fora[2]); M.tri(fora[0], fora[2], fora[3]);
            const D = N.map(v => -v), g = k * .16, a2 = [a[0] - N[0] * g, a[1] - N[2] * g], b2 = [b[0] - N[0] * g, b[1] - N[2] * g];
            const dentro = [q(a2, y0, 0, 0, beira, 0, D), q(b2, y1, L, 0, beira, 0, D), q(b2, y1 + cerca, L, 1, beira, 0, D), q(a2, y0 + cerca, 0, 1, beira, 0, D)];
            M.tri(dentro[0], dentro[2], dentro[1]); M.tri(dentro[0], dentro[3], dentro[2]);
            const c = [q(a, y0 + cerca, 0, 0, beira, 0, [0, 1, 0]), q(b, y1 + cerca, 0, 0, beira, 0, [0, 1, 0]), q(b2, y1 + cerca, 0, 0, beira, 0, [0, 1, 0]), q(a2, y0 + cerca, 0, 0, beira, 0, [0, 1, 0])];
            M.tri(c[0], c[1], c[2]); M.tri(c[0], c[2], c[3]);
        };
        const canto = (i, j) => [em(i), em(j), alturas[j * m + i], campo[j * m + i]];
        const inteiro = (i, j, l) => { let a = 1e9, b = -1e9; for (let v = j; v <= j + l; v++) for (let u = i; u <= i + l; u++) { const o = v * m + u; if (campo[o] <= 0) return false; a = min(a, alturas[o]); b = max(b, alturas[o]); } return b - a < .8; };
        const vazio = (i, j, l) => { for (let v = j; v <= j + l; v++) for (let u = i; u <= i + l; u++) if (campo[v * m + u] > 0) return false; return true; };
        // Onde é tudo chão e tudo plano, uma chapa só. O resto se divide em quatro, até a beirada.
        const cobrir = (I, J, l) => {
            if (I >= n || J >= n) return;
            const cabe = I + l <= n && J + l <= n;
            if (cabe && vazio(I, J, l)) return;
            if (cabe && inteiro(I, J, l)) { chapa([canto(I, J), canto(I + l, J), canto(I + l, J + l), canto(I, J + l)]); return; }
            if (l > 1) { const h = l / 2; for (const [a, b] of [[0, 0], [h, 0], [h, h], [0, h]]) cobrir(I + a, J + b, h); return; }
            {
                const i = I, j = J, q = [canto(i, j), canto(i + 1, j), canto(i + 1, j + 1), canto(i, j + 1)], dentro = q.filter(p => p[3] > 0).length;
                if (dentro === 4) { chapa(q); return; }
                const corte = (a, b) => { const t = a[3] / (a[3] - b[3]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }, poly = [], cortes = [];
                q.forEach((a, o) => { const b = q[(o + 1) % 4]; if (a[3] > 0) poly.push(a); if (a[3] > 0 !== b[3] > 0) { const c = corte(a, b); poly.push(c); cortes.push([c, a[3] > 0]); } });
                chapa(poly);
                for (let o = 0; o < cortes.length; o++) if (cortes[o][1]) borda(cortes[(o + 1) % cortes.length][0], cortes[o][0]);
            }
        };
        for (let J = 0; J < n; J += 16) for (let I = 0; I < n; I += 16) cobrir(I, J, 16);
    }

    // As beiradas soltas viram anéis fechados, com menos pontos: é o contorno que a planta do mapa comum usa.
    function emAneis(lados) {
        // Duas pontas a menos de meio palmo uma da outra são o mesmo ponto, mesmo que a conta tenha caído em casas vizinhas.
        const casas = new Map(), de = new Map(), aneis = [];
        const id = q => {
            const a = Math.floor(q[0] * 5), b = Math.floor(q[1] * 5);
            for (let i = a - 1; i < a + 2; i++) for (let j = b - 1; j < b + 2; j++) for (const o of casas.get(`${i},${j}`) || []) if (hypot(o.q[0] - q[0], o.q[1] - q[1]) < .1) return o;
            const o = { q };
            casas.set(`${a},${b}`, [...casas.get(`${a},${b}`) || [], o]);
            return o;
        };
        for (const l of lados) { const a = id(l[0]), b = id(l[1]); if (a !== b) de.set(a, [...de.get(a) || [], b]); }
        const seguinte = o => { const l = de.get(o); if (!l) return null; const b = l.pop(); if (!l.length) de.delete(o); return b; };
        while (de.size) {
            const p = [];
            for (let o = de.keys().next().value; o; o = seguinte(o)) p.push(o.q);
            const reto = (a, b) => { if (b - a < 2) return []; let m = [0, 0]; for (let i = a + 1; i < b; i++) { const d = G.projetar(p[i], p[a], p[b]).d; if (d > m[0]) m = [d, i]; } return m[0] < 1.1 ? [] : [...reto(a, m[1]), m[1], ...reto(m[1], b)]; };
            if (p.length < 8) continue;
            const h = p.length >> 1;
            aneis.push([0, ...reto(0, h), h, ...reto(h, p.length - 1), p.length - 1].flatMap(i => [round(p[i][0]), round(p[i][1])]));
        }
        return aneis;
    }

    // ---------- a casa vista de longe: paredes e terraço, com as mesmas medidas e cores da casa de perto
    function casaDeLonge(M, p, y, h, parede, teto, marca) {
        const n = p.length;
        for (let i = 0; i < n; i++) {
            const a = p[i], b = p[(i + 1) % n], l = G.dist(a, b);
            if (l < .3) continue;
            const N = [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l], u = max(1, round(l / 2.9)) * 2.9, v = [M.por(a[0], y - 4, a[1], N, parede, marca, 0, -4), M.por(b[0], y - 4, b[1], N, parede, marca, u, -4), M.por(b[0], y + h, b[1], N, parede, marca, u, h), M.por(a[0], y + h, a[1], N, parede, marca, 0, h)];
            M.tri(v[0], v[2], v[1]); M.tri(v[0], v[3], v[2]);
        }
        const t = p.map(q => M.por(q[0], y + h, q[1], [0, 1, 0], teto, P.terraco, q[0], q[1]));
        for (let i = 1; i < n - 1; i++) M.tri(t[0], t[i + 1], t[i]);
    }
    // Terraço claro na maioria, e um ou outro com toldo de cor: visto de cima, é o que quebra o tom da pedra.
    const TETOS = FEITIOS.taipa.tetos, TOLDOS = ['#a8432f', '#2f7f7c', '#c98a2e', '#7b4a72', '#55723f'], telhadoDe = (a, b) => tinta(b > .86 ? TOLDOS[floor(a * 97) % 5] : TETOS[floor(b * 40) % TETOS.length]);
    const casaEm = (M, x, y, z, giro, l, h, p) => {
        const T = FEITIOS.taipa, q = acaso(x, z), w = acaso(z, x, 2), c = cos(giro), s = sin(giro);
        casaDeLonge(M, [[-l / 2, -p / 2], [l / 2, -p / 2], [l / 2, p / 2], [-l / 2, p / 2]].map(([a, b]) => [x + a * c - b * s, z + a * s + b * c]), y, h, tinta(T.paredes[floor(q * 4) % 4]), telhadoDe(q, w), 101 + floor(q * 48));
    };

    // ---------- a megaestrutura inteira, em medidas do mapa, com o zero no meio da cratera
    const PEDRA = '#9c8b78', PEDRA_CLARA = '#c4b195', SOMBRA = '#6a5c50', MADEIRA = '#6b4628', CORDA = '#5b4630', PANOS = ['#b5483c', '#d9a441', '#3f8f8a', '#6f8a4a', '#8a5a86', '#e2d6b8'];
    A.erguerEdimos = (lugares, plantaDe) => {
        const g = malha(1 / 14), v = malha(1 / 85), obra = (M, x, y, h, rumo) => canteiro(M, [(x - C.x) / M.s, (y - C.y) / M.s], rumo, FEITIOS.taipa, 1, h / M.s);
        const casas = {}, caminhos = [], sus = [], tabuleiros = {};

        for (const l of lugares.filter(l => F.SUSPENSOS[l.chave] !== undefined)) {
            const planta = plantaDe(l.chave), s = l.r / planta.R, T = A.suspender(planta, l.chave, s), M = malha(s), FT = FEITIOS.taipa;
            tabuleiro(g, T, l.x - C.x, l.y - C.y, l.h, { topo: '#a58b66', lado: PEDRA, baixo: SOMBRA, beira: PEDRA_CLARA }, l.r > 2.7 ? .17 : .12);
            for (const c of planta.casas) {
                if (hypot(...c.c) > planta.R * 1.28 || !planta.noTabuleiro(c.c)) continue;
                const p = G.area(c.p) < 0 ? [...c.p].reverse() : c.p, sorte = acaso(c.c[0], c.c[1]), outra = acaso(c.c[0], c.c[1], 1), andares = 1 + floor(sorte * 1.9 + (G.dist(p[0], p[1]) > 13 ? .5 : 0) + (c.pino && !c.pino.comum ? .8 : 0));
                casaDeLonge(M, p, T.alto(c.c), 2.6 + andares * 3 + outra * .7, tinta(FT.paredes[floor(sorte * 97) % FT.paredes.length]), telhadoDe(sorte, outra), 101 + floor(sorte * 49.9));
            }
            casas[l.chave] = M.pronta();
            tabuleiros[l.chave] = { r: +l.r.toFixed(3), beira: emAneis(T.beira), pinos: Object.fromEntries(planta.pinos.filter(p => p.fora).map(p => [p.id, p.p.map(round)])) };
            sus.push({ ...l, T, s, em: (x, y) => l.h + T.alto([(x - l.x) / s, (y - l.y) / s]) * s, dentro: (x, y) => T.piso([(x - l.x) / s, (y - l.y) / s]) * s });
        }
        const doVao = (x, y) => sus.find(l => hypot(l.x - x, l.y - y) < l.r * 1.15);

        // ---------- pilares: nascem no escuro e abrem em cálice debaixo de cada plataforma
        const pilares = [];
        const pilar = (x, y, h, boca, r) => {
            const o = obra(g, x, y, 0, 0), m = u => u * 14, f = C.fundo;
            o.torno(PEDRA, P.pedra, 0, 0, [[m(r * .82), m(h - 8)], [m(r * .8), m(h - 4.2)], [m(r), m(h - 2.4)], [m(r * 1.5), m(h - 1.25)], [m(boca * .82), m(h - .42)], [m(boca), m(h - .1)]], 10);
            o.torno(PEDRA, P.pedra, 0, 0, [[m(r * 1.25), m((h + f) / 2 - 4)], [m(r * .82), m(h - 8)]], 10).torno(SOMBRA, P.pedra, 0, 0, [[m(r * 2.1), m(f)], [m(r * 1.25), m((h + f) / 2 - 4)]], 10);
            for (let y = h - 4.2; y > f + 14; y -= 4.6) o.torno(PEDRA_CLARA, 0, 0, 0, [[m(r * .8), m(y - .16)], [m(r * 1.18), m(y - .06)], [m(r * 1.18), m(y + .06)], [m(r * .8), m(y + .16)]], 10);
            // Mísulas: oito costelas que saem do fuste e seguram a beirada.
            for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, q = (d, e) => [sin(a) * m(d), m(e), cos(a) * m(d)]; o.viga(PEDRA_CLARA, P.pedra, q(r * .9, h - 3.2), q(boca * .7, h - .9), m(.09), m(.16)).viga(PEDRA_CLARA, P.pedra, q(boca * .7, h - .9), q(boca * 1.12, h - .16), m(.09), m(.16)); }
            pilares.push({ x, y, h, r });
        };
        for (const l of sus) for (const q of l.T.sedes) {
            const x = l.x + q.p[0] * l.s, y = l.y + q.p[1] * l.s;
            if (F.vao(x, y) > .8) pilar(x, y, l.h + q.h * l.s - .1, l.T.capital ? 1.15 : l.T.cidade ? .72 : l.r * .42, l.T.capital ? .3 : l.T.cidade ? .2 : .26);
        }

        // Arco ogival de um ponto a outro. teto é a altura em que ele encosta por cima.
        const arco = (x0, y0, x1, y1, pe, teto, larg, esp, cor = PEDRA) => {
            const L = hypot(x1 - x0, y1 - y0), rumo = atan2(y1 - y0, x1 - x0), o = obra(g, x0, y0, 0, rumo), m = u => u * 14, n = 10, w = m(larg) / 2;
            const curva = i => { const t = i / n, u = abs(t * 2 - 1); return [t * m(L), m(pe + (teto - esp - pe) * (1 - u ** 1.9) ** .72)]; };
            for (let i = 0; i < n; i++) {
                const [a, b] = [curva(i), curva(i + 1)], T = m(teto);
                o.face([[w, a[1], a[0]], [w, b[1], b[0]], [w, T, b[0]], [w, T, a[0]]].reverse(), cor, P.pedra, [[a[0], a[1]], [b[0], b[1]], [b[0], T], [a[0], T]].reverse().map(q => [q[0] % 400, q[1] % 400]));
                o.face([[-w, a[1], a[0]], [-w, b[1], b[0]], [-w, T, b[0]], [-w, T, a[0]]], cor, P.pedra, [[a[0], a[1]], [b[0], b[1]], [b[0], T], [a[0], T]].map(q => [q[0] % 400, q[1] % 400]));
                o.face([[-w, a[1], a[0]], [w, a[1], a[0]], [w, b[1], b[0]], [-w, b[1], b[0]]], SOMBRA, 0);
                o.face([[-w, T, a[0]], [-w, T, b[0]], [w, T, b[0]], [w, T, a[0]]], cor, P.pedra, [[0, a[0] + 3], [0, b[0] + 3], [w * 2, b[0] + 3], [w * 2, a[0] + 3]]);
            }
        };
        // Os pilares da cidade principal se travam uns nos outros, em duas alturas.
        const grandes = sus.find(l => l.T.capital);
        if (grandes) {
            const p = pilares.filter(q => hypot(q.x - grandes.x, q.y - grandes.y) < grandes.r), [meio, ...volta] = p;
            volta.forEach((a, i) => {
                const b = volta[(i + 1) % volta.length], h = min(a.h, b.h);
                if (i < volta.length - 1) arco(a.x, a.y, b.x, b.y, h - 4.6, h - 1.9, .22, .22);
                arco(a.x, a.y, b.x, b.y, -17, -13.4, .26, .3);
                arco(a.x, a.y, meio.x, meio.y, h - 5.4, min(h, meio.h) - 2.4, .2, .22);
                if (i % 2) arco(a.x, a.y, meio.x, meio.y, -21, -17.4, .24, .3);
            });
        }

        // ---------- pontes: ruas largas de casas, com arcos por baixo e pilar a cada vão
        const ponte = (linha, larg, { casas: povoada = true, torres = true, pes = true } = {}) => {
            const p = [linha[0]];
            linha.slice(1).forEach((b, i) => { const a = linha[i], n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / .34)); for (let k = 1; k <= n; k++) p.push([0, 1, 2].map(e => a[e] + (b[e] - a[e]) * k / n)); });
            for (let v = 0; v < 6; v++) for (let i = 1; i < p.length - 1; i++) p[i] = [0, 1, 2].map(e => p[i][e] * .5 + (p[i - 1][e] + p[i + 1][e]) * .25);
            let t = 0;
            const d = p.map((q, i) => i ? t += hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), L = t, m = u => u * 14, w = larg / 2, esp = .13;
            // Sobe um pouco no meio, como toda ponte.
            const corcova = min(.3, L * .035);
            p.forEach((q, i) => { q[2] += sin(d[i] / L * PI) * corcova; });
            const lado = p.map((q, i) => { const a = p[max(0, i - 1)], b = p[min(p.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
            const o = obra(g, C.x, C.y, 0, PI / 2), em = (i, u, h) => [m(p[i][0] + lado[i][0] * u - C.x), m(p[i][2] + h), m(p[i][1] + lado[i][1] * u - C.y)];
            for (let i = 1; i < p.length; i++) {
                const a = i - 1, u0 = m(d[a]) % 380, u1 = u0 + m(d[i] - d[a]), f = (q, c, mat, uv) => o.face(q, c, mat, uv), cerca = .035;
                f([em(a, -w, 0), em(a, w, 0), em(i, w, 0), em(i, -w, 0)], '#a58b66', P.pedra, [[0, u0 + 3], [m(larg), u0 + 3], [m(larg), u1 + 3], [0, u1 + 3]]);
                f([em(a, -w, -esp), em(i, -w, -esp), em(i, w, -esp), em(a, w, -esp)], SOMBRA, 0);
                for (const k of [1, -1]) {
                    const q = [em(a, w * k, -esp), em(i, w * k, -esp), em(i, w * k, cerca), em(a, w * k, cerca)], r = [em(a, (w - .03) * k, 0), em(i, (w - .03) * k, 0), em(i, (w - .03) * k, cerca), em(a, (w - .03) * k, cerca)], z = [em(a, w * k, cerca), em(i, w * k, cerca), em(i, (w - .03) * k, cerca), em(a, (w - .03) * k, cerca)], uv = [[u0, 0], [u1, 0], [u1, 3], [u0, 3]];
                    f(k > 0 ? q.slice().reverse() : q, PEDRA_CLARA, P.pedra, k > 0 ? uv.slice().reverse() : uv); f(k > 0 ? r : r.slice().reverse(), PEDRA_CLARA, 0); f(k > 0 ? z.slice().reverse() : z, PEDRA_CLARA, 0);
                }
            }
            const no = x => { let i = 1; while (i < p.length - 1 && d[i] < x) i++; const f = (x - d[i - 1]) / (d[i] - d[i - 1] || 1), q = [0, 1, 2].map(e => p[i - 1][e] + (p[i][e] - p[i - 1][e]) * f); return { q, l: lado[i], giro: atan2(-lado[i][0], lado[i][1]) }; };
            const vaos = max(1, round(L / 3.1)), quina = Array.from({ length: vaos + 1 }, (_, i) => no(L * i / vaos).q);
            for (let i = 0; i < vaos; i++) { const [a, b] = [quina[i], quina[i + 1]], baixo = min(a[2], b[2]); arco(a[0], a[1], b[0], b[1], baixo - 1.75, baixo - esp * .6, larg * .72, .1); }
            if (pes) for (let i = 1; i < vaos; i++) {
                const { q, giro } = no(L * i / vaos);
                if (doVao(q[0], q[1])) continue;
                const o = obra(g, q[0], q[1], 0, giro), h = q[2];
                for (const [de, ate, k] of [[h - 9, h - esp, 1], [h - 22, h - 9, 1.35], [C.fundo, h - 22, 1.8]]) o.caixa(de < h - 20 ? SOMBRA : PEDRA, P.pedra, 0, m(de), 0, m(larg * .66 * k), m(ate - de), m(.3 * k));
                o.caixa(PEDRA_CLARA, 0, 0, m(h - 1.9), 0, m(larg * .84), m(.14), m(.46)).caixa(PEDRA_CLARA, 0, 0, m(h - 9), 0, m(larg * .98), m(.2), m(.5));
            }
            // Portão nas duas pontas.
            if (torres && L > 2.2) for (const x of [.3, L - .3]) {
                const { q, giro } = no(x), o = obra(g, q[0], q[1], q[2], giro);
                for (const k of [-1, 1]) o.caixa(PEDRA_CLARA, P.pedra, k * m(w * .82), -m(.3), 0, m(.14), m(.68), m(.16)).torno(FEITIOS.taipa.nobre, 0, k * m(w * .82), 0, [[m(.1), m(.38)], [m(.085), m(.45)], [0, m(.55)]], 8).caixa(PANOS[floor(acaso(q[0], q[1]) * 5)], P.pano, k * m(w * .82), m(.06), m(.085), m(.07), m(.24), .1);
                o.caixa(PEDRA_CLARA, P.pedra, 0, m(.24), 0, m(w * 1.6), m(.1), m(.13));
            }
            if (povoada && larg > .6) for (const k of [-1, 1]) for (const fila of larg > .85 ? [.36, .19] : [.3]) for (let x = .62; x < L - .55; x += .125 + acaso(x, k) * .05) {
                const { q, l, giro } = no(x), z = acaso(x, k, fila * 9), u = (larg / 2 - .5 + fila) * k;
                if (z < .16) continue;
                casaEm(v, (q[0] + l[0] * u - C.x) * 85, q[2] * 85, (q[1] + l[1] * u - C.y) * 85, giro + PI / 2, 8.5 + z * 2, 5.5 + acaso(z, x) * (fila > .3 ? 9 : 5), 9 + z * 3);
            }
            // Os Poleiros: casas de madeira penduradas entre dois níveis.
            if (povoada && L > 2.6) for (let x = 1.1; x < L - 1; x += 1.15) {
                const { q, l, giro } = no(x), z = acaso(x, q[0]), u = (z - .5) * larg * .5, desce = .75 + z * .7;
                if (z < .3) continue;
                const o = obra(g, q[0] + l[0] * u, q[1] + l[1] * u, q[2] - esp - desce, giro);
                o.caixa(MADEIRA, P.tabua, 0, 0, 0, m(.34), m(.03), m(.3)).caixa('#94704a', P.tabua, 0, m(.03), 0, m(.24), m(.17), m(.2)).telhado('#8a4a36', P.palha, 0, m(.2), 0, m(.24), m(.2), m(.1), { beira: m(.03) }).luz(0, m(.08), m(.101), m(.04), m(.06), .2);
                for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) o.viga(CORDA, 0, [a * m(.16), m(.02), b * m(.14)], [a * m(.1), m(desce), b * m(.1)], .16);
            }
            caminhos.push(p.map(q => [...q]));
            return p;
        };

        // Do lado de fora de uma plataforma até onde há chão nela, na direção de quem vem.
        const encostar = (l, x, y) => { const d = hypot(x - l.x, y - l.y), a = atan2(y - l.y, x - l.x); for (let r = min(d, l.r * 1.2); r > l.r * .25; r -= .05) { const q = [l.x + cos(a) * r, l.y + sin(a) * r]; if (l.dentro(...q) > .1) return [...q, l.em(...q)]; } return [l.x, l.y, l.em(l.x, l.y)]; };
        const daBorda = (x, y) => [x, y, C.borda];
        const ligar = (a, b, larg = .95, jeito) => {
            const [A0, B0] = [sus.find(l => l.chave.endsWith(`/${a}`)), sus.find(l => l.chave.endsWith(`/${b}`))];
            if (!A0 || !B0) return;
            const p = encostar(A0, B0.x, B0.y), q = encostar(B0, A0.x, A0.y), d = hypot(q[0] - p[0], q[1] - p[1]), v = (acaso(p[0], q[1]) - .5) * d * .22, meio = [(p[0] + q[0]) / 2 - (q[1] - p[1]) / d * v, (p[1] + q[1]) / 2 + (q[0] - p[0]) / d * v, (p[2] + q[2]) / 2];
            ponte(d > 4 ? [p, meio, q] : [p, q], larg, jeito);
        };
        // O ponto da parede mais perto, naquela altura.
        const naParede = (x, y, h, longe = 0) => { let m = null; F.beiraDaCratera().forEach((_, k) => { const q = F.parede(k, h), d = hypot(q[0] - x, q[1] - y); if (d > longe && (!m || d < m.d)) m = { q, d, k }; }); return m; };
        const naRocha = (a, larg = .8, { sobe = 0, longe = 0, ...jeito } = {}) => {
            const l = sus.find(l => l.chave.endsWith(`/${a}`));
            if (!l) return;
            const { q } = naParede(l.x, l.y, l.h + sobe, longe), p = encostar(l, ...q), d = hypot(q[0] - p[0], q[1] - p[1]) || 1;
            ponte([p, [q[0] + (q[0] - p[0]) / d * 1.1, q[1] + (q[1] - p[1]) / d * 1.1, l.h + sobe]], larg, jeito);
        };
        for (const [a, b, w] of [['edimos', 'patamar-um', 1.15], ['edimos', 'patamar-dois', 1.25], ['edimos', 'patamar-tres', 1.15], ['edimos', 'ponte-do-vao', 1.15], ['edimos', 'patamar-quatro', 1.25], ['patamar-um', 'patamar-dois', .95], ['patamar-dois', 'patamar-tres', .95], ['patamar-tres', 'ponte-do-vao', .9], ['ponte-do-vao', 'patamar-quatro', .95],
            ['patamar-quatro', 'nivel-dos-toldos', .9], ['nivel-dos-toldos', 'fundo-baixo', .8], ['patamar-quatro', 'poco-fundo', .8], ['poco-fundo', 'fundo-baixo', .75], ['patamar-um', 'poco-fundo', .7], ['ponte-do-vao', 'nivel-dos-toldos', .75], ['ponte-do-vao', 'boca-velha', .75], ['patamar-tres', 'boca-velha', .8],
            ['patamar-um', 'escada-norte', .8], ['patamar-um', 'vao-norte', .85], ['escada-norte', 'vao-norte', .7], ['patamar-dois', 'vao-norte', .85], ['cisterna-nova', 'corda-longa', .7], ['patamar-dois', 'cisterna-nova', .95]]) ligar(a, b, w);
        for (const [a, w, j] of [['patamar-um', .8, { longe: 9 }], ['fundo-baixo', .9], ['nivel-dos-toldos', .9], ['poco-fundo', .8], ['vao-norte', 1.4, { casas: false, torres: false }], ['escada-norte', 1.4, { casas: false, torres: false }], ['corda-longa', 1.3, { casas: false, torres: false }], ['cisterna-nova', 1.2, { casas: false, torres: false }], ['boca-velha', .8, { casas: false }], ['ponte-do-vao', .9], ['patamar-tres', .95], ['patamar-dois', .9]]) naRocha(a, w, j);

        // As estradas que chegam pela borda descem até a plataforma mais perto.
        const borda = lugares.find(l => l.chave === 'local/edimos/borda-alta'), tres = sus.find(l => l.chave.endsWith('/patamar-tres')), dois = sus.find(l => l.chave.endsWith('/patamar-dois'));
        if (borda && tres && dois) for (const l of [tres, dois]) { const q = naParede(borda.x - 1, borda.y - (l === dois ? 3 : 0), C.borda).q, p = encostar(l, ...q), d = hypot(p[0] - q[0], p[1] - q[1]); ponte([[q[0] + (q[0] - p[0]) / d * .7, q[1] + (q[1] - p[1]) / d * .7, C.borda + .04], p], 1.05); }

        // ---------- a espiral: uma rua cavada na parede, que desce da borda até o escuro
        const N = F.beiraDaCratera().length, inicio = naParede(482.6, 735, C.borda).k;
        const VOLTAS = 2.35, PASSOS = round(N * VOLTAS / 2), rua = [];
        for (let i = 0; i <= PASSOS; i++) { const k = inicio + i * 2, h = C.borda - .25 - i / PASSOS * 15.5, [x, y] = F.parede(k, h), [x2, y2] = F.parede(k, h + .4), [a, b] = [F.parede(k - 3, h), F.parede(k + 3, h)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; rua.push({ x, y, h, x2, y2, n: [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] }); }
        // n aponta para dentro do vão.
        const dentro = rua[4], sinal = F.vao(dentro.x + dentro.n[0] * .6, dentro.y + dentro.n[1] * .6) > F.vao(dentro.x - dentro.n[0] * .6, dentro.y - dentro.n[1] * .6) ? 1 : -1;
        const oR = obra(g, C.x, C.y, 0, PI / 2), rp = (q, u, h) => [(q.x + q.n[0] * sinal * u - C.x) * 14, (q.h + h) * 14, (q.y + q.n[1] * sinal * u - C.y) * 14], LARGO = .52;
        const dupla = (q, c, mat, uv) => { oR.face(q, c, mat, uv); };
        for (let i = 1; i < rua.length; i++) {
            const a = rua[i - 1], b = rua[i], L = hypot(a.x - b.x, a.y - b.y) * 14, u = i * 7 % 300;
            if (L > 30) continue;
            const giro = (q, c, mat, uv) => dupla(sinal > 0 ? q : [...q].reverse(), c, mat, uv && (sinal > 0 ? uv : [...uv].reverse()));
            giro([rp(a, -.5, 0), rp(b, -.5, 0), rp(b, LARGO, 0), rp(a, LARGO, 0)].reverse(), '#c2a272', P.pedra, [[0, u], [0, u + L], [14, u + L], [14, u]].reverse());
            giro([rp(a, LARGO, -.16), rp(b, LARGO, -.16), rp(b, LARGO, .04), rp(a, LARGO, .04)].reverse(), PEDRA_CLARA, P.pedra, [[u, 0], [u + L, 0], [u + L, 3], [u, 3]].reverse());
            giro([rp(a, LARGO, .04), rp(b, LARGO, .04), rp(b, LARGO - .03, 0), rp(a, LARGO - .03, 0)].reverse(), PEDRA_CLARA, 0);
            giro([rp(a, -.5, -.9), rp(b, -.5, -.9), rp(b, LARGO, -.16), rp(a, LARGO, -.16)].reverse(), SOMBRA, 0);
            const sorte = acaso(i, 3), giroDaCasa = atan2(b.y - a.y, b.x - a.x);
            // Fachadas encostadas na rocha, viradas para o vão.
            if (sorte > .22) for (const f of [.28, .74]) casaEm(v, (a.x + (b.x - a.x) * f + a.n[0] * sinal * .1 - C.x) * 85, (a.h + (b.h - a.h) * f) * 85, (a.y + (b.y - a.y) * f + a.n[1] * sinal * .1 - C.y) * 85, giroDaCasa, 24 + sorte * 10, 9 + acaso(i, f) * 22, 24);
            if (i % 4 === 0) { const o = obra(g, a.x + a.n[0] * sinal * (LARGO - .06), a.y + a.n[1] * sinal * (LARGO - .06), a.h, 0); o.caixa(CORDA, 0, 0, 0, 0, .3, 2.2, .3).caixa('#ffc97a', P.noturna, 0, 2.2, 0, .7, .8, .7); }
            if (i % 7 === 0 && sorte > .3) { const x = a.x + a.n[0] * sinal * .3, y = a.y + a.n[1] * sinal * .3; obra(g, x, y, a.h, atan2(a.n[1] * sinal, a.n[0] * sinal)).caixa(PANOS[i % 6], P.pano, 0, 2.6, 0, 6, .16, 3.4).viga(MADEIRA, 0, [-2.8, 0, 1.6], [-2.8, 2.6, 1.6], .2).viga(MADEIRA, 0, [2.8, 0, 1.6], [2.8, 2.6, 1.6], .2); }
        }
        caminhos.push(rua.map(q => [q.x + q.n[0] * sinal * .36, q.y + q.n[1] * sinal * .36, q.h]));

        // ---------- os doze guindastes, no primeiro nível abaixo da borda
        const um = sus.find(l => l.chave.endsWith('/patamar-um'));
        const norte = naParede(455, 691, 0).k;
        for (let i = 0; i < 12; i++) {
            const k = norte + (i - 5.5) * 8.5, h = C.borda - 1.1, [x, y] = F.parede(round(k), h), [a, b] = [F.parede(round(k) - 3, h), F.parede(round(k) + 3, h)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(b[1] - a[1]) / l * sinal, -(b[0] - a[0]) / l * sinal];
            const o = obra(g, x, y, h, atan2(n[1], n[0])), m = u => u * 14, braco = 2.1 + acaso(i, 5) * .7, carga = 1.6 + acaso(i, 9) * 3.4;
            o.caixa(MADEIRA, P.tabua, 0, 0, m(.1), m(.62), m(.06), m(.9)).viga(MADEIRA, P.tabua, [0, 0, m(.35)], [0, m(1.15), m(.35)], m(.1)).viga(MADEIRA, P.tabua, [0, m(.72), m(-.1)], [0, m(1.3), m(braco)], m(.075), m(.09)).viga(CORDA, 0, [0, m(1.15), m(.35)], [0, m(1.28), m(braco * .9)], .3).viga(CORDA, 0, [0, m(1.15), m(.35)], [0, m(.1), m(-.3)], .3)
                .viga(CORDA, 0, [0, m(1.28), m(braco)], [0, m(1.28 - carga), m(braco)], .26).caixa('#94704a', P.tabua, 0, m(1.02 - carga), m(braco), m(.26), m(.26), m(.26)).viga(MADEIRA, P.tabua, [m(-.25), 0, m(.5)], [m(-.25), m(-.8), m(-.15)], m(.06)).viga(MADEIRA, P.tabua, [m(.25), 0, m(.5)], [m(.25), m(-.8), m(-.15)], m(.06));
        }

        // ---------- cabos: das paredes aos portões e aos pilares mais altos, com bandeirolas
        const cabo = (a, b, flecha, cor = CORDA) => { let antes = a; const n = 12; for (let i = 1; i <= n; i++) { const t = i / n, q = [0, 1, 2].map(e => a[e] + (b[e] - a[e]) * t); q[2] -= sin(t * PI) * flecha; const o = obra(g, antes[0], antes[1], antes[2], 0), d = [(q[0] - antes[0]) * 14, (q[2] - antes[2]) * 14, (q[1] - antes[1]) * 14]; o.viga(cor, 0, [0, 0, 0], [-d[2], d[1], d[0]], .13); if (i % 3 === 1) o.caixa(PANOS[(i + floor(a[0])) % 6], P.pano, 0, -2.6, 0, 1.5, 2.6, .08, atan2(d[2], d[0])); antes = q; } };
        for (const l of sus) if (l.T.cidade) for (let i = 0; i < 3; i++) { const a = i * 2.1 + l.x, p = [l.x + cos(a) * l.r * .7, l.y + sin(a) * l.r * .7], m = naParede(l.x + cos(a) * 14, l.y + sin(a) * 14, l.h + 3); cabo([...m.q, min(C.borda - .3, l.h + 3 + acaso(i, l.x) * 2)], [...p, l.em(...p) + .3], 1.1); }

        // ---------- o Poço de Ar: um duto só, do fundo até a borda, no rasgo entre o primeiro e o último nível
        if (grandes) {
            const a = -153 * grau, x = grandes.x + cos(a) * grandes.r * 1.02, y = grandes.y + sin(a) * grandes.r * 1.02, o = obra(g, x, y, 0, 0), m = u => u * 14, topo = C.borda + .8;
            for (let h = C.fundo; h < topo - 1; h += 5.2) o.torno(PEDRA, P.pedra, 0, 0, [[m(.4), m(h)], [m(.36), m(min(topo, h + 5.2))]], 12).torno(PEDRA_CLARA, 0, 0, 0, [[m(.4), m(h - .12)], [m(.5), m(h - .04)], [m(.5), m(h + .08)], [m(.4), m(h + .16)]], 12);
            o.torno(PEDRA_CLARA, P.pedra, 0, 0, [[m(.36), m(topo)], [m(.56), m(topo + .3)], [m(.56), m(topo + .5)], [m(.44), m(topo + .5)], [m(.4), m(topo)], [0, m(topo - .1)]], 12);
            for (let h = -20; h < topo; h += 1.3) for (let i = 0; i < 4; i++) { const w = i * PI / 2 + h; o.caixa('#ffc97a', P.noturna, sin(w) * m(.385), m(h), cos(w) * m(.385), m(.05), m(.15), .4, w); }
            arco(x, y, grandes.x, grandes.y, -9, -6.8, .3, .25);
        }
        return { mega: g.pronta(), casario: v.pronta(), casas, caminhos, tabuleiros };
    };
})();
