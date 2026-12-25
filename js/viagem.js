(() => {
    const A = globalThis.Aedros;
    const EVITAR = { agua: 3, terra: 6 };
    const PASSOS = [-2, -1, 0, 1, 2].flatMap(y => [-2, -1, 0, 1, 2].map(x => [x, y])).filter(([x, y]) => Math.abs(x) + Math.abs(y) === 1 || Math.abs(x * y) === 1 || Math.abs(x * y) === 2)
        .map(([x, y]) => [x, y, Math.hypot(x, y), Math.abs(x * y) === 2 ? [[Math.sign(x) * (Math.abs(x) - 1), Math.sign(y) * (Math.abs(y) - 1)], [Math.sign(x), Math.sign(y)]] : []]);
    const reta = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const modo = (nivel, id) => A.VIAGEM[nivel].find(m => m.id === id);

    A.duracao = ({ horas, dias }) => {
        if (horas < .95) return `${Math.max(5, Math.round(horas * 12) * 5)} minutos`;
        if (dias < .9) return A.plural(Math.round(horas), 'hora', 'horas');
        const [n, um, varios] = dias >= 90 ? [dias / 30, 'mês', 'meses'] : [dias, 'dia', 'dias'];
        const meios = n >= 10 ? Math.round(n) : Math.max(1, Math.round(n * 2) / 2);
        return `${A.plural(Math.floor(meios), um, varios)}${meios % 1 ? ' e meio' : ''}`;
    };
    A.distancia = km => {
        const passo = km >= 1000 ? 10 : km >= 100 ? 5 : 1;
        return `${String(Math.max(1, Math.round(km / passo) * passo)).replace(/\B(?=(\d{3})+$)/g, '.')} km`;
    };

    let _chao;
    A.chao = () => _chao ||= { ...A.CHAO, casas: Uint8Array.from([...A.CHAO.trechos.matchAll(/([a-g])(\d+)/g)].flatMap(([, tipo, n]) => Array(Number(n)).fill(tipo.charCodeAt(0) - 97))) };

    A.percorrer = (chao, de, alvos, preferir) => {
        const { largura, altura, celula, casas, tipos } = chao;
        const porAgua = preferir === 'agua';
        const ritmo = tipos.map(t => porAgua && t === 'mangue' ? 0 : A.VIAGEM.chao[t] || 0);
        const meia = ritmo.map(r => ({
            terra: r ? .5 : 0,
            esforco: r ? .5 / r : 0,
            agua: r ? 0 : .5,
            custo: 2 / (r || 1) * (porAgua === Boolean(r) ? EVITAR[r ? 'terra' : 'agua'] : 1)
        }));
        const casa = ([x, y]) => Math.min(altura - 1, Math.max(0, Math.floor(y / celula))) * largura + Math.min(largura - 1, Math.max(0, Math.floor(x / celula)));
        const total = casas.length;
        const melhor = new Int32Array(total).fill(2 ** 30);
        const [terra, esforco, agua] = [0, 1, 2].map(() => new Float32Array(total));
        const cais = i => {
            if (!porAgua || !ritmo[casas[i]]) return i;
            const perto = PASSOS.map(([dx, dy, passo]) => [i + dy * largura + dx, passo]).filter(([j]) => casas[j] !== undefined && !ritmo[casas[j]]).sort((a, b) => a[1] - b[1]);
            return perto.length ? perto[0][0] : i;
        };
        const origem = cais(casa(de));
        const metas = alvos.map(p => cais(casa(p)));
        const faltam = new Set(metas);
        const filas = [[origem]];
        melhor[origem] = 0;
        for (let custo = 0; custo < filas.length && faltam.size; custo++) {
            for (const i of filas[custo] || []) {
                if (melhor[i] !== custo) continue;
                faltam.delete(i);
                const daqui = meia[casas[i]];
                for (const [dx, dy, passo, meio] of PASSOS) {
                    const x = i % largura + dx;
                    const y = Math.floor(i / largura) + dy;
                    if (x < 0 || y < 0 || x >= largura || y >= altura) continue;
                    const j = y * largura + x;
                    const d = passo * celula;
                    const dali = meia[casas[j]];
                    if (daqui.terra && dali.terra && meio.some(([a, b]) => !casas[i + b * largura + a])) continue;
                    if (meio.length && daqui.agua && dali.agua && meio.every(([a, b]) => casas[i + b * largura + a])) continue;
                    const novo = custo + Math.round(d * (daqui.custo + dali.custo));
                    if (novo >= melhor[j]) continue;
                    melhor[j] = novo;
                    terra[j] = terra[i] + d * (daqui.terra + dali.terra);
                    esforco[j] = esforco[i] + d * (daqui.esforco + dali.esforco);
                    agua[j] = agua[i] + d * (daqui.agua + dali.agua);
                    (filas[novo] ||= []).push(j);
                }
            }
        }
        const { kmPorUnidade, curvas } = A.VIAGEM;
        return metas.map((m, k) => {
            const centros = reta([origem % largura, Math.floor(origem / largura)], [m % largura, Math.floor(m / largura)]) * celula;
            const real = reta(de, alvos[k]);
            if (!centros) return { terra: real * kmPorUnidade * curvas.superficie, esforco: real * kmPorUnidade * curvas.superficie / (ritmo[casas[m]] || 1), agua: 0 };
            const acerto = real / centros * kmPorUnidade;
            return { terra: terra[m] * acerto * curvas.superficie, esforco: esforco[m] * acerto * curvas.superficie, agua: agua[m] * acerto };
        });
    };

    const gasto = (km, m) => ({ horas: km / m.kmh, dias: km / m.kmh / m.horas });
    const somar = (a, b) => ({ horas: a.horas + b.horas, dias: a.dias + b.dias });

    A.viagensDeCima = (chao, de, alvos, id) => {
        const escolhido = modo('superficie', id);
        if (id === 'voando') return alvos.map(p => { const km = reta(de, p) * A.VIAGEM.kmPorUnidade; return { km, ...gasto(km, escolhido), como: escolhido.como }; });
        const barco = modo('superficie', 'barco');
        const porBarco = id === 'barco';
        const andando = porBarco ? modo('superficie', 'pe') : escolhido;
        const minimo = 2 * chao.celula * A.VIAGEM.kmPorUnidade;
        return A.percorrer(chao, de, alvos, porBarco ? 'agua' : 'terra').map(({ terra, esforco, agua }) => {
            const embarca = porBarco ? agua >= minimo : agua > 0;
            const anda = terra >= minimo || !embarca;
            const tempo = embarca ? somar(gasto(agua, barco), gasto(esforco, andando)) : gasto(esforco + agua, andando);
            const como = porBarco ? (!embarca ? 'a pé, sem barco até lá' : anda ? 'de barco e a pé' : 'de barco') : embarca ? (anda ? `${andando.como} e de barco` : 'de barco') : andando.como;
            return { km: terra + agua, ...tempo, como };
        });
    };
    A.viagensDeBaixo = (de, alvos, id) => {
        const m = modo('subterraneo', id);
        return alvos.map(p => { const km = reta(de, p) * A.VIAGEM.kmPorUnidade * A.VIAGEM.curvas.subterraneo; return { km, ...gasto(km, m), como: m.como }; });
    };

    // Para onde se sai de uma localidade: até sete lugares perto, com a viagem a pé. Quem tem estrada direta conta como mais
    // perto, e fica de fora quem só parece perto: do outro lado de um canal, com uma volta enorme por terra.
    A.saidasDeCima = (reinos, chave) => {
        const [, reino, id] = chave.split('/'), T = A.TERRITORIOS.reinos, xy = T[reino].locais[id].slice(0, 2);
        const ligados = new Set(reinos[reino].estradas.filter(([, p]) => p.includes(id)).flatMap(([, p]) => { const i = p.indexOf(id); return [p[i - 1], p[i + 1]].filter(Boolean).map(o => `local/${reino}/${o}`); }));
        const perto = Object.entries(T).flatMap(([s, r]) => Object.entries(r.locais).map(([o, l]) => ({ chave: `local/${s}/${o}`, p: l.slice(0, 2), ligado: ligados.has(`local/${s}/${o}`) }))).filter(o => o.chave !== chave)
            .map(o => ({ ...o, d: reta(o.p, xy) * (o.ligado ? .3 : 1) })).sort((a, b) => a.d - b.d).slice(0, 12);
        A.viagensDeCima(A.chao(), xy, perto.map(o => o.p), 'pe').forEach((v, i) => { perto[i].viagem = v; perto[i].agua = /barco/.test(v.como); });
        const volta = o => !o.ligado && o.viagem.km > 2.3 * reta(o.p, xy) * A.VIAGEM.kmPorUnidade;
        return [...perto.filter(o => !volta(o)), ...perto.filter(volta)].slice(0, 7).filter((o, i) => i < 2 || !volta(o)).map(o => ({ ...o, rumo: A.rumoDaEstrada(chave, o.chave) }));
    };

    // As estradas de dados/estradas.js: pedaços de terra (t), ponte (p), barco (b) e canal (c), sempre saindo de "de".
    const lidas = new Map();
    const pedacos = texto => [...texto.matchAll(/([tpbc])([^tpbc]+)/g)].map(([, letra, n]) => { const v = n.trim().split(' ').map(Number); return { letra, p: v.flatMap((x, i) => i % 2 ? [] : [[x, v[i + 1]]]) }; });
    A.estrada = (grupo, id, avesso) => {
        const texto = A.ESTRADAS?.[grupo][id];
        if (!texto) return null;
        const chave = `${grupo} ${id} ${Boolean(avesso)}`;
        if (!lidas.has(chave)) lidas.set(chave, avesso ? pedacos(texto).reverse().map(t => ({ ...t, p: [...t.p].reverse() })) : pedacos(texto));
        return lidas.get(chave);
    };
    A.estradaEntre = (de, ate, grupo = 'terra') => { const [a, b] = [de, ate].map(c => c.replace(/^local\//, '')); return a < b ? A.estrada(grupo, `${a}|${b}`) : A.estrada(grupo, `${b}|${a}`, true); };
    A.comprimentoDe = p => p.slice(1).reduce((s, q, i) => s + reta(q, p[i]), 0) * A.VIAGEM.kmPorUnidade;
    // O traço faz um pouco mais de curva que a conta: sem o desconto, um dia de barco viraria um dia e meio.
    A.travessia = (km, embaixo) => `${A.distancia(km)}, ${A.duracao(embaixo ? gasto(km, A.VIAGEM.rioMudo) : gasto(km * .98, modo('superficie', 'barco')))}`;
    // O rumo de quem sai: para onde a estrada começa, que nem sempre é para onde o lugar fica.
    A.rumoDaEstrada = (de, ate) => {
        const ponto = chave => { const [, r, l] = chave.split('/'); return A.TERRITORIOS.reinos[r].locais[l]; };
        const a = ponto(de), linha = (A.estradaEntre(de, ate) || []).flatMap(t => t.p), p = linha.find(q => reta(q, a) > 4) || ponto(ate);
        return Math.atan2(p[1] - a[1], p[0] - a[0]);
    };

    A.linhasDoTunel = nome => A.TUNEIS[nome].split('M').slice(1).map(t => t.split('L').map(p => p.trim().split(' ').map(Number)));
    A.trechosDoCaminho = nome => A.linhasDoTunel(nome).map(A.comprimentoDe);

    // Embaixo, a estrada contorna os lagos e cruza vão e rio por ponte. O contorno deles está em dados/fundos.js.
    let _fundos;
    const caixa = p => [0, 1].map(k => Math.min(...p.map(q => q[k]))).concat([0, 1].map(k => Math.max(...p.map(q => q[k]))));
    const fundos = () => _fundos ||= Object.fromEntries(Object.entries(A.FUNDOS).map(([nome, l]) => [nome, l.map(v => { const p = v.flatMap((x, i) => i % 2 ? [] : [[x, v[i + 1]]]); return { p, caixa: caixa(p) }; })]));
    const nele = ({ p, caixa: [a, b, c, d] }, q) => q[0] > a && q[0] < c && q[1] > b && q[1] < d && A.geometria.dentro(p, q);
    A.contornarLagos = linha => {
        const G = A.geometria;
        let l = linha.flatMap((p, i) => { if (!i) return [p]; const n = Math.max(1, Math.ceil(reta(linha[i - 1], p) / .5)); return Array.from({ length: n }, (_, k) => G.entre(linha[i - 1], p, (k + 1) / n)); });
        for (const lago of fundos().lagos) {
            const i = l.findIndex(p => nele(lago, p)), j = l.length - 1 - [...l].reverse().findIndex(p => nele(lago, p));
            if (i < 1 || j > l.length - 2) continue;
            const anel = lago.p, n = anel.length, meio = [0, 1].map(k => (lago.caixa[k] + lago.caixa[k + 2]) / 2), perto = p => anel.reduce((m, q, k) => reta(q, p) < reta(anel[m], p) ? k : m, 0);
            const [a, b] = [perto(l[i]), perto(l[j])], volta = passo => { const v = [anel[a]]; for (let k = a; k !== b;) v.push(anel[k = (k + passo + n) % n]); return v; };
            const margem = [volta(1), volta(-1)].sort((x, y) => A.comprimentoDe(x) - A.comprimentoDe(y))[0].map(p => G.polar(.8, G.rumo(meio, p), p));
            l = [...l.slice(0, Math.max(1, i - 2)), ...G.suavizar(margem, 2), ...l.slice(j + 3)];
        }
        return l;
    };
    A.partirEmbaixo = linha => {
        const mudo = A.linhasDoTunel('O Rio Mudo'), { lagos, vaos } = fundos();
        const oQue = p => vaos.some(v => nele(v, p)) || mudo.some(l => A.geometria.naLinha(p, l).d < 1) || lagos.some(v => nele(v, p)) ? 'p' : 't';
        return A.geometria.repartir(linha, oQue, .25).map(({ tipo, p }) => ({ letra: tipo, p }));
    };
    // O túnel que vai direto de uma cidade de baixo a outra, no sentido pedido.
    A.tunelEntre = (S, de, ate) => {
        const [m, n] = [de, ate].map(k => S.cidades.find(c => c.chave === k)?.reino);
        for (const c of S.caminhos) {
            const [i, j] = [c.reinos.indexOf(m), c.reinos.indexOf(n)];
            if (i < 0 || j < 0 || Math.abs(i - j) !== 1) continue;
            const p = A.linhasDoTunel(c.nome)[Math.min(i, j)];
            return { caminho: c, km: A.comprimentoDe(p), partes: [{ letra: c.agua ? 'b' : 't', p: i < j ? p : [...p].reverse() }] };
        }
        return null;
    };
    A.saidasDeBaixo = (S, lugares, chave) => {
        const xy = lugares.find(([c]) => c === chave)[1];
        const todos = lugares.filter(([c]) => c !== chave).map(([c, p]) => { const tunel = A.tunelEntre(S, chave, c); return { chave: c, p, tunel, d: reta(p, xy) * (tunel ? .3 : 1) }; }).sort((a, b) => a.d - b.d).slice(0, 7);
        const quanto = A.viagensDeBaixo(xy, todos.map(t => t.p), 'pe');
        return todos.map(({ chave: c, p, tunel }, i) => {
            const rumo = tunel?.partes[0].p.find(q => reta(q, xy) > 4) || p;
            return { chave: c, p, rumo: Math.atan2(rumo[1] - xy[1], rumo[0] - xy[0]), agua: Boolean(tunel?.caminho.agua), viagem: tunel ? A.viagemPeloCaminho(tunel.caminho, tunel.km, 'pe') : quanto[i] };
        });
    };
    A.viagemPeloCaminho = (caminho, km, id) => {
        const m = caminho.agua ? A.VIAGEM.rioMudo : modo('subterraneo', caminho.estreito ? 'pe' : id);
        return { km, ...gasto(km, m), como: caminho.estreito && id !== 'pe' ? 'só a pé' : m.como };
    };
    A.contarViagem = v => v.km < 1 ? 'ao lado' : `${A.distancia(v.km)}, ${A.duracao(v)} ${v.como}`;
})();
