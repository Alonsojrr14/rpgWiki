// Converte os modelos prontos (CC0, de Quaternius) no que as salas e os mapas em 3D usam: assets/modelos/*.gz e as texturas em webp.
// Só roda quando a lista muda. Numa pasta com @gltf-transform/core, @gltf-transform/extensions, meshoptimizer e sharp instalados:
//   node CAMINHO/ferramentas/modelos.mjs PASTA_DOS_PACOTES CAMINHO/assets/modelos [moveis natureza reais gente chao mapa]
// A pasta dos pacotes tem: fantasy-props, medieval-village, stylized-nature, outfits, base-characters, ual1, ual2 e downtown (as "Standard", gratuitas, de quaternius.com).
import { createRequire } from 'node:module';
import { gzipSync } from 'node:zlib';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
const pede = createRequire(join(process.cwd(), 'x.js')), traz = async n => import('file:///' + pede.resolve(n).replace(/\\/g, '/'));
const { NodeIO, Logger } = await traz('@gltf-transform/core'), { ALL_EXTENSIONS } = await traz('@gltf-transform/extensions'), { MeshoptSimplifier: MS, MeshoptEncoder: ME } = await traz('meshoptimizer'), sharp = (await traz('sharp')).default;
await MS.ready; await ME.ready;
const [, , DE, PARA, ...quais] = process.argv, quer = f => !quais.length || quais.some(q => q.split(':')[0] === f);
// reais:escudo,katana refaz só esses e deixa os outros como estão.
const soEstes = quais.find(q => q.startsWith('reais:'))?.slice(6).split(',');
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
    for (const [k, t] of [['pos', 3], ['nor', 3], ['uv', 2], ['cor', 3], ['osso', 4], ['peso', 4], ['mexe', 6]]) { if (!q[k]?.length) continue; const s = new Array(n * t).fill(0); for (let i = 0; i < mapa.length; i++) if (mapa[i] !== 0xffffffff) for (let j = 0; j < t; j++) s[mapa[i] * t + j] = q[k][i * t + j]; novo[k] = s; }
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
            if (q.mexe?.some(v => Math.abs(v) > 1e-5)) { const em = teto(q.mexe); o.em = +em.toPrecision(6); o.m = por(Int8Array.from(q.mexe, v => Math.round(v / em * 127))); }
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
        Table_Plate Table_Spoon Vase_2 Vase_4 Dummy WeaponStand Peg_Rack Workbench Workbench_Drawers BookStand Cage_Small Chain_Coil Rope_1 Axe_Bronze Pickaxe_Bronze Torch_Metal Key_Gold Barrel_Apples`)],
    ['medieval-village', lista(`DoorFrame_Flat_WoodDark DoorFrame_Round_WoodDark Door_1_Flat Door_1_Round Door_2_Flat Door_2_Round Door_4_Flat Door_4_Round Door_8_Flat Door_8_Round Prop_Crate Prop_Wagon Prop_Vine1 Prop_Vine2 Prop_Vine5 Prop_Vine6 Window_Thin_Flat1 Window_Thin_Round1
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

// O que cobre as casas vistas de fora: telhado, chaminé, cerca e balcão. Vem à parte porque só uma cena usa.
if (quer('vila')) await familia('vila', [['medieval-village', lista(`Roof_RoundTiles_4x6 Roof_RoundTiles_6x8 Roof_RoundTiles_6x10 Roof_RoundTiles_8x10 Roof_Tower_RoundTiles Roof_Dormer_RoundTile Prop_Chimney Prop_Chimney2 Prop_WoodenFence_Single Prop_WoodenFence_Extension1 Balcony_Cross_Straight Prop_Support`)]], {
    viga: { de: ['MI_WoodTrim', 'MI_WoodTrim_Wear'], cor: V('T_WoodTrim_BaseColor.png'), normal: V('T_WoodTrim_Normal.png'), o: { aspero: .75 } },
    cantaria: { de: ['MI_RockTrim'], cor: V('T_RockTrim_BaseColor.png'), normal: V('T_RockTrim_Normal.png'), o: { aspero: .85 } },
    telha: { de: ['MI_RoundTiles'], cor: V('T_RoundTiles_BaseColor.png'), normal: V('T_RoundTiles_Normal.png'), o: { aspero: .8 } },
    tijolinho: { de: ['MI_Brick', 'MI_UnevenBrick'], cor: V('T_UnevenBrick_BaseColor.png'), normal: V('T_UnevenBrick_Normal.png'), lado: 512, o: { aspero: .9 } },
    reboquinho: { de: ['MI_Plaster'], cor: V('T_Plaster_BaseColor.png'), lado: 512, o: { aspero: .92 } },
    ferro: { de: ['MI_MetalOrnaments'], cor: Pr('T_Trim_Metal_BaseColor.png'), lado: 256, o: { aspero: .5, metal: .7 } }
}, (n, q) => ({ fica: /Tiles|Brick/.test(q.material) ? .5 : .7, erro: .012 }));

// Móveis e objetos escaneados de Poly Haven (CC0), em DE/polyhaven/mod/<id>/m.gltf. Cada um vai num arquivo, com as fotos dele, e a sala só pede os que usa.
// nome: [id, triângulos, lado da foto de cor, só os nós que casam]
const REAIS = {
    mesa: ['WoodenTable_01', 900, 1024], 'mesa-redonda': ['round_wooden_table_01', 3000, 1024], 'mesa-baixa': ['gothic_coffee_table', 4000, 1024], cadeira: ['gallinera_chair', 2600, 1024], poltrona: ['ArmChair_01', 3400, 1024], trono: ['WoodenChair_01', 6000, 1024],
    banqueta: ['wooden_stool_01', 1500, 512], banco: ['painted_wooden_bench', 630, 1024], barril: ['wine_barrel_01', 2600, 1024], caixote: ['wooden_crate_01', 1600, 1024], bau: ['treasure_chest', 5200, 1024], cama: ['GothicBed_01', 6500, 1024],
    armario: ['GothicCabinet_01', 5000, 1024], comoda: ['GothicCommode_01', 3000, 1024], vitrine: ['vintage_cabinet_01', 9000, 1024], relogio: ['vintage_grandfather_clock_01', 4500, 1024], livros: ['book_encyclopedia_set_01', 420, 1024],
    taca: ['brass_goblets', 900, 512, 0], 'taca-2': ['brass_goblets', 900, 512, 1], prato: ['carved_wooden_plate', 500, 512], tigela: ['wooden_bowl_01', 700, 512], jarro: ['metal_jug', 1100, 512], panela: ['brass_pot_01', 900, 512], frigideira: ['brass_pan_01', 700, 512],
    'vaso-1': ['brass_vase_02', 900, 512], 'vaso-2': ['ceramic_vase_01', 1100, 512], 'vaso-3': ['ceramic_vase_02', 1100, 512], 'vaso-4': ['antique_ceramic_vase_01', 1300, 512], 'vaso-de-barro': ['planter_pot_clay', 800, 512], samambaia: ['fern_02', 9e9, 1024, 0], 'samambaia-2': ['fern_02', 9e9, 1024, 2], folhosa: ['calathea_orbifolia_01', 9e9, 1024, 1], 'folhosa-2': ['calathea_orbifolia_01', 9e9, 1024, 3], arbusto: ['shrub_02', 9e9, 1024, 0], 'arbusto-2': ['shrub_02', 9e9, 1024, 2], mato: ['shrub_03', 9e9, 1024, 0], 'mato-2': ['shrub_03', 9e9, 1024, 2], urtiga: ['nettle_plant', 9e9, 1024, 0],
    balde: ['wooden_bucket_01', 1500, 512], tina: ['wooden_bucket_02', 1800, 512], cesto: ['wicker_basket_01', 2400, 512], 'cesto-2': ['wicker_basket_02', 2200, 512], vassoura: ['wooden_broom', 1200, 512], roca: ['spinning_wheel_01', 6000, 1024], xadrez: ['chess_set', 9000, 1024],
    pao: ['croissant', 500, 256], maca: ['food_apple_01', 400, 256], batata: ['sweet_potato', 400, 256], limao: ['lemon', 400, 256], cebola: ['yellow_onion', 400, 256], busto: ['marble_bust_01', 4000, 1024], estatua: ['gothic_statue', 9000, 1024], cavalinho: ['horse_statue_01', 2500, 512],
    'cabeca-de-touro': ['bull_head', 3500, 512], leao: ['lion_head', 4500, 512], quadro: ['fancy_picture_frame_02', 2500, 512], pedra: ['boulder_01', 1800, 1024], 'pedras-com-musgo': ['rock_moss_set_01', 6000, 1024], toco: ['tree_stump_01', 3000, 1024], fogueira: ['stone_fire_pit', 2600, 1024],
    rato: ['street_rat', 2200, 512], martelo: ['cross_pein_hammer', 700, 512], machado: ['wooden_axe', 800, 512], maca_de_guerra: ['ornate_medieval_mace', 2400, 512], 'martelo-de-guerra': ['ornate_war_hammer', 1700, 512], adaga: ['ornate_medieval_dagger', 1300, 512], estoque: ['antique_estoc', 2200, 512], lanterna: ['wooden_lantern_01', 2600, 512],
    escudo: ['kite_shield', 1800, 512], katana: ['antique_katana_01', 1800, 512], 'suporte-de-katana': ['katana_stand_01', 900, 512], sabre: ['wooden_handle_saber', 1400, 512], lousa: ['standing_chalkboard_01', 1500, 1024], espelho: ['ornate_mirror_01', 3500, 512], canhao: ['cannon_01', 6000, 1024], bussola: ['seadogs_compass', 2400, 512],
    quimica: ['chemistry_set', 6000, 512], 'cabeca-de-cavalo': ['horse_head', 2600, 512], elefante: ['carved_wooden_elephant', 1500, 512], escada: ['wooden_ladder', 1600, 512, 0], 'relogio-de-bolso': ['vintage_pocket_watch', 2600, 512], cavaquinho: ['Ukulele_01', 2000, 512], 'gato-de-pedra': ['concrete_cat_statue', 2200, 512]
};
const comRecorte = async (cor, recorte) => { const l = 1024, c = await sharp(cor).removeAlpha().resize(l, l).raw().toBuffer(), a = await sharp(recorte).toColourspace('b-w').resize(l, l).raw({ depth: 'uchar' }).toBuffer(), k = a.length / (l * l), d = Buffer.alloc(l * l * 4); for (let i = 0; i < l * l; i++) { d[i * 4] = c[i * 3]; d[i * 4 + 1] = c[i * 3 + 1]; d[i * 4 + 2] = c[i * 3 + 2]; d[i * 4 + 3] = a[i * k]; } return sharp(d, { raw: { width: l, height: l, channels: 4 } }).png().toBuffer(); };
if (quer('reais')) {
    const indice = soEstes ? JSON.parse(readFileSync(join(PARA, 'real.json'), 'utf8')) : { modelos: {}, peles: {} };
    mkdirSync(join(PARA, 'real'), { recursive: true });
    for (const [nome, [id, tri, lado, so]] of Object.entries(REAIS)) {
        if (soEstes && !soEstes.includes(nome)) continue;
        const pasta = join(DE, 'polyhaven/mod', id), j = JSON.parse(readFileSync(join(pasta, 'm.gltf'), 'utf8')), doc = await abrir(join(pasta, 'm.gltf'));
        if (so !== undefined) { let n = 0; for (const no of doc.getRoot().listNodes()) if (no.getMesh() && n++ !== so) no.setMesh(null); }
        const cru = partes(doc), total = conta(cru)[1], c = caderno(), ps = cru.map(q => enxugar(q, { fica: Math.min(1, tri / total), erro: .03, solto: tri / total < .3 }));
        const m = []; c.indice.modelos = { [nome]: { m } };
        for (const q of ps) {
            const mat = j.materials.find(x => x.name === q.material) || j.materials[0], r = mat.pbrMetallicRoughness || {}, img = t => t && join(pasta, decodeURIComponent(j.images[j.textures[t.index].source].uri)), cor = img(r.baseColorTexture), k = `real/${id}-${j.materials.indexOf(mat)}`.toLowerCase();
            if (!cor || /glass/i.test(mat.name)) { console.log('  sem foto', nome, mat.name); continue; }
            m.push([k, c.malha({ ...q, temCor: false })]);
            if (indice.peles[k]) continue;
            const furo = Boolean(mat.alphaMode && mat.alphaMode !== 'OPAQUE'), arm = img(r.metallicRoughnessTexture), nor = img(mat.normalTexture);
            // Nas plantas, o recorte da folha vem numa foto à parte.
            const recorte = join(pasta, 'textures', 'alpha.png'), vazado = furo && existsSync(recorte) ? await comRecorte(cor, recorte) : null;
            indice.peles[k] = { normal: nor ? 1 : 0, arm: arm ? 1 : 0, ...(furo && { furo: .4, dupla: 1, vento: 1 }) };
            await Promise.all([pele(vazado || cor, k, lado, { alfa: furo, q: 80 }), nor && pele(nor, `${k}-n`, Math.min(512, lado), { q: 82 }), arm && pele(arm, `${k}-a`, Math.min(512, lado) / 2, { q: 78 })]);
        }
        c.gravar(`real/${nome}`);
        indice.modelos[nome] = { b: caixaDe(ps) };
        console.log(`  ${total} -> ${conta(ps)[1]}`);
    }
    writeFileSync(join(PARA, 'real.json'), JSON.stringify(indice));
}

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

// ---------- o que cobre parede e chão: fotos de Poly Haven. Cada uma dá a cor (com a sombra das frestas) e uma tira de três quadros: relevo, aspereza e altura.
if (quer('chao')) {
    const L = 1024, QUAIS = { madeira: ['wood_table_worn', 1.1], 'bloco-1': ['medieval_blocks_03', 2], 'bloco-2': ['castle_wall_slates', 2.5], 'bloco-3': ['rock_wall_08', 1.8], 'laje-1': ['monastery_stone_floor', 2.2], 'laje-2': ['rock_tile_floor', 2], 'laje-3': ['cobblestone_floor_13', 2], reboco: ['plaster_grey_04', 2.6], marmore: ['marble_01', 1.9], terra: ['brown_mud_dry', 1.8], rocha: ['rock_face_03', 3], casca: ['bark_brown_02', 1.4], 'tabua-1': ['weathered_brown_planks', 1.8], 'tabua-2': ['dark_wooden_planks', 2], 'tabua-3': ['old_wood_floor', 3], pano: ['rough_linen', .5], livro: ['brown_leather', .5], palha: ['thatch_roof_angled', .8], metal: ['metal_plate_02', 1.6], tijolo: ['red_brick_03', 1.2] };
    const chao = {};
    await Promise.all(Object.entries(QUAIS).map(async ([nome, [foto, lado]]) => {
        const f = s => join(DE, 'polyhaven', 'tex', foto, `${s}.jpg`), cru = (a, n) => sharp(a).removeAlpha().resize(n, n, { fit: 'fill' }).raw().toBuffer();
        const cor = await cru(f('cor'), L), arm = await cru(f('arm'), L), rel = await cru(f('rel'), L), alt = await sharp(f('alt')).removeAlpha().toColourspace('b-w').resize(L, L, { fit: 'fill' }).normalise().raw().toBuffer(), nAlt = alt.length / (L * L);
        const soma = [0, 0, 0];
        for (let i = 0; i < L * L; i++) { const ao = .35 + .65 * arm[i * 3] / 255; for (let k = 0; k < 3; k++) { const v = cor[i * 3 + k] * ao ** (1 / 2.2); cor[i * 3 + k] = v; soma[k] += (v / 255) ** 2.2; } }
        const tira = Buffer.alloc(L * L * 3 * 3);
        for (let i = 0; i < L * L; i++) { tira[i * 3] = rel[i * 3]; tira[i * 3 + 1] = rel[i * 3 + 1]; tira[i * 3 + 2] = 255; const a = L * L * 3 + i * 3, h = a + L * L * 3; tira[a] = tira[a + 1] = tira[a + 2] = arm[i * 3 + 1]; tira[h] = tira[h + 1] = tira[h + 2] = alt[i * nAlt]; }
        await sharp(cor, { raw: { width: L, height: L, channels: 3 } }).webp({ quality: 80, effort: 6, smartSubsample: true }).toFile(join(PARA, `chao-${nome}.webp`));
        await sharp(tira, { raw: { width: L, height: L * 3, channels: 3 } }).resize(L * .75, L * 2.25).webp({ quality: 74, effort: 6, smartSubsample: true }).toFile(join(PARA, `chao-${nome}-r.webp`));
        chao[nome] = { lado, media: soma.map(v => +(v / (L * L)).toFixed(4)) };
    }));
    writeFileSync(join(PARA, 'chao.json'), JSON.stringify(Object.fromEntries(Object.keys(QUAIS).map(n => [n, chao[n]]))));
    console.log('chao', Object.keys(chao).length, 'fotos');
}

// ---------- gente: corpo, roupa e cabelo com o mesmo esqueleto, e os movimentos como giros de cada osso
if (quer('gente')) {
    mkdirSync(join(PARA, 'gente'), { recursive: true });
    const { abrirGente, FOLHA_DA_PELE } = await import('./gente.mjs'), MH = join(DE, 'makehuman'), pessoa = abrirGente(MH);
    const c = caderno(), Q = { mul: ([a, b, c, d], [e, f, g, h]) => [d * e + a * h + b * g - c * f, d * f - a * g + b * h + c * e, d * g + a * f - b * e + c * h, d * h - a * e - b * f - c * g], gira: ([x, y, z, w], [a, b, c]) => { const t = [2 * (y * c - z * b), 2 * (z * a - x * c), 2 * (x * b - y * a)]; return [a + w * t[0] + y * t[2] - z * t[1], b + w * t[1] + z * t[0] - x * t[2], c + w * t[2] + x * t[1] - y * t[0]]; }, inv: ([x, y, z, w]) => [-x, -y, -z, w] };
    const entre = (a, b) => { const [p, q] = [unir(a), unir(b)], w = 1 + p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; return unir([p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0], w]); };
    const fBase = n => abrir(achar('base-characters', n)), fRoupa = n => abrir(achar('outfits', n));
    const corpoM = await fBase('Superhero_Male_FullBody.gltf'), nomes = corpoM.getRoot().listSkins()[0].listJoints().map(j => j.getName()), ossos = nomes.filter(n => !/_leaf_/.test(n));
    // Osso de ponta que ficou de fora pesa no pai dele.
    const nosDe = d => new Map(d.getRoot().listSkins()[0].listJoints().map(j => [j.getName(), j])), paiDe = j => j.getParentNode?.() || null;
    const mesmos = { indexOf: n => ossos.indexOf(n?.replace(/_04_leaf/, '_03').replace(/^ball_leaf/, 'ball')) };
    const pais = ossos.map(n => ossos.indexOf(paiDe(nosDe(corpoM).get(n))?.getName()));
    c.indice.ossos = ossos; c.indice.pais = pais; c.indice.modelos = {};
    // Cada penteado e a peça de onde ele vem.
    const FIOS = { short02: 'short02', short04: 'short04', curto: 'cortu_short_messy_hair', medio: 'long01', liso: 'elvs_keylth_hair', tranca: 'elvs_braid_bun', rabo: 'ponytail01', coque: 'elvs_50s_updo', cacho: 'elvs_daisy_hair' };
    const guardar = (nome, ps) => { ps = ps.filter(q => q.idx.length); const d = caderno(); d.indice.modelos = { [nome]: { m: ps.map(q => [q.pele, d.malha(q)]) } }; d.gravar(`gente/${nome}`); c.indice.modelos[nome] = {}; };
    const recorte = (q, serve) => { const s = Array.from({ length: q.pos.length / 3 }, (_, i) => { let m = 0; for (let j = 1; j < 4; j++) if (q.peso[i * 4 + j] > q.peso[i * 4 + m]) m = j; return serve(ossos[q.osso[i * 4 + m]], q.pos[i * 3], q.pos[i * 3 + 1]); }), idx = []; for (let i = 0; i < q.idx.length; i += 3) if (s[q.idx[i]] || s[q.idx[i + 1]] || s[q.idx[i + 2]]) idx.push(q.idx[i], q.idx[i + 1], q.idx[i + 2]); return { ...q, idx }; };
    for (const [s, corpo, S] of [['m', corpoM, 'Male'], ['f', await fBase('Superhero_Female_FullBody.gltf'), 'Female']]) {
        // Em descanso: onde cada osso fica em relação ao pai, e o giro dele.
        const nos = nosDe(corpo), giro = [], onde = [], G = [];
        ossos.forEach((n, i) => { const j = nos.get(n); giro.push(j.getRotation()); onde.push(j.getTranslation()); const p = pais[i]; G.push(p < 0 ? { q: giro[i], t: onde[i] } : { q: Q.mul(G[p].q, giro[i]), t: Q.gira(G[p].q, onde[i]).map((v, k) => v + G[p].t[k]) }); });
        c.indice[s] = { giro: giro.flat().map(v => +v.toFixed(5)), onde: onde.flat().map(v => +v.toFixed(5)) };
        // Três rostos por sexo no mesmo esqueleto; cada um com o cabelo que lhe cabe.
        const altura = s === 'm' ? 1.8 : 1.69, faz = o => pessoa({ sexo: s, altura, ossos, pais, G, ...o });
        const jovem = faz({ raca: { caucasian: .8, asian: .2 }, idade: { young: 1 } });
        c.indice[s].onde = jovem.relativo.flat().map(v => +v.toFixed(5));
        const D = { raca: { asian: .9, african: .1 }, idade: { young: .85, old: .15 }, rosto: [['mouthSmileLeft', .3], ['mouthSmileRight', .3]] }, E5 = { raca: { caucasian: .6, african: .4 }, idade: { young: .55, old: .45 }, peso: 'averageweight', rosto: s === 'm' ? [['browDownLeft', .5], ['browDownRight', .5]] : [['mouthSmileLeft', .45], ['mouthSmileRight', .4], ['browInnerUp', .3]] };
        const outros = { d: faz({ ...D, molde: jovem }), e: faz({ ...E5, molde: jovem }), a: jovem, b: faz({ raca: { caucasian: 1 }, idade: { young: .35, old: .65 }, molde: jovem }), c: faz({ raca: { african: .85, asian: .15 }, idade: { young: .85, old: .15 }, molde: jovem }) };
        const CABELO = s === 'm' ? ['short02', 'short04', 'curto', 'medio'] : ['liso', 'tranca', 'rabo', 'coque', 'cacho'];
        const junto = (nome, ps, fica) => guardar(nome, ps.map(q => /^(la|vestido)$/.test(q.pele) ? enxugar(q, { fica: .6, erro: .004 }) : enxugar(q, { fica, erro: .006, solto: true })));
        for (const [r, g] of Object.entries(outros)) {
            guardar(`cabeca-${s}-${r}`, [enxugar(g.cabeca(s === 'f' && 'punkduck_medieval_dress'), { fica: .8, erro: .0012 }), g.vestir('low-poly', 'olho'), g.vestir('eyebrow001', 'sobrancelha', s === 'm' ? .001 : .0006), g.vestir(s === 'm' ? 'eyelashes02' : 'eyelashes01', 'cilio')]);
            for (const h of CABELO) guardar(`${h}-${s}-${r}`, [enxugar(g.vestir(FIOS[h], `fio-${h}`), { fica: 1, erro: .004, solto: true })]);
            if (s === 'm') junto(`barba-m-${r}`, [g.vestir('rehmanpolanski_beard_viking', 'fio-barba'), g.vestir('rehmanpolanski_moustache_viking', 'fio-bigode')], .35);
        }
        junto(`maos-${s}`, [jovem.maos()], .6);
        const roupa = (nome, lista, fica) => junto(`${nome}-${s}`, lista.map(([n, pele, folga]) => jovem.vestir(n, pele, folga)), fica);
        roupa('cota', [['rehmanpolanski_viking_tunic', 'cota', .006], ['rehmanpolanski_viking_pants', 'calca'], ['culturalibre_male_boots', 'botas']], .45);
        roupa('habito', [['donitz_monk_robe', 'habito'], ['toigo_ankle_boots_male', 'botina']], .85);
        roupa('gorro', [['donitz_monk_robe_hood', 'habito', .004]], .5); roupa('gola', [['donitz_monk_robe_hood_off', 'habito']], .4);
        if (s === 'm') roupa('tunica', [['elvs_male_boho_top1', 'tunica', .005], ['rehmanpolanski_viking_pants', 'calca'], ['rehmanpolanski_viking_boots', 'bota-macia']], .5);
        else roupa('blusa', [['punkduck_lace_up_blouse', 'blusa', .004], ['elvs_gored_midi_skirt', 'saia', .003], ['punkduck_medieval_boots', 'bota-atada']], .5);
        if (s === 'm') { const g = faz({ raca: { caucasian: 1 }, idade: { young: 1 }, molde: jovem, rosto: [['jaldmic_cat_head', 1], ['eyeWideLeft', .9], ['eyeWideRight', .9]] }).gato(); guardar('gato-cabeca', [g.cabeca, g.olhos, g.fios]); guardar('gato-corpo', [g.maos, g.cauda]); }
        if (s === 'm') roupa('camisa', [['toigo_fisherman_sweater', 'la', .006], ['rehmanpolanski_viking_pants', 'calca'], ['rehmanpolanski_viking_boots', 'bota-macia']], .3);
        else roupa('vestido', [['punkduck_medieval_dress', 'vestido', .003], ['punkduck_medieval_boots', 'bota-atada']], .35);
        if (s === 'f') c.indice.alturaF = +jovem.gola.toFixed(4);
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
    const PECA = (...n) => join(MH, 'pecas', ...n), PELES = { 'pele-m-1': 'young_caucasian_male/young_lightskinned_male_diffuse.png', 'pele-m-2': 'toigo_light_skin_male_bronze/young_lightskinned_male_diffuse_Bronze.png', 'pele-m-3': 'middleage_caucasian_male/middleage_lightskinned_male_diffuse.png', 'pele-m-4': 'old_caucasian_male/old_lightskinned_male_diffuse.png', 'pele-m-5': 'young_african_male/young_darkskinned_male_diffuse.png', 'pele-f-1': 'onlytheghosts_young_eurasian_female/young_eurasian_female_diffuse.png', 'pele-f-2': 'toigo_light_skin_female_bronze/young_lightskinned_female_diffuse_Bronze.png', 'pele-f-3': 'middleage_caucasian_female/middleage_lightskinned_female_diffuse.png', 'pele-f-4': 'toigo_light_skin_female_ginger/young_lightskinned_female_diffuse_ginger.png', 'pele-f-5': 'young_african_female/young_darkskinned_female_diffuse.png' };
    const FIO = { ...FIOS, barba: 'rehmanpolanski_beard_viking', bigode: 'rehmanpolanski_moustache_viking' }, fotoDe = (p, r) => PECA(p, readdirSync(PECA(p)).find(n => /png$/.test(n) && r.test(n)));
    const sai = (n, q = 82) => [{ quality: q, effort: 6, alphaQuality: 90 }, join(PARA, `${n}.webp`)], salvar = (i, n, q) => { const [o, a] = sai(n, q); return i.webp(o).toFile(a); };
    c.indice.peles = { olho: { aspero: .12 }, sobrancelha: { aspero: .8, furo: .3, dupla: 1 }, cilio: { aspero: .8, furo: .35, dupla: 1 } };
    for (const n of Object.keys(PELES)) c.indice.peles[n] = { aspero: .56 };
    for (const n of Object.keys(FIO)) c.indice.peles[`fio-${n}`] = { aspero: .52, furo: .42, dupla: 1 };
    // Só a parte da folha que aparece vai para a página.
    for (const [n, f] of Object.entries(PELES)) { const i = sharp(PECA(f)).removeAlpha(), { width: w, height: h } = await i.metadata(), pedacos = await Promise.all(FOLHA_DA_PELE.map(async ([a, b, d, e, x, y, l, t]) => ({ input: await sharp(PECA(f)).removeAlpha().extract({ left: Math.round(a * w), top: Math.round(b * h), width: Math.round((d - a) * w), height: Math.round((e - b) * h) }).resize(l, t, { fit: 'fill' }).png().toBuffer(), left: x, top: y }))); const cor = (await sharp(pedacos[1].input).stats()).channels.map(q => q.mean); await salvar(sharp({ create: { width: 1024, height: 1024, channels: 3, background: { r: cor[0], g: cor[1], b: cor[2] } } }).composite(pedacos), n, 84); }
    // O fio vira cinza claro, para tomar a cor de cada um; por baixo do que é vazado, a cor média, para a borda não escurecer.
    const cinza = async (arq, lado, n, meta = 150, forca = .8) => { const { data, info } = await sharp(arq).ensureAlpha().resize(lado, lado, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true }); let s = 0, t = 0; for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 100) { s += data[i] * .3 + data[i + 1] * .55 + data[i + 2] * .15; t++; } const k = meta / Math.max(1, s / t); for (let i = 0; i < data.length; i += 4) { const v = data[i + 3] > 20 ? Math.min(255, meta + ((data[i] * .3 + data[i + 1] * .55 + data[i + 2] * .15) * k - meta) * forca) : meta; data[i] = data[i + 1] = data[i + 2] = v; } await salvar(sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } }), n, 84); };
    for (const [n, p] of Object.entries(FIO)) await cinza(fotoDe(p, /diffuse|Viking|^(?!.*(norm|spec|nrm))/i), /^(barba|bigode|short04)$/.test(n) ? 512 : 1024, `fio-${n}`, 150, { curto: .5, medio: .35 }[n]);
    await cinza(PECA('eyebrow001', 'eyebrow001.png'), 256, 'sobrancelha', 110); await cinza(PECA('eyelashes01', 'eyelashes01.png'), 256, 'cilio', 60);
    for (const [n, f] of [['olho', 'brown_eye'], ['olho-claro', 'bluegreen_eye']]) { await salvar(sharp(PECA('olhos', `${f}.png`)).removeAlpha().resize(256, 256), n, 88); c.indice.peles[n] = { aspero: .12 }; }
    // O olho do gato: íris larga, do amarelo ao verde, e a pupila em fenda.
    { const raios = Array.from({ length: 90 }, (_, i) => { const g = i * 4 * Math.PI / 180, r = 34 + (i * 37 % 23); return `<line x1="${Math.cos(g) * 16}" y1="${Math.sin(g) * 16}" x2="${Math.cos(g) * (r + 26)}" y2="${Math.sin(g) * (r + 26)}" stroke="${i % 3 ? '#e8e27a' : '#3f6b2a'}" stroke-width="1.1" opacity=".38"/>`; }).join(''), um = ([x, y]) => `<g transform="translate(${x} ${y})"><circle r="92" fill="#15140f"/><circle r="84" fill="url(#i)"/>${raios}<ellipse rx="11" ry="58" fill="#050505"/></g>`;
        await salvar(sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 500 500"><defs><radialGradient id="i"><stop offset="0" stop-color="#d8c94a"/><stop offset=".55" stop-color="#9dbb3f"/><stop offset="1" stop-color="#4c7a2c"/></radialGradient></defs><rect width="500" height="500" fill="#cfcabd"/>${um([352, 148])}${um([147, 350])}</svg>`)), 'olho-gato', 90); c.indice.peles['olho-gato'] = { aspero: .1 }; c.indice.peles.pelo = { aspero: .9 }; c.indice.peles.bigode = { aspero: .5, dupla: 1 }; }
    // As roupas: [pasta, foto, relevo, como a cor entra]. O que é cinza toma a cor de quem veste; o que já tem cor fica como veio.
    for (const [n, p, cor, rel, modo] of [['cota', 'rehmanpolanski_viking_tunic', /TUNIC/], ['calca', 'rehmanpolanski_viking_pants', /Pants/], ['bota-macia', 'rehmanpolanski_viking_boots', /Boots/], ['botas', 'culturalibre_male_boots', /diff|png/i], ['botina', 'toigo_ankle_boots_male', /Ankle.*(?<!norm)\.png/i, /norm/i], ['habito', 'donitz_monk_robe', /diffuse/, /normal/, 'cinza'], ['la', 'toigo_fisherman_sweater', /knit\.png/, /NORM/, 'cinza'], ['vestido', 'punkduck_medieval_dress', /dress\.png/, /norm/, 'vermelho'], ['bota-atada', 'punkduck_medieval_boots', /boots\.png/, /norm/], ['tunica', 'elvs_male_boho_top1', /bohotop/, null, 'escuro'], ['blusa', 'punkduck_lace_up_blouse', /blouse\.png/, /norm/], ['saia', 'elvs_gored_midi_skirt', /goredskirttex/, /normals/, 'tudo']]) {
        const { data, info } = await sharp(fotoDe(p, cor)).removeAlpha().resize(1024, 1024, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
        if (modo) { const max3 = i => Math.max(data[i], data[i + 1], data[i + 2]), min3 = i => Math.min(data[i], data[i + 1], data[i + 2]); let s = 0, t = 0; const luz = i => data[i] * .3 + data[i + 1] * .55 + data[i + 2] * .15, serve = i => modo === 'tudo' ? true : modo === 'escuro' ? max3(i) < 70 && max3(i) - min3(i) < 26 : modo === 'cinza' ? !(data[i] > 95 && data[i] - data[i + 2] > 45 && n === 'habito') : data[i] > 90 && data[i + 1] < data[i] * .45; for (let i = 0; i < data.length; i += 3) if (serve(i) && luz(i) > 8) { s += luz(i); t++; } const k = 128 / (s / t); for (let i = 0; i < data.length; i += 3) if (serve(i)) data[i] = data[i + 1] = data[i + 2] = luz(i) > 8 ? Math.min(255, luz(i) * k) : 128; }
        // As pregas da saia vêm pretas com brilhos: ficam um tom abaixo do pano.
        if (n === 'saia') for (let i = 0; i < data.length; i += 3) if ((i / 3) % 1024 < 335 && i / 3 / 1024 > 60 && i / 3 / 1024 < 850 && (data[i] < 90 || (i / 3) % 1024 < 235)) data[i] = data[i + 1] = data[i + 2] = 92;
        await salvar(sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } }), n, 82);
        if (rel) await salvar(sharp(fotoDe(p, rel)).removeAlpha().resize(1024, 1024, { fit: 'fill' }), `${n}-n`, 84);
        c.indice.peles[n] = { aspero: { cota: .62, botas: .6, botina: .55, 'bota-atada': .6 }[n] || .9, ...(rel && { normal: 1 }), dupla: 1 };
    }
    c.gravar('gente');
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
