// A oficina do mapa em 3D: roda fora da tela (Web Worker), para as contas pesadas não travarem o arrasto.
// Pede-se { id, tarefa, ... } e ela devolve { id, ... }. As plantas são as mesmas de js/planta.js, que o mapa já usa.
(() => {
    importScripts('nucleo.js', 'territorio.js', 'geometria.js', 'viagem.js', 'planta.js', 'mapa3d-forma.js', 'mapa3d-obras.js', 'mapa3d-suspensa.js', 'mapa3d-vida.js', '../dados/mapa.js', '../dados/lua.js', '../dados/rios.js', '../dados/viagem.js', '../dados/chao.js',
        '../dados/plantas.js', '../dados/territorios.js', '../dados/estradas.js', '../dados/tuneis.js', '../dados/fundos.js', '../gerado/mapa-reinos.js', '../gerado/subterraneo.js', '../gerado/relevo-3d.js');
    const A = self.Aedros, F = A.FORMA_3D, T = A.TERRITORIOS, S = A.SUBTERRANEO;
    const { hypot, min, max } = Math;
    const capitalDe = r => Object.keys(T.reinos[r].locais)[0];
    const xyDe = (r, id) => T.reinos[r].locais[id].slice(0, 2);
    const debaixo = S.cidades.flatMap(c => [c, ...c.vilas].map(v => [v.chave, xyDe(c.reino, v.local || capitalDe(c.reino)), c.reino]));

    const nomes = new Map();
    const anotar = lugares => lugares.forEach(l => nomes.set(l.chave, l.nome));
    // As saídas levam nome e tempo, como no mapa: é deles que saem "Estrada de" e "Portão de".
    const comNome = saidas => saidas.map(o => ({ chave: o.chave, nome: nomes.get(o.chave), rumo: o.rumo, tempo: A.contarViagem(o.viagem), agua: o.agua }));

    function plantaDe(chave) {
        const [tipo, a, b] = chave.split('/'), baixo = tipo === 'baixo';
        const [, xy, reino] = baixo ? debaixo.find(([c]) => c === chave) : [, xyDe(a, b), a];
        const id = baixo ? a : b;
        if (!A.PLANTA_DE?.[reino]) importScripts(`../gerado/ruas/${reino}.js`);
        const doReino = A.PLANTA_DE[reino], reg = { ...(baixo ? doReino.baixo : doReino.locais)[id], nomes: doReino.nomes, chave };
        const saidas = comNome(baixo ? A.saidasDeBaixo(S, debaixo.map(([c, p]) => [c, p]), chave) : A.saidasDeCima(A.MAPA_REINOS.reinos, chave));
        const aguas = baixo ? S.marcos.filter(m => m.embaixo && /^Lago|água/.test(m.especie)) : [];
        return A.planta(A.contextoDaPlanta(reg, { chao: A.chao(), xy, saidas, baixo, capital: id === capitalDe(reino), aguas }));
    }

    A.plantaDaLocalidade = plantaDe;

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
            const planta = plantaDe(chave), suspensa = !baixo && F.SUSPENSOS[chave] !== undefined && A.suspender(planta, chave, r / planta.R);
            const feitio = baixo ? '' : A.MAPA_REINOS.reinos[a].locais[b][0], { casas, soltas, vida } = A.obras3D(planta, r / planta.R, true);
            // Até onde o chão da cidade é plano, em raios: no porto, até a ponta do último cais.
            const plano = min(1.28, planta.piers.reduce((m, p) => max(m, (hypot(p.p[0], p.p[1]) + p.c) / planta.R), 1.02));
            const limpo = p => p.map(q => [q[0], q[1]]);
            return [{
                chave, relevo: suspensa && { n: suspensa.n, meia: suspensa.meia, z: suspensa.alturas, chao: suspensa.campo }, vida: A.caminhosDaCidade(planta, vida, feitio), soltas: soltas.map(o => ({ ...o, p: [...o.p] })), R: planta.R, plano, s: r / planta.R, solo: planta.solo, baixo, mar: planta.mar, ilha: planta.ilha, casas, quantas: planta.casas.length,
                vias: planta.vias.map(v => ({ classe: v.classe, larg: v.larg, nome: v.nome, linha: limpo(v.linha) })),
                quadras: planta.quarteiroes.map(limpo), solos: planta.solos.map(s => limpo(s.p)), campos: planta.campos.map(c => ({ p: limpo(c.p), tom: c.tom })), aguas: planta.aguas.map(limpo),
                piers: planta.piers.map(p => ({ p: [...p.p], a: p.a, c: p.c, larg: p.larg })), pontes: planta.pontes.map(o => ({ p: [...o.p], a: o.a, c: o.c, larg: o.larg })), muros: planta.muros.map(limpo), torres: limpo(planta.torres), fortes: planta.fortes.map(f => ({ patio: limpo(f.patio), torre: limpo(f.torre) })),
                rio: planta.rio && { linha: limpo(planta.rio.linha), larg: planta.rio.larg }, portoes: planta.portoes.map(p => ({ p: [...p.p], a: p.a, nome: p.nome })), palicada: Boolean(planta.palicada),
                arvores: planta.arvores.map(t => [...t]), bairros: planta.bairros.map(q => ({ nome: q.nome, nota: q.nota, c: [...q.c] })), gruta: planta.gruta && limpo(planta.gruta),
                pinos: planta.pinos.map(p => ({ id: p.id, nome: p.nome, tipo: p.tipo, cat: p.cat, comum: Boolean(p.comum), p: [...(p.novo || p.p)], topo: p.alto || p.casa?.topo || 0, reg: textoDe(p.reg) }))
            }, [casas, ...soltas.map(o => o.malha)].flatMap(m => Object.values(m).map(v => v.buffer))];
        }
    };
    const textoDe = r => r ? { nome: r.nome, tipo: r.tipo, nivel: r.nivel, desc: r.desc, dono: r.dono, oferta: r.oferta, quando: r.quando } : {};

    self.onmessage = ({ data }) => {
        try {
            const [pronto, levar] = TAREFAS[data.tarefa](data);
            self.postMessage({ id: data.id, pronto }, levar);
        } catch (e) {
            self.postMessage({ id: data.id, erro: `${data.tarefa} ${data.chave || ''}: ${e.message}` });
        }
    };
})();
