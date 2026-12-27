// Faz assets/mapa/3d/edimos.gz, a cidade suspensa de Edimos vista no mapa em 3D (js/mapa3d-suspensa.js),
// e gerado/edimos-tabuleiros.js, o contorno das plataformas para o mapa comum.
// node ferramentas/edimos-3d.mjs. Refaça quando mudar a planta de um lugar de Edimos, a posição dele, ou js/mapa3d-suspensa.js.
import { gzipSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import vm from 'node:vm';
import { RAIZ, ler } from './carregar.mjs';

const caixa = { atob, console, importScripts: (...l) => l.forEach(f => vm.runInContext(ler(`js/${f}`.replace(/^js\/\.\.\//, '')), caixa, { filename: f })) };
caixa.self = caixa;
caixa.globalThis = caixa;
vm.createContext(caixa);
vm.runInContext(ler('js/mapa3d-oficina.js'), caixa, { filename: 'mapa3d-oficina.js' });
const A = caixa.Aedros, F = A.FORMA_3D, tipos = {};
vm.runInNewContext(ler('js/mapa-desenhos.js'), { window: { Aedros: tipos } });
const lugares = F.medir(Object.entries(A.TERRITORIOS.reinos).flatMap(([s, r]) => Object.entries(r.locais).map(([id, l]) => ({ chave: `local/${s}/${id}`, nome: id, x: l[0], y: l[1], desenho: tipos.desenhoDoTipo(A.MAPA_REINOS.reinos[s].locais[id][0]) }))));
const daqui = lugares.filter(l => l.chave.startsWith('local/edimos/')).map(l => ({ ...l, h: F.SUSPENSOS[l.chave] ?? F.CRATERA.borda }));

const feito = A.erguerEdimos(daqui, A.plantaDaLocalidade), partes = [];
let onde = 0;
const guardar = (Tipo, a, pulo) => {
    const b = Tipo.from(a);
    if (pulo) for (let i = b.length - 1; i >= pulo; i--) b[i] -= b[i - pulo];
    const q = Buffer.from(b.buffer), folga = (4 - q.length % 4) % 4, r = [onde, b.length];
    partes.push(q, Buffer.alloc(folga));
    onde += q.length + folga;
    return r;
};
const malha = m => { let maior = 0; for (const v of m.pos) maior = Math.max(maior, Math.abs(v)); const e = maior / 32000; return { e, pos: guardar(Int16Array, Array.from(m.pos, v => Math.round(v / e)), 3), nor: guardar(Int8Array, m.nor), cor: guardar(Uint8Array, m.cor), jan: guardar(Int16Array, m.jan, 2), idx: guardar(Int32Array, m.idx, 1) }; };
const indice = { mega: malha(feito.mega), casario: malha(feito.casario), casas: Object.fromEntries(Object.entries(feito.casas).map(([k, m]) => [k, malha(m)])), caminhos: feito.caminhos.map(p => p.map(q => q.map(v => +v.toFixed(2)))) };
let j = Buffer.from(JSON.stringify(indice));
j = Buffer.concat([j, Buffer.from(' '.repeat((4 - (j.length + 4) % 4) % 4))]);
const n = Buffer.alloc(4);
n.writeUInt32LE(j.length);
const z = gzipSync(Buffer.concat([n, j, ...partes]), { level: 9 });
writeFileSync(`${RAIZ}/assets/mapa/3d/edimos.gz`, z);
writeFileSync(`${RAIZ}/gerado/edimos-tabuleiros.js`, `// Gerado por ferramentas/edimos-3d.mjs. O contorno das plataformas de Edimos, em metros da planta: fora delas é vão.\n(typeof window === 'undefined' ? globalThis : window).Aedros.TABULEIROS = ${JSON.stringify(feito.tabuleiros)};\n(typeof window === 'undefined' ? globalThis : window).Aedros.VAO = ${JSON.stringify({ caixa: [418, 680, 100, 84], beira: A.FORMA_3D.CRATERA.beira })};\n`);
const faces = m => m.idx.length / 3;
console.log(`edimos.gz: ${(z.length / 1024).toFixed(0)} KB, estrutura ${faces(feito.mega)} faces, casario ${faces(feito.casario)}, casas ${Object.values(feito.casas).reduce((s, m) => s + faces(m), 0)}`);
