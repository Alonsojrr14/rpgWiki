// O que existe no mapa em 3D: terreno, mar, rios, matas, estradas, túneis, lugares e a Ilha da Lua, em cima e embaixo.
// Tudo vem dos mesmos dados do mapa. Aqui só se levanta a cena; quem escolhe, busca e mostra texto é pagina-mapa-3d.js.
(function () {
    const A = window.Aedros, T = window.TRES, F = A.FORMA_3D, P = A.PECAS_3D;
    const { PI, sin, cos, min, max, hypot, floor, exp, atan2 } = Math;
    const { L, C: ALT, W, N, liso } = F;
    const respiro = () => new Promise(f => setTimeout(f));

    A.mundo3D = (C, { pedir, leve, calmo, lugares, embaixo, imagem }) => {
        const T3 = A.TERRITORIOS, D = A.MAPA_REINOS, S = A.SUBTERRANEO;
        const camadas = { fronteiras: new T.Group(), estradas: new T.Group(), rotas: new T.Group(), entradas: new T.Group(), entradasDeBaixo: new T.Group(), tuneis: new T.Group(), viajantes: new T.Group() };
        C.emCima.add(camadas.fronteiras, camadas.estradas, camadas.rotas, camadas.entradas, camadas.viajantes);
        C.embaixo.add(camadas.tuneis, camadas.entradasDeBaixo);

        const tintaDeEscolha = document.createElement('canvas');
        tintaDeEscolha.width = L; tintaDeEscolha.height = ALT;
        const texEscolha = C.U.tEscolha.value = new T.CanvasTexture(tintaDeEscolha);
        texEscolha.flipY = false;

        // ---------- mata: em quadros, com mais árvores só de perto
        function plantar(mata, lugaresDoNivel, alturaEm, pai, irmas, tamanho) {
            const quadros = new Map(), LADO = 128, caixas = new Map();
            for (const l of lugaresDoNivel) for (let i = floor((l.x - 5) / 16); i <= floor((l.x + 5) / 16); i++) for (let j = floor((l.y - 5) / 16); j <= floor((l.y + 5) / 16); j++) { const k = i * 100 + j; if (!caixas.has(k)) caixas.set(k, []); caixas.get(k).push(l); }
            const livre = (x, y) => !(caixas.get(floor(x / 16) * 100 + floor(y / 16)) || []).some(l => hypot(l.x - x, l.y - y) < l.r * 1.22);
            mata.forEach((a, i) => {
                const k = `${a.tipo}|${floor(a.x / LADO)}|${floor(a.y / LADO)}`;
                if (!quadros.has(k)) quadros.set(k, { tipo: a.tipo, longe: [], perto: [] });
                const q = quadros.get(k), t = a.t * tamanho(a.tipo);
                if (livre(a.x, a.y)) q.longe.push({ x: a.x, y: a.y, h: alturaEm(a.x, a.y) - .02, t, giro: i * 2.4 });
                for (let n = 0; n < irmas(a.tipo); n++) {
                    const g = i * 1.7 + n * 2.6, r = t * (.75 + (i * 7 + n * 5) % 9 / 9), x = a.x + cos(g) * r, y = a.y + sin(g) * r;
                    if (livre(x, y) && C.praPlantar(x, y)) q.perto.push({ x, y, h: alturaEm(x, y) - .02, t: t * (.45 + (i * 3 + n) % 5 * .08), giro: g });
                }
            });
            const feitos = [];
            for (const q of quadros.values()) {
                const lista = [...q.longe, ...q.perto];
                if (!lista.length) continue;
                const tom = (c, cor) => cor.setScalar(.82 + (c.giro * 7.3 % 1) * .32);
                const I = C.repetir(P.mato(q.tipo), lista, { pai, tom });
                feitos.push({ I, fina: I.geometry, larga: P.longe(q.tipo) || I.geometry, longe: q.longe.length, tudo: lista.length, c: I.boundingSphere.center, r: I.boundingSphere.radius });
            }
            return feitos;
        }
        const matas = [];
        C.passos.push(() => {
            for (const m of matas) if (m.I.parent.visible) { const d = m.c.distanceTo(C.cam.position) - m.r, perto = d < (leve ? 130 : 230), n = perto ? m.tudo : m.longe, g = d < (leve ? 34 : 230) ? m.fina : m.larga; if (m.I.count !== n) m.I.count = n; if (m.I.geometry !== g) m.I.geometry = g; }
        });

        // ---------- marcas dos lugares
        const marcas = new Set();
        C.passos.push(() => {
            const perto = C.U.dist.value < (leve ? 260 : 420);
            for (const g of marcas) { const n = perto ? Infinity : g.userData.grossa; if (g.drawRange.count !== n) g.setDrawRange(0, n); }
        });
        const TOM_DA_NEVE = new T.Color('#dfe9f2');
        function marcar(lista, pai, tom) {
            const porTipo = new Map();
            for (const l of lista) { if (!porTipo.has(l.desenho)) porTipo.set(l.desenho, []); porTipo.get(l.desenho).push(l); }
            for (const [tipo, ls] of porTipo) {
                ls.forEach(l => { l.t = l.r; l.giro = ((l.x * 7 + l.y * 3) % 5 - 2.5) * .1; });
                const I = C.repetir(P.marca(tipo), ls, { material: C.daMarca, pai, tom });
                I.frustumCulled = false;
                marcas.add(I.geometry);
                ls.forEach((l, i) => { l.sumir = some => { C.postar(I, i, l.x - C.MX, l.h, l.y - C.MZ, l.giro, some ? 0 : l.t); I.instanceMatrix.needsUpdate = true; }; });
            }
        }

        // ---------- estradas
        const semPontas = (p, a, b) => p.filter(q => hypot(q[0] - a.x, q[1] - a.y) > a.r * .92 && hypot(q[0] - b.x, q[1] - b.y) > b.r * .92);
        const denso = (p, passo) => p.flatMap((q, i) => { if (!i) return [q]; const a = p[i - 1], n = max(1, Math.ceil(hypot(q[0] - a[0], q[1] - a[1]) / passo)); return Array.from({ length: n }, (_, k) => [a[0] + (q[0] - a[0]) * (k + 1) / n, a[1] + (q[1] - a[1]) * (k + 1) / n]); });
        function separar(pedacos, a, b, saida) {
            for (const { letra, p } of pedacos || []) {
                if (p.length < 2) continue;
                if (letra === 'p') {
                    const h = max(...[p[0], p[p.length - 1]].map(q => C.alturaEm(...q))) + .16;
                    const d = hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) || 1, u = p.length - 1, e = hypot(p[u][0] - p[u - 1][0], p[u][1] - p[u - 1][1]) || 1;
                    saida.ponte.push([[p[0][0] - (p[1][0] - p[0][0]) / d * .6, p[0][1] - (p[1][1] - p[0][1]) / d * .6], ...p, [p[u][0] + (p[u][0] - p[u - 1][0]) / e * .6, p[u][1] + (p[u][1] - p[u - 1][1]) / e * .6]].map(q => [q[0], q[1], h]));
                    continue;
                }
                const linha = letra === 't' ? semPontas(denso(p, .8), a, b) : p;
                if (linha.length < 2) continue;
                // Dentro da cratera a estrada é a própria ponte: a fita só vai até a borda.
                if (letra === 't' && linha.some(q => F.vao(...q) > -.4)) {
                    let fora = [];
                    for (const q of [...denso(linha, .3), null]) if (q && F.vao(...q) < -.4) fora.push(q); else { if (fora.length > 1) saida.terra.push(fora); fora = []; }
                    saida.vao.push(linha);
                    continue;
                }
                if (letra === 'c') saida.canal.push(linha);
                saida[letra === 't' ? 'terra' : 'barco'].push(linha);
            }
        }
        const novas = () => ({ vao: [], terra: [], ponte: [], barco: [], canal: [] });
        function calcar(s, pai, { terra, barco, longe = 0 }) {
            const h = (x, y) => max(0, C.alturaEm(x, y));
            pai.add(C.fita(s.canal, { cor: '#3a8296', larg: .55, longe, ordem: 1 }, h, .04), C.fita(s.terra, { ...terra, longe, ordem: 2 }, h, .06), C.fita(s.barco, { ...barco, longe, ordem: 2 }, h, .06));
            // De longe a ponte é a mesma linha da estrada, mais clara; de perto aparece a obra.
            pai.add(C.fita(s.ponte, { cor: '#dcc39a', larg: .34, longe, ordem: 4 }, h, .06));
            porPonte(s.ponte, pai);
        }

        function porPonte(trechos, pai, cor, guarda) {
            if (!trechos.length) return;
            const m = new T.Mesh(P.ponte(trechos.map(p => p.map(q => [q[0] - C.MX, q[1] - C.MZ, q[2]])), cor, guarda), C.daPeca);
            m.castShadow = m.receiveShadow = true;
            pai.add(m);
        }

        // O traçado de uma divisa, só onde há terra.
        function emTerra(caminho, folga) {
            const saida = [], sd = C.mundo.superficie.sd;
            for (const p of F.poligonos(caminho)) {
                const pontos = [];
                let linha = [];
                for (let i = 0; i < p.length; i += 2) pontos.push([p[i], p[i + 1]]);
                for (const q of denso([...pontos, pontos[0]], 1.2)) if (F.em(sd, ...q) > folga && !(C.nivel() === 'superficie' && F.vao(...q) > 0)) linha.push(q); else { if (linha.length > 1) saida.push(linha); linha = []; }
                if (linha.length > 1) saida.push(linha);
            }
            return saida;
        }

        async function levantarSuperficie(avisar) {
            const [chao, faixas, r] = await Promise.all([imagem(`assets/mapa/3d/chao${leve ? '-p' : ''}.webp`), imagem('assets/mapa/fronteiras.webp'),
                pedir('superficie', { lugares: lugares.map(({ chave, x, y, desenho, titulo }) => ({ chave, x, y, desenho, nome: titulo })) })]);
            avisar('Erguendo as montanhas');
            await respiro();
            r.lugares.forEach((l, i) => Object.assign(lugares[i], { r: l.r, h: l.h }));
            const m = C.mundo.superficie = { H: r.H, sd: r.sd, leitos: r.leitos };
            m.tex = { chao: C.doMapa(chao), forma: C.virar(r.H, r.neve), pedra: C.deDados(r.pedra, W, N) };
            C.U.tFaixas.value = C.doMapa(faixas);
            C.U.faixas.value = 1;
            const maior = (g, x, y, t) => { let v = -99; for (let j = y; j <= y + t; j += 2) for (let i = x; i <= x + t; i += 2) v = max(v, g[j * W + i]); return v; };
            const alto = (x, y, t) => { let v = 0; for (let j = y; j < y + t; j += 2) for (let i = x; i < x + t; i += 2) v = max(v, Math.abs(r.H[j * W + i] - (r.H[j * W + min(L, i + 4)] + r.H[min(ALT, j + 4) * W + i]) / 2)); return v; };
            const temLugar = (x, y, t) => lugares.some(l => l.x > x - 6 && l.x < x + t + 6 && l.y > y - 6 && l.y < y + t + 6);
            const passo = (x, y, t) => alto(x, y, t) > .8 || temLugar(x, y, t) || maior(r.sd, x, y, t) < 20 ? 1 : 2;
            const doVao = A.texturaDoVao();
            C.U.tVao.value = doVao.t; C.U.vao.value.copy(doVao.onde);
            m.quadros = C.malhaDoChao(r.H, C.materialDoChao('superficie', m.tex), C.emCima, (x, y, t) => maior(r.sd, x, y, t) > -2, passo, (x, y) => F.vao(x, y) > 1.7);
            await respiro();

            const beira = new Uint8Array(W * N * 4);
            for (let o = 0; o < W * N; o++) beira[o * 4] = max(0, min(255, r.sd[o] * 7 + 128));
            const mar = new T.Mesh(new T.PlaneGeometry(11000, 11000).rotateX(-PI / 2), C.marinho(m.tex.chao, C.deDados(beira, W, N)));
            mar.frustumCulled = false;
            C.emCima.add(mar);
            C.emCima.add(C.fita(r.leitos, { agua: true, cor: '#36798a', ordem: 1 }, C.alturaEm, .05));

            avisar('Plantando as matas');
            await respiro();
            const R = A.RELEVO_3D;
            C.praPlantar = (x, y) => F.em(r.sd, x, y) > .5;
            matas.push(...plantar(F.coisas(R.mata.pontos, R.mata.tipos).filter(a => F.em(r.sd, a.x, a.y) > .4 && F.vao(a.x, a.y) < -1), lugares, C.alturaEm, C.emCima, () => leve ? 1 : 2, () => .42));
            C.suspensos.push(...lugares.filter(l => l.chave in F.SUSPENSOS));
            marcar(lugares, C.emCima);
            A.edimos3D(C, { leve, material: C.daCasa, espera: A.trazerEdimos(), lugares });
            C.repetir(P.marca('boca'), S.cidades.map(c => ({ x: c.boca[0], y: c.boca[1], h: C.alturaEm(...c.boca), t: .95 })), { material: C.daMarca, pai: camadas.entradas }).frustumCulled = false;

            avisar('Abrindo as estradas');
            await respiro();
            const doLugar = new Map(lugares.map(l => [l.chave, l])), local = novas();
            for (const [s, d] of Object.entries(D.reinos)) for (const [, paradas, agua] of d.estradas) paradas.slice(1).forEach((p, i) => {
                const [a, b] = [`local/${s}/${paradas[i]}`, `local/${s}/${p}`];
                separar(A.estradaEntre(a, b, agua ? 'mar' : 'terra'), doLugar.get(a), doLugar.get(b), local);
            });
            calcar(local, camadas.estradas, { terra: { cor: '#efd9a8', larg: .2, alfa: .85 }, barco: { cor: '#eafaff', larg: .16, traco: [1.5, .55], alfa: .8 }, longe: 640 });
            const grandes = novas(), capital = s => doLugar.get(`local/${s}/${Object.keys(T3.reinos[s].locais)[0]}`);
            for (const rota of D.rotas) { const [a, ...outras] = rota.pontas.map(p => p[0]); for (const b of outras) separar(A.estrada('rotas', `${A.slug(rota.nome)}:${a}|${b}`), capital(a), capital(b), grandes); }
            calcar(grandes, camadas.rotas, { terra: { cor: '#ffd98a', larg: .34, traco: [2.4, .62] }, barco: { cor: '#eafaff', larg: .34, traco: [2.8, .6], anda: .25 } });
            viajar(grandes, local);

            const divisas = Object.values(T3.reinos).flatMap(x => emTerra(x.borda, .9));
            camadas.fronteiras.add(C.fita(divisas, { cor: '#1b1209', larg: .26, traco: [2.6, .66], alfa: .7, ordem: 1 }, C.alturaEm, .08));
        }

        async function levantarBaixo() {
            const [chao, forma] = await Promise.all([imagem(`assets/mapa/3d/baixo${leve ? '-p' : ''}.webp`), imagem('assets/mapa/3d/baixo-forma.webp')]);
            const tela = document.createElement('canvas');
            tela.width = L; tela.height = ALT;
            const x = tela.getContext('2d', { willReadFrequently: true });
            x.drawImage(forma, 0, 0);
            const pontos = x.getImageData(0, 0, L, ALT).data;
            const r = await pedir('embaixo', { lugares: embaixo.map(({ chave, x, y, desenho, nome }) => ({ chave, x, y, desenho, nome })), pontos }, [pontos.buffer]);
            r.lugares.forEach((l, i) => Object.assign(embaixo[i], { r: l.r, h: l.h }));
            const m = C.mundo.subterraneo = { H: r.H, sd: r.sd };
            const vivo = new Uint8Array(W * N * 4);
            for (let o = 0; o < W * N; o++) { const f = r.fundo[o], fundura = f === 6 ? 1 : liso(-1.6, -4.2, r.H[o]); vivo[o * 4] = f === 3 ? 255 * fundura : 0; vivo[o * 4 + 1] = f === 1 || f === 6 ? 255 * fundura : 0; }
            m.tex = { chao: C.doMapa(chao), forma: C.virar(r.H), pedra: C.deDados(vivo, W, N) };
            const perto = (a, b, t) => { for (let j = b; j <= b + t; j += 2) for (let i = a; i <= a + t; i += 2) if (r.sd[j * W + i] > -5) return true; return false; };
            const antes = C.mundo.superficie.H;
            m.quadros = C.malhaDoChao(r.H, C.materialDoChao('subterraneo', m.tex), C.embaixo, () => true, (a, b, t) => perto(a, b, t) ? 1 : 2);
            await respiro();
            const altura = (a, b) => F.em(r.H, a, b), R = A.RELEVO_3D;
            const mata = F.coisas(R.mataDeBaixo.pontos, R.mataDeBaixo.tipos);
            for (const l of embaixo) l.mato = mata.filter(a => /^(cogumelo|raiz)/.test(a.tipo)).reduce((q, a) => { const d = hypot(a.x - l.x, a.y - l.y); return d < q[0] ? [d, a.tipo] : q; }, [60, 'cogumelo-ambar'])[1];
            const vale = C.praPlantar;
            C.praPlantar = (a, b) => F.em(r.sd, a, b) > .5 && altura(a, b) > -.6;
            matas.push(...plantar(mata.filter(a => a.tipo === 'viga' || F.em(r.sd, a.x, a.y) > .2), embaixo, altura, C.embaixo, t => /cogumelo|tufo|coral/.test(t) ? 1 : 0, t => /raiz/.test(t) ? .42 : .36));
            C.praPlantar = vale;
            marcar(embaixo, C.embaixo);
            C.repetir(P.marca('boca'), S.cidades.map(c => ({ x: c.boca[0], y: c.boca[1], h: altura(...c.boca), t: .95 })), { material: C.daMarca, pai: camadas.entradasDeBaixo }).frustumCulled = false;
            // A luz do dia que desce pela boca de cada cidade.
            const facho = new T.CylinderGeometry(.5, 1.5, 16, 14, 1, true).translate(0, 8, 0);
            const claro = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying float y;void main(){y=position.y/16.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying float y;void main(){gl_FragColor=vec4(vec3(1.,.86,.6)*.2*smoothstep(0.,.25,y)*(1.-y)*1.3,1.);}' });
            const I = new T.InstancedMesh(facho, claro, S.cidades.length);
            S.cidades.forEach((c, i) => C.postar(I, i, c.boca[0] - C.MX, altura(...c.boca), c.boca[1] - C.MZ, 0, 1));
            I.frustumCulled = false;
            camadas.entradasDeBaixo.add(I);

            const chaoOuPonte = (a, b) => max(-.02, altura(a, b));
            const seca = [], molhada = [], pontes = [];
            for (const c of S.caminhos) for (const l of A.linhasDoTunel(c.nome)) {
                const linha = c.agua ? l : A.contornarLagos(l);
                (c.agua ? molhada : seca).push(linha);
                if (c.agua) continue;
                let vao = [];
                for (const q of denso(linha, .6)) if (altura(...q) < -.7) vao.push([q[0], q[1], .02]); else { if (vao.length > 2) pontes.push(vao); vao = []; }
            }
            camadas.tuneis.add(C.fita(seca, { cor: '#ffc263', larg: .2, traco: [1.4, .5], acesa: .8, ordem: 3 }, chaoOuPonte, .12), C.fita(molhada, { cor: '#b9f4ff', larg: .22, traco: [2.2, .6], anda: .3, acesa: .8, ordem: 3 }, chaoOuPonte, .1));
            porPonte(pontes, C.embaixo, '#a8835a', '#6b4e34');
            return antes && m;
        }

        // ---------- quem está na estrada: carroças e barcos nas rotas que já existem
        function viajar(grandes, local) {
            const medida = p => { let t = 0; return p.map((q, i) => { if (i) t += hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]); return [q[0], q[1], t]; }); };
            const maiores = (l, n, m) => l.map(p => medida(denso(p, 2))).filter(p => p[p.length - 1][2] > m).sort((a, b) => b[b.length - 1][2] - a[a.length - 1][2]).slice(0, n);
            const turmas = [['carroca', maiores([...grandes.terra, ...grandes.vao], leve ? 14 : 26, 18), .42, 1.1], ['barco', maiores([...grandes.barco, ...local.barco], leve ? 12 : 22, 12), .62, 1.7]].map(([tipo, linhas, t, v]) => {
                const I = new T.InstancedMesh(P.andante(tipo), C.daMarca, max(1, linhas.length));
                I.instanceMatrix.setUsage(T.DynamicDrawUsage);
                I.frustumCulled = false;
                I.castShadow = false;
                I.count = linhas.length;
                camadas.viajantes.add(I);
                return { I, linhas, t, v, onde: linhas.map((p, i) => (i * .37 % 1) * p[p.length - 1][2] * 2) };
            });
            const andar = dt => {
                if (!C.emCima.visible || !camadas.viajantes.visible) return;
                for (const g of turmas) {
                    g.linhas.forEach((p, i) => {
                        const fim = p[p.length - 1][2], s = g.onde[i] = (g.onde[i] + dt * g.v) % (fim * 2), volta = s > fim, d = volta ? fim * 2 - s : s;
                        let k = 1;
                        while (k < p.length - 1 && p[k][2] < d) k++;
                        const a = p[k - 1], b = p[k], f = (d - a[2]) / (b[2] - a[2] || 1), x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
                        C.postar(g.I, i, x - C.MX, (F.vao(x, y) > 0 ? C.piso(x, y) : max(0, C.alturaEm(x, y))) + .04, y - C.MZ, -atan2(b[1] - a[1], b[0] - a[0]) + (volta ? PI : 0), g.t);
                    });
                    g.I.instanceMatrix.needsUpdate = true;
                }
            };
            andar(.01);
            if (!calmo) C.passos.push(andar);
        }

        // ---------- Ilha da Lua: a mesma forma da lua, com a mesma pintura
        const ilha = { malha: null, imagens: null };
        async function formarLua(idade) {
            const { centro: [cx, cy], raio } = A.LUA.ilha, meia = 30, n = 120;
            ilha.imagens ||= Promise.all(['mar', 'terra'].map(k => imagem(`assets/mapa/lua-${k}.webp`)));
            const [mar, terra] = await ilha.imagens;
            if (ilha.malha) { ilha.malha.removeFromParent(); ilha.malha.geometry.dispose(); ilha.malha.material.map.dispose(); ilha.malha.material.dispose(); ilha.malha = null; }
            const tela = document.createElement('canvas');
            tela.width = tela.height = 720;
            const xy = A.pintarIlhaDaLua(tela, idade, { mar, terra });
            const p = A.contornoDaLua(idade, raio, [cx, cy], a => sin(a * 5) * .018 + sin(a * 9 + 1) * .013);
            C.sujar();
            if (!p.length) return null;
            const pos = [], uv = [], idx = [], fundo = [];
            for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
                const x = cx + (i / n * 2 - 1) * meia, y = cy + (j / n * 2 - 1) * meia;
                let d = 99;
                p.forEach((a, k) => { d = min(d, A.geometria.projetar([x, y], a, p[(k + 1) % p.length]).d); });
                if (!A.geometria.dentro(p, [x, y])) d = -d;
                pos.push(x - C.MX, d <= 0 ? d * .5 : .5 * (1 - exp(-d / 1.1)) + .9 * (1 - exp(-d / 6)) + (F.fbm(x / 6, y / 6) - .35) * 1.6 * liso(1, 7, d), y - C.MZ);
                uv.push(i / n, j / n);
                fundo.push(d);
                if (i && j) { const v = j * (n + 1) + i, q = [v - n - 2, v - n - 1, v - 1, v]; if (max(...q.map(k => fundo[k])) > -.6) idx.push(q[0], q[2], q[1], q[1], q[2], q[3]); }
            }
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
            g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
            g.setIndex(idx);
            g.computeVertexNormals();
            const t = new T.CanvasTexture(tela);
            t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
            ilha.malha = new T.Mesh(g, new T.MeshLambertMaterial({ map: t }));
            ilha.malha.castShadow = ilha.malha.receiveShadow = true;
            C.emCima.add(ilha.malha);
            return xy;
        }

        // ---------- o que está escolhido: a terra clareia e ganha contorno
        let contorno = null;
        function destacar(caminho) {
            const x = tintaDeEscolha.getContext('2d');
            x.clearRect(0, 0, L, ALT);
            C.U.escolha.value = caminho ? 1 : 0;
            if (contorno) { contorno.removeFromParent(); contorno.geometry?.dispose(); contorno = null; }
            if (caminho) {
                x.fillStyle = '#fff';
                x.fill(new Path2D(caminho));
                contorno = C.fita(emTerra(caminho, -.1), { cor: '#ffe3a0', larg: .3, acesa: .5, ordem: 5 }, (a, b) => max(0, C.alturaEm(a, b)), .1);
                (C.nivel() === 'superficie' ? C.emCima : C.embaixo).add(contorno);
            }
            texEscolha.needsUpdate = true;
        }
        let trilha = null;
        function riscar(linhas, agua) {
            if (trilha) { trilha.removeFromParent(); trilha.geometry?.dispose(); trilha = null; }
            if (!linhas) return;
            trilha = C.fita(linhas, { cor: agua ? '#d8fbff' : '#ffe09a', larg: .5, acesa: 1, ordem: 6 }, (a, b) => max(0, C.alturaEm(a, b)), .16);
            C.embaixo.add(trilha);
        }
        return { camadas, levantarSuperficie, levantarBaixo, formarLua, destacar, riscar };
    };
})();
