/* As peças do mapa dos planos em 3D: as doze moradas, o Feérico, as Sombras, Caronte e os nove infernos.
   Tudo sai de formas simples juntadas numa malha só; o que se mexe fica à parte. Usa js/planos3d-cena.js. */
(function () {
    const A = window.Aedros;
    A.obrasDosPlanos = F => {
        const T = window.TRES,
            D = A.DESENHO_DOS_PLANOS,
            { PI, abs, sin, cos, hypot } = Math,
            { U, SOL, RUIDO, cena, G, rnd, fbm, liso, brilho, vidro, altF, FE, SO } = F;
        // ---- peças modeladas, todas numa malha só
        const fazMaterial = () => {
            const material = new T.MeshLambertMaterial({ vertexColors: true });
            material.onBeforeCompile = s => {
                s.uniforms.t = U.t;
                s.vertexShader = s.vertexShader
                    .replace('#include <common>', '#include <common>\nattribute float brilha;varying float vB,vF;')
                    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=brilha;vF=position.x*.31+position.z*.23;');
                s.fragmentShader = s.fragmentShader
                    .replace('#include <common>', '#include <common>\nvarying float vB,vF;uniform float t;')
                    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vColor.rgb*vB*(1.+step(.85,vB)*(.16*sin(t*6.+vF)+.1*sin(t*11.3+vF*2.7)));');
            };
            return material;
        };
        const material = fazMaterial(),
            movel = fazMaterial();
        let PECAS = [];
        const M = new T.Matrix4(),
            X = new T.Object3D();
        const box = (a, b, c) => new T.BoxGeometry(a, b, c),
            cil = (a, b, h, n = 14) => new T.CylinderGeometry(a, b, h, n),
            cone = (r, h, n = 12) => new T.ConeGeometry(r, h, n),
            bola = (r, n = 14) => new T.SphereGeometry(r, n, (n * 0.7) | 0),
            ico = (r, d = 1) => new T.IcosahedronGeometry(r, d);
        function por(g, cor, x = 0, y = 0, z = 0, o = {}) {
            g = g.index ? g.toNonIndexed() : g;
            for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
            if (o.r) g.rotateZ(o.r[2]).rotateX(o.r[0]).rotateY(o.r[1]);
            if (o.s) g.scale(...o.s);
            g.translate(x, y, z);
            if (o.am) {
                const p = g.attributes.position;
                for (let i = 0; i < p.count; i++) {
                    const a = p.getX(i),
                        b = p.getY(i),
                        c = p.getZ(i),
                        q = (fbm(a / o.p + b * 0.03 + 40, c / o.p + b * 0.05 + 40) - 0.5) * o.am;
                    p.setXYZ(i, a + (o.lado ? q * 0.6 : 0), b + q, c + (o.lado ? q * 0.6 : 0));
                }
            }
            if (o.am || o.flat) g.computeVertexNormals();
            g.applyMatrix4(M);
            const n = g.attributes.position.count,
                c = new T.Color(cor),
                cs = new Float32Array(n * 3),
                e = new Float32Array(n).fill(o.e || 0);
            for (let i = 0; i < n; i++) cs.set([c.r, c.g, c.b], i * 3);
            g.setAttribute('color', new T.BufferAttribute(cs, 3));
            g.setAttribute('brilha', new T.BufferAttribute(e, 1));
            PECAS.push(g);
        }
        const lugar = (x, y, z) => M.makeTranslation(x, y, z);
        // Peças que se mexem: uma malha por tipo, repetida; `mexer` põe cada uma no lugar a cada quadro.
        const VIVAS = [];
        function viva(montar, lista, mexer) {
            const base = new T.Vector3().setFromMatrixPosition(M),
                guarda = PECAS,
                m = M.clone();
            PECAS = [];
            M.identity();
            montar();
            const g = T.mergeGeometries(PECAS);
            PECAS.forEach(q => q.dispose());
            PECAS = guarda;
            M.copy(m);
            const I = new T.InstancedMesh(g, movel, lista.length);
            I.frustumCulled = false;
            cena.add(I);
            VIVAS.push({ I, base, lista, mexer });
        }
        const chao = (cor, rocha = '#3a2f3c', am = 7, r = 60) => {
            por(new T.CylinderGeometry(r, r * 0.97, 7, 40, 3), cor, 0, -26, 0, { am, p: 17 });
            por(new T.CylinderGeometry(r * 0.97, 4, 42, 18, 5), rocha, 0, -49, 0, { am: 20, p: 14, lado: 1 });
        };
        // As árvores prontas (js/modelos.js) vão repetidas numa malha à parte, cada uma com a sua cor na folha. Sem elas, ficam as desenhadas.
        const ARVORES = [];
        const arvore = (x, z, h, c1, c2 = '#4a3322', y = -22, gorda = 1) => {
            if (A.FOTOS_DO_MAPA) {
                X.position.set(x, y, z);
                X.rotation.set(0, x * 7 + z, 0);
                X.scale.set((h * gorda) / 1.35, h / 1.35, (h * gorda) / 1.35);
                X.updateMatrix();
                ARVORES.push({ m: X.matrix.clone().premultiply(M), c: new T.Color(c1), grande: h > 40 });
                X.rotation.set(0, 0, 0);
                X.scale.set(1, 1, 1);
                return;
            }
            por(cil(h * 0.05, h * 0.09, h * 0.5, 6), c2, x, y + h * 0.25, z);
            por(ico(h * 0.32), c1, x, y + h * 0.68, z, { flat: 1 });
            por(ico(h * 0.22), c1, x + h * 0.2, y + h * 0.55, z + h * 0.05, { flat: 1 });
        };
        const roda = (n, f) => {
                for (let i = 0; i < n; i++) f((i / n) * 2 * PI, i);
            },
            disco = (r0, r1) => {
                const a = rnd() * 2 * PI,
                    r = r0 + (r1 - r0) * Math.sqrt(rnd());
                return [cos(a) * r, sin(a) * r];
            };
        const MY = 62,
            MOR = {};
        for (const [n, x, y, c] of D.moradas) MOR[n] = { x: x - 800, z: y - 900, c, r: n === 'orm' ? 99 : 84 };
        const RAIOS = [];
        // Junta as peças feitas até aqui numa malha só. As de cima fazem sombra; os infernos ficam fora da luz.
        function assentar(sombra) {
            const o = new T.Mesh(T.mergeGeometries(PECAS), material);
            PECAS.forEach(g => g.dispose());
            PECAS = [];
            o.castShadow = o.receiveShadow = sombra;
            cena.add(o);
        }
        const CENAS = {
            lecas() {
                por(cil(64, 64, 1.4, 48), '#7fa6dc', 0, 0, 0, { e: 0.12 });
                for (const s of [1, -1]) {
                    for (let i = 0; i < 34; i++) {
                        const a = PI + rnd() * PI * 1.0,
                            r = 44 + rnd() * 15,
                            h = 9 + rnd() * 15;
                        por(cone(h * 0.26, h, 6), s > 0 ? '#dfe9f7' : '#8fa9cf', cos(a) * r, s * (h / 2 + 1), sin(a) * r, { r: [s > 0 ? 0 : PI, 0, 0] });
                    }
                    por(bola(9, 20), '#f4f8ff', 0, s * 46, -18, { e: s > 0 ? 1 : 0.55 });
                    por(cil(0.7, 0.9, 26, 8), '#e9d9a8', 0, s * 13, 14);
                    por(box(30, 1.1, 1.1), '#e9d9a8', 0, s * 25, 14);
                    for (const q of [-1, 1]) {
                        por(cil(5.4, 3.4, 1.8, 14), '#e9d9a8', q * 14, s * 14, 14);
                        por(cil(0.15, 0.15, 11, 4), '#e9d9a8', q * 14, s * 19.5, 14);
                    }
                }
            },
            elrond() {
                chao('#b9cfc6', '#5b6670');
                for (let i = 0; i < 4; i++) por(box(64 - i * 4, 2.6, 42 - i * 4), '#e8e2d2', 0, -20 + i * 2.4, 0);
                for (let i = 0; i < 6; i++) for (const z of [-14, 14]) por(cil(2.1, 2.5, 30, 12), '#f5efdf', -22.5 + i * 9, 4, z);
                por(box(56, 4, 38), '#efe7d3', 0, 21, 0);
                const p = new T.CylinderGeometry(20, 20, 56, 3).rotateZ(PI / 2);
                por(p, '#efe0b8', 0, 28.5, 0, { s: [1, 0.5, 0.98], r: [PI / 2, 0, 0], flat: 1 });
                for (let i = 0; i < 5; i++) por(box(6, 22, 3), i % 2 ? '#7a5637' : '#92683f', -18 + i * 9, 1, -3);
                viva(
                    () => por(box(5, 0.3, 3.6), '#fffaf0', 0, 0, 0, { e: 0.5 }),
                    Array.from({ length: 22 }, () => [(rnd() - 0.5) * 88, (rnd() - 0.15) * 56, (rnd() - 0.5) * 78, rnd() * 6]),
                    (o, [x, y, z, f], t) => {
                        o.position.set(x + sin(t * 0.21 + f) * 5, y + sin(t * 0.5 + f) * 4, z);
                        o.rotation.set(sin(t * 0.4 + f) * 0.8, f + t * 0.15, cos(t * 0.33 + f) * 0.7);
                    }
                );
            },
            laxus() {
                chao('#4a5a6c', '#2c3543', 10);
                por(new T.ConeGeometry(38, 82, 16, 9), '#6b7d92', 0, 14, 0, { am: 26, p: 13, lado: 1 });
                por(cone(12, 24, 9), '#eef6ff', 0, 44, 0, { am: 6, p: 8, e: 0.2 });
                for (let i = 0; i < 26; i++) {
                    const a = (i / 26) * 2 * PI + rnd() * 0.3;
                    por(ico(9 + rnd() * 7), '#5a6c86', cos(a) * (36 + rnd() * 12), 10 + rnd() * 10, sin(a) * (36 + rnd() * 12), { flat: 1 });
                }
                for (let k = 0; k < 4; k++) RAIOS.push([MOR.laxus.x + cos(k * 1.7 + 0.5) * 36, MY + 8, MOR.laxus.z + sin(k * 1.7 + 0.5) * 36]);
            },
            solaris() {
                chao('#d9a93a', '#7a5a2c', 5);
                for (let i = 0; i < 420; i++) {
                    const [x, z] = disco(8, 57);
                    por(cone(0.55, 7 + rnd() * 4, 4), i % 3 ? '#f3cf62' : '#ffe59a', x, -18, z, { r: [(rnd() - 0.5) * 0.3, 0, (rnd() - 0.5) * 0.3] });
                }
                por(bola(13, 24), '#fff3c0', 0, 48, 0, { e: 1.6 });
                viva(
                    () => roda(12, a => por(cone(1.5, 13, 5), '#ffd860', cos(a) * 24, sin(a) * 24, 0, { r: [0, 0, a - PI / 2], e: 1.2 })),
                    [0],
                    (o, _, t) => {
                        o.position.set(0, 48, 0);
                        o.rotation.set(0, 0, t * 0.12);
                    }
                );
            },
            rowan() {
                chao('#6e1a16', '#33100f', 9);
                for (let i = 0; i < 90; i++) {
                    const [x, z] = disco(4, 56),
                        h = 20 + rnd() * 18,
                        r = [(rnd() - 0.5) * 0.6, 0, (rnd() - 0.5) * 0.6];
                    por(cil(0.35, 0.45, h, 5).translate(0, h / 2, 0), '#2a1512', x, -24, z, { r });
                    por(cone(1.2, 5, 4).translate(0, h + 2, 0), '#d9b6a8', x, -24, z, { r, e: 0.12 });
                }
                for (let i = 0; i < 8; i++) {
                    const [x, z] = disco(10, 50);
                    por(cil(0.5, 0.6, 44, 6), '#2a1512', x, -2, z);
                    por(box(13, 9, 0.5), i % 2 ? '#d8321f' : '#e9d9c8', x + 6.5, 14, z, { e: 0.25 });
                }
            },
            bessemer() {
                chao('#4d2f20', '#2a1a16', 5);
                roda(8, a => por(cil(3, 3.8, 56, 10), '#6b3d26', cos(a) * 49, 4, sin(a) * 49));
                por(new T.TorusGeometry(49, 2.4, 8, 40).rotateX(PI / 2), '#a8622f', 0, 32, 0);
                por(box(24, 10, 15), '#3b3536', 0, -17, 6);
                por(box(14, 9, 10), '#4a4446', 0, -8, 6);
                por(box(38, 8, 14), '#6d676b', 0, 0, 6);
                por(cone(5, 18, 10), '#6d676b', -27, 1, 6, { r: [0, 0, PI / 2] });
                por(box(16, 1.4, 3.4), '#ffb050', 3, 5, 6, { e: 1.6 });
                viva(
                    () => {
                        por(cil(0.9, 0.9, 28, 7), '#7a4a28', -14, 0, 0, { r: [0, 0, PI / 2] });
                        por(box(7, 11, 7), '#8d878b', -28, 0, 0);
                    },
                    [0],
                    (o, _, t) => {
                        const k = (t * 0.55) % 1,
                            q = k < 0.7 ? liso(0, 0.7, k) : 1 - Math.pow((k - 0.7) / 0.3, 3);
                        o.position.set(32, 9, 6);
                        o.rotation.set(0, 0, -q * 0.95);
                    }
                );
                por(box(26, 28, 14), '#5a3524', 0, -10, -32);
                por(box(15, 14, 2), '#ff7a1e', 0, -13, -24.6, { e: 1.7 });
            },
            orm() {
                chao('#3a1c18', '#1c0f12', 12, 72);
                for (let i = 0; i < 22; i++) {
                    const a = PI + (i / 21) * PI,
                        h = 22 + rnd() * 30;
                    por(cone(9, h, 6), '#1f1114', cos(a) * 58, -24 + h / 2, sin(a) * 58, { am: 6, p: 9 });
                }
                for (const s of [-1, 1]) {
                    por(box(11, 66, 11), '#8c8180', s * 23, 8, -6);
                    por(box(15, 5, 15), '#a59a97', s * 23, -22, -6);
                }
                por(box(74, 11, 14), '#9b908e', 0, 45, -6);
                por(box(62, 5, 12), '#bcb0ab', 0, 53, -6);
                por(new T.CircleGeometry(18, 32), '#ff9a4a', 0, 4, -7, { e: 1.5, s: [1, 1.7, 1] });
                for (let i = 0; i < 34; i++) {
                    const [x, z] = disco(28, 66);
                    if (z < 0) continue;
                    por(cil(0.5, 0.6, 3, 6), '#efe2c8', x, -19, z);
                    por(ico(0.9, 0), '#ffd070', x, -16.6, z, { e: 2 });
                }
            },
            kyrion() {
                chao('#c9b48a', '#24505c', 5);
                const ramo = (x, y, z, a, b, h, n, c) => {
                    const dx = sin(a) * cos(b) * h,
                        dz = sin(a) * sin(b) * h,
                        dy = cos(a) * h,
                        q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(dx, dy, dz).normalize()),
                        g = cil(h * 0.07, h * 0.11, h, 6)
                            .translate(0, h / 2, 0)
                            .applyQuaternion(q);
                    por(g, c, x, y, z, { e: 0.18 });
                    if (n) for (let i = 0; i < 3; i++) ramo(x + dx, y + dy, z + dz, a * 0.6 + 0.35 + rnd() * 0.35, b + (i - 1) * 2 + rnd(), h * 0.68, n - 1, c);
                };
                for (let i = 0; i < 9; i++) {
                    const [x, z] = disco(16, 46);
                    ramo(x, -24, z, 0.1, rnd() * 6, 13 + rnd() * 6, 2, ['#ff8d9c', '#ffb58f', '#e86fae'][i % 3]);
                }
                for (let i = 0; i < 7; i++) por(new T.TorusGeometry(19 - abs(i - 3) * 1.7, 1.3, 7, 20, PI), '#efe6d0', 0, -22, -21 + i * 7);
                por(ico(9), '#efe6d0', 0, -14, 32, { s: [0.8, 0.7, 1.3] });
                viva(
                    () => {
                        por(cone(1.5, 6, 5), '#7fe0e8', 0, 0, 0, { r: [PI / 2, 0, 0], e: 0.35 });
                        por(cone(1.5, 2.4, 4), '#4fb8d8', 0, 0, -3.6, { r: [PI / 2, 0, 0], s: [0.3, 1, 1], e: 0.3 });
                    },
                    Array.from({ length: 26 }, () => [18 + rnd() * 32, 6 + rnd() * 36, rnd() * 7, (rnd() < 0.5 ? -1 : 1) * (0.1 + rnd() * 0.12)]),
                    (o, [r, y, f, v], t) => {
                        const a = f + t * v;
                        o.position.set(cos(a) * r, y + sin(t * 0.6 + f) * 3, sin(a) * r);
                        o.rotation.set(0, v > 0 ? -a : PI - a, 0);
                    }
                );
            },
            tyrier() {
                chao('#3f7d38', '#4a3826', 8);
                if (A.FOTOS_DO_MAPA) arvore(0, 0, 84, '#5fbf4a', undefined, -23, 1.3);
                else por(cil(4, 8, 52, 10), '#5a3d24', 0, 0, 0, { am: 4, p: 9 });
                for (let i = 0; i < (A.FOTOS_DO_MAPA ? 0 : 16); i++) {
                    const a = i * 2.4,
                        r = 8 + i * 1.35;
                    por(ico(10 + rnd() * 5), ['#5fbf4a', '#7dd35c', '#43993a'][i % 3], cos(a) * r, 24 + (16 - i) * 1.3 + rnd() * 5, sin(a) * r, { flat: 1 });
                }
                for (let i = 0; i < 34; i++) {
                    const [x, z] = disco(26, 57);
                    arvore(x, z, 11 + rnd() * 12, ['#3d8a35', '#58a840', '#2f7030'][i % 3]);
                }
            },
            serenity() {
                chao('#33406e', '#1b2040', 16);
                for (let i = 0; i < 40; i++) {
                    const [x, z] = disco(20, 57);
                    por(cone(3, 11 + rnd() * 7, 6), '#263258', x, -17, z);
                }
                const l = new T.Shape();
                l.absarc(0, 0, 17, 0.9, PI * 2 - 0.9, false);
                l.absarc(9, 0, 14, PI * 2 - 1.27, 1.27, true);
                por(new T.ExtrudeGeometry(l, { depth: 4, bevelEnabled: false, curveSegments: 26 }), '#fff6d8', 4, 30, -2, { e: 1.3, r: [0, 0, 0.35] });
                por(cil(9, 9, 0.8, 24), '#a9b6ff', 0, -19, 10, { e: 0.5 });
                for (let i = 0; i < 34; i++) {
                    const [x, z] = disco(6, 52);
                    por(ico(0.75, 0), '#e6ecff', x, -8 + rnd() * 48, z, { e: 1.8 });
                }
            },
            pahrs() {
                chao('#c98a4e', '#6d3b32', 5);
                por(box(76, 2, 15), '#8a4f2c', 0, -12, 0);
                por(box(78, 0.5, 9), '#f7e6cc', 0, -10.8, 0);
                for (let i = 0; i < 9; i++)
                    for (const s of [-1, 1]) {
                        const x = -33 + i * 8.2;
                        por(box(4, 1, 4), '#a8623a', x, -15, s * 12);
                        por(box(4, 8, 0.8), '#a8623a', x, -12, s * 14);
                        if (!(i === 4 && s === 1)) {
                            por(cone(2.1, 8, 8), ['#d8485a', '#5a78c8', '#e0a83a', '#7a4fa8', '#4f9a6a'][(i + s + 9) % 5], x, -10.6, s * 12);
                            por(bola(1.5, 8), '#e2b48c', x, -5.6, s * 12);
                        }
                        por(ico(0.9), ['#e8542f', '#f0c04a', '#8ac04a'][i % 3], x, -9.8, s * 3, { e: 0.3 });
                    }
                for (const x of [-46, 46]) for (const z of [-20, 20]) por(cil(0.7, 0.9, 50, 6), '#6d4128', x * 0.9, 1, z);
                for (const z of [-20, 20])
                    for (let i = 0; i <= 14; i++) {
                        const q = i / 14;
                        por(ico(1.5), i % 2 ? '#ffe08a' : '#ff9a6a', -41.4 + 82.8 * q, 26 - sin(q * PI) * 12, z, { e: 1.8 });
                    }
            },
            wisz() {
                chao('#20284a', '#1a1c30', 0);
                for (let i = -5; i < 5; i++)
                    for (let j = -5; j < 5; j++) {
                        const x = i * 9 + 4.5,
                            z = j * 9 + 4.5;
                        if (hypot(x, z) < 54) por(box(8.9, 2.4, 8.9), (i + j) & 1 ? '#f0e4c4' : '#2c3a68', x, -21.4, z);
                    }
                const torre = (x, z, h, c) => {
                    por(cil(4.2, 5.4, 3, 16), c, x, -18.6, z);
                    por(cil(2.8, 3.8, h, 16), c, x, -18 + h / 2, z);
                    por(cil(4.4, 3.4, 3, 16), c, x, -17 + h, z);
                    roda(6, a => por(box(1.6, 2.6, 1.6), c, x + cos(a) * 3.4, -14.6 + h, z + sin(a) * 3.4));
                    for (let k = 1; k < h / 7; k++) por(cil(3.75 - k * 0.1, 3.85 - k * 0.1, 0.8, 16), '#b9985a', x, -18 + k * 7, z);
                };
                torre(-31.5, -22.5, 46, '#f0e4c4');
                torre(-4.5, -31.5, 60, '#f0e4c4');
                torre(31.5, -13.5, 40, '#46568e');
                torre(22.5, -31.5, 30, '#f0e4c4');
                const peao = (x, z, c) => {
                    por(cil(1.7, 3, 6, 12), c, x, -17, z);
                    por(bola(2.1, 10), c, x, -12.6, z);
                };
                [
                    [-22.5, 4.5],
                    [-4.5, 13.5],
                    [13.5, 4.5],
                    [-31.5, 22.5]
                ].forEach(p => peao(...p, '#f0e4c4'));
                [
                    [4.5, -4.5],
                    [22.5, 13.5],
                    [-13.5, -13.5]
                ].forEach(p => peao(...p, '#46568e'));
                viva(
                    () => peao(0, 0, '#46568e'),
                    [0],
                    (o, _, t) => {
                        const k = (t / 7) % 2,
                            q = k < 1 ? liso(0.86, 1, k) : 1 - liso(0.86, 1, k - 1);
                        o.position.set(4.5 + 18 * q, sin(q * PI) * 9, 31.5 - 9 * q);
                    }
                );
            }
        };
        for (const n in MOR) {
            lugar(MOR[n].x, MY, MOR[n].z);
            CENAS[n]();
            brilho(MOR[n].x, MY, MOR[n].z, MOR[n].r * 3.3, MOR[n].c, 0.3);
        }
        // A Casa do Tear, fora da roda: trigal, noite de um lado e manhã do outro, e o manto que sai pela janela.
        {
            lugar(400, 300, -770);
            por(cil(80, 66, 9, 40), '#8a6a32', 0, -5, 0, { am: 5, p: 22 });
            por(cone(66, 52, 22), '#4b3a34', 0, -35, 0, { r: [PI, 0, 0], am: 18, p: 16, lado: 1, flat: 1 });
            for (let i = 0; i < 620; i++) {
                const a = rnd() * 2 * PI,
                    r = 22 + Math.sqrt(rnd()) * 54,
                    x = cos(a) * r,
                    z = Math.round((sin(a) * r) / 5) * 5,
                    h = 5 + rnd() * 3;
                if ((abs(x) < 25 && abs(z) < 19) || (abs(x + 10) < 5 && z > 0) || hypot(x, z) > 75) continue;
                por(cone(1.1, h, 4), rnd() < 0.5 ? '#e2b64c' : '#c8963a', x, h / 2, z);
            }
            por(box(38, 18, 24), '#8a5f40', 0, 9, 0);
            por(box(40, 2.4, 26), '#5b5049', 0, 1, 0);
            const telha = new T.CylinderGeometry(17, 17, 44, 3).rotateZ(PI / 2);
            por(telha, '#59384a', 0, 24, 0, { s: [1, 0.72, 1.12], r: [PI / 2, 0, 0], flat: 1 });
            por(box(5, 18, 5), '#6a5a52', 11, 32, -4);
            por(box(6, 12, 1), '#3a2418', -10, 7, 12.2);
            for (const [x, z, a, b] of [[7, 12.2, 11, 0.8], [19.2, 0, 0.8, 11]]) por(box(a, 8, b), '#ffd884', x, 10, z, { e: 0.95 });
            por(box(0.8, 8, 1.4), '#4a2f1e', 7, 10, 12.3);
            // O tear, no terreiro, com os fios esticados.
            for (const q of [-1, 1]) por(box(1.6, 24, 1.6), '#7b5233', 36, 12, 6 + q * 9);
            for (const y of [3, 23]) por(box(1.8, 1.8, 21), '#93663f', 36, y, 6);
            ['#c9d6ff', '#7dffc0', '#8fb8ff', '#c79bff', '#ffb0e0'].forEach((c, i) => {
                for (let k = 0; k < 3; k++) por(cil(0.22, 0.22, 20, 4), c, 36, 13, -1 + (i * 3 + k) * 1.05, { e: 0.8 });
            });
            // A ampulheta que Zoe deu, grande demais para ser lembrança.
            for (const y of [1, 19]) por(cil(6, 6, 1.6, 18), '#d6a95a', -38, y, 24);
            por(cone(5, 9, 16), '#ffe0a0', -38, 6, 24, { e: 0.35 });
            por(cone(5, 9, 16), '#cfe6ff', -38, 14, 24, { r: [PI, 0, 0], e: 0.25 });
            por(cil(1.6, 2.4, 20, 7), '#5f4630', -42, 10, -30);
            for (let i = 0; i < 7; i++) por(ico(7 + rnd() * 4), i % 2 ? '#6f8f4a' : '#88a857', -42 + (rnd() - 0.5) * 16, 24 + rnd() * 9, -30 + (rnd() - 0.5) * 16, { flat: 1 });
        }
        {
            const l = Object.values(MOR),
                I = new T.InstancedMesh(new T.SphereGeometry(1, 40, 26), vidro('vec3(1)', '.95', '2.4'), l.length),
                o = new T.Object3D();
            l.forEach((m, i) => {
                o.position.set(m.x, MY, m.z);
                o.scale.setScalar(m.r);
                o.updateMatrix();
                I.setMatrixAt(i, o.matrix);
                I.setColorAt(i, new T.Color(m.c).convertLinearToSRGB());
            });
            I.renderOrder = 4;
            I.frustumCulled = false;
            cena.add(I);
        }
        brilho(MOR.solaris.x, MY + 48, MOR.solaris.z, 120, '#ffdc80', 0.9);
        brilho(MOR.serenity.x, MY + 30, MOR.serenity.z, 70, '#fff2c8', 0.6);
        brilho(MOR.orm.x, MY, MOR.orm.z + 4, 120, '#ff8a3a', 0.8);
        brilho(MOR.bessemer.x, MY - 10, MOR.bessemer.z - 18, 80, '#ff7a1e', 0.8);
        brilho(MOR.lecas.x, MY + 46, MOR.lecas.z - 18, 60, '#ffffff', 0.5);
        // feérico e sombras
        lugar(0, 0, 0);
        for (let i = 0; i < 150; i++) {
            const a = (-154 + rnd() * 128) * G,
                r = 240 + (rnd() - 0.5) * 36,
                x = cos(a) * r,
                z = sin(a) * r,
                h = 9 + rnd() * 15;
            arvore(x, z, h, ['#2fd07a', '#8df07a', '#ff9ade', '#4fe0c0', '#c8f060'][i % 5], '#3a5a3c', FE + 4 + altF(a, r) * 0.7);
        }
        {
            const a = -90 * G,
                x = 0,
                z = -240;
            por(cil(2, 5, 46, 8), '#d8f8e0', x, FE + 30, z, { e: 0.3 });
            for (const s of [-1, 1]) por(cil(1.2, 3, 30, 7), '#d8f8e0', x + s * 8, FE + 22, z, { e: 0.3 });
            for (const [s, h] of [
                [0, 58],
                [-8, 42],
                [8, 42]
            ])
                por(cone(s ? 3 : 4.4, 14, 8), '#ff9ade', x + s, FE + h, z, { e: 0.5 });
        }
        for (let i = 0; i < 130; i++) {
            const a = (26 + rnd() * 128) * G,
                r = 240 + (rnd() - 0.5) * 34;
            if (abs(a - PI / 2) < 0.09) continue;
            const h = 6 + rnd() * 17;
            por(box(5 + rnd() * 4, h, 5 + rnd() * 4), rnd() < 0.5 ? '#2a2440' : '#3a3254', cos(a) * r, SO + 6 + h / 2, sin(a) * r, { r: [0, -a, 0] });
        }
        {
            const a = 52 * G,
                x = cos(a) * 240,
                z = sin(a) * 240;
            por(cil(4, 5, 46, 8), '#3f365c', x, SO + 28, z);
            por(cone(6, 12, 8), '#2a2440', x, SO + 57, z);
            por(box(3, 4, 10.4), '#ffd070', x, SO + 42, z, { e: 2 });
            brilho(x, SO + 42, z, 34, '#ffcf70', 0.9);
        }
        // Caronte: fogueira, parede lisa, altar e celas
        const CA = [D.caronte[0] - 800, 16, D.caronte[1] - 900];
        lugar(...CA);
        por(ico(36, 3), '#6d6470', 0, -14, 0, { s: [1.1, 0.55, 0.9], am: 12, p: 10, lado: 1 });
        por(box(34, 20, 3), '#a39aa6', 2, 10, -8);
        por(box(9, 5, 6), '#c9bfca', 2, 3, -18);
        for (let i = 0; i < 5; i++) por(box(1, 13, 1), '#2c2730', -10 + i * 3, 7, -22);
        roda(5, a => por(cil(0.7, 0.7, 7, 5), '#5a3820', -16 + cos(a) * 2, 5, 10 + sin(a) * 2, { r: [sin(a) * 0.6, 0, -cos(a) * 0.6] }));
        por(cone(2.6, 7, 7), '#ffb040', -16, 8, 10, { e: 2 });
        for (const s of [-1, 1]) por(cone(6, 8, 4), '#7d5a3c', -16 + s * 14, 7, 14 - s * 3);
        brilho(CA[0] - 16, CA[1] + 8, CA[2] + 10, 60, '#ffa040', 0.9);

        assentar(true);

        // ---- os nove infernos
        const OZ = MOR.orm.z,
            Y0 = -250,
            PASSO = 114,
            INF = D.infernos.map(([n, , , r], i) => ({ n, r, y: Y0 - i * PASSO }));
        {
            const g = new T.CylinderGeometry(1, 0.93, 1, 72, 1),
                I = new T.InstancedMesh(
                    g,
                    new T.ShaderMaterial({
                        uniforms: { t: U.t, ruido: U.ruido, sol: { value: SOL } },
                        vertexShader: `attribute float k;varying vec3 vP,vN,vV;varying float vK,vQ;void main(){vec4 w=instanceMatrix*vec4(position,1.);vP=w.xyz;vK=k;vQ=length(position.xz);vN=normal;vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
                        fragmentShader:
                            RUIDO +
                            `varying vec3 vP,vN,vV;varying float vK,vQ;uniform float t;uniform vec3 sol;
void main(){int k=int(vK+.5);vec3 p=vec3(vP.x,vK*40.+vP.y*.4,vP.z-545.);float a=fb(p/42.),f=fb(p/12.),b=fb(p/24.+5.);vec3 c,e=vec3(0),o;
if(k==0){c=r4(f,C(0x2a130c),C(0x5e2d1a),C(0x8a4a2a),C(0xb87a4c))*(1.-cr(b,20.)*.8);c=mix(c,C(0x9a908c)*(.7+f*.6),smoothstep(.035,.012,abs(fb(p/75.+2.3)-.5)));e=C(0xff7a3a)*cr(b,60.)*.6;o=C(0xff8a4a);}
else if(k==1){c=r4(f,C(0x3a0a24),C(0x7a1a4c),C(0xb03a74),C(0xf08ab8));e=C(0xff5aa8)*cr(b,30.)*.4;o=C(0xff6ab0);}
else if(k==2){c=r4(f,C(0x1c1644),C(0x453a94),C(0x7a6ad0),C(0xc8beff));e=C(0xb8aaff)*step(.93,fract(a*9.+t*.03))*.6;o=C(0xa898ff);}
else if(k==3){float v=fb(p/18.+vec3(0,t*.25,0));c=r4(v*1.3-.1,C(0x3d0702),C(0xa82a06),C(0xf57a14),C(0xffd257));e=c*.5;o=C(0xff8a2a);}
else if(k==4){c=r4(f,C(0x24140a),C(0x5a3414),C(0x8c5a22),C(0xc88a3c));e=C(0xffa030)*cr(b,34.)*.9;o=C(0xffa040);}
else if(k==5){c=r4(f,C(0x1a4a6a),C(0x4a94b8),C(0x9ad4ea),vec3(1));e=C(0x8ae0ff)*cr(b,40.)*.4;o=C(0x8ae0ff);}
else if(k==6){vec2 g=abs(fract(p.xz/26.)-.5);c=r4(f,C(0x1c1a1a),C(0x3c3632),C(0x625850),C(0x8f8070));e=C(0xff8a3a)*smoothstep(.035,.0,min(g.x,g.y))*.7;o=C(0xc0a080);}
else if(k==7){float v=fb(p/30.+vec3(t*.03,0,t*.02));c=r4(v,C(0x5c6c78),C(0x8fa2ae),C(0xc4d2d8),C(0xf4f8fa));o=C(0xd8ecf4);}
else{float q=length(p.xz);float g=atan(p.z,p.x)+log(q+4.)*2.6+t*.25;c=C(0x120a1c)*(.6+f);e=C(0x7a3ab8)*pow(.5+.5*sin(g*3.),4.)*.55*smoothstep(0.,40.,q);c*=smoothstep(4.,60.,q);o=C(0x9a5ad8);}
bool l=vN.y<.5;if(l){c*=.32;e*=.35;}gl_FragColor=vec4(c*(.45+.75*max(dot(vN,sol),0.))+e+o*smoothstep(.95,1.,vQ)*(l?.18:.8),1.);}`
                    }),
                    9
                ),
                o = new T.Object3D();
            g.setAttribute(
                'k',
                new T.InstancedBufferAttribute(
                    new Float32Array(9).map((_, i) => i),
                    1
                )
            );
            INF.forEach((q, i) => {
                o.position.set(0, q.y - 9, OZ);
                o.scale.set(q.r, 18, q.r);
                o.updateMatrix();
                I.setMatrixAt(i, o.matrix);
            });
            I.frustumCulled = false;
            cena.add(I);
        }
        const tropa = (x0, z0, ang, cor) => {
            const c = cos(ang),
                s = sin(ang),
                em = (a, b) => [x0 + a * c - b * s, z0 + a * s + b * c];
            for (let i = 0; i < 8; i++)
                for (let j = 0; j < 5; j++) {
                    const [x, z] = em((i - 3.5) * 5.4, (j - 2) * 6);
                    por(cone(1.7, 8, 5), '#2a1410', x, 4, z);
                    por(ico(1.25, 0), '#c98a5c', x, 8.6, z);
                    por(cil(0.22, 0.22, 17, 3), '#140907', x + 1.7, 8.5, z);
                }
            for (const i of [-1, 1]) {
                const [x, z] = em(i * 15, -19);
                por(cil(0.5, 0.6, 32, 5), '#140907', x, 16, z);
                por(box(11, 14, 0.6), cor, x + 5.6 * c, 24, z + 5.6 * s, { r: [0, -ang, 0], e: 0.3 });
            }
        };
        const arco = (x, z, a, h, cor, quebrado) => {
            const c = cos(a),
                s = sin(a);
            for (const k of [-1, 1]) {
                const q = k > 0 && quebrado ? h * 0.55 : h;
                por(cil(3, 3.6, q, 8), cor, x + c * k * 10, q / 2, z + s * k * 10);
                por(box(8.6, 2.4, 8.6), cor, x + c * k * 10, 1, z + s * k * 10, { r: [0, -a, 0] });
            }
            por(box(quebrado ? 15 : 28, 4.6, 6.6), cor, x - (quebrado ? c * 6 : 0), h + (quebrado ? 1 : 2.2), z - (quebrado ? s * 6 : 0), { r: [0, -a, quebrado ? 0.12 : 0] });
        };
        const NOINF = [
            // Pyrrhos: ruínas, rios de cinza e os exércitos em forma
            r => {
                for (let i = 0; i < 11; i++) {
                    const a = (i / 11) * 2 * PI + 0.2;
                    arco(cos(a) * r * (0.72 + 0.14 * (i % 2)), sin(a) * r * (0.72 + 0.14 * (i % 2)), a + PI / 2 + (rnd() - 0.5) * 0.5, 24 + rnd() * 14, i % 2 ? '#8a5a40' : '#6e4432', i % 3 !== 0);
                }
                for (let i = 0; i < 46; i++) {
                    const [x, z] = disco(62, r * 0.93),
                        h = 3 + rnd() * 13;
                    por(box(4 + rnd() * 8, h, 3 + rnd() * 4), rnd() < 0.5 ? '#7a4a34' : '#5c3626', x, h / 2 - 1, z, { r: [(rnd() - 0.5) * 0.3, rnd() * 6, (rnd() - 0.5) * 0.3] });
                }
                tropa(-72, 48, 0.25, '#c8301c');
                tropa(62, 64, -0.35, '#d86a1c');
                tropa(-6, 112, 0, '#c8301c');
                tropa(70, -52, 2.6, '#8c1f2a');
                tropa(-66, -60, -2.5, '#d86a1c');
            },
            // Venatus: arcos de sebe sem fim nem saída, e a caça no meio
            r => {
                [0.34, 0.55, 0.75, 0.92].forEach((q, k) => {
                    const n = 16 + k * 9;
                    for (let i = 0; i < n; i++) {
                        if ((i * 7 + k * 3) % 11 < 3) continue;
                        const a = (i / n) * 2 * PI + k,
                            x = cos(a) * r * q,
                            z = sin(a) * r * q,
                            l = (2 * PI * r * q) / n + 1,
                            h = 11 + rnd() * 5;
                        por(box(l, h, 6), i % 2 ? '#7c1f52' : '#93285f', x, h / 2, z, { r: [0, -a + PI / 2, 0] });
                        if (rnd() < 0.6) por(ico(2.6 + rnd() * 1.6, 0), '#ff9ccb', x + (rnd() - 0.5) * 8, h + 1, z + (rnd() - 0.5) * 8, { flat: 1, e: 0.35 });
                        if (rnd() < 0.35) por(cone(1.7, 12, 5), '#3a0e28', x, h + 5, z, { r: [(rnd() - 0.5) * 0.5, 0, (rnd() - 0.5) * 0.5] });
                    }
                });
                roda(7, a => {
                    const x = cos(a + 0.3) * r * 0.44,
                        z = sin(a + 0.3) * r * 0.44;
                    por(cil(0.7, 0.9, 26, 6), '#3a0e28', x, 13, z);
                    por(ico(3.2), '#ff8ac4', x, 28, z, { e: 1.6 });
                });
                por(cil(20, 23, 4, 24), '#5a1540', 0, 1, 0);
                por(cone(7, 34, 6), '#ffc4de', 0, 19, 0, { e: 0.35 });
            },
            // Mendacium: espelhos, e máscaras que rodam entre eles
            r => {
                for (let i = 0; i < 40; i++) {
                    const [x, z] = disco(20, r * 0.88),
                        h = 16 + rnd() * 22,
                        a = rnd() * 6;
                    por(box(12, h, 0.9), '#d6ceff', x, h / 2, z, { r: [0, a, 0], e: 0.32 });
                    por(box(13.8, h + 2.2, 0.5), '#5a4aa0', x - sin(a) * 0.6, h / 2, z - cos(a) * 0.6, { r: [0, a, 0] });
                    por(cone(3, 6, 4), '#8d7ad8', x, h + 3.4, z, { r: [0, a, 0] });
                }
                viva(
                    () => {
                        por(bola(6, 16), '#f2ecff', 0, 0, 0, { s: [1, 1.35, 0.45], e: 0.3 });
                        for (const k of [-1, 1]) por(box(2.6, 1.1, 1), '#1c1644', k * 2.3, 1.4, 2.4, { r: [0, 0, k * 0.3] });
                        por(box(4.4, 0.9, 1), '#a02c5a', 0, -3.4, 2.3);
                    },
                    Array.from({ length: 11 }, (_, i) => [(0.25 + 0.6 * rnd()) * r, (i / 11) * 2 * PI, 34 + rnd() * 16, rnd() * 6]),
                    (o, [q, a, y, f], t) => {
                        const g = a + t * 0.05;
                        o.position.set(cos(g) * q, y + sin(t * 0.7 + f) * 3, sin(g) * q);
                        o.rotation.set(0, t * 0.5 + f, sin(t * 0.4 + f) * 0.2);
                    }
                );
            },
            // Inferna: o fogo em volta do trono de quem traiu mais
            r => {
                for (let i = 0; i < 80; i++) {
                    const [x, z] = disco(46, r * 0.93),
                        h = 9 + rnd() * 27;
                    por(cone(2.6 + rnd() * 4, h, 6), ['#ff5a14', '#ff8a24', '#ffc24a'][i % 3], x, h / 2 - 1, z, { e: 0.95, r: [(rnd() - 0.5) * 0.16, 0, (rnd() - 0.5) * 0.16] });
                }
                for (let i = 0; i < 4; i++) por(cil(34 - i * 6, 36 - i * 6, 5, 8), '#3a140c', 0, 2 + i * 5, 0);
                por(box(17, 5, 15), '#1e0b08', 0, 24, 0);
                por(box(17, 36, 4), '#1e0b08', 0, 40, -6);
                for (const k of [-1, 1]) {
                    por(box(3, 11, 14), '#1e0b08', k * 8, 29, 0);
                    por(cone(2.8, 17, 5), '#ffb040', k * 7, 65, -6, { e: 0.9 });
                }
                por(cone(3.4, 24, 5), '#ffd070', 0, 69, -6, { e: 0.9 });
            },
            // Fornacium: martelos do tamanho de torres
            r => {
                const M5 = [-94, -47, 0, 47, 94];
                M5.forEach((x, i) => {
                    for (const k of [-1, 1]) por(box(5, 70, 7), '#6a4a30', x + k * 14, 35, -8);
                    por(box(36, 7, 10), '#8a6a48', x, 72, -8);
                    por(box(30, 10, 26), '#4a3a30', x, 4, -8);
                    por(box(15, 2, 13), '#ffb040', x, 10, -8, { e: 1.6 });
                    por(box(12, 24, 12), '#5a3a24', x, 12, -56);
                    por(cil(3, 4.4, 44, 8), '#3b2a20', x, 46, -56);
                    por(box(8, 9, 1), '#ff7a1e', x, 9, -49.6, { e: 1.7 });
                });
                for (let i = 0; i < 36; i++) {
                    const x = -110 + rnd() * 220,
                        z = 28 + rnd() * 78;
                    if (hypot(x, z) > r * 0.9) continue;
                    por(cone(1.8, 8, 5), '#24140a', x, 4, z);
                    por(ico(1.2, 0), '#d9a066', x, 8.6, z);
                }
                viva(
                    () => {
                        por(cil(2, 2, 40, 8), '#9a7850', 0, 28, 0);
                        por(box(22, 17, 17), '#a39890', 0, 8.5, 0);
                        por(box(23, 3, 18), '#5e544e', 0, 14, 0);
                    },
                    M5,
                    (o, x, t, i) => {
                        const k = (t * 0.42 + i * 0.21) % 1,
                            q = k < 0.72 ? liso(0, 0.72, k) : 1 - Math.pow((k - 0.72) / 0.28, 2);
                        o.position.set(x, 11.4 + q * 32, -8);
                    }
                );
            },
            // Glaciara: agulhas de gelo e vultos presos nele
            r => {
                for (let i = 0; i < 76; i++) {
                    const [x, z] = disco(14, r * 0.93),
                        h = 8 + rnd() * 38;
                    por(cone(2.5 + rnd() * 4, h, 5), i % 2 ? '#d2f3ff' : '#8fd0ea', x, h / 2 - 1, z, { r: [(rnd() - 0.5) * 0.4, 0, (rnd() - 0.5) * 0.4], flat: 1, e: 0.12 });
                }
                for (let i = 0; i < 13; i++) {
                    const [x, z] = disco(24, r * 0.8);
                    por(cone(2.2, 10, 6), '#12283a', x, 5, z + 4);
                    por(ico(1.6), '#12283a', x, 11, z + 4);
                    por(box(8, 16, 2), '#b8ecff', x, 8, z, { r: [0, rnd() * 0.4 - 0.2, 0], e: 0.25 });
                }
            },
            // Ferrovia: engrenagens, chaminés e o trem que não chega
            r => {
                const rodas = [];
                for (let i = 0; i < 10; i++) {
                    const a = (i / 10) * 2 * PI,
                        q = r * (0.28 + 0.26 * (i % 2));
                    rodas.push([cos(a) * q, sin(a) * q, (9 + rnd() * 8) / 12, (i % 2 ? 1 : -1) * (0.3 + rnd() * 0.3), rnd() * 6]);
                }
                viva(
                    () => {
                        por(cil(12, 12, 4, 24), '#9a866e', 0, 0, 0, { r: [PI / 2, 0, 0] });
                        roda(12, a => por(box(4, 4.4, 4), '#8d7a64', cos(a) * 13, sin(a) * 13, 0, { r: [0, 0, a] }));
                        por(cil(3.6, 3.6, 4.8, 12), '#ff9a4a', 0, 0, 0, { r: [PI / 2, 0, 0], e: 1 });
                        roda(4, a => por(box(3, 7, 4.4), '#3c3632', cos(a) * 7.4, sin(a) * 7.4, 0, { r: [0, 0, a - PI / 2] }));
                    },
                    rodas,
                    (o, [x, z, e, v, f], t) => {
                        o.position.set(x, 13 * e + 1, z);
                        o.rotation.set(0, f, t * v);
                        o.scale.setScalar(e);
                    }
                );
                for (let i = 0; i < 5; i++) {
                    const a = i * 1.257 + 0.6,
                        x = cos(a) * r * 0.62,
                        z = sin(a) * r * 0.62;
                    por(box(24, 16, 16), '#4a3f38', x, 8, z, { r: [0, -a, 0] });
                    por(cil(3.6, 5.4, 50, 10), '#5a4c42', x, 25, z);
                    por(cil(4, 4, 2, 10), '#ff7a2a', x, 50, z, { e: 1.4 });
                }
                const q = r * 0.86;
                for (const k of [-2.6, 2.6]) por(new T.TorusGeometry(q + k, 0.6, 4, 90).rotateX(PI / 2), '#c0b09a', 0, 1.6, 0);
                for (let i = 0; i < 96; i++) {
                    const a = (i / 96) * 2 * PI;
                    por(box(9, 0.8, 2), '#2a1c14', cos(a) * q, 0.8, sin(a) * q, { r: [0, -a, 0] });
                }
                const vagao = (o, i, t) => {
                    const a = -t * 0.13 - i * 0.135;
                    o.position.set(cos(a) * q, 2, sin(a) * q);
                    o.rotation.set(0, -a, 0);
                };
                viva(
                    () => {
                        por(cil(3.4, 3.4, 12, 12), '#2f2a28', 0, 6, -1.5, { r: [PI / 2, 0, 0] });
                        por(box(7.4, 9, 5), '#5a2c1c', 0, 6.4, 5.6);
                        por(cil(1.1, 1.7, 6, 8), '#1c1817', 0, 11.4, -5);
                        por(ico(1.5), '#ffd070', 0, 6.2, -8.4, { e: 2 });
                    },
                    [0],
                    (o, i, t) => vagao(o, 0, t)
                );
                viva(
                    () => {
                        por(box(6.6, 5.4, 12), '#6b5a48', 0, 4.4, 0);
                        por(box(7.2, 1, 12.6), '#2f2a28', 0, 7.4, 0);
                        for (const z of [-3.4, 0, 3.4]) {
                            por(cone(1.2, 5, 5), '#1c1412', 0, 9.4, z);
                            por(ico(0.9, 0), '#d8b08c', 0, 12.2, z);
                        }
                    },
                    [1, 2, 3, 4, 5, 6],
                    (o, i, t) => vagao(o, i, t)
                );
            },
            // Frigus: relógios parados na neblina
            r => {
                for (let i = 0; i < 20; i++) {
                    const [x, z] = disco(10, r * 0.88),
                        h = 16 + rnd() * 20;
                    por(box(4, h, 4), '#b8c8d0', x, h / 2, z, { r: [0, rnd() * 6, (rnd() - 0.5) * 0.3] });
                }
                viva(
                    () => {
                        por(cil(9, 9, 1.4, 28), '#eaf4f8', 0, 0, 0, { r: [PI / 2, 0, 0], e: 0.32 });
                        por(new T.TorusGeometry(9, 0.9, 6, 28), '#6f8592', 0, 0, 0.4);
                        roda(12, a => por(box(0.6, 1.6, 0.5), '#33454f', cos(a) * 7.4, sin(a) * 7.4, 0.9, { r: [0, 0, a - PI / 2] }));
                        por(box(0.8, 6.4, 0.5), '#22323c', 0, 2.8, 1);
                        por(box(0.8, 4.4, 0.5), '#22323c', 1.7, 1, 1, { r: [0, 0, -1] });
                        por(cil(1.1, 1.5, 15, 7), '#9fb4bf', 0, -16, 0);
                    },
                    Array.from({ length: 13 }, () => {
                        const [x, z] = disco(16, r * 0.82);
                        return [x, z, rnd() * 1.6 - 0.8, 0.75 + rnd() * 0.7];
                    }),
                    (o, [x, z, a, e]) => {
                        o.position.set(x, 23 * e, z);
                        o.rotation.set(0, a, 0);
                        o.scale.setScalar(e);
                    }
                );
            },
            // Finis: o que sobrou, sendo puxado
            r => {
                viva(
                    () => por(ico(3.2, 0), '#4a3a66', 0, 0, 0, { flat: 1, e: 0.25 }),
                    Array.from({ length: 52 }, () => [rnd(), rnd() * 7, 0.4 + rnd() * 0.9]),
                    (o, [f, a, e], t) => {
                        const k = (f + t * 0.03) % 1,
                            q = r * (1 - k) * 0.94,
                            g = a + k * k * 9;
                        o.position.set(cos(g) * q, 9 + sin(a * 3) * 4 - k * k * 14, sin(g) * q);
                        o.rotation.set(t * 0.4 + a, a, t * 0.3);
                        o.scale.setScalar(e * (1 - k * 0.8));
                    }
                );
            }
        ];
        INF.forEach((q, i) => {
            lugar(0, q.y, OZ);
            NOINF[i](q.r);
        });
        const COR = ['#ff8a4a', '#ff6ab0', '#a898ff', '#ff8a2a', '#ffa040', '#8ae0ff', '#c0a080', '#d8ecf4', '#9a5ad8'];
        INF.forEach((q, i) => brilho(0, q.y + 8, OZ, q.r * 3.2, COR[i], 0.17));

        assentar(false);
        if (ARVORES.length) {
            const folha = new T.MeshLambertMaterial({ vertexColors: true, map: A.FOTOS_DO_MAPA.folhas, alphaTest: 0.35, side: T.DoubleSide });
            folha.onBeforeCompile = s => {
                s.fragmentShader = s.fragmentShader
                    .replace('#include <color_fragment>', 'if(vMapUv.x<.5)diffuseColor.rgb=vColor.rgb*(.35+3.2*dot(diffuseColor.rgb,vec3(.3,.55,.15)));else diffuseColor.rgb=vec3(.12,.07,.04)+vColor.rgb*.12;')
                    .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
                    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*.12;');
            };
            folha.customProgramCacheKey = () => 'folha-dos-planos';
            for (const grande of [true, false]) {
                const l = ARVORES.filter(q => q.grande === grande);
                if (!l.length) continue;
                const I = new T.InstancedMesh(A.arvoreDoMapa(grande ? 'arvore-perto' : 'arvore'), folha, l.length);
                l.forEach((q, i) => {
                    I.setMatrixAt(i, q.m);
                    I.setColorAt(i, q.c);
                });
                I.frustumCulled = false;
                cena.add(I);
            }
        }

        const pose = new T.Object3D();
        const mexer = t => {
            for (const v of VIVAS) {
                v.lista.forEach((q, i) => {
                    pose.position.set(0, 0, 0);
                    pose.rotation.set(0, 0, 0);
                    pose.scale.setScalar(1);
                    v.mexer(pose, q, t, i);
                    pose.position.add(v.base);
                    pose.updateMatrix();
                    v.I.setMatrixAt(i, pose.matrix);
                });
                v.I.instanceMatrix.needsUpdate = true;
            }
        };
        return { MOR, MY, RAIOS, CA, INF, OZ, COR, mexer, cone, cil, bola, ico };
    };
})();
