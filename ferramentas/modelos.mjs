// Converte os modelos prontos (CC0, de Quaternius) no que as salas e os mapas em 3D usam: assets/modelos/*.gz e as texturas em webp.
// Só roda quando a lista muda. Numa pasta com @gltf-transform/core, @gltf-transform/extensions, meshoptimizer e sharp instalados:
//   node CAMINHO/ferramentas/modelos.mjs PASTA_DOS_PACOTES CAMINHO/assets/modelos [moveis natureza gente chao mapa]
// A pasta dos pacotes tem: fantasy-props, medieval-village, stylized-nature, outfits, base-characters, ual1, ual2 e downtown (as "Standard", gratuitas, de quaternius.com).
import { createRequire } from 'node:module';
import { gzipSync } from 'node:zlib';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
const pede = createRequire(join(process.cwd(), 'x.js')), traz = async n => import('file:///' + pede.resolve(n).replace(/\\/g, '/'));
const { NodeIO, Logger } = await traz('@gltf-transform/core'), { ALL_EXTENSIONS } = await traz('@gltf-transform/extensions'), { MeshoptSimplifier: MS, MeshoptEncoder: ME } = await traz('meshoptimizer'), sharp = (await traz('sharp')).default;
await MS.ready; await ME.ready;
const [, , DE, PARA, ...quais] = process.argv, quer = f => !quais.length || quais.includes(f);
mkdirSync(PARA, { recursive: true });

// ---------- achar e ler, sem as texturas (elas vão à parte)
const todos = [], varrer = p => { for (const n of readdirSync(p)) { const f = join(p, n); if (statSync(f).isDirectory()) varrer(f); else todos.push(f); } };
varrer(DE);
const achar = (pacote, nome) => { const f = todos.find(f => f.includes(pacote) && basename(f) === nome && !/Origin at 0/.test(f) && !/Unreal-?(Engine|Normal)|Normals-Unreal|FBX|Legacy/.test(f.slice(DE.length))); if (!f) throw Error(`falta ${nome} em ${pacote}`); return f; };
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).setLogger(new Logger(4));
async function abrir(arq) {
    if (arq.endsWith('.glb')) return io.readBinary(readFileSync(arq));
    const json = JSON.parse(readFileSync(arq, 'utf8'));
    delete json.images; delete json.textures; delete json.samplers;
    for (const m of json.materials || []) for (const k of Object.keys(m)) if (k !== 'name') delete m[k];
    delete json.extensionsRequired; delete json.extensionsUsed;
    const resources = {};
    for (const b of json.buffers) resources[b.uri] = new Uint8Array(readFileSync(join(arq, '..', decodeURIComponent(b.uri))));
    return io.readJSON({ json, resources });
}
const vezes = (m, [x, y, z], w = 1) => [m[0] * x + m[4] * y + m[8] * z + m[12] * w, m[1] * x + m[5] * y + m[9] * z + m[13] * w, m[2] * x + m[6] * y + m[10] * z + m[14] * w];
const unir = v => { const t = Math.hypot(...v) || 1; return v.map(q => q / t); };

// Cada material de um modelo vira uma malha: posição, normal, uv, cor (se tiver) e ossos (se tiver).
function partes(doc, { ossos } = {}) {
    const por = new Map();
    for (const no of doc.getRoot().listNodes()) {
        const malha = no.getMesh(); if (!malha) continue;
        const M = ossos ? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] : no.getWorldMatrix(), juntas = no.getSkin()?.listJoints().map(j => j.getName());
        for (const p of malha.listPrimitives()) {
            const nome = p.getMaterial()?.getName() || '', q = por.get(nome) || por.set(nome, { material: nome, pos: [], nor: [], uv: [], cor: [], osso: [], peso: [], idx: [], temCor: false }).get(nome);
            const [P, N, U, C, J, W] = ['POSITION', 'NORMAL', 'TEXCOORD_0', 'COLOR_0', 'JOINTS_0', 'WEIGHTS_0'].map(s => p.getAttribute(s)), base = q.pos.length / 3, e = [];
            for (let i = 0; i < P.getCount(); i++) {
                q.pos.push(...vezes(M, P.getElement(i, e))); q.nor.push(...unir(vezes(M, N.getElement(i, e), 0)));
                q.uv.push(...(U ? U.getElement(i, e).slice(0, 2) : [0, 0]));
                if (C) { q.temCor = true; q.cor.push(...C.getElement(i, e).slice(0, 3)); } else q.cor.push(1, 1, 1);
                if (ossos) { q.osso.push(...J.getElement(i, e).slice(0, 4).map(j => ossos.indexOf(juntas[j]))); q.peso.push(...W.getElement(i, e).slice(0, 4)); }
            }
            const I = p.getIndices(), n = I ? I.getCount() : P.getCount();
            for (let i = 0; i < n; i++) q.idx.push(base + (I ? I.getScalar(i) : i));
        }
    }
    return [...por.values()];
}
// Menos triângulos onde não se nota, e os vértices na ordem que a placa lê melhor.
function enxugar(q, { fica = 1, erro = .004, folhas = false, solto = false } = {}) {
    let idx = new Uint32Array(q.idx);
    const pos = new Float32Array(q.pos);
    if (fica < 1 && !folhas) {
        const n = pos.length / 3, at = new Float32Array(n * 5);
        for (let i = 0; i < n; i++) at.set([q.nor[i * 3], q.nor[i * 3 + 1], q.nor[i * 3 + 2], q.uv[i * 2], q.uv[i * 2 + 1]], i * 5);
        [idx] = MS.simplifyWithAttributes(idx, pos, 3, at, 5, [.4, .4, .4, .6, .6], null, Math.floor(idx.length * fica / 3) * 3, erro, solto ? ['Permissive'] : []);
    }
    const [mapa, n] = ME.reorderMesh(new Uint32Array(idx), true, true), novo = { ...q, idx: null };
    // reorderMesh devolve a ordem nova dos vértices; os índices são refeitos a partir dela.
    novo.idx = Array.from(idx, i => mapa[i]);
    for (const [k, t] of [['pos', 3], ['nor', 3], ['uv', 2], ['cor', 3], ['osso', 4], ['peso', 4]]) { if (!q[k].length) continue; const s = new Array(n * t).fill(0); for (let i = 0; i < mapa.length; i++) if (mapa[i] !== 0xffffffff) for (let j = 0; j < t; j++) s[mapa[i] * t + j] = q[k][i * t + j]; novo[k] = s; }
    return novo;
}
// ---------- o arquivo: um índice em JSON e, atrás dele, os números, cada um guardado como a diferença para o anterior.
function caderno() {
    const blocos = [], indice = {};
    let onde = 0;
    const por = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), sobra = (4 - u.length % 4) % 4, d = onde; blocos.push(u, new Uint8Array(sobra)); onde += u.length + sobra; return d; };
    const passo = (a, t) => { const s = new Int16Array(a.length); for (let i = 0; i < a.length; i++) s[i] = a[i] - (i < t ? 0 : a[i - t]); return s; };
    const teto = l => { let m = 1e-6; for (const v of l) m = Math.max(m, Math.abs(v)); return m; };
    return {
        indice, por, passo,
        malha(q) {
            const n = q.pos.length / 3, ep = teto(q.pos), eu = teto(q.uv), g = (l, e) => Int16Array.from(l, v => Math.round(v / e * 32767));
            if (n > 65535) throw Error('malha grande demais');
            const o = { n, t: q.idx.length, ep: +ep.toPrecision(7), eu: +eu.toPrecision(7), p: por(passo(g(q.pos, ep), 3)), k: por(Int8Array.from(q.nor, v => Math.round(v * 127))), u: por(passo(g(q.uv, eu), 2)), i: por(passo(Uint16Array.from(q.idx), 1)) };
            if (q.temCor) o.c = por(Uint8Array.from(q.cor, v => Math.round(Math.max(0, Math.min(1, v)) * 255)));
            if (q.osso.length) { o.o = por(Uint8Array.from(q.osso)); o.w = por(Uint8Array.from(q.peso, v => Math.round(v * 255))); }
            return o;
        },
        gravar(nome) {
            let j = Buffer.from(JSON.stringify(indice)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]);
            const cab = Buffer.alloc(4); cab.writeUInt32LE(j.length);
            const z = gzipSync(Buffer.concat([cab, j, ...blocos.map(b => Buffer.from(b.buffer, b.byteOffset, b.byteLength))]), { level: 9 });
            writeFileSync(join(PARA, `${nome}.gz`), z);
            console.log(nome, Math.round(z.length / 1024), 'KB');
        }
    };
}
const caixaDe = ps => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const q of ps) for (let i = 0; i < q.pos.length; i++) { const v = q.pos[i], j = i % 3; b[j] = Math.min(b[j], v); b[j + 3] = Math.max(b[j + 3], v); } return b.map(v => +v.toFixed(4)); };
const conta = ps => [ps.reduce((n, q) => n + q.pos.length / 3, 0), ps.reduce((n, q) => n + q.idx.length / 3, 0)];
async function pele(de, para, lado, o = {}) { const s = sharp(de).resize(lado, lado, { fit: 'fill' }); await (o.alfa ? s : s.removeAlpha()).webp({ quality: o.q || 82, alphaQuality: 90, effort: 6, smartSubsample: true }).toFile(join(PARA, `${para}.webp`)); }
// Os pavios: o alto de cada vela solta de um castiçal, para a chama pousar ali.
function pavios(ps, serve) {
    const altos = [];
    for (const q of ps.filter(q => serve.test(q.material))) {
        const pai = Array.from({ length: q.pos.length / 3 }, (_, i) => i), raiz = i => { while (pai[i] !== i) i = pai[i] = pai[pai[i]]; return i; }, igual = new Map();
        for (let i = 0; i < pai.length; i++) { const k = [0, 1, 2].map(j => q.pos[i * 3 + j].toFixed(3)).join(); if (igual.has(k)) pai[raiz(i)] = raiz(igual.get(k)); else igual.set(k, i); }
        for (let i = 0; i < q.idx.length; i += 3) { pai[raiz(q.idx[i])] = raiz(q.idx[i + 1]); pai[raiz(q.idx[i])] = raiz(q.idx[i + 2]); }
        const g = new Map();
        for (let i = 0; i < pai.length; i++) { const r = raiz(i), b = g.get(r) || g.set(r, [1e9, 1e9, -1e9, -1e9, -1e9]).get(r), [x, y, z] = [q.pos[i * 3], q.pos[i * 3 + 1], q.pos[i * 3 + 2]]; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], z); b[4] = Math.max(b[4], y); }
        for (const b of g.values()) { const c = [(b[0] + b[2]) / 2, b[4], (b[1] + b[3]) / 2]; const j = altos.find(a => Math.hypot(a[0] - c[0], a[2] - c[2]) < .06); if (j) { if (c[1] > j[1]) j[1] = c[1]; } else altos.push(c); }
    }
    return altos.map(a => a.map(v => +v.toFixed(3)));
}

const lista = t => t.trim().split(/\s+/);
async function familia(nome, pacotes, peles, regra) {
    const c = caderno(), usadas = new Set();
    c.indice.modelos = {};
    let nv = 0, nt = 0;
    for (const [pacote, nomes] of pacotes) for (const n of nomes) {
        const f = pacote === 'fantasy-props' || pacote === 'medieval-village' || pacote === 'stylized-nature' ? achar(pacote, `${n}.gltf`) : achar(pacote, n), ps = partes(await abrir(f)).map(q => enxugar(q, regra(n, q)));
        const caixa = caixaDe(ps), m = c.indice.modelos[n] = { b: caixa, m: [] };
        if (/Candle|Chandelier/.test(n)) m.pavios = pavios(ps, /Props/);
        for (const q of ps) { const k = Object.keys(peles).find(k => peles[k].de.includes(q.material)); if (!k) { if (!/Glass/.test(q.material)) console.log('sem pele', n, q.material); continue; } usadas.add(k); m.m.push([k, c.malha(q)]); }
        const [v, t] = conta(ps); nv += v; nt += t;
    }
    c.indice.peles = Object.fromEntries(Object.entries(peles).filter(([k]) => usadas.has(k)).map(([k, p]) => [k, { ...p.o, normal: p.normal ? 1 : 0 }]));
    c.gravar(nome);
    console.log(`  ${Object.keys(c.indice.modelos).length} modelos, ${nv} vértices, ${nt} triângulos`);
    await Promise.all(Object.entries(peles).filter(([k]) => usadas.has(k)).flatMap(([k, p]) => [pele(p.cor, k, p.lado || 1024, { alfa: p.o?.furo, q: p.q }), p.normal && pele(p.normal, `${k}-n`, p.ladoN || 512, { q: 86 })]));
}

const V = n => achar('medieval-village', n), Pr = n => achar('fantasy-props', n), Na = n => achar('stylized-nature', n);
if (quer('moveis')) await familia('moveis', [
    ['fantasy-props', lista(`Anvil_Log Bag Barrel Bed_Twin1 Bed_Twin2 Bench BookGroup_Medium_1 BookGroup_Medium_2 BookGroup_Medium_3 BookGroup_Small_1 BookGroup_Small_2 BookGroup_Small_3 Book_7 Book_Stack_1 Book_Stack_2 Bottle_1 CandleStick_Stand Candle_1 Candle_2 Cauldron
        Chair_1 Chalice Chandelier Chest_Wood Coin_Pile Coin_Pile_2 Crate_Metal Crate_Wooden FarmCrate_Empty Lantern_Wall Mug Pot_1_Lid Potion_1 Potion_2 Potion_4 Pouch_Large Scroll_1 Scroll_2 Shield_Wooden SmallBottles_1 Stool Sword_Bronze Table_Fork Table_Knife Table_Large
        Table_Plate Table_Spoon Vase_2 Vase_4`)],
    ['medieval-village', lista(`DoorFrame_Flat_WoodDark DoorFrame_Round_WoodDark Door_1_Flat Door_1_Round Door_2_Flat Door_2_Round Door_4_Flat Door_4_Round Door_8_Flat Door_8_Round Prop_Crate Prop_Vine1 Prop_Vine2 Prop_Vine5 Prop_Vine6 Window_Thin_Flat1 Window_Thin_Round1
        Window_Wide_Flat1 Window_Wide_Round1`)]
], {
    movel: { de: ['MI_Trim_Furniture'], cor: Pr('T_Trim_Furniture_BaseColor.png'), normal: Pr('T_Trim_Furniture_Normal.png'), o: { aspero: .72 } },
    metal: { de: ['MI_Trim_Metal', 'MI_Trim_Metal_Vertex'], cor: Pr('T_Trim_Metal_BaseColor.png'), normal: Pr('T_Trim_Metal_Normal.png'), o: { aspero: .42, metal: .85 } },
    coisa: { de: ['MI_Trim_Props', 'MI_Trim_Props_Vertex'], cor: Pr('T_Trim_Props_BaseColor.png'), normal: Pr('T_Trim_Props_Normal.png'), o: { aspero: .6 } },
    tecido: { de: ['MI_Trim_Cloth'], cor: Pr('T_Trim_Cloth_BaseColor.png'), normal: Pr('T_Trim_Cloth_Normal.png'), o: { aspero: .95 } },
    bandeira: { de: ['MI_Banner'], cor: Pr('T_Trim_Cloth_BaseColor.png'), lado: 512, o: { aspero: .95, dupla: 1 } },
    papel: { de: ['MI_Page_Empty'], cor: Pr('T_Page_Noise.png'), lado: 256, o: { aspero: .95 } },
    viga: { de: ['MI_WoodTrim', 'MI_WoodTrim_Wear'], cor: V('T_WoodTrim_BaseColor.png'), normal: V('T_WoodTrim_Normal.png'), o: { aspero: .75 } },
    cantaria: { de: ['MI_RockTrim'], cor: V('T_RockTrim_BaseColor.png'), normal: V('T_RockTrim_Normal.png'), o: { aspero: .85 } },
    ferro: { de: ['MI_MetalOrnaments'], cor: Pr('T_Trim_Metal_BaseColor.png'), lado: 256, o: { aspero: .5, metal: .7 } },
    hera: { de: ['MI_Vine'], cor: V('T_VineLeaf.png'), lado: 512, o: { aspero: .8, furo: .4, dupla: 1 } }
}, (n, q) => /^(Scroll|Bottle|Candle_|Potion|SmallBottle|Vase_4|Coin|Chalice|Table_)/.test(n) ? { fica: .38, erro: /Scroll/.test(n) ? .025 : .05, solto: true } : ({ fica: q.pos.length / 3 > 900 ? .5 : q.pos.length / 3 > 350 ? .7 : 1, erro: .006, folhas: /Vine|Banner/.test(q.material) }));

if (quer('natureza')) await familia('natureza', [['stylized-nature', lista(`Clover_1 Clover_2 CommonTree_1 CommonTree_2 CommonTree_5 Fern_1 Flower_3_Group Flower_4_Group Grass_Common_Short Grass_Common_Tall Grass_Wispy_Short Mushroom_Common Plant_1 Plant_1_Big Rock_Medium_1 Rock_Medium_2 Rock_Medium_3`)]], {
    tronco: { de: ['Bark_NormalTree'], cor: Na('Bark_NormalTree.png'), normal: Na('Bark_NormalTree_Normal.png'), lado: 512, o: { aspero: .9 } },
    'tronco-torto': { de: ['Bark_TwistedTree'], cor: Na('Bark_TwistedTree.png'), normal: Na('Bark_TwistedTree_Normal.png'), o: { aspero: .9 } },
    'tronco-seco': { de: ['Bark_DeadTree'], cor: Na('Bark_DeadTree.png'), normal: Na('Bark_DeadTree_Normal.png'), lado: 512, o: { aspero: .9 } },
    copa: { de: ['Leaves_NormalTree'], cor: Na('Leaves_NormalTree_C.png'), lado: 512, o: { aspero: .8, furo: .45, dupla: 1, vento: 1 } },
    'copa-torta': { de: ['Leaves_TwistedTree'], cor: Na('Leaves_TwistedTree_C.png'), lado: 512, o: { aspero: .8, furo: .45, dupla: 1, vento: 1 } },
    pinho: { de: ['Leaves_Pine'], cor: Na('Leaf_Pine_C.png'), lado: 512, o: { aspero: .8, furo: .45, dupla: 1, vento: 1 } },
    folhagem: { de: ['Leaves'], cor: Na('Leaves.png'), lado: 512, o: { aspero: .7, dupla: 1, vento: 1 } },
    capim: { de: ['Grass'], cor: Na('Grass.png'), lado: 256, o: { aspero: .8, dupla: 1, vento: 1 } },
    flor: { de: ['Flowers'], cor: Na('Flowers.png'), lado: 512, o: { aspero: .8, furo: .4, dupla: 1, vento: 1 } },
    cogumelo: { de: ['Mushrooms'], cor: Na('Mushrooms.png'), lado: 512, o: { aspero: .7 } },
    pedra: { de: ['Rocks'], cor: Na('Rocks_Diffuse.png'), o: { aspero: .9 } },
    seixo: { de: ['PathRocks'], cor: Na('PathRocks_Diffuse.png'), lado: 512, o: { aspero: .9 } }
}, (n, q) => ({ fica: /Bark/.test(q.material) ? .45 : /RockPath|Mushroom/.test(n) ? .5 : 1, erro: .01, folhas: /Leaves|Grass|Flowers/.test(q.material) }));

// ---------- o que cobre parede e chão: uma tira de quadros iguais, cor em cima e relevo embaixo
if (quer('chao')) {
    const L = 1024, tiras = [['madeira', V('T_WoodTrim_BaseColor.png'), V('T_WoodTrim_Normal.png')], ['bloco', V('T_Brick_BaseColor.png'), V('T_Brick_Normal.png')], ['laje', V('T_UnevenBrick_BaseColor.png'), V('T_UnevenBrick_Normal.png')], ['reboco', V('T_Plaster_BaseColor.png'), V('T_Plaster_Normal.png')],
        ['marmore', achar('downtown', 'T_MarbleFloor_BaseColor.png'), achar('downtown', 'T_MarbleFloor_Normal.png')], ['terra', achar('downtown', 'T_Dirt_BaseColor.png'), achar('downtown', 'T_Dirt_Normal.png')], ['rocha', achar('downtown', 'T_Concrete_BaseColor.png'), achar('downtown', 'T_Concrete_Normal.png')], ['casca', Na('Bark_TwistedTree.png'), Na('Bark_TwistedTree_Normal.png')]];
    const medias = [];
    for (const [k, [nome, cor, rel]] of tiras.entries()) for (const [suf, f] of [['', cor], ['-n', rel]]) {
        // Da folha de madeira só serve a faixa de cima, clara; espelhada, ela emenda com ela mesma.
        let s = sharp(f).removeAlpha();
        if (nome === 'madeira') { const { width: w, height: h } = await sharp(f).metadata(), faixa = await sharp(f).removeAlpha().extract({ left: 0, top: Math.round(h * .015), width: w, height: Math.round(h * .235) }).resize(L, L / 2, { fit: 'fill' }).png().toBuffer(); s = sharp({ create: { width: L, height: L, channels: 3, background: '#000' } }).composite([{ input: faixa, top: 0, left: 0 }, { input: await sharp(faixa).flip().png().toBuffer(), top: L / 2, left: 0 }]); s = sharp(await s.png().toBuffer()); }
        const img = await s.resize(suf ? L / 2 : L, suf ? L / 2 : L, { fit: 'fill' }).png().toBuffer();
        if (!suf) { const { channels } = await sharp(img).stats(); medias[k] = channels.slice(0, 3).map(c => +(c.mean / 255).toFixed(3)); }
        await sharp(img).webp({ quality: suf ? 86 : 80, effort: 6, smartSubsample: true }).toFile(join(PARA, `chao-${nome}${suf}.webp`));
    }
    writeFileSync(join(PARA, 'chao.json'), JSON.stringify({ nomes: tiras.map(t => t[0]), medias }));
    console.log('chao', medias.length, 'quadros');
}

// ---------- gente: corpo, roupa e cabelo com o mesmo esqueleto, e os movimentos como giros de cada osso
if (quer('gente')) {
    const c = caderno(), Q = { mul: ([a, b, c, d], [e, f, g, h]) => [d * e + a * h + b * g - c * f, d * f - a * g + b * h + c * e, d * g + a * f - b * e + c * h, d * h - a * e - b * f - c * g], gira: ([x, y, z, w], [a, b, c]) => { const t = [2 * (y * c - z * b), 2 * (z * a - x * c), 2 * (x * b - y * a)]; return [a + w * t[0] + y * t[2] - z * t[1], b + w * t[1] + z * t[0] - x * t[2], c + w * t[2] + x * t[1] - y * t[0]]; }, inv: ([x, y, z, w]) => [-x, -y, -z, w] };
    const entre = (a, b) => { const [p, q] = [unir(a), unir(b)], w = 1 + p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; return unir([p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0], w]); };
    const fBase = n => abrir(achar('base-characters', n)), fRoupa = n => abrir(achar('outfits', n));
    const corpoM = await fBase('Superhero_Male_FullBody.gltf'), nomes = corpoM.getRoot().listSkins()[0].listJoints().map(j => j.getName()), ossos = nomes.filter(n => !/_leaf_/.test(n));
    // Osso de ponta que ficou de fora pesa no pai dele.
    const nosDe = d => new Map(d.getRoot().listSkins()[0].listJoints().map(j => [j.getName(), j])), paiDe = j => j.getParentNode?.() || null;
    const mesmos = { indexOf: n => ossos.indexOf(n?.replace(/_04_leaf/, '_03').replace(/^ball_leaf/, 'ball')) };
    const pais = ossos.map(n => ossos.indexOf(paiDe(nosDe(corpoM).get(n))?.getName()));
    c.indice.ossos = ossos; c.indice.pais = pais; c.indice.modelos = {};
    const guardar = (nome, ps) => { ps = ps.filter(q => q.idx.length); c.indice.modelos[nome] = { b: caixaDe(ps), m: ps.map(q => [q.pele, c.malha(q)]) }; console.log(' ', nome, ...conta(ps)); };
    const recorte = (q, serve) => { const s = Array.from({ length: q.pos.length / 3 }, (_, i) => { let m = 0; for (let j = 1; j < 4; j++) if (q.peso[i * 4 + j] > q.peso[i * 4 + m]) m = j; return serve(ossos[q.osso[i * 4 + m]], q.pos[i * 3], q.pos[i * 3 + 1]); }), idx = []; for (let i = 0; i < q.idx.length; i += 3) if (s[q.idx[i]] || s[q.idx[i + 1]] || s[q.idx[i + 2]]) idx.push(q.idx[i], q.idx[i + 1], q.idx[i + 2]); return { ...q, idx }; };
    for (const [s, corpo, S] of [['m', corpoM, 'Male'], ['f', await fBase('Superhero_Female_FullBody.gltf'), 'Female']]) {
        // Em descanso: onde cada osso fica em relação ao pai, e o giro dele.
        const nos = nosDe(corpo), giro = [], onde = [], G = [];
        ossos.forEach((n, i) => { const j = nos.get(n); giro.push(j.getRotation()); onde.push(j.getTranslation()); const p = pais[i]; G.push(p < 0 ? { q: giro[i], t: onde[i] } : { q: Q.mul(G[p].q, giro[i]), t: Q.gira(G[p].q, onde[i]).map((v, k) => v + G[p].t[k]) }); });
        c.indice[s] = { giro: giro.flat().map(v => +v.toFixed(5)), onde: onde.flat().map(v => +v.toFixed(5)) };
        const pescoco = G[ossos.indexOf('neck_01')].t[1], cotovelo = Math.abs(G[ossos.indexOf('lowerarm_l')].t[0]);
        const P = partes(corpo, { ossos: mesmos }), peleDe = q => /Eye/.test(q.material) ? 'olho' : /Hair/.test(q.material) ? 'cabelo' : `pele-${s}`;
        // Por baixo da roupa a pele recolhe, para não furar o pano.
        const recolhe = (q, quanto) => { const pos = [...q.pos]; for (let i = 0; i < pos.length / 3; i++) { const e = quanto(pos[i * 3], pos[i * 3 + 1], ossos[q.osso[i * 4]]); for (let k = 0; k < 3; k++) pos[i * 3 + k] -= q.nor[i * 3 + k] * e; } return { ...q, pos }; }, rampa = (a, z, v) => { const t = Math.max(0, Math.min(1, (v - a) / (z - a))); return t * t * (3 - 2 * t); };
        for (const q of P) if (/Superhero/.test(q.material)) Object.assign(q, recolhe(q, (x, y) => Math.abs(x) < .3 ? .035 * rampa(pescoco + .035, pescoco - .05, y) : .02 * rampa(cotovelo + .09, cotovelo + .02, Math.abs(x))));
        const cabeca = P.map(q => enxugar(recorte({ ...q, pele: peleDe(q) }, (o, x, y) => o === 'Head' || o === 'neck_01' || (y > pescoco - .07 && Math.abs(x) < .13)), { fica: .48, erro: .008 }));
        guardar(`cabeca-${s}`, cabeca);
        guardar(`maos-${s}`, P.filter(q => /Superhero/.test(q.material)).map(q => enxugar(recorte({ ...q, pele: `pele-${s}` }, (o, x) => /^(hand|index|middle|ring|pinky|thumb)/.test(o) || /^lowerarm/.test(o)), { fica: .5, erro: .004 })));
        const veste = async (nome, arqs, pele, fica) => { const ps = []; for (const a of arqs) ps.push(...partes(await fRoupa(a), { ossos: mesmos }).map(q => enxugar({ ...q, pele }, { fica, erro: .02, solto: true }))); guardar(nome, ps); };
        await veste(`campones-${s}`, [`${S}_Peasant.gltf`], 'campones', .34);
        const R = p => `${S}_Ranger_${p}.gltf`;
        await veste(`ranger-${s}`, [R('Arms'), R('Arms_Bracer'), R('Body'), R('Body_Belts'), R('Feet_Boots'), R('Legs')], 'ranger', .22);
        await veste(`ombreira-${s}`, [s === 'm' ? R('Acc_Pauldron') : R('Acc_Pauldrons')], 'ranger', .5);
        // O capuz cresce um pouco, para a cabeça sem cabelo caber.
        { const q = partes(await fRoupa(R('Head_Hood')), { ossos: mesmos }).map(q => { const b = caixaDe([q]), m = [(b[0] + b[3]) / 2, b[1], (b[2] + b[5]) / 2]; return enxugar({ ...q, pele: 'ranger', pos: q.pos.map((v, i) => m[i % 3] + (v - m[i % 3]) * 1.09) }, { fica: .5, erro: .02, solto: true }); }); guardar(`capuz-${s}`, q); }
        for (const [n, f] of s === 'm' ? [['curto', 'Hair_Buzzed'], ['repartido', 'Hair_SimpleParted'], ['barba', 'Hair_Beard'], ['longo', 'Hair_Long']] : [['curto', 'Hair_BuzzedFemale'], ['longo', 'Hair_Long'], ['coques', 'Hair_Buns']]) guardar(`${n}-${s}`, partes(await fBase(`${f}.gltf`), { ossos: mesmos }).map(q => enxugar({ ...q, pele: 'cabelo' }, { fica: .5, erro: .004 })));
        if (s === 'f') c.indice.alturaF = +(pescoco).toFixed(4);
    }

    // Movimentos: giros amostrados. Em cima da cintura e embaixo dela podem vir de movimentos diferentes, e quem mistura é a página.
    const FPS = 12, bibliotecas = [await abrir(achar('ual1', 'UAL1_Standard.glb')), await abrir(achar('ual2', 'UAL2_Standard.glb'))];
    const clipe = nome => {
        const doc = bibliotecas.find(d => d.getRoot().listAnimations().some(a => a.getName() === nome)), a = doc.getRoot().listAnimations().find(x => x.getName() === nome), rot = new Map(), pos = new Map();
        for (const ch of a.listChannels()) { const n = ch.getTargetNode().getName(); if (ch.getTargetPath() === 'rotation') rot.set(n, ch.getSampler()); if (ch.getTargetPath() === 'translation') pos.set(n, ch.getSampler()); }
        const em = (s, t, giro) => { const I = s.getInput(), O = s.getOutput(), n = I.getCount(); let i = 0; while (i < n - 2 && I.getScalar(i + 1) <= t) i++; const t0 = I.getScalar(i), t1 = I.getScalar(Math.min(n - 1, i + 1)), f = t1 > t0 ? Math.max(0, Math.min(1, (t - t0) / (t1 - t0))) : 0, p = O.getElement(i, []), q = O.getElement(Math.min(n - 1, i + 1), []), sinal = giro && p.reduce((x, v, k) => x + v * q[k], 0) < 0 ? -1 : 1, r = p.map((v, k) => v * (1 - f) + q[k] * f * sinal); return giro ? unir(r) : r; };
        const dura = Math.max(...a.listSamplers().map(s => { const I = s.getInput(); return I.getScalar(I.getCount() - 1); }));
        return { dura, giros: t => ossos.map(n => rot.has(n) ? em(rot.get(n), t, true) : [0, 0, 0, 1]), pelve: t => em(pos.get('pelvis'), t) };
    };
    const descanso = clipe('A_TPose').pelve(0);
    c.indice.descanso = descanso.map(v => +v.toFixed(5));
    c.indice.clipes = {}; c.indice.fps = FPS;
    const gravarClipe = (nome, n, volta, giros, pelve) => {
        const q = new Int16Array(n * ossos.length * 4), p = new Int16Array(n * 3), antes = [];
        for (let f = 0; f < n; f++) { giros(f).forEach((g, i) => { const s = antes[i] && g.reduce((x, v, k) => x + v * antes[i][k], 0) < 0 ? -1 : 1; antes[i] = g.map(v => v * s); q.set(antes[i].map(v => Math.round(v * 32767)), (f * ossos.length + i) * 4); }); p.set(pelve(f).map(v => Math.round(v * 8000)), f * 3); }
        c.indice.clipes[nome] = { n, volta, q: c.por(c.passo(q, ossos.length * 4)), p: c.por(c.passo(p, 3)) };
    };
    const simples = (nome, de, o = {}) => { const k = clipe(de), a = (o.de || 0) * k.dura, z = (o.ate || 1) * k.dura, n = Math.max(2, Math.round((z - a) * FPS) + 1); gravarClipe(nome, n, o.volta ?? 1, f => k.giros(a + (z - a) * f / (n - 1)), f => k.pelve(a + (z - a) * f / (n - 1))); };
    for (const [n, de, o] of [['parado', 'Idle_Loop'], ['conversa', 'Idle_Talking_Loop'], ['bracos', 'Idle_FoldArms_Loop'], ['apoio', 'Idle_Rail_Loop'], ['espada', 'Sword_Idle'], ['guarda', 'Punch_Jab'], ['conjura', 'Spell_Simple_Idle_Loop'], ['carrega', 'Walk_Carry_Loop'], ['tocha', 'Idle_Torch_Loop'], ['senta', 'Sitting_Idle_Loop'], ['senta-conversa', 'Sitting_Talking_Loop'], ['anda', 'Walk_Loop']]) simples(n, de, o);
    // Beber: a caneca espera na altura do peito, vai à boca e volta.
    { const k = clipe('Consume'), N = 25, t = f => k.dura * (.2 + .3 * Math.sin(Math.PI * f / (N - 1)) ** 2); gravarClipe('bebe', N, 1, f => k.giros(t(f)), f => k.pelve(t(f))); }
    // Bater o martelo: do braço erguido junto à cabeça ao braço à frente, e de volta mais devagar.
    { const alto = clipe('Idle_TalkingPhone_Loop'), baixo = clipe('Interact'), base = clipe('Idle_Loop'), A1 = alto.giros(.9), B1 = baixo.giros(.8), N = 14, dirDe = ossos.map(n => /_r$/.test(n) && /clavicle|upperarm|lowerarm|hand|index|middle|ring|pinky|thumb/.test(n)); gravarClipe('martelo', N, 1, f => { const t = f / (N - 1), k = t < .3 ? (t / .3) ** 2 : t < .42 ? 1 : 1 - (t - .42) / .58; return base.giros(0).map((g, i) => { if (!dirDe[i]) return g; const [p, q] = [A1[i], B1[i]], s = p.reduce((x, v, j) => x + v * q[j], 0) < 0 ? -1 : 1; return unir(p.map((v, j) => v * (1 - k) + q[j] * k * s)); }); }, () => base.pelve(0)); }
    // Rezar: as mãos juntas no peito, por conta do braço de dois ossos.
    { const base = clipe('Idle_Loop'), onde = c.indice.m.onde, N = 31, T = i => onde.slice(i * 3, i * 3 + 3), id = n => ossos.indexOf(n); gravarClipe('reza', N, 1, f => {
        const L = base.giros(f / (N - 1) * base.dura).map(g => [...g]);
        L[id('neck_01')] = Q.mul(L[id('neck_01')], [0, 0, Math.sin(.14), Math.cos(.14)]);
        for (const [s, lado] of [['_l', 1], ['_r', -1]]) {
            const G = [], monta = () => ossos.forEach((_, i) => { const p = pais[i], t = i === id('pelvis') ? base.pelve(0) : T(i); G[i] = p < 0 ? { q: L[i], t } : { q: Q.mul(G[p].q, L[i]), t: Q.gira(G[p].q, t).map((v, k) => v + G[p].t[k]) }; }), [u, a, h] = ['upperarm', 'lowerarm', 'hand'].map(n => id(n + s));
            const alvo = [lado * .045, 1.23, .27], tira = (p, q) => p.map((v, k) => v - q[k]), tam = v => Math.hypot(...v);
            for (let k = 0; k < 40; k++) for (const j of [a, u]) { monta(); if (k < 3 && j === u) { const cot = tira(G[a].t, G[u].t), quer = [lado * .1, -.24, .1], r = entre(cot, quer), p = G[pais[u]].q; L[u] = Q.mul(Q.mul(Q.mul(Q.inv(p), r), p), L[u]); continue; } const r = entre(tira(G[h].t, G[j].t), tira(alvo, G[j].t)), p = G[pais[j]].q; L[j] = Q.mul(Q.mul(Q.mul(Q.inv(p), r), p), L[j]).map(v => v); L[j] = unir(L[j]); }
            // A mão sobe, com os dedos para cima.
            monta(); const dedo = tira(G[id('middle_01' + s)].t, G[h].t), r = entre(dedo, [-lado * .12, 1, .12]), p = G[pais[h]].q; L[h] = unir(Q.mul(Q.mul(Q.mul(Q.inv(p), r), p), L[h]));
        }
        return L;
    }, f => base.pelve(f / (N - 1) * base.dura)); }
    c.indice.peles = { 'pele-m': { aspero: .62 }, 'pele-f': { aspero: .62 }, olho: { aspero: .2 }, cabelo: { aspero: .6, normal: 0 }, campones: { aspero: .85, normal: 1 }, ranger: { aspero: .8, normal: 1 } };
    c.gravar('gente');
    const B = n => achar('base-characters', n), O = n => achar('outfits', n);
    await Promise.all([[B('T_Superhero_Male_Ligh.png'), 'pele-m', 512], [B('T_Superhero_Female_Light_BaseColor.png'), 'pele-f', 512], [B('T_Eye_Brown.png'), 'olho', 128], [B('T_Hair_1_BaseColor.png'), 'cabelo', 256], [O('T_Peasant_BaseColor.png'), 'campones', 1024], [O('T_Peasant_3_BaseColor.png'), 'campones-3', 1024], [O('T_Peasant_Normal.png'), 'campones-n', 512], [O('T_Ranger_BaseColor.png'), 'ranger', 1024], [O('T_Ranger_3_BaseColor.png'), 'ranger-3', 1024], [O('T_Ranger_Normal.png'), 'ranger-n', 512]].map(([f, n, l]) => pele(f, n, l)));
}

// ---------- as árvores dos mapas: miúdas e aos milhares. Tronco e folha numa textura só, com a copa em menos folhas e maiores.
if (quer('mapa')) {
    const c = caderno(), LADO = 256;
    // A tira: a folha da árvore, a do pinheiro, e um quadro branco para o tronco, que é pintado ponto a ponto.
    const folha = f => sharp(f).resize(LADO, LADO, { fit: 'fill' }).ensureAlpha().png().toBuffer();
    const [a, p] = await Promise.all([folha(Na('Leaves_NormalTree_C.png')), folha(await sharp(Na('Leaf_Pine_C.png')).modulate({ brightness: 1.75, saturation: .75, hue: 22 }).png().toBuffer())]), branco = await sharp({ create: { width: LADO, height: LADO, channels: 4, background: '#ffffff' } }).png().toBuffer();
    await sharp({ create: { width: LADO * 4, height: LADO, channels: 4, background: { r: 60, g: 90, b: 40, alpha: 0 } } }).composite([a, p, branco].map((input, i) => ({ input, left: i * LADO, top: 0 }))).webp({ quality: 86, alphaQuality: 90, effort: 6 }).toFile(join(PARA, 'mapa.webp'));
    const soltas = q => { const n = q.pos.length / 3, pai = Array.from({ length: n }, (_, i) => i), raiz = i => { while (pai[i] !== i) i = pai[i] = pai[pai[i]]; return i; }; for (let i = 0; i < q.idx.length; i += 3) { pai[raiz(q.idx[i])] = raiz(q.idx[i + 1]); pai[raiz(q.idx[i])] = raiz(q.idx[i + 2]); } const g = new Map(); for (let i = 0; i < q.idx.length; i += 3) { const r = raiz(q.idx[i]); if (!g.has(r)) g.set(r, []); g.get(r).push(q.idx[i], q.idx[i + 1], q.idx[i + 2]); } return [...g.values()]; };
    c.indice.modelos = {};
    const arvore = async (nome, arq, quadro, alt, tronco, [c0, c1], quantas, cresce, ficaTronco) => {
        const ps = partes(await abrir(Na(arq))), b = caixaDe(ps), e = alt / b[4], S = { material: '', pele: 'mapa', pos: [], nor: [], uv: [], cor: [], osso: [], peso: [], idx: [], temCor: true };
        const T = enxugar(ps.find(q => /Bark/.test(q.material)), { fica: ficaTronco, erro: .5, solto: true }), F = ps.find(q => /Leaves/.test(q.material));
        for (let i = 0; i < T.pos.length / 3; i++) { S.pos.push(T.pos[i * 3] * e, T.pos[i * 3 + 1] * e, T.pos[i * 3 + 2] * e); S.nor.push(...T.nor.slice(i * 3, i * 3 + 3)); S.uv.push(.625, .5); S.cor.push(...tronco); }
        S.idx.push(...T.idx);
        const g = soltas(F), passo = g.length / quantas;
        for (let k = 0; k < Math.min(quantas, g.length); k++) {
            const tri = g[Math.floor(k * passo)], v = [...new Set(tri)], m = [0, 1, 2].map(j => v.reduce((s, i) => s + F.pos[i * 3 + j], 0) / v.length), novo = new Map(), y = (m[1] - b[1]) / (b[4] - b[1]), t = Math.max(0, Math.min(1, (y - .35) / .6));
            for (const i of v) { novo.set(i, S.pos.length / 3); for (let j = 0; j < 3; j++) S.pos.push((m[j] + (F.pos[i * 3 + j] - m[j]) * cresce) * e); S.nor.push(...F.nor.slice(i * 3, i * 3 + 3)); S.uv.push((quadro + .01 + .98 * F.uv[i * 2]) / 4, F.uv[i * 2 + 1]); S.cor.push(...c0.map((q, j) => q + (c1[j] - q) * t)); }
            S.idx.push(...tri.map(i => novo.get(i)));
        }
        c.indice.modelos[nome] = { b: caixaDe([S]), m: [['mapa', c.malha(S)]] }; console.log(' ', nome, S.pos.length / 3, S.idx.length / 3, 'folhas', g.length);
    };
    const VERDE = [[.85, 1, .62], [1.0, 1.0, .75]], PINHO = [[.7, .8, .8], [1, 1, 1]], PAU = [.3, .2, .13];
    await arvore('arvore', 'CommonTree_1.gltf', 0, 1.55, PAU, VERDE, 62, 2.5, .012);
    await arvore('arvore-perto', 'CommonTree_1.gltf', 0, 1.55, PAU, VERDE, 330, 1.45, .06);
    await arvore('pinheiro', 'Pine_5.gltf', 1, 1.75, PAU, PINHO, 36, 2, .05);
    await arvore('pinheiro-perto', 'Pine_5.gltf', 1, 1.75, PAU, PINHO, 400, 1, .12);
    // O que cobre as casas, numa tira em pé: telha, ardósia, bloco, reboco e madeira. Vai junto a cor média de cada quadro.
    const Q = 512, quadros = [V('T_RoundTiles_BaseColor.png'), achar('downtown', 'T_RoofSlate_BaseColor.png'), V('T_Brick_BaseColor.png'), V('T_Plaster_BaseColor.png'), V('T_WoodTrim_BaseColor.png')], fotos = await Promise.all(quadros.map(f => sharp(f).resize(Q, Q, { fit: 'fill' }).removeAlpha().png().toBuffer()));
    c.indice.cidade = await Promise.all(fotos.map(async f => (await sharp(f).stats()).channels.slice(0, 3).map(q => +(q.mean / 255).toFixed(3))));
    await sharp({ create: { width: Q, height: Q * fotos.length, channels: 3, background: '#000' } }).composite(fotos.map((input, i) => ({ input, left: 0, top: i * Q }))).webp({ quality: 78, effort: 6 }).toFile(join(PARA, 'cidade.webp'));
    c.indice.peles = { mapa: { aspero: .9, furo: .4, dupla: 1 } };
    c.gravar('mapa');
}
