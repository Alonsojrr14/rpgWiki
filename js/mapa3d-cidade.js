// Uma localidade de perto no mapa em 3D. A planta vem pronta da oficina, e é a mesma do mapa: aqui ela vira chão pintado, casas, muros, cais e árvores.
(function () {
    const A = window.Aedros, T = window.TRES, P = A.PECAS_3D, G = A.geometria;
    const { PI, sin, cos, min, max, hypot, sqrt, atan2 } = Math;
    const F = A.FORMA_3D, liso = F.liso;

    const TINTAS = {
        cima: { solo: '#a08f66', quadra: '#a99a72', via: '#cdb88e', praca: '#dccba4', agua: '#4f9db0', campo: ['#b9a04a', '#8f9a45', '#a5893f', '#7d8f4a'], sulco: '#5b4d2455' },
        neve: { solo: '#b9c3ca', quadra: '#c5ced4', via: '#9d9a92', praca: '#b3aea2', agua: '#6aa9bd', campo: ['#a9a88a', '#9aa58d', '#b0a98a', '#939d86'], sulco: '#5b5d5455' },
        areia: { solo: '#c39356', quadra: '#cfa064', via: '#e2bd83', praca: '#ecd09c', agua: '#4f9fae', campo: ['#b59a4a', '#95934a', '#b0893f', '#86894a'], sulco: '#6b4d2455' },
        fundo: { solo: '#4a4048', quadra: '#564a52', via: '#8d7b69', praca: '#a08c74', agua: '#17606e', campo: ['#6d7a34', '#5a7a4a', '#7a6c34', '#4d6e5a'], sulco: '#1b151a55' }
    };

    const daCasa = U => {
        const m = new T.MeshLambertMaterial();
        m.onBeforeCompile = s => {
            Object.assign(s.uniforms, { noite: U.noite });
            s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 cor;attribute vec2 jan;varying vec4 vC;varying vec2 vJ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=cor;vJ=jan;');
            s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
                varying vec4 vC;varying vec2 vJ;uniform float noite;float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}`)
                .replace('#include <color_fragment>', `
                    diffuseColor.rgb=pow(vC.rgb,vec3(2.2));float acesa=0.,parede=step(.002,vC.a),marca=vC.a*61.;
                    if(parede>.5){vec2 g=vec2(vJ.x/2.9+marca*3.,vJ.y/3.1),c=floor(g),f=fract(g);float px=max(fwidth(vJ.x)/2.9,fwidth(vJ.y)/3.1);
                    vec2 d=abs(f-vec2(.5,.52))-vec2(.15,.2);float b=max(px,.02),j=smoothstep(b,-b,max(d.x,d.y))*step(0.,vJ.y)*step(.35,hh(c*1.7+marca));
                    j=mix(j,.1,smoothstep(.35,1.1,px));acesa=j*mix(step(.5,hh(c*3.1+marca)),.35,smoothstep(.35,1.1,px));
                    diffuseColor.rgb*=mix(1.,.24,j)*mix(.55,1.,smoothstep(-1.,5.,vJ.y));}`)
                .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(1.,.55,.2)*acesa*smoothstep(.1,1.,noite)*3.6+parede*vec3(1.,.5,.18)*.1*noite*smoothstep(7.,0.,vJ.y);');
        };
        return m;
    };

    A.cidades3D = (C, { pedir, leve }) => {
        const material = daCasa(C.U), prontas = new Map(), pedidas = new Map();
        const LIMITE = min(C.FUROS, leve ? 2 : 3);
        const vagas = Array(C.FUROS).fill(null);

        function pintar(d, l, meia) {
            const lado = leve ? 1024 : 2048, tela = document.createElement('canvas'), x = tela.getContext('2d'), k = lado / (2 * meia) * d.s;
            const cor = d.baixo ? TINTAS.fundo : TINTAS[d.solo] || TINTAS.cima;
            tela.width = tela.height = lado;
            x.translate(lado / 2, lado / 2);
            x.scale(k, k);
            x.lineJoin = x.lineCap = 'round';
            const forma = (p, fecha = true) => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); if (fecha) x.closePath(); };
            const encher = (p, c, a = 1) => { x.globalAlpha = a; x.fillStyle = c; forma(p); x.fill(); };
            x.globalAlpha = .07;
            x.fillStyle = cor.solo;
            x.beginPath(); x.arc(0, 0, meia / d.s, 0, 2 * PI); x.fill();
            if (d.gruta) encher(d.gruta, cor.solo, .55);
            for (const p of d.solos) encher(p, cor.solo, .5);
            for (const c of d.campos) {
                encher(c.p, cor.campo[(c.tom || 0) % 4], .85);
                x.save(); forma(c.p); x.clip(); x.globalAlpha = 1; x.strokeStyle = cor.sulco; x.lineWidth = 1.4;
                const [a, b] = c.p, g = atan2(b[1] - a[1], b[0] - a[0]);
                for (let i = -40; i < 40; i++) { x.beginPath(); x.moveTo(a[0] - sin(g) * i * 5 - cos(g) * 200, a[1] + cos(g) * i * 5 - sin(g) * 200); x.lineTo(a[0] - sin(g) * i * 5 + cos(g) * 200, a[1] + cos(g) * i * 5 + sin(g) * 200); x.stroke(); }
                x.restore();
            }
            for (const p of d.quadras) encher(p, cor.quadra, .8);
            x.globalAlpha = 1;
            if (d.rio) { x.lineCap = 'butt'; forma(d.rio.linha, false); x.strokeStyle = cor.solo; x.lineWidth = d.rio.larg + 5; x.stroke(); x.strokeStyle = cor.agua; x.lineWidth = d.rio.larg; x.stroke(); x.lineCap = 'round'; }
            for (const v of d.vias) if (v.classe !== 'praca') { forma(v.linha, false); x.strokeStyle = cor.via; x.lineWidth = max(3, v.larg || 4); x.stroke(); }
            for (const v of d.vias) if (v.classe === 'praca') encher(v.linha, cor.praca);
            // A beirada some aos poucos no chão do mapa.
            const some = x.createRadialGradient(0, 0, l.r * 1.08 / d.s, 0, 0, meia * .97 / d.s);
            some.addColorStop(0, '#000');
            some.addColorStop(1, '#0000');
            x.globalCompositeOperation = 'destination-in';
            x.fillStyle = some;
            x.fillRect(-meia / d.s, -meia / d.s, 2 * meia / d.s, 2 * meia / d.s);
            // A enseada vai até a beira, para encontrar o mar de verdade.
            const raso = x.createRadialGradient(0, 0, l.r * 1.3 / d.s, 0, 0, meia * .98 / d.s);
            raso.addColorStop(0, cor.agua);
            raso.addColorStop(1, `${cor.agua}00`);
            for (const p of d.aguas) { x.globalCompositeOperation = 'destination-out'; encher(p, '#000'); x.globalCompositeOperation = 'source-over'; encher(p, raso); }
            const t = new T.CanvasTexture(tela);
            t.flipY = false;
            t.colorSpace = T.SRGBColorSpace;
            t.anisotropy = 8;
            return t;
        }

        function chaoDaCidade(d, l, tex, pai) {
            const Rp = l.r * 1.42, n = 84, pos = [], idx = [], molha = [];
            const naAgua = (x, y) => d.aguas.some(p => G.dentro(p, [x, y])) || Boolean(d.rio && G.naLinha([x, y], d.rio.linha).d < d.rio.larg * .5);
            for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
                const dx = (i / n * 2 - 1) * Rp, dy = (j / n * 2 - 1) * Rp, q = hypot(dx, dy), t = F.em(C.mundo[d.baixo ? 'subterraneo' : 'superficie'].H, max(0, l.x + dx), max(0, l.y + dy)), agua = q < Rp * 1.05 && naAgua(dx / d.s, dy / d.s);
                const f = liso(l.r * 1.02, l.r * 1.36, q), chao = agua ? l.h - 2.5 * d.s : l.h;
                pos.push(l.x + dx - C.MX, chao * (1 - f) + (t + .02) * f, l.y + dy - C.MZ);
                molha.push(agua);
                if (i && j && hypot(dx - Rp / n, dy - Rp / n) < Rp) { const v = j * (n + 1) + i, [a, b, c] = [v - n - 2, v - n - 1, v - 1]; idx.push(a, c, b, b, c, v); }
            }
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
            g.setIndex(idx);
            const m = new T.Mesh(g, C.materialDoChao(d.baixo ? 'subterraneo' : 'superficie', C.mundo[d.baixo ? 'subterraneo' : 'superficie'].tex, { tex, onde: new T.Vector4(l.x - C.MX, l.y - C.MZ, Rp, 0) }));
            m.receiveShadow = true;
            pai.add(m);
            return Rp;
        }

        function levantar(d, l) {
            const g = new T.Group(), Rp = l.r * 1.42, tex = pintar(d, l, Rp);
            chaoDaCidade(d, l, tex, g);
            const casas = new T.BufferGeometry(), c = d.casas;
            for (const [n, v, k, norma] of [['position', c.pos, 3], ['normal', c.nor, 4, true], ['cor', c.cor, 4, true]]) casas.setAttribute(n, new T.BufferAttribute(v, k, norma));
            casas.setAttribute('jan', new T.BufferAttribute(Float32Array.from(c.jan, v => v / 16), 2));
            casas.setIndex(new T.BufferAttribute(c.idx, 1));
            const m = new T.Mesh(casas, material);
            m.position.set(l.x - C.MX, l.h, l.y - C.MZ);
            m.castShadow = m.receiveShadow = true;
            g.add(m);

            const o = P.obra(), PEDRA = d.baixo ? '#6f6470' : d.solo === 'areia' ? '#d9b27a' : '#aea798', PAU = '#7a5633';
            let tem = false;
            const trave = (cor, a, b, larg, y, h) => { tem = true; o.caixa(cor, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, hypot(b[0] - a[0], b[1] - a[1]) + larg * .5, h, larg, -atan2(b[1] - a[1], b[0] - a[0])); };
            for (const linha of d.muros) for (let i = 1; i < linha.length; i++) trave(d.palicada ? PAU : PEDRA, linha[i - 1], linha[i], d.palicada ? 1.6 : 3.4, -2, d.palicada ? 6 : 10);
            for (const [x, y] of d.torres) { tem = true; o.torre(x, y, 4.6, 13, '#6a4a3a', PEDRA); }
            for (const p of d.portoes) for (const k of [-1, 1]) if (d.muros.length) { tem = true; o.torre(p.p[0] - sin(p.a) * 6.5 * k, p.p[1] + cos(p.a) * 6.5 * k, 4, 14, '#8c321f', PEDRA); }
            for (const f of d.fortes) {
                f.patio.forEach((q, i) => { trave(PEDRA, q, f.patio[(i + 1) % f.patio.length], 3.6, -2, 12); o.torre(q[0], q[1], 4.6, 17, '#8c321f', PEDRA); });
                const meio = G.centro ? G.centro(f.torre) : f.torre.reduce((m, q) => [m[0] + q[0] / f.torre.length, m[1] + q[1] / f.torre.length], [0, 0]), lado = sqrt(Math.abs(G.area(f.torre))) * .8, giro = -atan2(f.torre[1][1] - f.torre[0][1], f.torre[1][0] - f.torre[0][0]);
                o.caixa(PEDRA, meio[0], -1, meio[1], lado, 25, lado, giro).casa(meio[0], meio[1], lado * .9, lado * .9, .1, giro, '#8c321f', PEDRA, 24);
                for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const [u, v] = [a * lado / 2, b * lado / 2]; o.torre(meio[0] + u * cos(giro) + v * sin(giro), meio[1] - u * sin(giro) + v * cos(giro), lado * .13, 32, '#8c321f', PEDRA); }
            }
            const adiante = (p, a, c) => [p[0] + cos(a) * c, p[1] + sin(a) * c];
            for (const p of d.piers) trave(PAU, p.p, adiante(p.p, p.a, p.c), p.larg, -.8, 1.4);
            for (const p of d.pontes) { const a = adiante(p.p, p.a, -p.c / 2), b = adiante(p.p, p.a, p.c / 2); trave('#b08a5a', a, b, p.larg, -.2, 1.2); }
            if (tem) {
                const obra = new T.Mesh(o.pronta(), C.daPeca);
                obra.position.copy(m.position);
                obra.scale.setScalar(d.s);
                obra.castShadow = obra.receiveShadow = true;
                g.add(obra);
            }
            const barcos = d.piers.map(p => { const q = adiante(p.p, p.a, p.c * .7); return { x: l.x + (q[0] - sin(p.a) * 6) * d.s, y: l.y + (q[1] + cos(p.a) * 6) * d.s, h: l.h - 1.6 * d.s, t: 7 * d.s, giro: -p.a }; });
            if (barcos.length) C.repetir(P.andante('barco'), barcos, { pai: g });
            const arvores = d.arvores.filter(a => hypot(a[0], a[1]) * d.s < l.r * 1.3).map(([x, y, r], i) => ({ x: l.x + x * d.s, y: l.y + y * d.s, t: r * d.s * 1.9, giro: i * 2.4, h: 0 }));
            for (const a of arvores) { const f = liso(l.r * 1.02, l.r * 1.36, hypot(a.x - l.x, a.y - l.y)); a.h = l.h * (1 - f) + C.alturaEm(a.x, a.y) * f; }
            if (arvores.length) C.repetir(P.mato(d.baixo ? l.mato || 'cogumelo-ambar' : d.solo === 'neve' ? 'pinheiro' : 'arvore'), arvores, { pai: g });

            const pontos = d.pinos.map(p => ({ ...p, x: l.x + p.p[0] * d.s, y: l.y + p.p[1] * d.s, h: (hypot(p.p[0], p.p[1]) * d.s > l.r * 1.2 ? C.alturaEm(l.x + p.p[0] * d.s, l.y + p.p[1] * d.s) : l.h) + max(5, p.topo) * d.s }));
            const bairros = d.bairros.map(b => ({ ...b, x: l.x + b.c[0] * d.s, y: l.y + b.c[1] * d.s, h: l.h + 14 * d.s }));
            return { lugar: l, grupo: g, dados: d, pontos, bairros, Rp, usada: performance.now() };
        }

        function derrubar(c) {
            const i = vagas.indexOf(c);
            c.grupo.removeFromParent();
            c.grupo.traverse(o => { if (o.isInstancedMesh) return o.dispose(); if (o.geometry) o.geometry.dispose(); const m = o.material; if (m && m !== material && m !== C.daPeca) { m.userData.uniformes?.tPlanta.value?.dispose(); m.dispose(); } });
            if (i >= 0) { vagas[i] = null; C.furar(i, 1e5, 1e5, 0); }
            prontas.delete(c.lugar.chave);
            c.lugar.sumir?.(false);
        }

        async function chamar(l) {
            const ja = prontas.get(l.chave);
            if (ja) { ja.usada = performance.now(); return ja; }
            if (!pedidas.has(l.chave)) pedidas.set(l.chave, pedir('cidade', { chave: l.chave, r: l.r }).then(d => {
                const c = levantar(d, l);
                let vaga = vagas.indexOf(null);
                if (prontas.size >= LIMITE || vaga < 0) { derrubar([...prontas.values()].sort((a, b) => a.usada - b.usada)[0]); vaga = vagas.indexOf(null); }
                vagas[vaga] = c;
                (d.baixo ? C.embaixo : C.emCima).add(c.grupo);
                C.furar(vaga, l.x, l.y, l.r * 1.37);
                prontas.set(l.chave, c);
                l.sumir?.(true);
                C.sujar();
                return c;
            }).finally(() => pedidas.delete(l.chave)));
            return pedidas.get(l.chave);
        }
        // Os furos no chão valem para um nível só: ao trocar, as cidades do outro saem.
        const limpar = baixo => { for (const c of [...prontas.values()]) if (c.dados.baixo !== baixo) derrubar(c); };
        return { chamar, prontas, limpar };
    };
})();
