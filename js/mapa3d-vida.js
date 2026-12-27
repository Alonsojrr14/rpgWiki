// A vida das localidades no mapa em 3D: gente nas ruas, carroças, barcos, rebanhos, fumaça, fonte e pássaros. Nada aqui é cânone: ninguém tem nome.
// A primeira parte roda na oficina e escolhe por onde se anda. A segunda roda na página e desenha.
(function () {
    const A = self.Aedros, G = A.geometria;
    const { PI, sin, cos, min, max, hypot, atan2, floor, abs } = Math;

    // Onde ninguém mora: o texto diz que caiu, e o mapa não põe gente, bicho nem fogo aceso.
    A.semNinguem = tipo => /^(Ruína|Cidade perdida)$/.test(tipo || '');

    // ---------- na oficina: caminhos livres para andar, em metros da planta
    // feito: o que js/mapa3d-obras.js anotou enquanto erguia (gente parada, fumaça, fontes e o que tapa a passagem).
    A.caminhosDaCidade = (planta, feito, tipo) => {
        if (A.semNinguem(tipo)) return { rotas: [], parados: [], fumos: [], fontes: [], bichos: [], barcos: [] };
        let semente = 7;
        const acaso = () => { const x = sin(++semente * 127.1) * 43758.5453; return x - floor(x); };
        const PASSO = 4, LIMITE = planta.R * 1.3;
        const quadro = new Map(), canto = (x, y) => `${floor(x / 20)},${floor(y / 20)}`;
        for (const c of planta.casas) { const k = canto(...c.c); if (!quadro.has(k)) quadro.set(k, []); quadro.get(k).push(c); }
        const emCasa = (p, folga = 0) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const c of quadro.get(canto(p[0] + i * 20, p[1] + j * 20)) || []) if (G.dentro(c.p, p) || folga && G.dist(c.c, p) < folga) return true; return false; };
        const naPonte = p => planta.pontes.some(o => { const x = p[0] - o.p[0], y = p[1] - o.p[1]; return abs(x * cos(o.a) + y * sin(o.a)) < o.c / 2 + 3 && abs(-x * sin(o.a) + y * cos(o.a)) < o.larg / 2 + 1; });
        const noRio = p => Boolean(planta.rio) && G.naLinha(p, planta.rio.linha).d < planta.rio.larg / 2 + .6;
        const noMar = p => planta.aguas.some(a => G.dentro(a, p)), tapado = p => feito.tapumes.some(t => hypot(t[0] - p[0], t[1] - p[1]) < t[2]);
        const livre = p => hypot(p[0], p[1]) < LIMITE && (!planta.noTabuleiro || planta.noTabuleiro(p)) && !tapado(p) && !noMar(p) && !emCasa(p) && (!noRio(p) || naPonte(p));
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
            rotas.push({ linha, fim: t, larg, classe, peso: t * centro * ({ praca: 3, via: 2.8, estrada: 1.3, pier: 4 }[classe] || 1) });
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
        const parados = [...feito.gente], perto = (q, l, d) => l.some(o => G.dist(o, q) < d);

        // ---------- porto: quem anda no cais, quem pesca na ponta e quem navega na enseada ou no rio
        for (const c of planta.piers) {
            const q = d => [c.p[0] + cos(c.a) * d, c.p[1] + sin(c.a) * d], n = max(2, floor((c.c - 3) / 3));
            guardar(Array.from({ length: n + 1 }, (_, i) => q((c.c - 3) * i / n)), 2.2, 'pier');
            const f = q(c.c - 2.4), u = acaso() * 2 - 1;
            parados.push([f[0] - sin(c.a) * u, f[1] + cos(c.a) * u, c.a, 2, acaso(), .6]);
        }
        const barcos = [], navegar = (pontos, porte) => {
            let p = pontos;
            for (let v = 0; v < 2; v++) p = p.flatMap((q, i) => i && i < p.length - 1 ? [G.entre(p[i - 1], q, .75), G.entre(q, p[i + 1], .25)] : [q]);
            const linha = new Float32Array(p.length * 3);
            let t = 0;
            p.forEach((q, i) => { if (i) t += G.dist(p[i - 1], q); linha.set([q[0], q[1], t], i * 3); });
            if (t > 30) barcos.push({ linha, fim: t, larg: 6, classe: 'agua', porte });
        };
        if (planta.aguas.length && planta.piers.length) {
            const pontas = planta.piers.map(c => [c.p[0] + cos(c.a) * c.c / 2, c.p[1] + sin(c.a) * c.c / 2]), fora = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [cos(i * PI / 4) * 11, sin(i * PI / 4) * 11]);
            const fundo = q => hypot(q[0], q[1]) < planta.R * 1.16 && fora.every(d => noMar([q[0] + d[0], q[1] + d[1]])) && !perto(q, pontas, 25);
            const mar = [];
            for (let i = 0; i < 900 && mar.length < 60; i++) { const a = acaso() * 2 * PI, r = Math.sqrt(acaso()) * planta.R * 1.16, q = [cos(a) * r, sin(a) * r]; if (fundo(q)) mar.push(q); }
            const reta = (a, b) => { const n = Math.ceil(G.dist(a, b) / 8); for (let i = 1; i < n; i++) if (!fundo(G.entre(a, b, i / n))) return false; return n > 2; };
            for (let i = 0, n = min(9, 2 + floor(mar.length / 9)); mar.length > 3 && i < n; i++) {
                const p = [mar[floor(acaso() * mar.length)]];
                for (let k = 0; k < 30 && p.length < 6; k++) { const q = mar[floor(acaso() * mar.length)]; if (reta(p[p.length - 1], q)) p.push(q); }
                if (p.length > 1) navegar(p, 6 + acaso() * 2.5);
            }
        }
        if (planta.rio && planta.rio.larg >= 9) {
            let t = [];
            const l = planta.rio.linha, fechar = () => { if (t.length > 14) navegar(t.filter((_, i) => i % 3 === 0 || i === t.length - 1), 3.6); t = []; };
            l.forEach((b, i) => { if (!i) return; const a = l[i - 1], n = max(1, Math.ceil(G.dist(a, b) / 6)); for (let k = 1; k <= n; k++) { const q = G.entre(a, b, k / n); if (hypot(q[0], q[1]) < planta.R * 1.1 && !noMar(q) && !planta.pontes.some(o => G.dist(o.p, q) < 13)) t.push(q); else fechar(); } });
            fechar();
        }

        // ---------- roça: rebanho num campo, gente lidando no outro, galinha perto das casas. Debaixo da terra só há quem cultive.
        const bichos = [], TETO = 190, campos = planta.campos.filter(c => { const m = G.centro ? G.centro(c.p) : c.p[0]; return hypot(m[0], m[1]) < planta.R * 1.25; });
        campos.forEach((c, i) => {
            const xs = c.p.map(q => q[0]), ys = c.p.map(q => q[1]), sorteio = f => { for (let k = 0; k < 24; k++) { const q = [min(...xs) + acaso() * (max(...xs) - min(...xs)), min(...ys) + acaso() * (max(...ys) - min(...ys))]; if (G.dentro(c.p, q) && livre(q) && !emCasa(q, 9) && f(q)) return q; } return null; };
            if (i % 3 === 1 || planta.baixo) { for (let k = 0; k < 3; k++) { const q = sorteio(() => true); if (q && parados.length < 400) parados.push([q[0], q[1], acaso() * 6, 2, .35 + acaso() * .65]); } return; }
            if (i % 3 || bichos.length > TETO) return;
            const meio = sorteio(() => true), especie = planta.solo === 'neve' || acaso() < .6 ? 0 : 1;
            for (let k = 0, n = 4 + floor(acaso() * 6); meio && k < n; k++) { const q = sorteio(q => G.dist(q, meio) < 26 && !perto(q, bichos.slice(-k || bichos.length), especie ? 4 : 2.2)); if (q) bichos.push([q[0], q[1], especie, acaso()]); }
        });
        if (!planta.baixo && planta.casas.length < 420) for (let i = 0, n = min(46, 3 + floor(planta.casas.length * .45)); i < n; i++) {
            const c = planta.casas[floor(acaso() * planta.casas.length)], a = acaso() * 2 * PI, r = 7 + acaso() * 5, q = [c.c[0] + cos(a) * r, c.c[1] + sin(a) * r];
            if (livre(q)) for (let k = 0; k < 3; k++) { const g = [q[0] + acaso() * 3 - 1.5, q[1] + acaso() * 3 - 1.5]; if (livre(g)) bichos.push([g[0], g[1], 2, acaso()]); }
        }
        return { rotas, parados, fumos: feito.fumo, fontes: feito.fontes, bichos, barcos };
    };
    const round4 = d => Math.round(d / 4);

    // ---------- na página
    A.vida3D = (C, { leve }) => {
        const T = self.TRES, P = A.PECAS_3D, { MX, MZ, U } = C;
        const POVO = leve ? 1300 : 2600, CABEM = leve ? 340 : 760, CARROCAS = leve ? 26 : 44, CHAMINES = leve ? 170 : 340, BAFOS = 6;
        let ligada = true;

        // Uma pessoa olha para +x e mede 1,75. As pernas ficam de cada lado do z.
        const PELES = ['#c98f68', '#8a5a3c', '#e0b08a', '#6b432c', '#b77b55'];
        let clima = 'cima';
        const gente = (faz, saia) => {
            const o = P.obra();
            // Na neve, gola de pele e capuz. No deserto, pano claro na cabeça e nos ombros.
            if (clima === 'neve') o.cil('#e9e2d4', 0, 1.3, 0, .27, .2, .17, 7).cone('#6b5a4c', -.05, 1.5, 0, .21, .3, 6);
            if (clima === 'areia') o.cil('#efe3c6', -.02, 1.24, 0, .29, .2, .2, 7).cil('#f3ead2', -.03, 1.6, 0, .19, .13, .15, 6);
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

        // Bichos: ovelha, vaca e galinha, em metros, olhando para +x.
        const pernas = (o, c, x, z, h, l) => { for (const i of [-1, 1]) for (const j of [-1, 1]) o.caixa(c, i * x, 0, j * z, l, h, l); return o; };
        const BICHOS = [
            () => pernas(P.obra(), '#3c332c', .26, .15, .4, .08).por(new T.IcosahedronGeometry(.42, 0).scale(1.25, .85, .8), '#efe9da', 0, .66, 0).caixa('#3c332c', .62, .62, 0, .28, .24, .18),
            () => pernas(P.obra(), '#4a3020', .55, .24, .72, .14).caixa('#8a5534', 0, .68, 0, 1.6, .72, .62).caixa('#f0e6d2', -.2, .7, 0, .5, .715, .635).caixa('#7a4a2c', 1, 1.02, 0, .5, .36, .32).caixa('#e8dcc0', 1, 1.36, 0, .08, .1, .62),
            () => P.obra().por(new T.IcosahedronGeometry(.17, 0).scale(1.25, .9, .8), '#e8d9bd', 0, .24, 0).caixa('#c9652e', -.2, .26, 0, .12, .2, .05).caixa('#e8d9bd', .17, .32, 0, .1, .17, .09).caixa('#c23a26', .17, .48, 0, .08, .06, .03).caixa('#d99a35', 0, 0, 0, .05, .14, .13)
        ];
        const guardaRoupa = {};
        let modelos = null, rebanho, materialDaGente, materialDaFumaca, passaros, materialDaSombra;
        function preparar(solo) {
            clima = solo === 'neve' || solo === 'areia' ? solo : 'cima';
            modelos = guardaRoupa[clima] ||= TIPOS.map(f => f());
            if (rebanho) return;
            rebanho = BICHOS.map(f => f().pronta());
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
            // Pombo cinza em terra, gaivota branca no porto.
            passaros = ['.62,.64,.68', '.95,.96,.97'].map(cor => new T.ShaderMaterial({
                side: T.DoubleSide, uniforms: { ...U },
                vertexShader: `attribute vec3 onde;attribute vec4 jeito;uniform float tempo;varying float vL;
                    void main(){float s=jeito.w,r=jeito.y,w=tempo*(.32+.1*fract(jeito.x*7.))+jeito.z+jeito.x*.55,plana=smoothstep(-.2,.5,sin(tempo*.7+jeito.x*20.));
                    vec3 q=position;q.y+=abs(q.z)*sin(tempo*13.+jeito.x*30.)*.75*plana;vL=.75+.25*sign(q.y);
                    float x=cos(w),z=sin(w);vec3 p=vec3(-q.x*z-q.z*x,q.y,q.x*x-q.z*z)*1.5;p+=vec3(x*r,sin(w*2.+jeito.x*9.)*5.,z*r*.8);
                    gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(onde+p*s,1.);}`,
                fragmentShader: `varying float vL;uniform vec3 sol,ceu;void main(){gl_FragColor=vec4(vec3(${cor})*vL*(ceu*.5+sol*.22),1.);${FIM}}`
            }));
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
            preparar(d.solo);
            const { rotas, parados, fumos, fontes, bichos, barcos } = d.vida, s = d.s, deserta = !rotas.length, porto = barcos.some(b => b.porte > 5), grupo = new T.Group(), perto = new T.Group(), alto = new T.Group();
            grupo.add(perto, alto);
            pai.add(grupo);
            let semente = 3;
            const acaso = () => { const x = sin(++semente * 78.233) * 43758.5453; return x - floor(x); };

            // ---------- gente e carroças: cada uma vai até o fim do caminho e volta pelo outro lado da rua
            // Há tanta gente na rua quanto o lugar comporta: aldeia tem algumas dezenas, capital chega ao teto.
            const soma = rotas.reduce((n, r) => n + r.peso, 0), povo = [], metros = rotas.reduce((n, r) => n + r.fim, 0);
            const quantos = min(POVO, (8 + d.quantas * 1.2) * (leve ? .7 : 1), 15 + metros * (leve ? .035 : .055));
            for (const r of rotas) for (let i = 0, n = min(r.peso / soma * quantos, r.classe === 'praca' ? 14 : 1e4), q = floor(n + acaso()); i < q; i++) {
                const beira = r.larg / 2, dentro = r.larg >= 7 ? beira * .62 : .3;
                povo.push({ r, t: acaso() * r.fim * 2, v: 1.3 + acaso() * .9, lado: dentro + acaso() * max(.2, beira - .5 - dentro), tipo: floor(acaso() * GUARDA), k: 1, sorte: acaso(), giro: null, x: 0, y: 0 });
            }
            povo.sort((a, b) => a.sorte - b.sorte);
            const longas = rotas.filter(r => r.classe !== 'praca' && r.classe !== 'pier' && r.fim > 110), avenidas = longas.filter(r => r.larg >= 7 && r.fim > 160), largas = avenidas.length > 2 ? avenidas : longas.sort((a, b) => b.larg - a.larg || b.fim - a.fim).slice(0, 8);
            const frota = min(CARROCAS, Math.ceil(largas.reduce((n, r) => n + r.fim, 0) / 190));
            const carros = largas.length ? Array.from({ length: frota }, (_, i) => { const r = largas[i % largas.length]; return { r, t: acaso() * r.fim * 2, v: 2.1 + acaso() * .8, lado: min(1.7, r.larg * .24), k: 1, giro: null, x: 0, y: 0 }; }) : [];
            const velas = barcos.map(r => ({ r, t: acaso() * r.fim * 2, v: r.porte > 5 ? 2.6 + acaso() : 1.1, lado: r.porte > 5 ? 4 : 1.6, k: 1, giro: null, x: 0, y: 0, vira: .7 }));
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
            const chapa = new T.CylinderGeometry(.42, .42, .001, 8, 1), sombras = new T.InstancedMesh(chapa, materialDaSombra, CABEM + CARROCAS + bichos.length);
            sombras.instanceMatrix.setUsage(T.DynamicDrawUsage);
            sombras.frustumCulled = false;
            perto.add(carro, sombras);
            const repetida = (g, n, m = C.daPeca) => { const I = new T.InstancedMesh(g, m, n); I.instanceMatrix.setUsage(T.DynamicDrawUsage); I.frustumCulled = false; I.receiveShadow = true; return I; };
            const barco = velas.length ? repetida(P.andante('barco'), velas.length) : null, manadas = rebanho.map((g, i) => bichos.some(b => b[2] === i) ? repetida(g, bichos.filter(b => b[2] === i).length) : null);
            if (barco) alto.add(barco);
            for (const m of manadas) if (m) perto.add(m);

            // Dentro dos muros o chão é liso. Dali para fora ele desce até o do mapa, como em js/mapa3d-cidade.js.
            const chao = (px, py) => {
                const q = hypot(px, py) * s, x = l.x + px * s, y = l.y + py * s;
                if (d.relevo) return l.h + (d.altura(px, py) + .5) * s;
                if (q < l.r * 1.02) return l.h + .03 * s;
                const f = A.encostaDaCidade(d, l, px, py);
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
                q.giro = q.giro === null ? quer : q.giro + atan2(sin(quer - q.giro), cos(quer - q.giro)) * min(1, dt * (q.vira || 5));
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
            // Debaixo da terra não há pássaro. No porto o bando fica sobre a água.
            const bando = [], bandos = d.baixo ? 0 : max(1, min(4, Math.round(d.R / 200))), aves = min(11, 5 + floor(d.R / 60)), roda = min(1, .4 + d.R / 500);
            for (let i = 0; i < bandos; i++) {
                const v = porto && i % 2 === 0 && barcos[floor(acaso() * barcos.length)].linha, c = [v ? v[0] : cos(i * 1.7) * i * d.R * .1, v ? v[1] : sin(i * 1.7) * i * d.R * .1, 34 * roda + i * 7], w = acaso() * 6;
                for (let k = 0; k < aves; k++) bando.push({ mar: Boolean(v), onde: em(c[0] + acaso() * 9, c[1] + acaso() * 9, c[2] + acaso() * 8), jeito: [acaso(), (34 + i * 9 + acaso() * 9) * roda, w, s] });
            }
            const asas = [asa, asa.clone()], revoada = [false, true].map((mar, i) => { const l = bando.filter(b => b.mar === mar); return l.length ? soltos(asas[i], passaros[i], l, alto) : null; }).filter(Boolean);

            let primeira = true;
            function passo(dt) {
                const { x, y, d: longe } = C.olho(), vista = longe / s, noite = U.noite.value;
                grupo.visible = ligada && longe < l.r * 6;
                if (!grupo.visible && !primeira) return;
                for (const b of revoada) b.visible = noite < .6;
                if (barco) {
                    velas.forEach((q, i) => { andar(q, dt); const f = A.encostaDaCidade(d, l, q.x, q.y), h = l.h - (1.6 + .16 * sin(U.tempo.value * 1.1 + i * 2)) * s; C.postar(barco, i, l.x + q.x * s - MX, h * (1 - f) + max(.02, C.alturaEm(l.x + q.x * s, l.y + q.y * s)) * f, l.y + q.y * s - MZ, -q.giro, s * q.r.porte); });
                    barco.instanceMatrix.needsUpdate = true;
                }
                perto.visible = vista < 1500 || primeira;
                if (!perto.visible) return;
                primeira = false;
                // Só entra na conta quem está perto de onde se olha. Na beirada a pessoa encolhe, em vez de sumir de repente.
                const cx = (x - l.x) / s, cy = (y - l.y) / s, raio = min(leve ? 330 : 430, max(110, vista * 1.15)), porte = s * (1.3 + .6 * min(1, vista / 700));
                let sombra = 0;
                for (const t of turmas) t.n = 0;
                const por = (tipo, px, py, giro, fase, sobe = 0) => {
                    const q = hypot(px - cx, py - cy), t = turmas[tipo];
                    if (q > raio || sombra >= CABEM) return;
                    const k = porte * min(1, (raio - q) / (raio * .18)), h = chao(px, py) + sobe * s;
                    C.postar(t.I, t.n, l.x + px * s - MX, h, l.y + py * s - MZ, -giro, k);
                    t.fase.array[t.n++] = fase;
                    C.postar(sombras, sombra++, l.x + px * s - MX, h, l.y + py * s - MZ, 0, k);
                };
                for (const [px, py, giro, tipo, sorte, sobe] of parados) if (tipo === GUARDA || sorte > noite * .75) por(tipo, px, py, giro + sin(U.tempo.value * .5 + sorte * 40) * .35, 0, sobe);
                // De noite a rua esvazia.
                const acordados = floor(povo.length * (1 - .82 * noite));
                for (let i = 0; i < povo.length; i++) { const q = povo[i]; andar(q, dt); if (i < acordados) por(q.tipo, q.x, q.y, q.giro, q.t * 2.6 + .01, q.r.classe === 'pier' ? .6 : 0); }
                for (const t of turmas) { t.I.count = t.n; t.I.visible = t.n > 0; t.I.instanceMatrix.needsUpdate = t.fase.needsUpdate = true; }
                const rodando = Math.ceil(carros.length * (1 - .8 * noite));
                carros.forEach((q, i) => { andar(q, dt); if (i >= rodando) return; const h = chao(q.x, q.y); C.postar(carro, i, l.x + q.x * s - MX, h, l.y + q.y * s - MZ, -q.giro, s * 2.9); C.postar(sombras, sombra++, l.x + q.x * s - MX, h, l.y + q.y * s - MZ, -q.giro, s * 6.4, s * 3); });
                carro.count = rodando;
                carro.instanceMatrix.needsUpdate = sombras.instanceMatrix.needsUpdate = true;
                // O rebanho pasta devagar, sem sair do lugar, e se recolhe de noite.
                const conta = [0, 0, 0], tempo = U.tempo.value;
                if (noite < .75) for (const [px, py, tipo, f] of bichos) {
                    if (hypot(px - cx, py - cy) > raio) continue;
                    const w = tempo * (tipo === 2 ? .5 : .07) + f * 40, r = tipo === 2 ? .7 : 1.4, x = px + sin(w) * r, y = py + cos(w * .8) * r, giro = atan2(-sin(w * .8) * .8, cos(w)), h = chao(x, y), k = s * (tipo === 2 ? 1.9 : 1.6);
                    C.postar(manadas[tipo], conta[tipo]++, l.x + x * s - MX, h, l.y + y * s - MZ, -giro, k);
                    if (sombra < CABEM + CARROCAS + bichos.length) C.postar(sombras, sombra++, l.x + x * s - MX, h, l.y + y * s - MZ, -giro, k * [1.3, 2.4, .5][tipo], k * [.9, 1.2, .4][tipo]);
                }
                manadas.forEach((m, i) => { if (m) { m.count = conta[i]; m.visible = conta[i] > 0; m.instanceMatrix.needsUpdate = true; } });
                sombras.count = sombra;
                materialDaSombra.opacity = .32 * (1 - .6 * noite);
            }
            passo(.01);
            return {
                passo, contar: () => ({ povo: povo.length, carros: carros.length, parados: parados.length, deserta, barcos: velas.length, bichos: bichos.length, passaros: bando.length, chamines: acesas.length, fontes: fontes.length, vistos: turmas.reduce((n, t) => n + t.n, 0) }),
                sair() { for (const t of turmas) t.I.geometry.dispose(); for (const g of [chapa, base, ...asas]) g.dispose(); }
            };
        }
        return { criar, ligar: v => { ligada = v; } };
    };
})();
