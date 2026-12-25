// Traça as estradas da superfície e escreve dados/estradas.js. Cada caminho vem em pedaços: terra, ponte ou barco.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { RAIZ, carregar } from '../carregar.mjs';
import { gerar } from '../gerar.mjs';

const relogio = Date.now();
const A = carregar();
const G = A.geometria, T = A.TERRITORIOS, M = A.MAPA;
const { largura: W, altura: H } = M;
const { max, min, floor, ceil, round, hypot } = Math;

// Água mais larga que isto, em unidades do mapa, a viagem a pé contorna, se a volta for razoável.
const VAO = 2.4;

// O chão em máscara: 0 é mar, 1 é terra, 2 é rio. FINO pontos por unidade do mapa.
const FINO = 4;
function mascara(f) {
    const w = W * f, h = H * f, m = new Uint8Array(w * h), cortes = Array.from({ length: h }, () => []);
    for (const { p } of G.desdobrar(M.terreno.terra + T.ilhotas)) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [[ax, ay], [bx, by]] = p[i][1] < p[j][1] ? [p[i], p[j]] : [p[j], p[i]];
        for (let y = max(0, ceil(ay * f - .5)); y < min(h, by * f - .5); y++) cortes[y].push(ax * f + (bx - ax) * ((y + .5) - ay * f) / (by - ay));
    }
    cortes.forEach((l, y) => { l.sort((a, b) => a - b); for (let k = 0; k + 1 < l.length; k += 2) m.fill(1, y * w + max(0, ceil(l[k] - .5)), y * w + min(w, ceil(l[k + 1] - .5))); });
    for (const r of A.RIOS) for (let i = 1; i < r.length; i++) {
        const [a, b] = [r[i - 1], r[i]], l = max(a[2], b[2]) / 2 + (f === 1 ? .45 : 0);
        for (let y = max(0, floor((min(a[1], b[1]) - l) * f)); y <= min(h - 1, (max(a[1], b[1]) + l) * f); y++) for (let x = max(0, floor((min(a[0], b[0]) - l) * f)); x <= min(w - 1, (max(a[0], b[0]) + l) * f); x++)
            if (m[y * w + x] === 1 && G.projetar([(x + .5) / f, (y + .5) / f], a, b).d < l) m[y * w + x] = 2;
    }
    return m;
}
const fina = mascara(FINO), NOMES = ['mar', 'terra', 'rio'];
export const oQue = ([x, y]) => NOMES[fina[min(H * FINO - 1, max(0, floor(y * FINO))) * W * FINO + min(W * FINO - 1, max(0, floor(x * FINO)))]];

// Grade de busca, de uma unidade. "beira" conta as casas até a outra margem.
const grade = mascara(1), beira = new Uint8Array(W * H).fill(4);
for (let i = 0; i < W * H; i++) for (let d = 3; d >= 1; d--) for (const [a, b] of [[d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, d], [d, -d], [-d, -d]]) {
    const x = i % W + a, y = floor(i / W) + b;
    if (x >= 0 && y >= 0 && x < W && y < H && Boolean(grade[y * W + x]) !== Boolean(grade[i])) beira[i] = d;
}

const PASSOS = [-2, -1, 0, 1, 2].flatMap(y => [-2, -1, 0, 1, 2].map(x => [x, y])).filter(([x, y]) => Math.abs(x) + Math.abs(y) === 1 || Math.abs(x * y) === 1 || Math.abs(x * y) === 2).map(([x, y]) => [x, y, hypot(x, y)]);
const CUSTO = {
    pe: { terra: 1, mar: 14, rio: 5, praia: .5 },
    contorno: { terra: 1, mar: 400, rio: 5, praia: .5 },
    misto: { terra: 1, mar: 3, rio: 5, praia: 0 },
    mar: { terra: 9, mar: 1, rio: 9, praia: .4 }
};
function procurar(de, ate, jeito, folga) {
    const c = CUSTO[jeito], casa = p => floor(p[1]) * W + floor(p[0]);
    const x0 = max(0, floor(min(de[0], ate[0]) - folga)), x1 = min(W - 1, ceil(max(de[0], ate[0]) + folga)), y0 = max(0, floor(min(de[1], ate[1]) - folga)), y1 = min(H - 1, ceil(max(de[1], ate[1]) + folga));
    const larg = x1 - x0 + 1, n = larg * (y1 - y0 + 1), dist = new Float32Array(n).fill(Infinity), antes = new Int32Array(n).fill(-1), feito = new Uint8Array(n);
    const local = i => (floor(i / W) - y0) * larg + i % W - x0, peso = i => (grade[i] === 0 ? c.mar : grade[i] === 2 ? c.rio : c.terra) + (beira[i] < 3 ? c.praia * (3 - beira[i]) : 0);
    const ini = local(casa(de)), fim = local(casa(ate)), filas = [], ALTO = 4, [mx, my] = [fim % larg, floor(fim / larg)];
    // Quem está mais perto do destino vai na frente. Sem isso, uma rota longa varreria o mapa inteiro.
    const falta = i => hypot(i % larg - mx, floor(i / larg) - my), marcar = i => (filas[floor((dist[i] + falta(i)) * ALTO)] ||= []).push(i);
    dist[ini] = 0;
    marcar(ini);
    for (let f = 0; f < filas.length && !feito[fim]; f++) for (const i of filas[f] || []) {
        if (feito[i]) continue;
        feito[i] = 1;
        const x = i % larg, y = floor(i / larg), aqui = peso((y + y0) * W + x + x0);
        for (const [a, b, passo] of PASSOS) {
            const u = x + a, v = y + b;
            if (u < 0 || v < 0 || u >= larg || v > y1 - y0) continue;
            const j = v * larg + u, meio = Math.abs(a * b) === 2 ? peso((y + y0 + round(b / 2)) * W + x + x0 + round(a / 2)) : 0;
            const d = dist[i] + passo * (meio ? max((aqui + peso((v + y0) * W + u + x0)) / 2, meio) : (aqui + peso((v + y0) * W + u + x0)) / 2);
            if (d < dist[j]) { dist[j] = d; antes[j] = i; marcar(j); }
        }
    }
    const caminho = [];
    for (let i = fim; i !== -1; i = antes[i]) caminho.unshift([i % larg + x0 + .5, floor(i / larg) + y0 + .5]);
    return [de, ...caminho.slice(1, -1), ate];
}

// Estica o caminho da grade: tira os degraus sem trocar de chão, e arredonda as quinas.
function esticar(p, torto) {
    const chaoDe = q => grade[floor(q[1]) * W + floor(q[0])], tipos = p.map(chaoDe), cantos = [0];
    const reto = (i, j) => { const n = ceil(G.dist(p[i], p[j]) / .5); for (let k = 0; k <= n; k++) { const q = G.entre(p[i], p[j], k / n), m = floor(q[1]) * W + floor(q[0]); if (grade[m] !== tipos[i] || beira[m] < 2 && k / n > .05 && k / n < .95) return false; } return true; };
    for (let i = 0; i < p.length - 1;) {
        let j = i + 1;
        while (j + 1 < p.length && tipos[j + 1] === tipos[i] && j - i < 90 && reto(i, j + 1)) j++;
        cantos.push(i = j);
    }
    const linha = cantos.map(i => p[i]), solta = [linha[0]];
    for (let i = 1; i < linha.length; i++) {
        const [a, b] = [linha[i - 1], linha[i]], d = G.dist(a, b);
        if (torto && d > 7) for (const t of [.33, .67]) solta.push(G.polar(d * torto * (t < .5 ? 1 : .8), G.rumo(a, b) + Math.PI / 2, G.entre(a, b, t)));
        solta.push(b);
    }
    return G.suavizar(solta, 2);
}
const curva = (a, b, desvio) => {
    const m = [(a[0] + b[0]) / 2 - (b[1] - a[1]) * desvio, (a[1] + b[1]) / 2 + (b[0] - a[0]) * desvio], n = max(6, ceil(G.dist(a, b) / 3));
    return Array.from({ length: n + 1 }, (_, i) => { const u = i / n, v = 1 - u; return [0, 1].map(k => v * v * a[k] + 2 * v * u * m[k] + u * u * b[k]); });
};
const partir = l => G.repartir(l, oQue, .3).map(t => ({ ...t, c: G.comprimento(t.p) }));
const conta = (l, vale) => partir(l).filter(vale);
const largo = t => t.tipo === 'mar' && t.c > VAO;

function tracar(a, b, jeito, torto, km) {
    if (jeito === 'pe') {
        const simples = curva(a, b, torto);
        if (!conta(simples, t => t.tipo === 'mar' || t.c > 3.6 && t.tipo === 'rio').length) return simples;
    }
    const buscar = modo => {
        let melhor = null;
        for (const folga of [16, 60, 160, 400]) {
            const cru = procurar(a, b, modo, folga);
            for (const t of [torto * .5, 0]) {
                const l = esticar(cru, t), partes = partir(l), ruim = jeito === 'pe' ? largo : q => jeito === 'mar' && q.tipo === 'terra' && q.c > 9, nota = partes.filter(ruim).length * 100 + partes.length;
                if (!melhor || nota < melhor.nota) melhor = { l, nota, c: G.comprimento(l) };
            }
            if (melhor.nota < 100) break;
        }
        return melhor;
    };
    const direto = buscar(jeito);
    if (jeito !== 'pe' || direto.nota < 100) return direto.l;
    // A pé, água larga se contorna. Se a volta passar muito do que a viagem mede, fica a ponte longa, no ponto mais estreito.
    const volta = buscar('contorno');
    return volta.nota < 100 && volta.c * A.VIAGEM.kmPorUnidade < 1.5 * km ? volta.l : direto.l;
}

// Junta os pedaços miúdos e dá nome a cada um: t (terra), p (ponte), b (barco).
function pedacos(linha, jeito) {
    const partes = [];
    for (const q of partir(linha)) {
        const letra = q.tipo === 'terra' ? 't' : q.tipo === 'rio' || jeito === 'pe' ? 'p' : 'b', u = partes[partes.length - 1];
        const migalha = q.c < .35 && u;
        if (u && (u.letra === letra || migalha)) u.p.push(...q.p.slice(1)); else partes.push({ letra, p: [...q.p] });
    }
    return partes;
}
const enxugar = p => {
    if (p.length < 3) return p;
    let pior = 0, k = 0;
    for (let i = 1; i < p.length - 1; i++) { const d = G.projetar(p[i], p[0], p[p.length - 1]).d; if (d > pior) { pior = d; k = i; } }
    return pior < .1 ? [p[0], p[p.length - 1]] : [...enxugar(p.slice(0, k + 1)).slice(0, -1), ...enxugar(p.slice(k))];
};
const escrever = partes => partes.map(({ letra, p }) => letra + enxugar(p).map(q => q.map(v => Number(v.toFixed(1))).join(' ')).join(' ')).join('');

function fazer({ id, a, b, porMar, viagem = A.viagensDeCima(A.chao(), a, [b], 'pe')[0] }) {
    const torto = (G.sorte(id)() - .5) * .24, jeito = porMar ? 'mar' : /barco/.test(viagem.como) ? 'misto' : 'pe', avisos = [];
    let partes = pedacos(tracar(a, b, jeito, torto, viagem.km), jeito);
    if (jeito === 'misto' && !partes.some(q => q.letra !== 't')) partes = pedacos(tracar(a, b, 'mar', torto), jeito);
    // Viagem de barco sem mar no meio: o rio se cruza de balsa. Via fluvial que a pintura não mostra vira canal (c), com água própria.
    if (jeito !== 'pe' && !partes.some(q => q.letra === 'b')) for (const q of partes) if (q.letra === 'p') q.letra = 'b'; else if (jeito === 'mar') q.letra = 'c';
    if (jeito === 'pe' && partes.some(q => q.letra === 'p' && G.comprimento(q.p) > 9)) avisos.push(`${id}: ponte comprida demais`);
    if (jeito !== 'pe' && !partes.some(q => 'bc'.includes(q.letra))) avisos.push(`${id}: a viagem é de barco, e não sobrou água`);
    return { texto: escrever(partes), avisos };
}

// O que há para traçar: as estradas de cada reino, os vizinhos separados por água e as rotas entre reinos.
function trabalhos() {
    const { arquivos } = gerar(A), texto = arquivos['gerado/mapa-reinos.js'], D = JSON.parse(texto.slice(texto.indexOf('=') + 1, texto.lastIndexOf(';')));
    const ponto = id => { const [r, l] = id.split('/'); return T.reinos[r].locais[l].slice(0, 2); };
    const lista = new Map(), por = (grupo, id, a, b, porMar, viagem) => { if (!lista.has(`${grupo} ${id}`)) lista.set(`${grupo} ${id}`, { grupo, id, a, b, porMar, viagem }); };
    for (const [r, { estradas }] of Object.entries(D.reinos)) for (const [, paradas, agua] of estradas) paradas.slice(1).forEach((p, i) => {
        const [a, b] = [`${r}/${paradas[i]}`, `${r}/${p}`].sort();
        por(agua ? 'mar' : 'terra', `${a}|${b}`, ponto(a), ponto(b), agua);
    });
    for (const [r, { locais }] of Object.entries(D.reinos)) for (const l of Object.keys(locais)) for (const v of A.saidasDeCima(D.reinos, `local/${r}/${l}`)) {
        const id = [`${r}/${l}`, v.chave.slice(6)].sort().join('|'), [de, ate] = id.split('|').map(ponto);
        if (v.agua || [-.13, 0, .13].some(t => conta(curva(de, ate, t), q => q.tipo === 'mar').length)) por('terra', id, de, ate, false, v.viagem);
    }
    for (const { nome, agua, pontas: [[a, , de], ...outras] } of D.rotas) for (const [b, , ate] of outras) por('rotas', `${A.slug(nome)}:${a}|${b}`, ponto(`${a}/${de}`), ponto(`${b}/${ate}`), agua);
    return [...lista.values()];
}

if (!isMainThread && workerData?.meus) parentPort.postMessage(workerData.meus.map(fazer));
else if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const lista = trabalhos(), TURMA = 3, feitos = [];
    await Promise.all(Array.from({ length: TURMA }, (_, n) => new Promise((pronto, erro) => {
        const ajudante = new Worker(new URL(import.meta.url), { workerData: { meus: lista.filter((_, i) => i % TURMA === n) } });
        ajudante.on('message', l => { l.forEach((f, i) => { feitos[i * TURMA + n] = f; }); pronto(); }).on('error', erro);
    })));
    const grupos = { terra: [], mar: [], rotas: [] };
    lista.forEach(({ grupo, id }, i) => { grupos[grupo].push(`        '${id}': '${feitos[i].texto}'`); feitos[i].avisos.forEach(a => console.log(a)); });
    writeFileSync(path.join(RAIZ, 'dados/estradas.js'), `// Gerado por ferramentas/mapa/estradas.mjs. Cada caminho vem em pedaços: t é terra, p é ponte, b é barco, c é canal, com os pontos em seguida.\nAedros.ESTRADAS = {\n${Object.entries(grupos).map(([g, l]) => `    ${g}: {\n${l.join(',\n')}\n    }`).join(',\n')}\n};\n`);
    console.log(Object.entries(grupos).map(([g, l]) => `${g} ${l.length}`).join(', '), `em ${round((Date.now() - relogio) / 1000)} s`);
}
