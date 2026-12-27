// Edimos na página do mapa em 3D: a parede da cratera, o abismo, e a cidade suspensa que vem pronta de assets/mapa/3d/edimos.gz.
// O arquivo é feito por ferramentas/edimos-3d.mjs com js/mapa3d-suspensa.js. Sem ele, a cratera fica e os lugares aparecem como nas outras terras.
(function () {
    const A = window.Aedros, T = window.TRES, F = A.FORMA_3D, K = F.CRATERA;
    const { min, max, round, floor } = Math;

    // Quanto mais fundo, mais o ar escuro da cratera cobre tudo. Entra em todo material que desce lá.
    A.ABISMO = {
        antes: 'varying float vFundura;', vertice: '\nvFundura=(modelMatrix*vec4(transformed,1.)).y;',
        depois: 'float fundura=smoothstep(-7.,-38.,vFundura);gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.01,.014,.02)+ceuDoVao*vec3(.012,.02,.026),fundura*.96);\n#include <tonemapping_fragment>'
    };
    A.comAbismo = (s, U) => {
        s.uniforms.ceuDoVao = U.ceu;
        s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${A.ABISMO.antes}`).replace('#include <begin_vertex>', `#include <begin_vertex>`).replace('#include <project_vertex>', `${A.ABISMO.vertice}\n#include <project_vertex>`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${A.ABISMO.antes}uniform vec3 ceuDoVao;`).replace('#include <tonemapping_fragment>', A.ABISMO.depois);
    };

    A.lerEdimos = buf => {
        const n = new DataView(buf).getUint32(0, true), indice = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base = 4 + n;
        const tirar = (Tipo, [onde, quantos], pulo) => { const a = new Tipo(buf.slice(base + onde, base + onde + quantos * Tipo.BYTES_PER_ELEMENT)); if (pulo) for (let i = pulo; i < a.length; i++) a[i] += a[i - pulo]; return a; };
        const abrir = m => ({ pos: Float32Array.from(tirar(Int16Array, m.pos, 3), v => v * m.e), nor: tirar(Int8Array, m.nor), cor: tirar(Uint8Array, m.cor), jan: tirar(Int16Array, m.jan, 2), idx: tirar(Int32Array, m.idx, 1) });
        return { mega: abrir(indice.mega), casario: abrir(indice.casario), casas: Object.fromEntries(Object.entries(indice.casas).map(([k, m]) => [k, abrir(m)])), caminhos: indice.caminhos };
    };
    A.trazerEdimos = async () => {
        if (typeof DecompressionStream === 'undefined') return null;
        try { const r = await fetch('assets/mapa/3d/edimos.gz'); return r.ok ? A.lerEdimos(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : null; } catch { return null; }
    };

    // O chão do mapa pergunta a esta textura onde está o vão: ali ele não existe, e na beira ele vira rocha.
    A.texturaDoVao = () => {
        const { d, lx, ly } = F.gradeDoVao(), V = F.VAO, b = new Uint8Array(lx * ly * 4);
        for (let i = 0; i < d.length; i++) b[i * 4] = max(0, min(255, round(128 + d[i] * 15)));
        const t = new T.DataTexture(b, lx, ly, T.RGBAFormat, T.UnsignedByteType);
        t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true;
        return { t, onde: new T.Vector4(V.x, V.y, lx / V.n, ly / V.n) };
    };

    A.edimos3D = (C, { leve, material, espera, lugares }) => {
        const { U, MX, MZ } = C, g = new T.Group(), p = F.beiraDaCratera(), N = p.length, salto = leve ? 2 : 1;
        C.emCima.add(g);

        // ---------- a parede, da borda ao escuro
        const FILAS = leve ? 40 : 64, pos = [], uv = [], idx = [], colunas = floor(N / salto);
        for (let j = -1; j <= FILAS; j++) for (let i = 0; i <= colunas; i++) {
            const k = (i % colunas) * salto, q = p[k], topo = F.em(C.mundo.superficie.H, q[0], q[1]) + .01, t = max(0, j) / FILAS, h = topo + (K.fundo - topo) * t ** 1.25, [x, y] = F.parede(k, j < 1 ? K.borda : h);
            // A fila de fora passa por baixo da terra, para a emenda não abrir fresta.
            if (j < 0) pos.push(q[0] - (K.x - q[0]) * .012 - MX, topo - .3, q[1] - (K.y - q[1]) * .012 - MZ); else pos.push(x - MX, h, y - MZ);
            uv.push(i * salto * .5, j < 0 ? topo : h);
        }
        const L = colunas + 1;
        for (let j = 0; j <= FILAS; j++) for (let i = 0; i < colunas; i++) { const a = j * L + i; idx.push(a, a + 1, a + L, a + 1, a + L + 1, a + L); }
        const rocha = new T.BufferGeometry();
        rocha.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
        rocha.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
        rocha.setIndex(idx);
        rocha.computeVertexNormals();
        const daRocha = new T.MeshLambertMaterial({ side: T.DoubleSide });
        daRocha.onBeforeCompile = s => {
            A.comAbismo(s, U);
            Object.assign(s.uniforms, { noite: U.noite });
            s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vR;varying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=uv;vQ=position;');
            s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
                varying vec2 vR;varying vec3 vQ;uniform float noite;
                float hq(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
                float rq(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y);}
                float altoDaRocha(vec2 q){return rq(q*vec2(.9,2.2))*.55+rq(q*vec2(2.3,6.)+7.)*.28+rq(q*vec2(6.,15.)+3.)*.17;}`)
                .replace('#include <color_fragment>', `
                float px=max(length(fwidth(vR)),.0005),perto=1.-smoothstep(.03,.22,px);
                float torto=rq(vR*vec2(.16,.3))*2.4,camada=vR.y*.62+torto,faixa=rq(vec2(camada*2.1,vR.x*.03)),fina=rq(vec2(camada*8.5,vR.x*.11));
                vec3 pedra=mix(vec3(.36,.15,.065),vec3(.56,.29,.125),faixa);pedra=mix(pedra,vec3(.7,.45,.24),smoothstep(.62,.95,fina)*.6);pedra=mix(pedra,vec3(.2,.08,.05),smoothstep(.7,1.,rq(vec2(camada*1.3+5.,vR.x*.05)))*.7);
                float al=altoDaRocha(vR);pedra*=.62+.72*al;pedra*=1.-.22*smoothstep(.6,.9,rq(vR*vec2(.9,.35)+11.));
                // Fachadas talhadas na rocha: portas e janelas em bairros, nos níveis onde se mora.
                vec2 cel=vec2(vR.x/.21,vR.y/.27),ci=floor(cel),cf=fract(cel);float gente=smoothstep(.56,.64,rq(vec2(vR.x*.17,vR.y*.42+4.)))*smoothstep(2.3,1.4,vR.y)*smoothstep(-20.,-13.,vR.y),sorte=hq(ci+3.);
                float bj=max(px*6.,.05),jan=smoothstep(.17+bj,.17-bj,abs(cf.x-.5))*smoothstep(.3+bj,.3-bj,abs(cf.y-.46))*step(.58,sorte)*gente,umbral=smoothstep(.26+bj,.26-bj,abs(cf.x-.5))*smoothstep(.39+bj,.39-bj,abs(cf.y-.46))*step(.58,sorte)*gente;
                float some=1.-smoothstep(.025,.075,px);pedra=mix(pedra,vec3(.66,.47,.29),umbral*.8*some);pedra=mix(pedra,vec3(.035,.022,.02),jan*some);
                diffuseColor.rgb=pedra;`)
                .replace('#include <normal_fragment_maps>', `
                float e=max(px,.02);vec2 dn=vec2(altoDaRocha(vR+vec2(e,0.))-al,altoDaRocha(vR+vec2(0.,e))-al)/e;
                vec3 lx=normalize(dFdx(vQ)*dFdy(vR.y)-dFdy(vQ)*dFdx(vR.y)+1e-6);normal=normalize(normal-(viewMatrix*vec4(lx*dn.x*sign(dFdx(vR.x)*dFdy(vR.y)-dFdy(vR.x)*dFdx(vR.y)+1e-9)+vec3(0.,dn.y,0.),0.)).xyz*.16*(1.-smoothstep(.1,.6,px)));`)
                .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(1.,.5,.17)*jan*step(.62,sorte)*mix(.5,2.6,smoothstep(.1,.9,noite))*some+vec3(1.,.5,.2)*gente*.05*(1.-some)*(.3+noite);');
        };
        const parede = new T.Mesh(rocha, daRocha);
        parede.castShadow = parede.receiveShadow = true;
        g.add(parede);

        // ---------- o abismo: portais acesos lá embaixo e névoa em camadas
        const RUIDO = 'float hq(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}float rq(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y);}';
        const plano = (h, frag, ordem) => {
            const m = new T.Mesh(new T.PlaneGeometry(92, 84).rotateX(-Math.PI / 2).translate(K.x + 4 - MX, h, K.y - MZ), new T.ShaderMaterial({ uniforms: { tempo: U.tempo, ceu: U.ceu, sol: U.sol, noite: U.noite }, transparent: true, depthWrite: false, vertexShader: 'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 q;uniform float tempo,noite;uniform vec3 ceu,sol;${RUIDO}void main(){${frag}}` }));
            m.renderOrder = ordem; g.add(m);
            return m;
        };
        const cx = (K.x - MX).toFixed(1), cz = (K.y - MZ).toFixed(1);
        plano(K.fundo + .5, `vec2 p=q-vec2(${cx},${cz});float l=0.;vec3 c=vec3(0.);for(int i=0;i<6;i++){float f=float(i);vec2 o=vec2(sin(f*2.4+1.)*(5.+f*2.2),cos(f*2.4+1.)*(4.+f*1.7));float d=length(p-o);float anel=exp(-pow((d-1.5)*1.6,2.))*(.7+.3*sin(atan(p.y-o.y,p.x-o.x)*3.+tempo*1.4+f*2.));c+=mix(vec3(.25,.75,1.),vec3(.7,.35,1.),fract(f*.37))*(anel*1.7+exp(-d*.3)*1.1);}c=c/(1.+dot(c,vec3(.6)));gl_FragColor=vec4(vec3(.008,.012,.02)+c*mix(.3,.6,noite),1.);`, 0);
        for (const [i, h] of [-34, -27, -20.5, -15].entries()) plano(h, `vec2 p=q*.07+${i}.7;float n=rq(p*1.3+vec2(tempo*.012,-tempo*.008))*.6+rq(p*3.1-vec2(tempo*.02,tempo*.01))*.4;gl_FragColor=vec4(vec3(.01,.014,.02)+ceu*vec3(.02,.03,.036)+sol*vec3(.012,.008,.005),smoothstep(.34,.8,n)*${[.6, .45, .32, .18][i]});`, 2 + i);

        // ---------- a cidade: chega depois do mapa, para não atrasar a abertura. Até lá valem as marcas de sempre.
        const doLugar = new Map();
        espera.then(pronta => {
            if (!pronta) return;
            const erguer = c => {
                const q = new T.BufferGeometry();
                for (const [n, v, k, norma] of [['position', c.pos, 3], ['normal', c.nor, 4, true], ['cor', c.cor, 4, true]]) q.setAttribute(n, new T.BufferAttribute(v, k, norma));
                q.setAttribute('jan', new T.BufferAttribute(Float32Array.from(c.jan, v => v / 64), 2));
                q.setIndex(new T.BufferAttribute(new Uint32Array(c.idx), 1));
                return q;
            };
            const por = (c, x, h, y) => { const m = new T.Mesh(erguer(c), material); m.position.set(x - MX, h, y - MZ); m.castShadow = !leve || c === pronta.mega; m.receiveShadow = true; g.add(m); return m; };
            por(pronta.mega, K.x, 0, K.y);
            por(pronta.casario, K.x, 0, K.y);
            for (const [chave, c] of Object.entries(pronta.casas)) doLugar.set(chave, l => { const m = por(c, l.x, l.h, l.y), perto = l.perto3d; l.sumir?.(true); l.sumir = some => { m.visible = !some; }; m.visible = !perto; });
            // Quem anda no mapa e cai dentro do vão pisa na ponte mais perto.
            C.piso = (x, y) => {
                if (F.vao(x, y) < 0) return C.alturaEm(x, y);
                let m = [9, C.alturaEm(x, y)];
                for (const p of pronta.caminhos) for (let i = 0; i < p.length; i++) { const d = Math.hypot(p[i][0] - x, p[i][1] - y); if (d < m[0]) m = [d, p[i][2]]; }
                return m[1];
            };
            for (const l of lugares) doLugar.get(l.chave)?.(l);
            C.sujar();
        });
    };
})();
