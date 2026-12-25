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

    A.trechosDoCaminho = nome => A.TUNEIS[nome].split('M').slice(1).map(t => {
        const pontos = t.split('L').map(p => p.trim().split(' ').map(Number));
        return pontos.slice(1).reduce((soma, p, i) => soma + reta(p, pontos[i]), 0) * A.VIAGEM.kmPorUnidade;
    });
    A.viagemPeloCaminho = (caminho, km, id) => {
        const m = caminho.agua ? A.VIAGEM.rioMudo : modo('subterraneo', caminho.estreito ? 'pe' : id);
        return { km, ...gasto(km, m), como: caminho.estreito && id !== 'pe' ? 'só a pé' : m.como };
    };
    A.contarViagem = v => v.km < 1 ? 'ao lado' : `${A.distancia(v.km)}, ${A.duracao(v)} ${v.como}`;
})();
