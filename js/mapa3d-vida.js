// A vida das cidades no mapa em 3D: gente nas ruas, carroças, fumaça, fonte e pombos. Nada aqui é cânone: ninguém tem nome.
// A primeira parte roda na oficina e escolhe por onde se anda. A segunda roda na página e desenha.
(function () {
    const A = self.Aedros, G = A.geometria;
    const { PI, sin, cos, min, max, hypot, atan2, floor, abs } = Math;

    // As localidades que já têm vida. Para dar vida a outra, basta a chave dela aqui.
    A.CIDADES_VIVAS = ['local/lasthope/lasthope'];

    // ---------- na oficina: caminhos livres para andar, em metros da planta
    // feito: o que js/mapa3d-obras.js anotou enquanto erguia (gente parada, fumaça, fontes e o que tapa a passagem).
    A.caminhosDaCidade = (planta, feito) => {
        let semente = 7;
        const acaso = () => { const x = sin(++semente * 127.1) * 43758.5453; return x - floor(x); };
        const PASSO = 4, LIMITE = planta.R * 1.3;
        const livre = p => hypot(p[0], p[1]) < LIMITE && !feito.tapumes.some(t => hypot(t[0] - p[0], t[1] - p[1]) < t[2]) && !planta.aguas.some(a => G.dentro(a, p));
        const trechos = [];
        for (const v of planta.vias) if (v.classe !== 'praca') {
            let t = [];
            const fechar = () => { if (t.length * PASSO > 24) trechos.push({ p: t, larg: v.larg || 5, classe: v.classe }); t = []; };
            v.linha.forEach((b, i) => {
                const a = v.linha[i - 1] || b, n = max(1, Math.ceil(G.dist(a, b) / PASSO));
                for (let k = i ? 1 : n; k <= n; k++) { const q = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]; if (livre(q)) t.push(q); else fechar(); }
            });
            fechar();
        }
        const casas = new Map(), casa = (x, y) => `${floor(x / 8)},${floor(y / 8)}`;
        trechos.forEach((t, i) => t.p.forEach((q, k) => { const c = casa(...q); if (!casas.has(c)) casas.set(c, []); casas.get(c).push([i, k]); }));
        const vizinhos = q => { const l = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) l.push(...(casas.get(casa(q[0] + i * 8, q[1] + j * 8)) || [])); return l.filter(([i, k]) => G.dist(trechos[i].p[k], q) < 7.5); };

        const rotas = [];
        const guardar = (pontos, larg, classe) => {
            const p = pontos.filter((q, i) => !i || G.dist(pontos[i - 1], q) > .05);
            const linha = new Float32Array(p.length * 3);
            let t = 0;
            p.forEach((q, i) => { if (i) t += G.dist(p[i - 1], q); linha.set([q[0], q[1], t], i * 3); });
            const m = p[p.length >> 1], centro = 1.7 - 1.3 * min(1, hypot(m[0], m[1]) / planta.R);
            rotas.push({ linha, fim: t, larg, classe, peso: t * centro * ({ praca: 3, via: 2.8, estrada: 1.3 }[classe] || 1) });
        };
        // Quem chega ao fim da rua entra na que cruza ali, para a volta não ser curta demais.
        trechos.forEach((t, i) => {
            const p = [...t.p], usados = new Set([i]), estrada = t.larg >= 7;
            let larg = t.larg;
            for (let salto = 0; salto < 4 && p.length * PASSO < 600; salto++) {
                const saidas = vizinhos(p[p.length - 1]).filter(([j]) => !usados.has(j) && (!estrada || trechos[j].larg >= 7));
                if (!saidas.length) break;
                const [j, k] = saidas[floor(acaso() * saidas.length)], q = trechos[j].p;
                usados.add(j);
                larg = min(larg, trechos[j].larg);
                p.push(...(k > q.length / 2 ? q.slice(0, k + 1).reverse() : q.slice(k)));
            }
            guardar(p, larg, t.classe);
        });
        // Na praça anda-se de um canto a outro, desviando da fonte e das barracas.
        for (const v of planta.vias) if (v.classe === 'praca') {
            const l = v.linha, xs = l.map(q => q[0]), ys = l.map(q => q[1]), area = abs(G.area(l));
            const ponto = () => { for (let i = 0; i < 40; i++) { const q = [min(...xs) + acaso() * (max(...xs) - min(...xs)), min(...ys) + acaso() * (max(...ys) - min(...ys))]; if (G.dentro(l, q) && livre(q)) return q; } return null; };
            const reto = (a, b) => { const n = Math.ceil(G.dist(a, b) / 1.5); for (let i = 1; i < n; i++) { const q = G.entre(a, b, i / n); if (!G.dentro(l, q) || !livre(q)) return false; } return n > 4; };
            for (let i = 0, n = min(26, floor(area / 260)); i < n; i++) {
                const p = [ponto()];
                if (!p[0]) continue;
                for (let k = 0; k < 40 && p.length < 7; k++) { const q = ponto(), a = p[p.length - 1]; if (q && reto(a, q)) p.push(q); }
                if (p.length > 2) guardar(p.flatMap((q, k) => k ? Array.from({ length: max(1, round4(G.dist(p[k - 1], q))) }, (_, j, m = max(1, round4(G.dist(p[k - 1], q)))) => G.entre(p[k - 1], q, (j + 1) / m)) : [q]), 2.4, 'praca');
            }
        }
        return { rotas, parados: feito.gente, fumos: feito.fumo, fontes: feito.fontes };
    };
    const round4 = d => Math.round(d / 4);

    // ---------- na página
    A.vida3D = (C, { leve }) => {
        const T = self.TRES, P = A.PECAS_3D, { MX, MZ, U } = C;
        const POVO = leve ? 1300 : 2600, CABEM = leve ? 340 : 760, CARROCAS = leve ? 26 : 44, CHAMINES = leve ? 170 : 340, BAFOS = 6;
        let ligada = true;

        // Uma pessoa olha para +x e mede 1,75. As pernas ficam de cada lado do z.
        const PELES = ['#c98f68', '#8a5a3c', '#e0b08a', '#6b432c', '#b77b55'];
        const gente = (faz, saia) => {
            const o = P.obra();
            if (!saia) for (const z of [-.09, .09]) o.caixa('#4a3828', 0, 0, z, .13, .62, .12);
            faz(o);
            const g = o.pronta(), p = g.attributes.position, perna = new Float32Array(p.count);
            if (!saia) for (let i = 0; i < p.count; i++) if (p.getY(i) < .5 && abs(p.getZ(i)) < .16 && abs(p.getX(i)) < .07) perna[i] = Math.sign(p.getZ(i)) * (.62 - p.getY(i));
            g.setAttribute('perna', new T.BufferAttribute(perna, 1));
            return g;
        };
        const cabeca = (o, i, y = 1.55) => o.por(new T.IcosahedronGeometry(.15, 0), PELES[i], .01, y, 0);
        const bracos = (o, c) => { for (const z of [-.24, .24]) o.caixa(c, .03, .82, z, .11, .52, .1); return o; };
        const lampiao = o => o.caixa('#ffc56a', .2, .8, .27, .13, .19, .13, 0, -1.7);
        const TIPOS = [
            () => gente(o => { cabeca(bracos(o.cil('#a8583c', 0, .52, 0, .24, .17, .9, 6), '#a8583c'), 0).cil('#4f3a26', 0, 1.64, 0, .16, .12, .1, 6); }),
            () => gente(o => { lampiao(cabeca(bracos(o.cil('#4d7280', 0, .02, 0, .32, .15, 1.4, 7), '#5d8492'), 2)).cil('#e6dcc4', -.02, 1.6, 0, .17, .1, .13, 6); }, true),
            () => gente(o => { cabeca(bracos(o.cil('#76834a', 0, .52, 0, .23, .18, .9, 6), '#d8c9a4'), 1).cil('#c9a55a', 0, 1.66, 0, .3, .28, .04, 7).cil('#c9a55a', 0, 1.68, 0, .15, .1, .14, 6); }),
            () => gente(o => { lampiao(cabeca(o.cil('#55405f', 0, .02, 0, .34, .16, 1.42, 7), 3)).cone('#46344f', -.05, 1.42, 0, .21, .4, 6); }, true),
            () => gente(o => { cabeca(bracos(o.cil('#cbb68c', 0, .52, 0, .24, .17, .9, 6), '#cbb68c'), 4).caixa('#8a6238', -.27, .86, 0, .24, .5, .4); }),
            // Guarda: elmo, tabardo e lança.
            () => gente(o => { cabeca(bracos(o.cil('#a3392f', 0, .52, 0, .25, .19, .9, 6), '#8f959c'), 0).cone('#9aa1a8', 0, 1.58, 0, .19, .26, 7).caixa('#6a4a31', .16, 0, .32, .045, 2.3, .045).cone('#c4cad0', .16, 2.3, .32, .07, .26, 4); lampiao(o); })
        ];
        const GUARDA = TIPOS.length - 1;

        let modelos = null, materialDaGente, materialDaFumaca, materialDoPombo, materialDaSombra;
        function preparar() {
            if (modelos) return;
            modelos = TIPOS.map(f => f());
            materialDaGente = C.LUZES(new T.MeshLambertMaterial({ vertexColors: true }));
            const antes = materialDaGente.onBeforeCompile;
            materialDaGente.onBeforeCompile = s => {
                antes(s);
                s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float perna,fase;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x+=perna*sin(fase)*.62;transformed.y+=abs(cos(fase))*.045*step(.001,abs(fase));');
            };
            materialDaGente.customProgramCacheKey = () => 'gente';
            materialDaSombra = new T.MeshBasicMaterial({ color: '#0b0805', transparent: true, opacity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
            const FIM = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
            // Um bafo sobe, engorda e se desfaz com o vento. A gota da fonte faz um arco. Tudo na placa de vídeo, sem conta por quadro.
            materialDaFumaca = new T.ShaderMaterial({
                transparent: true, depthWrite: false, uniforms: { ...U },
                vertexShader: `attribute vec3 onde;attribute vec4 jeito;varying vec2 vQ;varying float vA,vG,vD;uniform float tempo;
                    void main(){vQ=position.xy*2.;vG=jeito.z;float s=jeito.w,v,t;vec3 p=onde;
                    if(vG<.5){v=fract(tempo*.085+jeito.x);float n=jeito.x*40.+onde.x*9.;p.y+=s*(v*13.-v*v*3.);p.xz+=s*(vec2(.8,.35)*v*v*11.+vec2(sin(n+tempo*.5+v*4.),cos(n*1.3+tempo*.4+v*3.))*v*.9);t=s*jeito.y*mix(1.1,6.4,v);vA=smoothstep(0.,.08,v)*pow(1.-v,1.2)*.8;}
                    else{v=fract(tempo*.62+jeito.x);float a=jeito.y;p+=s*vec3(cos(a)*v*2.1,1.3*v-4.6*v*v,sin(a)*v*2.1);t=s*.34;vA=.75*(1.-v*.5);}
                    vec4 m=viewMatrix*modelMatrix*vec4(p,1.);m.xy+=position.xy*t;vD=length(m.xyz);gl_Position=projectionMatrix*m;}`,
                fragmentShader: `varying vec2 vQ;varying float vA,vG,vD;uniform vec3 sol,ceu,nevoa;uniform float pertoNevoa,longeNevoa;
                    void main(){float a=vA*smoothstep(1.,vG<.5?.05:.5,length(vQ));if(a<.01)discard;
                    vec3 cor=(vG<.5?vec3(.74,.72,.7):vec3(.62,.84,.92))*(ceu*.5+sol*.2)*(.92+.16*vQ.y);cor=mix(cor,nevoa,smoothstep(pertoNevoa,longeNevoa,vD));gl_FragColor=vec4(cor,a);${FIM}}`
            });
            materialDoPombo = new T.ShaderMaterial({
                side: T.DoubleSide, uniforms: { ...U },
                vertexShader: `attribute vec3 onde;attribute vec4 jeito;uniform float tempo;varying float vL;
                    void main(){float s=jeito.w,r=jeito.y,w=tempo*(.32+.1*fract(jeito.x*7.))+jeito.z+jeito.x*.55,plana=smoothstep(-.2,.5,sin(tempo*.7+jeito.x*20.));
                    vec3 q=position;q.y+=abs(q.z)*sin(tempo*13.+jeito.x*30.)*.75*plana;vL=.75+.25*sign(q.y);
                    float x=cos(w),z=sin(w);vec3 p=vec3(-q.x*z-q.z*x,q.y,q.x*x-q.z*z)*1.5;p+=vec3(x*r,sin(w*2.+jeito.x*9.)*5.,z*r*.8);
                    gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(onde+p*s,1.);}`,
                fragmentShader: `varying float vL;uniform vec3 sol,ceu;void main(){gl_FragColor=vec4(vec3(.62,.64,.68)*vL*(ceu*.5+sol*.22),1.);${FIM}}`
            });
        }
        // Peças que a placa de vídeo move sozinha: cada uma nasce em onde e se mexe conforme o jeito.
        function soltos(base, material, lista, pai) {
            for (const [n, k] of [['onde', 3], ['jeito', 4]]) base.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(lista.flatMap(q => q[n])), k));
            const m = new T.InstancedMesh(base, material, lista.length);
            m.frustumCulled = false;
            pai.add(m);
            return m;
        }

        function criar(d, l, pai) {
            preparar();
            const { rotas, parados, fumos, fontes } = d.vida, s = d.s, grupo = new T.Group(), perto = new T.Group(), alto = new T.Group();
            grupo.add(perto, alto);
            pai.add(grupo);
            let semente = 3;
            const acaso = () => { const x = sin(++semente * 78.233) * 43758.5453; return x - floor(x); };

            // ---------- gente e carroças: cada uma vai até o fim do caminho e volta pelo outro lado da rua
            const soma = rotas.reduce((n, r) => n + r.peso, 0), povo = [];
            for (const r of rotas) for (let i = 0, n = r.peso / soma * POVO, q = floor(n + acaso()); i < q; i++) {
                const beira = r.larg / 2, dentro = r.larg >= 7 ? beira * .62 : .3;
                povo.push({ r, t: acaso() * r.fim * 2, v: 1.3 + acaso() * .9, lado: dentro + acaso() * max(.2, beira - .5 - dentro), tipo: floor(acaso() * GUARDA), k: 1, sorte: acaso(), giro: null, x: 0, y: 0 });
            }
            povo.sort((a, b) => a.sorte - b.sorte);
            const largas = rotas.filter(r => r.classe !== 'praca' && r.larg >= 7 && r.fim > 160), carros = largas.length ? Array.from({ length: CARROCAS }, (_, i) => ({ r: largas[i % largas.length], t: acaso() * largas[i % largas.length].fim * 2, v: 2.1 + acaso() * .8, lado: 1.7, k: 1, giro: null, x: 0, y: 0 })) : [];
            const turmas = modelos.map(m => {
                const g = m.clone(), I = new T.InstancedMesh(g, materialDaGente, CABEM), fase = new T.InstancedBufferAttribute(new Float32Array(CABEM), 1);
                g.setAttribute('fase', fase);
                for (const a of [I.instanceMatrix, fase]) a.setUsage(T.DynamicDrawUsage);
                I.frustumCulled = false; I.receiveShadow = true;
                perto.add(I);
                return { I, fase, n: 0 };
            });
            const carro = new T.InstancedMesh(P.andante('carroca'), C.daPeca, max(1, carros.length));
            carro.instanceMatrix.setUsage(T.DynamicDrawUsage);
            carro.frustumCulled = false; carro.receiveShadow = true;
            const chapa = new T.CylinderGeometry(.42, .42, .001, 8, 1), sombras = new T.InstancedMesh(chapa, materialDaSombra, CABEM + CARROCAS);
            sombras.instanceMatrix.setUsage(T.DynamicDrawUsage);
            sombras.frustumCulled = false;
            perto.add(carro, sombras);

            // Dentro dos muros o chão é liso. Dali para fora ele desce até o do mapa, como em js/mapa3d-cidade.js.
            const chao = (px, py) => {
                const q = hypot(px, py) * s, x = l.x + px * s, y = l.y + py * s;
                if (q < l.r * 1.02) return l.h + .03 * s;
                const f = A.FORMA_3D.liso(l.r * 1.02, l.r * 1.36, q);
                return l.h * (1 - f) + (C.alturaEm(x, y) + .02) * f + .03 * s;
            };
            const andar = (q, dt) => {
                const { linha, fim } = q.r, n = linha.length / 3;
                q.t = (q.t + q.v * dt) % (fim * 2);
                const volta = q.t > fim, t = volta ? fim * 2 - q.t : q.t;
                while (q.k < n - 1 && linha[q.k * 3 + 2] < t) q.k++;
                while (q.k > 1 && linha[q.k * 3 - 1] > t) q.k--;
                const a = q.k * 3 - 3, b = q.k * 3, f = (t - linha[a + 2]) / (linha[b + 2] - linha[a + 2] || 1), dx = linha[b] - linha[a], dy = linha[b + 1] - linha[a + 1], m = hypot(dx, dy) || 1, ida = volta ? -1 : 1;
                // Perto da ponta fecha para o meio da rua, e sai pelo outro lado.
                const lado = q.lado * min(1, t / 6, (fim - t) / 6) * ida;
                q.x = linha[a] + dx * f - dy / m * lado; q.y = linha[a + 1] + dy * f + dx / m * lado;
                const quer = atan2(dy * ida, dx * ida);
                q.giro = q.giro === null ? quer : q.giro + atan2(sin(quer - q.giro), cos(quer - q.giro)) * min(1, dt * 5);
            };

            // ---------- fumaça, fonte e pombos
            const base = new T.PlaneGeometry(1, 1), em = (x, y, h) => [l.x + x * s - MX, l.h + h * s, l.y + y * s - MZ];
            const acesas = [...fumos].sort((a, b) => b[3] - a[3] || (a[0] * 7.3 + a[1] * 3.1) % 1 - (b[0] * 7.3 + b[1] * 3.1) % 1).slice(0, CHAMINES);
            const bafos = acesas.flatMap(f => { const a = acaso(); return Array.from({ length: BAFOS }, (_, i) => ({ onde: em(f[0], f[1], f[2]), jeito: [a + i / BAFOS, f[3], 0, s] })); });
            for (const f of fontes) for (let i = 0; i < 60; i++) bafos.push({ onde: em(f[0], f[1], f[2]), jeito: [acaso(), acaso() * 2 * PI, 1, s] });
            const fumaca = bafos.length ? soltos(base, materialDaFumaca, bafos, alto) : null;
            if (fumaca) fumaca.renderOrder = 4;
            const asa = new T.BufferGeometry();
            asa.setAttribute('position', new T.BufferAttribute(new Float32Array([.55, 0, 0, -.15, 0, 0, -.1, 0, 1, .55, 0, 0, -.1, 0, -1, -.15, 0, 0, .1, 0, .12, -.75, 0, 0, .1, 0, -.12]), 3));
            const bando = [];
            for (let i = 0; i < 4; i++) { const c = [cos(i * 1.7) * i * 85, sin(i * 1.7) * i * 85, 34 + i * 7], w = acaso() * 6; for (let k = 0; k < 11; k++) bando.push({ onde: em(c[0] + acaso() * 9, c[1] + acaso() * 9, c[2] + acaso() * 8), jeito: [acaso(), 34 + i * 9 + acaso() * 9, w, s] }); }
            const pombos = soltos(asa, materialDoPombo, bando, alto);

            let primeira = true;
            function passo(dt) {
                const { x, y, d: longe } = C.olho(), vista = longe / s, noite = U.noite.value;
                grupo.visible = ligada && longe < l.r * 6;
                if (!grupo.visible && !primeira) return;
                pombos.visible = noite < .6;
                perto.visible = vista < 1500 || primeira;
                if (!perto.visible) return;
                primeira = false;
                // Só entra na conta quem está perto de onde se olha. Na beirada a pessoa encolhe, em vez de sumir de repente.
                const cx = (x - l.x) / s, cy = (y - l.y) / s, raio = min(leve ? 330 : 430, max(110, vista * 1.15)), porte = s * (1.3 + .6 * min(1, vista / 700));
                let sombra = 0;
                for (const t of turmas) t.n = 0;
                const por = (tipo, px, py, giro, fase) => {
                    const q = hypot(px - cx, py - cy), t = turmas[tipo];
                    if (q > raio || sombra >= CABEM) return;
                    const k = porte * min(1, (raio - q) / (raio * .18)), h = chao(px, py);
                    C.postar(t.I, t.n, l.x + px * s - MX, h, l.y + py * s - MZ, -giro, k);
                    t.fase.array[t.n++] = fase;
                    C.postar(sombras, sombra++, l.x + px * s - MX, h, l.y + py * s - MZ, 0, k);
                };
                for (const [px, py, giro, tipo, sorte] of parados) if (tipo === GUARDA || sorte > noite * .75) por(tipo, px, py, giro + sin(U.tempo.value * .5 + sorte * 40) * .35, 0);
                // De noite a rua esvazia.
                const acordados = floor(povo.length * (1 - .82 * noite));
                for (let i = 0; i < povo.length; i++) { const q = povo[i]; andar(q, dt); if (i < acordados) por(q.tipo, q.x, q.y, q.giro, q.t * 2.6 + .01); }
                for (const t of turmas) { t.I.count = t.n; t.I.visible = t.n > 0; t.I.instanceMatrix.needsUpdate = t.fase.needsUpdate = true; }
                const rodando = Math.ceil(carros.length * (1 - .8 * noite));
                carros.forEach((q, i) => { andar(q, dt); if (i >= rodando) return; const h = chao(q.x, q.y); C.postar(carro, i, l.x + q.x * s - MX, h, l.y + q.y * s - MZ, -q.giro, s * 2.9); C.postar(sombras, sombra++, l.x + q.x * s - MX, h, l.y + q.y * s - MZ, -q.giro, s * 6.4, s * 3); });
                carro.count = rodando;
                carro.instanceMatrix.needsUpdate = sombras.instanceMatrix.needsUpdate = true;
                sombras.count = sombra;
                materialDaSombra.opacity = .32 * (1 - .6 * noite);
            }
            passo(.01);
            return {
                passo, contar: () => ({ povo: povo.length, carros: carros.length, parados: parados.length, chamines: acesas.length, fontes: fontes.length, vistos: turmas.reduce((n, t) => n + t.n, 0) }),
                sair() { for (const t of turmas) t.I.geometry.dispose(); for (const g of [chapa, base, asa]) g.dispose(); }
            };
        }
        return { criar, ligar: v => { ligada = v; } };
    };
})();
