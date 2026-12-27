// Corpos, roupas e cabelos de verdade para a gente das salas, a partir do material livre do MakeHuman (corpo e peles CC0; o vestido e a bota de Punkduck são CC BY 4.0).
// Veste cada peça no corpo, leva tudo para a posição de descanso dos movimentos que as salas já usam e devolve malhas com ossos. Quem chama é ferramentas/modelos.mjs.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const { min, max, abs, hypot } = Math, menos = (a, b) => a.map((v, k) => v - b[k]), mais = (a, b) => a.map((v, k) => v + b[k]), uni = v => { const t = hypot(...v) || 1; return v.map(q => q / t); }, vetor = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ponto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mul = ([a, b, c, d], [e, f, g, h]) => [d * e + a * h + b * g - c * f, d * f - a * g + b * h + c * e, d * g + a * f - b * e + c * h, d * h - a * e - b * f - c * g], inv = ([x, y, z, w]) => [-x, -y, -z, w], gira = ([x, y, z, w], [a, b, c]) => { const t = 2 * (y * c - z * b), u = 2 * (z * a - x * c), v = 2 * (x * b - y * a); return [a + w * t + y * v - z * u, b + w * u + z * t - x * v, c + w * v + x * u - y * t]; };
const entre = (a, b) => { const p = uni(a), q = uni(b); return uni([...vetor(p, q), 1 + ponto(p, q)]); };
// O giro que leva o par de direções (a, b) ao par (c, d).
const entrePares = (a, b, c, d) => { const g = entre(a, c), n = uni(a), n2 = uni(c), r = v => uni(menos(v, n2.map(q => q * ponto(v, n2)))), p = r(gira(g, uni(menos(b, n.map(q => q * ponto(b, n)))))), q = r(d), s = ponto(vetor(p, q), n2), k = Math.atan2(s, ponto(p, q)) / 2; return mul([...n2.map(v => v * Math.sin(k)), Math.cos(k)], g); };

// Onde cada pedaço da pele fica na folha original (de 0 a 1, de cima) e na folha menor que vai para a página (em 1024).
export const FOLHA_DA_PELE = [[.635, .175, 1, .858, 0, 0, 547, 1024], [.355, .797, .772, 1, 550, 0, 474, 230], [.2, .02, .56, .25, 550, 234, 474, 302], [.75, .857, .93, 1, 550, 540, 230, 183], [.005, .36, .16, .456, 784, 540, 240, 149], [0, .13, .09, .216, 550, 727, 180, 172], [.675, .13, .76, .216, 734, 727, 170, 172]];
const naFolha = (u, v, r) => [(r[4] + (u - r[0]) / (r[2] - r[0]) * r[6]) / 1024, (r[5] + (v - r[1]) / (r[3] - r[1]) * r[7]) / 1024];

function lerObj(arq) {
    const v = [], vt = [], f = []; let g = '';
    for (const l of readFileSync(arq, 'utf8').split('\n')) { const p = l.trim().split(/\s+/); if (p[0] === 'v') v.push(p.slice(1, 4).map(Number)); else if (p[0] === 'vt') vt.push(p.slice(1, 3).map(Number)); else if (p[0] === 'g') g = p[1]; else if (p[0] === 'f') f.push({ g, c: p.slice(1).map(q => q.split('/').map(n => n ? Number(n) - 1 : -1)) }); }
    return { v, vt, f };
}

export function abrirGente(PASTA) {
    const base = lerObj(join(PASTA, '3dobjs/base.obj')), rig = JSON.parse(readFileSync(join(PASTA, 'rigs/default.mhskel'), 'utf8')), pesos = JSON.parse(readFileSync(join(PASTA, 'rigs/default_weights.mhw'), 'utf8')).weights;
    const alvo = n => readFileSync(join(PASTA, 'targets/macrodetails', `${n}.target`), 'utf8').split('\n').filter(l => /^\d/.test(l)).map(l => l.trim().split(/\s+/).map(Number));
    // Osso daqui → osso dos movimentos.
    const DEDOS = ['thumb', 'index', 'middle', 'ring', 'pinky'];
    const ossoDe = n => { const s = n.endsWith('.L') ? '_l' : n.endsWith('.R') ? '_r' : '', m = n.replace(/\.[LR]$/, ''), d = /^finger(\d)-(\d)$/.exec(m); return d ? `${DEDOS[d[1] - 1]}_0${d[2]}${s}` : /^metacarpal|^wrist/.test(m) ? `hand${s}` : /^lowerarm/.test(m) ? `lowerarm${s}` : /^upperarm/.test(m) ? `upperarm${s}` : /^clavicle/.test(m) ? `clavicle${s}` : /^upperleg/.test(m) ? `thigh${s}` : /^lowerleg/.test(m) ? `calf${s}` : m === 'foot' ? `foot${s}` : /^toe/.test(m) ? `ball${s}` : m === 'root' || m === 'pelvis' ? 'pelvis' : m === 'spine05' || m === 'spine04' ? 'spine_01' : m === 'spine03' ? 'spine_02' : m === 'spine02' || m === 'spine01' || m === 'breast' ? 'spine_03' : /^neck/.test(m) ? 'neck_01' : 'Head'; };
    const COMECO = { pelvis: 'root', spine_01: 'spine04', spine_02: 'spine03', spine_03: 'spine02', neck_01: 'neck01', Head: 'head' }, comecoDe = o => { if (COMECO[o]) return COMECO[o]; const s = o.endsWith('_l') ? '.L' : '.R', m = o.slice(0, -2), d = /^(thumb|index|middle|ring|pinky)_0(\d)$/.exec(m); return (d ? `finger${DEDOS.indexOf(d[1]) + 1}-${d[2]}` : { clavicle: 'clavicle', upperarm: 'upperarm01', lowerarm: 'lowerarm01', hand: 'wrist', thigh: 'upperleg01', calf: 'lowerleg01', foot: 'foot', ball: 'toe2-1' }[m]) + s; };

    // sexo m|f; raca, idade, musculo e peso são misturas: { african: .2, … }. ossos, pais, G: o descanso dos movimentos. altura em metros.
    return ({ sexo, raca, idade, forca = 'averagemuscle', peso = 'averageweight', altura, ossos, pais, G, molde }) => {
        const S = sexo === 'm' ? 'male' : 'female', P = base.v.map(p => [...p]), soma = (nome, k) => { for (const [i, x, y, z] of alvo(nome)) { P[i][0] += x * k; P[i][1] += y * k; P[i][2] += z * k; } };
        for (const [i, ki] of Object.entries(idade)) { for (const [r, kr] of Object.entries(raca)) soma(`${r}-${S}-${i}`, ki * kr); soma(`universal-${S}-${i}-${forca}-${peso}`, ki); }
        const corpo = P.slice(0, 13380), ys = corpo.map(p => p[1]), y0 = min(...ys), e = altura / (max(...ys) - y0);
        for (const p of P) { p[0] *= e; p[1] = (p[1] - y0) * e; p[2] *= e; }
        const junta = n => { const l = rig.joints[rig.bones[n].head]; return l.reduce((s, i) => mais(s, P[i]), [0, 0, 0]).map(v => v / l.length); };
        const J = ossos.map(o => o === 'root' ? [0, 0, 0] : junta(comecoDe(o))), id = n => ossos.indexOf(n);
        // O corpo sai da pose em que foi feito e vai para a de descanso dos movimentos: só braço, mão, dedo e perna giram.
        const FILHO = { clavicle: null, upperarm: 'lowerarm', lowerarm: 'hand', thigh: 'calf', calf: 'foot' }, giro = [], onde = [];
        ossos.forEach((o, i) => {
            const p = pais[i], q0 = p < 0 ? [0, 0, 0, 1] : giro[p]; onde[i] = p < 0 ? [0, 0, 0] : mais(onde[p], gira(q0, menos(J[i], J[p])));
            const s = o.slice(-2), m = o.slice(0, -2), d = /^(thumb|index|middle|ring|pinky)_0(\d)$/.exec(m), f = d ? (d[2] < 3 ? `${d[1]}_0${+d[2] + 1}${s}` : null) : FILHO[m] ? FILHO[m] + s : null;
            if (f) giro[i] = entre(menos(J[id(f)], J[i]), menos(G[id(f)].t, G[i].t));
            else if (m === 'hand') { const a = id('middle_01' + s), b = id('index_01' + s), c = id('pinky_01' + s); giro[i] = entrePares(menos(J[a], J[i]), menos(J[b], J[c]), menos(G[a].t, G[i].t), menos(G[b].t, G[c].t)); }
            else giro[i] = /^(foot|ball|clavicle)/.test(m) || !/_[lr]$/.test(o) ? [0, 0, 0, 1] : q0;
        });
        // Quanto cada osso puxa cada ponto, já nos ossos dos movimentos.
        const W = P.map(() => new Map());
        for (const [n, l] of Object.entries(pesos)) { if (/^shoulder/.test(n)) { const s = n.endsWith('.L') ? '_l' : '_r', a = id('clavicle' + s), b = id('upperarm' + s); for (const [i, w] of l) { W[i].set(a, (W[i].get(a) || 0) + w * .5); W[i].set(b, (W[i].get(b) || 0) + w * .5); } continue; } const o = id(ossoDe(n)); for (const [i, w] of l) W[i].set(o, (W[i].get(o) || 0) + w); }
        // Outro rosto no mesmo esqueleto: a cabeça encosta onde o pescoço do molde está.
        const desvio = molde ? menos(molde.onde[id('Head')], onde[id('Head')]) : [0, 0, 0];
        const posar = (p, w) => { let s = [0, 0, 0], t = 0; for (const [o, k] of w) { const q = mais(gira(giro[o], menos(p, J[o])), onde[o]); s = s.map((v, j) => v + q[j] * k); t += k; } return t ? s.map((v, j) => v / t + desvio[j]) : p; };
        const quatro = w => { const l = [...w].filter(q => q[1] > .01).sort((a, b) => b[1] - a[1]).slice(0, 4), t = l.reduce((s, q) => s + q[1], 0) || 1; while (l.length < 4) l.push([l[0]?.[0] ?? 1, 0]); if (!t) l[0][1] = 1; return l.map(([o, k]) => [o, k / t]); };
        const montar = (pele, pos, w, vt, faces, uvDe = (u, v) => [u, 1 - v]) => {
            const N = pos.map(() => [0, 0, 0]), cola = new Map(), par = pos.map((p, i) => { const k = p.map(v => Math.round(v * 5000)).join(); if (!cola.has(k)) cola.set(k, i); return cola.get(k); });
            for (const f of faces) for (let i = 2; i < f.length; i++) { const [a, b, c] = [f[0][0], f[i - 1][0], f[i][0]], n = vetor(menos(pos[b], pos[a]), menos(pos[c], pos[a])); for (const q of [a, b, c]) for (let k = 0; k < 3; k++) N[par[q]][k] += n[k]; }
            const q = { pele, pos: [], nor: [], uv: [], cor: [], osso: [], peso: [], idx: [], temCor: false }, visto = new Map();
            const um = ([a, b], f) => { const k = `${a}/${b}`; if (visto.has(k)) return visto.get(k); const i = visto.size; visto.set(k, i); q.pos.push(...pos[a]); q.nor.push(...uni(N[par[a]])); const t = b >= 0 ? vt[b] : [0, 0]; q.uv.push(...uvDe(t[0], t[1], f)); q.cor.push(1, 1, 1); for (const [o, k2] of quatro(w[a])) { q.osso.push(o); q.peso.push(k2); } return i; };
            for (const f of faces) for (let i = 2; i < f.length; i++) q.idx.push(um(f[0], f), um(f[i - 1], f), um(f[i], f));
            return q;
        };
        const posto = P.map((p, i) => posar(p, W[i])), gola = J[id('neck_01')][1];
        // A pele que aparece: cabeça, pescoço, colo e mãos. O resto fica por baixo da roupa e nem vai para o arquivo.
        const pele = (serve, encolhe = 0, some = new Set()) => {
            const faces = base.f.filter(f => f.g === 'body' && f.c.every(([a]) => serve(P[a])) && !f.c.every(([a]) => some.has(a))).map(f => { const uv = f.c.map(([, b]) => [base.vt[b][0], 1 - base.vt[b][1]]), r = FOLHA_DA_PELE.find(r => uv.every(([u, v]) => u >= r[0] - .003 && u <= r[2] + .003 && v >= r[1] - .003 && v <= r[3] + .003)); return r ? Object.assign(f.c, { r }) : null; });
            const boas = faces.filter(Boolean); if (faces.length - boas.length > 60) console.log('   pele fora da folha:', faces.length - boas.length);
            const cada = base.f.length && montar('pele', posto, W, base.vt, boas, null || ((u, v, f) => naFolha(u, 1 - v, f.r)));
            if (encolhe) for (let i = 0; i < cada.pos.length / 3; i++) { const k = max(0, min(1, (gola + desvio[1] + .01 - cada.pos[i * 3 + 1]) / .05)) * encolhe; for (let j = 0; j < 3; j++) cada.pos[i * 3 + j] -= cada.nor[i * 3 + j] * k; }
            return cada;
        };
        // O que a própria roupa diz que tapa.
        const cobertos = nome => { const pasta = join(PASTA, 'pecas', nome), l = readFileSync(join(pasta, readdirSync(pasta).find(a => a.endsWith('.mhclo'))), 'utf8').split('delete_verts')[1] || '', s = new Set(), t = l.trim().split(/\s+/); for (let i = 0; i < t.length; i++) { if (!/^\d+$/.test(t[i])) break; const a = +t[i]; if (t[i + 1] === '-') { for (let k = a; k <= +t[i + 2]; k++) s.add(k); i += 2; } else s.add(a); } return s; };
        // A manga não segue dedo nenhum: só a mão.
        const daRoupa = new Map(ossos.map((o, i) => [i, /^(thumb|index|middle|ring|pinky)/.test(o) ? id('hand' + o.slice(-2)) : i]));
        const pulso = abs(J[id('hand_l')][0]);
        const vestir = (nome, peleDaPeca, folga = 0) => {
            const pasta = join(PASTA, 'pecas', nome), arqs = readdirSync(pasta), mh = readFileSync(join(pasta, arqs.find(a => a.endsWith('.mhclo'))), 'utf8').split('\n').map(l => l.trim()), o = lerObj(join(pasta, arqs.find(a => a.endsWith('.obj'))));
            const esc = 'xyz'.split('').map((q, k) => { const l = mh.find(l => l.startsWith(`${q}_scale`)); if (!l) return e; const [, a, b, d] = l.split(/\s+/).map(Number); return abs(P[a][k] - P[b][k]) / d; });
            const pos = [], w = [];
            for (const l of mh.slice(mh.findIndex(l => /^verts\b/.test(l)) + 1)) {
                if (pos.length >= o.v.length || (/^[a-z]/.test(l) && pos.length)) break; if (!/^-?\d/.test(l) || l[0] === '#') continue;
                const n = l.split(/\s+/).map(Number), refs = n.length < 6 ? [[n[0], 1]] : [[n[0], n[3]], [n[1], n[4]], [n[2], n[5]]], d = n.length < 9 ? [0, 0, 0] : n.slice(6, 9).map((v, k) => v * esc[k]), p = [...d], m = new Map();
                for (const [i, k] of refs) { for (let j = 0; j < 3; j++) p[j] += P[i][j] * k; for (const [b0, v] of W[i]) { const b = daRoupa.get(b0); m.set(b, (m.get(b) || 0) + v * max(0, k)); } }
                if (!m.size) m.set(id('Head'), 1);
                pos.push(posar(p, m)); w.push(m);
            }
            if (pos.length !== o.v.length) throw Error(`${nome}: ${pos.length} de ${o.v.length} pontos`);
            const q = montar(peleDaPeca, pos, w, o.vt, o.f.map(f => f.c));
            if (folga) for (let i = 0; i < q.pos.length; i++) q.pos[i] += q.nor[i] * folga;
            return q;
        };
        // O esqueleto deste corpo: os giros dos movimentos, com os tamanhos daqui.
        const relativo = ossos.map((_, i) => pais[i] < 0 ? onde[i] : gira(inv(G[pais[i]].q), menos(onde[i], onde[pais[i]])));
        return { onde, relativo, cabeca: roupa => pele(p => p[1] > gola - .13 && abs(p[0]) < .15, .004, roupa ? cobertos(roupa) : undefined), maos: () => pele(p => abs(p[0]) > pulso - .05), vestir, gola: gola + desvio[1] };
    };
}
