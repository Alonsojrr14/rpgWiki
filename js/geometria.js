(function (raiz) {
    const A = raiz.Aedros;

    const G = A.geometria = {};
    G.sorte = texto => {
        let h = 2166136261;
        for (const c of texto) h = Math.imul(h ^ c.codePointAt(0), 16777619);
        return () => {
            h = h + 0x6D2B79F5 | 0;
            let t = Math.imul(h ^ h >>> 15, 1 | h);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    };
    G.onda = rng => {
        const partes = [1, 2.3, 4.1].map((f, i) => [f, rng() * 7, 1 / (i + 1.4)]);
        return t => partes.reduce((s, [f, fase, peso]) => s + Math.sin(t * f + fase) * peso, 0) / 1.4;
    };
    G.dist = (a, b) => { const x = a[0] - b[0], y = a[1] - b[1]; return Math.sqrt(x * x + y * y); };
    G.entre = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    G.rumo = (de, ate) => Math.atan2(ate[1] - de[1], ate[0] - de[0]);
    G.polar = (r, a, c = [0, 0]) => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
    G.abertura = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    G.area = p => {
        let s = 0;
        for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1];
        return s / 2;
    };
    G.centro = p => {
        let x = 0, y = 0, s = 0;
        for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
            const k = p[j][0] * p[i][1] - p[i][0] * p[j][1];
            x += (p[j][0] + p[i][0]) * k;
            y += (p[j][1] + p[i][1]) * k;
            s += k;
        }
        if (Math.abs(s) < 1e-6) return p.reduce((c, q) => [c[0] + q[0] / p.length, c[1] + q[1] / p.length], [0, 0]);
        return [x / s / 3, y / s / 3];
    };
    G.dentro = (p, [x, y]) => {
        let r = false;
        for (let i = 0, j = p.length - 1; i < p.length; j = i++)
            if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r;
        return r;
    };
    G.projetar = (p, a, b) => {
        const dx = b[0] - a[0], dy = b[1] - a[1];
        const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
        const q = [a[0] + dx * t, a[1] + dy * t];
        return { q, t, d: G.dist(p, q) };
    };
    G.naLinha = (p, linha) => {
        let melhor = { d: Infinity };
        for (let i = 1; i < linha.length; i++) {
            const r = G.projetar(p, linha[i - 1], linha[i]);
            if (r.d < melhor.d) melhor = { ...r, i };
        }
        return melhor;
    };
    G.comprimento = linha => linha.slice(1).reduce((s, p, i) => s + G.dist(p, linha[i]), 0);
    G.noComprimento = (linha, s) => {
        for (let i = 1; i < linha.length; i++) {
            const d = G.dist(linha[i - 1], linha[i]);
            if (s <= d || i === linha.length - 1) return { p: G.entre(linha[i - 1], linha[i], d ? s / d : 0), a: G.rumo(linha[i - 1], linha[i]) };
            s -= d;
        }
        return { p: linha[0], a: 0 };
    };

    // Curvas do traçado viram linhas quebradas, para poder cortar pela janela.
    G.desdobrar = d => {
        return d.split('M').slice(1).map(t => {
            const p = [];
            for (const [, tipo, numeros] of `L${t}`.matchAll(/([LC])([^LCZ]*)/g)) {
                const n = (numeros.match(/-?\d+(?:\.\d+)?/g) || []).map(Number), pares = [];
                for (let i = 0; i + 1 < n.length; i += 2) pares.push([n[i], n[i + 1]]);
                if (tipo === 'L') { p.push(...pares); continue; }
                for (let i = 0; i + 2 < pares.length; i += 3) {
                    const [a, b, c, z] = [p[p.length - 1], pares[i], pares[i + 1], pares[i + 2]];
                    for (const u of [.34, .67, 1]) { const v = 1 - u; p.push([0, 1].map(k => v * v * v * a[k] + 3 * v * v * u * b[k] + 3 * v * u * u * c[k] + u * u * u * z[k])); }
                }
            }
            const xs = p.map(q => q[0]), ys = p.map(q => q[1]);
            return { p, caixa: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
        });
    };

    // Parte um caminho onde ele muda de chão. oQue(ponto) diz o nome do chão; a emenda é achada por aproximação.
    G.repartir = (linha, oQue, passo) => {
        const partes = [];
        let antes = null, tipo = null;
        const andar = p => {
            const t = oQue(p);
            if (!antes) partes.push({ tipo: t, p: [p] });
            else if (t === tipo) partes[partes.length - 1].p.push(p);
            else {
                let [a, z] = [antes, p];
                for (let n = 0; n < 7; n++) { const m = G.entre(a, z, .5); if (oQue(m) === tipo) a = m; else z = m; }
                partes[partes.length - 1].p.push(z);
                partes.push({ tipo: t, p: [z, p] });
            }
            antes = p;
            tipo = t;
        };
        linha.forEach((p, i) => {
            if (i) { const n = Math.ceil(G.dist(linha[i - 1], p) / passo); for (let k = 1; k < n; k++) andar(G.entre(linha[i - 1], p, k / n)); }
            andar(p);
        });
        return partes;
    };

    G.cortar = (p, a, b, folga = 0) => {
        const nx = -(b[1] - a[1]), ny = b[0] - a[0], n = Math.hypot(nx, ny) || 1;
        const lado = q => ((q[0] - a[0]) * nx + (q[1] - a[1]) * ny) / n - folga;
        const s = [];
        for (let i = 0; i < p.length; i++) {
            const q = p[i], r = p[(i + 1) % p.length], lq = lado(q), lr = lado(r);
            if (lq >= 0) s.push(q);
            if ((lq >= 0) !== (lr >= 0)) s.push(G.entre(q, r, lq / (lq - lr)));
        }
        return s;
    };
    G.encolher = (p, folgas) => {
        let r = p;
        for (let i = 0; i < p.length && r.length > 2; i++) r = G.cortar(r, p[i], p[(i + 1) % p.length], Array.isArray(folgas) ? folgas[i] : folgas);
        return r.length > 2 && G.area(r) > 1 ? r : null;
    };
    G.partir = (p, razao, giro, folga) => {
        let maior = 0, k = 0;
        p.forEach((q, i) => { const d = G.dist(q, p[(i + 1) % p.length]); if (d > maior) { maior = d; k = i; } });
        const a = p[k], b = p[(k + 1) % p.length];
        const m = G.entre(a, b, razao);
        const t = G.rumo(a, b) + Math.PI / 2 + giro;
        const n = [m[0] + Math.cos(t), m[1] + Math.sin(t)];
        return [G.cortar(p, m, n, folga / 2), G.cortar(p, n, m, folga / 2)].filter(q => q.length > 2 && G.area(q) > 1);
    };
    G.suavizar = (linha, vezes = 2, fechada = false) => {
        for (let k = 0; k < vezes; k++) {
            const s = [];
            const n = linha.length;
            if (!fechada) s.push(linha[0]);
            for (let i = 0; i < (fechada ? n : n - 1); i++) {
                const a = linha[i], b = linha[(i + 1) % n];
                s.push(G.entre(a, b, .25), G.entre(a, b, .75));
            }
            if (!fechada) s.push(linha[n - 1]);
            linha = s;
        }
        return linha;
    };
    G.voronoi = (pontos, caixa) => pontos.map((p, i) => {
        const outros = pontos.map((q, j) => [G.dist(p, q), j]).filter(([, j]) => j !== i).sort((a, b) => a[0] - b[0]);
        let celula = caixa;
        for (const [d, j] of outros) {
            if (d / 2 > Math.max(...celula.map(v => G.dist(v, p)))) break;
            const m = G.entre(p, pontos[j], .5);
            const n = [m[0] - (pontos[j][1] - p[1]), m[1] + (pontos[j][0] - p[0])];
            celula = G.cortar(celula, m, n);
        }
        return celula;
    });

    G.caminho = (vizinhos, de, ate, custo) => {
        const alvo = new Set([].concat(ate));
        const dist = new Map([[de, 0]]), antes = new Map(), prontos = new Set();
        while (true) {
            let u = null, menor = Infinity;
            for (const [k, d] of dist) if (!prontos.has(k) && d < menor) { menor = d; u = k; }
            if (u === null) return null;
            if (alvo.has(u)) {
                const saida = [u];
                while (antes.has(saida[0])) saida.unshift(antes.get(saida[0]));
                return saida;
            }
            prontos.add(u);
            for (const a of vizinhos.get(u) || []) {
                const d = menor + custo(a);
                if (d < (dist.get(a.ate) ?? Infinity)) { dist.set(a.ate, d); antes.set(a.ate, u); }
            }
        }
    };
})(typeof window === 'undefined' ? globalThis : window);
