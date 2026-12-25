// A oficina do mapa em 3D: roda fora da tela (Web Worker), para as contas pesadas não travarem o arrasto.
// Pede-se { id, tarefa, ... } e ela devolve { id, ... }. As plantas são as mesmas de js/planta.js, que o mapa já usa.
(() => {
    importScripts('nucleo.js', 'territorio.js', 'geometria.js', 'viagem.js', 'planta.js', 'mapa3d-forma.js', '../dados/mapa.js', '../dados/lua.js', '../dados/rios.js', '../dados/viagem.js', '../dados/chao.js',
        '../dados/plantas.js', '../dados/territorios.js', '../dados/estradas.js', '../dados/tuneis.js', '../dados/fundos.js', '../gerado/mapa-reinos.js', '../gerado/subterraneo.js', '../gerado/relevo-3d.js');
    const A = self.Aedros, G = A.geometria, F = A.FORMA_3D, T = A.TERRITORIOS, S = A.SUBTERRANEO;
    const { min, max, abs, hypot, floor } = Math;
    const capitalDe = r => Object.keys(T.reinos[r].locais)[0];
    const xyDe = (r, id) => T.reinos[r].locais[id].slice(0, 2);
    const debaixo = S.cidades.flatMap(c => [c, ...c.vilas].map(v => [v.chave, xyDe(c.reino, v.local || capitalDe(c.reino)), c.reino]));

    const nomes = new Map();
    const anotar = lugares => lugares.forEach(l => nomes.set(l.chave, l.nome));
    // As saídas levam nome e tempo, como no mapa: é deles que saem "Estrada de" e "Portão de".
    const comNome = saidas => saidas.map(o => ({ chave: o.chave, nome: nomes.get(o.chave), rumo: o.rumo, tempo: A.contarViagem(o.viagem), agua: o.agua }));

    const TAREFAS = {
        superficie({ lugares }) {
            anotar(lugares);
            const [cx, cy] = A.LUA.ilha.centro, R = A.RELEVO_3D;
            const costa = F.poligonos(A.MAPA.terreno.terra + T.ilhotas).filter(p => hypot(p[0] - cx, p[1] - cy) > 30);
            const f = F.superficie({ costa, montes: F.coisas(R.montes.pontos, R.montes.tipos), rios: A.RIOS, lugares: F.medir(lugares) });
            return [{ ...f, lugares }, [f.H.buffer, f.sd.buffer, f.neve.buffer, f.pedra.buffer]];
        },
        embaixo({ lugares, pontos }) {
            anotar(lugares);
            const R = A.RELEVO_3D;
            const f = F.embaixo({ pontos, montes: F.coisas(R.montesDeBaixo.pontos, R.montesDeBaixo.tipos), lugares: F.medir(lugares) });
            return [{ ...f, lugares }, [f.H.buffer, f.sd.buffer, f.fundo.buffer]];
        },
        cidade({ chave, r }) {
            const [tipo, a, b] = chave.split('/'), baixo = tipo === 'baixo';
            const [, xy, reino] = baixo ? debaixo.find(([c]) => c === chave) : [, xyDe(a, b), a];
            const id = baixo ? a : b;
            if (!A.PLANTA_DE?.[reino]) importScripts(`../gerado/ruas/${reino}.js`);
            const doReino = A.PLANTA_DE[reino], reg = { ...(baixo ? doReino.baixo : doReino.locais)[id], nomes: doReino.nomes, chave };
            const saidas = comNome(baixo ? A.saidasDeBaixo(S, debaixo.map(([c, p]) => [c, p]), chave) : A.saidasDeCima(A.MAPA_REINOS.reinos, chave));
            const aguas = baixo ? S.marcos.filter(m => m.embaixo && /^Lago|água/.test(m.especie)) : [];
            const planta = A.planta(A.contextoDaPlanta(reg, { chao: A.chao(), xy, saidas, baixo, capital: id === capitalDe(reino), aguas }));
            const casas = erguer(planta, r / planta.R);
            const limpo = p => p.map(q => [q[0], q[1]]);
            return [{
                chave, R: planta.R, s: r / planta.R, solo: planta.solo, baixo, mar: planta.mar, ilha: planta.ilha, casas, quantas: planta.casas.length,
                vias: planta.vias.map(v => ({ classe: v.classe, larg: v.larg, nome: v.nome, linha: limpo(v.linha) })),
                quadras: planta.quarteiroes.map(limpo), solos: planta.solos.map(s => limpo(s.p)), campos: planta.campos.map(c => ({ p: limpo(c.p), tom: c.tom })), aguas: planta.aguas.map(limpo),
                piers: planta.piers.map(p => ({ p: [...p.p], a: p.a, c: p.c, larg: p.larg })), pontes: planta.pontes.map(o => ({ p: [...o.p], a: o.a, c: o.c, larg: o.larg })), muros: planta.muros.map(limpo), torres: limpo(planta.torres), fortes: planta.fortes.map(f => ({ patio: limpo(f.patio), torre: limpo(f.torre) })),
                rio: planta.rio && { linha: limpo(planta.rio.linha), larg: planta.rio.larg }, portoes: planta.portoes.map(p => ({ p: [...p.p], a: p.a, nome: p.nome })), palicada: Boolean(planta.palicada),
                arvores: planta.arvores.map(t => [...t]), bairros: planta.bairros.map(q => ({ nome: q.nome, nota: q.nota, c: [...q.c] })), gruta: planta.gruta && limpo(planta.gruta),
                pinos: planta.pinos.map(p => ({ id: p.id, nome: p.nome, tipo: p.tipo, cat: p.cat, comum: Boolean(p.comum), p: [...p.p], topo: p.casa?.topo || 0, reg: textoDe(p.reg) }))
            }, Object.values(casas).map(v => v.buffer)];
        }
    };
    const textoDe = r => r ? { nome: r.nome, tipo: r.tipo, nivel: r.nivel, desc: r.desc, dono: r.dono, oferta: r.oferta, quando: r.quando } : {};

    const PAREDES = { barro: ['#ead9b5', '#e2cda2', '#f0e3c6', '#dcc59a'], palha: ['#c9b189', '#bda27a', '#d3bd97', '#b3976d'], pedra: ['#b8b4aa', '#a9a59b', '#c6c1b4', '#9c998f'], taipa: ['#e6c594', '#dab683', '#efd3a8', '#cfa874'], fundo: ['#8f7f6b', '#81725f', '#9b8a74', '#776a5a'] };
    const TETOS = { barro: ['#b4583a', '#a64c32', '#bf6a48', '#984530', '#c07a52'], palha: ['#b0904f', '#a07f45', '#bd9e5e', '#957743', '#c7a968'], pedra: ['#6f7880', '#646d76', '#7d858b', '#596269', '#8a9094'], taipa: ['#d8b27c', '#cda56e', '#e2c08e', '#c29a64', '#e8cb9e'], fundo: ['#6b5876', '#5c4b67', '#7a6584', '#52435d', '#846f8c'] };
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

    // Uma casa por lote da planta: parede, telhado de duas águas no sentido mais comprido, terraço onde é de taipa.
    function erguer(planta, s) {
        const feitio = planta.baixo ? 'fundo' : { neve: 'pedra', areia: 'taipa', serra: planta.forma ? 'palha' : 'pedra' }[planta.solo] || (planta.forma ? 'palha' : 'barro');
        const paredes = PAREDES[feitio].map(rgb), tetos = TETOS[feitio].map(rgb), plano = feitio === 'taipa';
        const quantas = planta.casas.reduce((n, c) => n + c.p.length * 8 + 14, 0);
        const pos = new Float32Array(quantas * 3), nor = new Int8Array(quantas * 4), cor = new Uint8Array(quantas * 4), jan = new Int16Array(quantas * 2), idx = [];
        let v = 0;
        const por = (x, y, z, n, c, a, u = -1, w = 0) => {
            pos[v * 3] = x * s; pos[v * 3 + 1] = y * s; pos[v * 3 + 2] = z * s;
            nor[v * 4] = n[0] * 127; nor[v * 4 + 1] = n[1] * 127; nor[v * 4 + 2] = n[2] * 127;
            cor[v * 4] = c[0]; cor[v * 4 + 1] = c[1]; cor[v * 4 + 2] = c[2]; cor[v * 4 + 3] = a;
            jan[v * 2] = u < 0 ? -1 : u * 16; jan[v * 2 + 1] = w * 16;
            return v++;
        };
        for (const c of planta.casas) {
            // Casa de beira de estrada, longe da cidade, fica fora: o chão alisado não chega lá.
            if (hypot(c.c[0], c.c[1]) > planta.R * 1.28) continue;
            let p = c.p;
            if (G.area(p) < 0) p = [...p].reverse();
            const n = p.length, sorte = abs(Math.sin(c.c[0] * 12.9 + c.c[1] * 78.2) * 43758.5) % 1, parede = paredes[floor(sorte * 97) % paredes.length], teto = tetos[(c.tom ?? floor(sorte * 31)) % tetos.length], marca = floor(sorte * 254) + 1;
            const lados = p.map((q, i) => G.dist(q, p[(i + 1) % n])), curto = min(...lados), pinado = c.pino && !c.pino.comum;
            const andares = 1 + floor(sorte * 1.9 + (lados[0] > 13 ? .5 : 0) + (pinado ? .8 : 0)), h = 2.6 + andares * 3;
            for (let i = 0; i < n; i++) {
                const a = p[i], b = p[(i + 1) % n], N = [(b[1] - a[1]) / lados[i], 0, -(b[0] - a[0]) / lados[i]];
                const k = por(a[0], -1.5, a[1], N, parede, marca, 0, -1.5);
                por(b[0], -1.5, b[1], N, parede, marca, lados[i], -1.5); por(b[0], h, b[1], N, parede, marca, lados[i], h); por(a[0], h, a[1], N, parede, marca, 0, h);
                idx.push(k, k + 2, k + 1, k, k + 3, k + 2);
            }
            let topo = h;
            if (plano || n > 6) {
                const base = p.map(q => por(q[0], h, q[1], [0, 1, 0], teto, 0));
                for (let i = 1; i < n - 1; i++) idx.push(base[0], base[i + 1], base[i]);
            } else if (n === 4) {
                const k = lados[0] + lados[2] > lados[1] + lados[3] ? 1 : 0, sobe = min(4.4, curto * .46);
                topo += sobe;
                const m = i => G.entre(p[i % 4], p[(i + 1) % 4], .5), c1 = m(k), c2 = m(k + 2);
                for (const [i, x, y] of [[k + 1, c1, c2], [k + 3, c2, c1]]) {
                    const a = p[i % 4], b = p[(i + 1) % 4], q = G.dist(a, b) || 1, meia = G.projetar(x, a, b).d || 1, l = hypot(sobe, meia), N = [(b[1] - a[1]) / q * sobe / l, meia / l, -(b[0] - a[0]) / q * sobe / l];
                    const e = por(a[0], h, a[1], N, teto, 0);
                    por(b[0], h, b[1], N, teto, 0); por(y[0], topo, y[1], N, teto, 0); por(x[0], topo, x[1], N, teto, 0);
                    idx.push(e, e + 2, e + 1, e, e + 3, e + 2);
                }
                for (const [i, x] of [[k, c1], [k + 2, c2]]) {
                    const a = p[i % 4], b = p[(i + 1) % 4], q = G.dist(a, b) || 1, N = [(b[1] - a[1]) / q, 0, -(b[0] - a[0]) / q];
                    const e = por(a[0], h, a[1], N, parede, 0);
                    por(b[0], h, b[1], N, parede, 0); por(x[0], topo, x[1], N, parede, 0);
                    idx.push(e, e + 2, e + 1);
                }
            } else {
                topo += min(4, curto * .4);
                for (let i = 0; i < n; i++) {
                    const a = p[i], b = p[(i + 1) % n], q = lados[i] || 1, N = [(b[1] - a[1]) / q * .6, .8, -(b[0] - a[0]) / q * .6];
                    const e = por(a[0], h, a[1], N, teto, 0);
                    por(b[0], h, b[1], N, teto, 0); por(c.c[0], topo, c.c[1], N, teto, 0);
                    idx.push(e, e + 2, e + 1);
                }
            }
            c.topo = topo;
        }
        return { pos: pos.slice(0, v * 3), nor: nor.slice(0, v * 4), cor: cor.slice(0, v * 4), jan: jan.slice(0, v * 2), idx: new Uint32Array(idx) };
    }

    self.onmessage = ({ data }) => {
        try {
            const [pronto, levar] = TAREFAS[data.tarefa](data);
            self.postMessage({ id: data.id, pronto }, levar);
        } catch (e) {
            self.postMessage({ id: data.id, erro: `${data.tarefa} ${data.chave || ''}: ${e.message}` });
        }
    };
})();
