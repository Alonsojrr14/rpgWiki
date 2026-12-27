// Os modelos prontos dos mundos em 3D (Quaternius, CC0): lê assets/modelos/*.gz, feitos por ferramentas/modelos.mjs, e junta as peças de uma cena em poucas malhas.
// Sem eles (aparelho antigo ou rede fora), as salas usam a mobília desenhada em js/dentro-pecas.js. Não usa a Three.js: roda também nos testes.
(function (raiz) {
    const A = raiz.Aedros, { hypot, max, min, round } = Math, PASTA = 'assets/modelos/';
    const M = A.MODELOS = {};

    // Os números foram guardados como a diferença para o anterior.
    const somar = (a, t) => { for (let i = t; i < a.length; i++) a[i] += a[i - t]; return a; };
    A.lerModelos = (familia, buf) => {
        const n = new DataView(buf).getUint32(0, true), indice = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base = 4 + n;
        const pedaco = (T, onde, quantos) => new T(buf.slice(base + onde, base + onde + quantos * T.BYTES_PER_ELEMENT));
        const abertas = new Map();
        const malha = o => {
            if (abertas.has(o)) return abertas.get(o);
            const p = somar(pedaco(Int16Array, o.p, o.n * 3), 3), u = somar(pedaco(Int16Array, o.u, o.n * 2), 2), pos = new Float32Array(o.n * 3), uv = new Float32Array(o.n * 2);
            for (let i = 0; i < p.length; i++) pos[i] = p[i] / 32767 * o.ep;
            for (let i = 0; i < u.length; i++) uv[i] = u[i] / 32767 * o.eu;
            const r = { n: o.n, pos, uv, nor: pedaco(Int8Array, o.k, o.n * 3), idx: somar(pedaco(Uint16Array, o.i, o.t), 1), cor: o.c === undefined ? null : pedaco(Uint8Array, o.c, o.n * 3), osso: o.o === undefined ? null : pedaco(Uint8Array, o.o, o.n * 4), peso: o.w === undefined ? null : pedaco(Uint8Array, o.w, o.n * 4) };
            abertas.set(o, r);
            return r;
        };
        return M[familia] = { ...indice, malha, clipe: nome => { const c = indice.clipes[nome], t = indice.ossos.length; return c.giros ? c : Object.assign(c, { giros: somar(pedaco(Int16Array, c.q, c.n * t * 4), t * 4), pelve: somar(pedaco(Int16Array, c.p, c.n * 3), 3) }); } };
    };
    A.trazerModelos = async familias => {
        if (typeof DecompressionStream === 'undefined') return false;
        const r = await Promise.allSettled(familias.map(async f => { if (M[f]) return; const q = await fetch(`${PASTA}${f}.gz`); if (!q.ok) throw Error(f); A.lerModelos(f, await new Response(q.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }));
        return r.every(q => q.status === 'fulfilled');
    };
    A.modelo = nome => { for (const f of ['moveis', 'natureza']) { const m = M[f]?.modelos[nome]; if (m) return { ...m, familia: f }; } return null; };

    // Junta tudo o que leva a mesma pele numa malha só. lista: { nome, m (3x4), cor, lava, viva, grupo }.
    // lava: a cor do modelo vira cinza antes de receber a cor pedida (a espada de bronze vira aço).
    const claro = v => round(255 * (v / 255) ** (1 / 2.2));
    A.fundirModelos = lista => {
        const por = new Map();
        for (const p of lista) { const mo = A.modelo(p.nome); if (!mo) continue; for (const [pele, o] of mo.m) { if (p.so && p.so !== pele) continue; const k = `${p.grupo}|${mo.familia}|${pele}`, g = por.get(k) || por.set(k, { grupo: p.grupo, familia: mo.familia, pele, n: 0, t: 0, de: [] }).get(k); g.n += o.n; g.t += o.t; g.de.push([p, M[mo.familia].malha(o)]); } }
        return [...por.values()].map(g => {
            const pos = new Float32Array(g.n * 3), nor = new Int8Array(g.n * 4), uv = new Float32Array(g.n * 2), cor = new Uint8Array(g.n * 4), viva = new Float32Array(g.n), idx = g.n > 65535 ? new Uint32Array(g.t) : new Uint16Array(g.t);
            let v = 0, t = 0;
            for (const [p, o] of g.de) {
                const m = p.m, c = p.cor || [255, 255, 255];
                // A normal vai pela matriz dos cofatores, que aguenta peça esticada.
                const k = [m[5] * m[10] - m[6] * m[9], m[6] * m[8] - m[4] * m[10], m[4] * m[9] - m[5] * m[8], m[2] * m[9] - m[1] * m[10], m[0] * m[10] - m[2] * m[8], m[1] * m[8] - m[0] * m[9], m[1] * m[6] - m[2] * m[5], m[2] * m[4] - m[0] * m[6], m[0] * m[5] - m[1] * m[4]];
                const vira = m[0] * k[0] + m[1] * k[1] + m[2] * k[2] < 0;
                for (let i = 0; i < o.n; i++) {
                    const [x, y, z] = [o.pos[i * 3], o.pos[i * 3 + 1], o.pos[i * 3 + 2]], [a, b, d] = [o.nor[i * 3], o.nor[i * 3 + 1], o.nor[i * 3 + 2]], w = v + i;
                    pos[w * 3] = m[0] * x + m[1] * y + m[2] * z + m[3]; pos[w * 3 + 1] = m[4] * x + m[5] * y + m[6] * z + m[7]; pos[w * 3 + 2] = m[8] * x + m[9] * y + m[10] * z + m[11];
                    const e = k[0] * a + k[1] * b + k[2] * d, f = k[3] * a + k[4] * b + k[5] * d, h = k[6] * a + k[7] * b + k[8] * d, s = 127 / (hypot(e, f, h) || 1) * (vira ? -1 : 1);
                    nor[w * 4] = e * s; nor[w * 4 + 1] = f * s; nor[w * 4 + 2] = h * s;
                    uv[w * 2] = o.uv[i * 2]; uv[w * 2 + 1] = o.uv[i * 2 + 1];
                    let [r, q, u] = o.cor ? [claro(o.cor[i * 3]), claro(o.cor[i * 3 + 1]), claro(o.cor[i * 3 + 2])] : [255, 255, 255];
                    if (p.lava) r = q = u = min(255, (r * .3 + q * .55 + u * .15) * p.lava);
                    cor[w * 4] = r * c[0] / 255; cor[w * 4 + 1] = q * c[1] / 255; cor[w * 4 + 2] = u * c[2] / 255; cor[w * 4 + 3] = 255;
                    viva[w] = p.viva;
                }
                for (let i = 0; i < o.idx.length; i += 3) { idx[t + i] = v + o.idx[i]; idx[t + i + 1] = v + o.idx[i + (vira ? 2 : 1)]; idx[t + i + 2] = v + o.idx[i + (vira ? 1 : 2)]; }
                v += o.n; t += o.idx.length;
            }
            return { grupo: g.grupo, familia: g.familia, pele: g.pele, pos, nor, uv, cor, viva, idx };
        });
    };
    // ---------- os mapas: as árvores numa malha só, com a folha no quadro da textura, e a tira que cobre as casas
    A.arvoreDoMapa = nome => {
        const q = M.mapa, o = q?.modelos[nome]?.m[0][1];
        if (!o) return null;
        const T = raiz.TRES, m = q.malha(o), g = new T.BufferGeometry(), nor = new Int8Array(m.n * 4);
        for (let i = 0; i < m.n; i++) nor.set([m.nor[i * 3], m.nor[i * 3 + 1], m.nor[i * 3 + 2], 0], i * 4);
        g.setAttribute('position', new T.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new T.BufferAttribute(m.uv, 2)); g.setAttribute('color', new T.BufferAttribute(m.cor, 3, true)); g.setAttribute('luz', new T.BufferAttribute(new Float32Array(m.n), 1));
        g.setIndex(new T.BufferAttribute(m.idx, 1));
        g.userData.folha = true;
        return g;
    };
    // Quadros iguais numa DataArrayTexture. Uma foto só é uma tira em pé.
    A.tiraDeFotos = (fotos, lado, fino = 4) => {
        const T = raiz.TRES, tira = !Array.isArray(fotos), n = tira ? round(fotos.height / fotos.width) : fotos.length, d = new Uint8Array(lado * lado * 4 * n), t = document.createElement('canvas'), x = t.getContext('2d', { willReadFrequently: true });
        t.width = t.height = lado;
        for (let i = 0; i < n; i++) { if (tira) x.drawImage(fotos, 0, i * fotos.width, fotos.width, fotos.width, 0, 0, lado, lado); else x.drawImage(fotos[i], 0, 0, lado, lado); d.set(x.getImageData(0, 0, lado, lado).data, i * lado * lado * 4); }
        const q = new T.DataArrayTexture(d, lado, lado, n);
        q.wrapS = q.wrapT = T.RepeatWrapping; q.magFilter = T.LinearFilter; q.minFilter = T.LinearMipmapLinearFilter; q.generateMipmaps = true; q.anisotropy = fino; q.needsUpdate = true;
        return q;
    };

    // ---------- as texturas
    const foto = nome => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(Error(nome)); i.src = `${PASTA}${nome}.webp`; });
    const QUADROS = ['madeira', 'bloco', 'laje', 'reboco', 'marmore', 'terra', 'rocha', 'casca'];
    A.trazerChao = async () => { const [j, cor, relevo] = await Promise.all([fetch(`${PASTA}chao.json`).then(r => r.json()), Promise.all(QUADROS.map(n => foto(`chao-${n}`))), Promise.all(QUADROS.map(n => foto(`chao-${n}-n`)))]); return { cor, relevo, medias: QUADROS.map(n => j.medias[j.nomes.indexOf(n)]) }; };
    A.trazerMapa = async () => { const [ok, folhas, casas] = await Promise.all([A.trazerModelos(['mapa']), foto('mapa'), foto('cidade')]); if (!ok) return null; const T = raiz.TRES, t = new T.Texture(folhas); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return A.FOTOS_DO_MAPA = { folhas: t, casas, medias: M.mapa.cidade }; };
    // Cada pele é pedida uma vez, quando uma peça da sala precisa dela.
    A.pelesDosModelos = chao => {
        const T = raiz.TRES, feitas = new Map(), vindo = [];
        const pele = nome => { if (feitas.has(nome)) return feitas.get(nome); const t = new T.Texture(); t.flipY = false; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (!nome.endsWith('-n')) t.colorSpace = T.SRGBColorSpace; feitas.set(nome, t); vindo.push(foto(nome).then(i => { t.image = i; t.needsUpdate = true; }, () => null)); return t; };
        return { chao, pele, prontas: () => Promise.all(vindo) };
    };
})(typeof window === 'undefined' ? globalThis : window);
