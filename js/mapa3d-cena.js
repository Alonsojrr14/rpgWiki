// A cena do mapa em 3D: chão, água, luz, câmera e gestos. Não sabe nada de reinos nem de painel: isso fica em pagina-mapa-3d.js.
// O mundo mede o mesmo que o mapa, com o meio no zero: x = mapa.x - 512, z = mapa.y - 384.
(function () {
    const A = window.Aedros, T = window.TRES, F = A.FORMA_3D;
    const { PI, sin, cos, min, max, abs, hypot, floor, exp, log, tan, atan2, sqrt } = Math;
    const { L, C, W, N, liso } = F;
    const MX = L / 2, MZ = C / 2;

    const RUIDO = `float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
        float rr(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}`;
    const FUROS = 3;

    A.cena3D = ({ tela, calmo, leve }) => {
        let R;
        try { R = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' }); } catch { return null; }
        R.shadowMap.enabled = true;
        R.shadowMap.type = T.PCFShadowMap;
        R.shadowMap.autoUpdate = false;
        R.toneMapping = T.ACESFilmicToneMapping;
        const cena = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, 1, 6000);
        cena.fog = new T.Fog(0xffffff, 900, 4200);
        const emCima = new T.Group(), embaixo = new T.Group();
        embaixo.visible = false;
        cena.add(emCima, embaixo);
        const U = {
            tempo: { value: 0 }, noite: { value: 0 }, esc: { value: 1 }, dist: { value: 900 }, sol: { value: new T.Color() }, dir: { value: new T.Vector3(0, 1, 0) }, ceu: { value: new T.Color() }, nevoa: { value: new T.Color() },
            pertoNevoa: { value: 900 }, longeNevoa: { value: 4200 }, faixas: { value: 0 }, tFaixas: { value: null }, tVao: { value: null }, vao: { value: new T.Vector4(0, 0, 1, 1) }, tEscolha: { value: null }, escolha: { value: 0 },
            furos: { value: Array.from({ length: FUROS }, () => new T.Vector3(0, 0, 0)) }
        };
        const mundo = { superficie: null, subterraneo: null };
        let nivel = 'superficie';

        // ---------- texturas
        const doMapa = (img, cor = true) => { const t = new T.Texture(img); t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 8; if (cor) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; };
        const deDados = (d, w, h) => { const t = new T.DataTexture(d, w, h, T.RGBAFormat, T.UnsignedByteType); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; };

        // Para onde o chão aponta em cada ponto, e quanto o fundo dos vales escurece.
        function virar(H, extra) {
            const d = new Uint8Array(W * N * 4), baixo = new Float32Array(W * N), meio = new Float32Array(W * N), RAIO = 4;
            for (let y = 0; y < N; y++) { let s = 0; for (let x = -RAIO; x < W; x++) { s += H[y * W + min(L, x + RAIO)]; if (x > RAIO) s -= H[y * W + x - RAIO - 1]; if (x >= 0) meio[y * W + x] = s / (RAIO + 1 + min(x, RAIO)); } }
            for (let x = 0; x < W; x++) { let s = 0; for (let y = -RAIO; y < N; y++) { s += meio[min(C, y + RAIO) * W + x]; if (y > RAIO) s -= meio[(y - RAIO - 1) * W + x]; if (y >= 0) baixo[y * W + x] = s / (RAIO + 1 + min(y, RAIO)); } }
            for (let y = 0; y < N; y++) for (let x = 0; x < W; x++) {
                const o = y * W + x, gx = (H[o + (x < L ? 1 : 0)] - H[o - (x ? 1 : 0)]) / 2, gz = (H[o + (y < C ? W : 0)] - H[o - (y ? W : 0)]) / 2, n = 1 / sqrt(gx * gx + gz * gz + 1);
                d[o * 4] = 128 - gx * n * 127;
                d[o * 4 + 1] = 128 - gz * n * 127;
                d[o * 4 + 2] = 255 * max(.3, min(1, .97 - (baixo[o] - H[o]) * .13));
                d[o * 4 + 3] = extra ? extra[o] : 0;
            }
            return deDados(d, W, N);
        }

        // ---------- chão
        const PINTURA = {
            superficie: `
                vec4 pd=texture2D(tPedra,uG);float ladeira=1.-nM.y;
                c*=mix(1.,.76+.48*(.5*r1+.5*r2),perto);
                vec3 pr=pd.rgb*pd.rgb*(.62+.62*rr(vec2(q.x*.8+q.y*.5,vM.y*2.6+r1*2.)))*mix(.92,.8+.4*r2,perto);
                c=mix(c,pr,pd.a*smoothstep(.02,.17,ladeira+(r1-.5)*.1));
                c=mix(c,vec3(.80,.86,.93),forma.a*smoothstep(.62,.3,ladeira+(r1-.5)*.2));
                float rocha=smoothstep(-6.5,-2.5,noVao+(r1-.5)*2.6);c=mix(c,mix(vec3(.47,.24,.1),vec3(.66,.4,.19),rr(q*.7)*.6+r2*.4),rocha);
                vec4 fx=texture2D(tFaixas,uv);c=mix(c,fx.rgb,fx.a*.62*faixas);
                float nuvem=smoothstep(.42,.72,rr(q/118.+vec2(tempo*.014,tempo*.005))*.62+rr(q/43.+vec2(tempo*.02,3.))*.38);
                c*=1.-.24*nuvem*(1.-noite)*smoothstep(8.,60.,dist);`,
            subterraneo: `
                vec4 pd=texture2D(tPedra,uG);
                c*=mix(1.,.72+.56*(.5*r1+.5*r2),perto);
                float alto=smoothstep(1.2,5.,vM.y);c=mix(c,c*vec3(.62,.72,.9)+vec3(.006,.009,.015),alto*.6);
                float brasa=pd.r*(.62+.38*sin(tempo*.9+r1*9.+rr(q*.4)*12.));float agua=pd.g;
                vec2 qa=q*1.5+vec2(tempo*.25,tempo*.12);float br=smoothstep(.72,.95,rr(qa)*.55+rr(qa*2.3-tempo*.2)*.45);
                c=mix(c,c*1.15+vec3(.05,.16,.17)*br,agua);
                acende=c*(.42+agua*.35)*(1.-alto*.55)+vec3(1.,.26,.05)*brasa*(.5+1.1*c.r)*1.5;`
        };
        function materialDoChao(qual, tex, planta) {
            const m = new T.MeshLambertMaterial();
            const proprios = { tChao: { value: tex.chao }, tForma: { value: tex.forma }, tPedra: { value: tex.pedra }, tPlanta: { value: planta?.tex || null }, onde: { value: planta?.onde || new T.Vector4() } };
            m.userData.uniformes = proprios;
            m.onBeforeCompile = s => {
                Object.assign(s.uniforms, U, proprios);
                s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=position;');
                s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
                    varying vec3 vM;uniform sampler2D tChao,tForma,tPedra,tFaixas,tEscolha,tPlanta,tVao;uniform vec4 vao;uniform float tempo,noite,faixas,escolha,dist;uniform vec3 furos[${FUROS}];uniform vec4 onde;${RUIDO}`)
                    .replace('#include <map_fragment>', `
                    vec2 q=vM.xz,uv=(q+vec2(${MX}.,${MZ}.))/vec2(${L}.,${C}.),uG=(q+vec2(${MX}.5,${MZ}.5))/vec2(${W}.,${N}.);
                    ${planta ? '' : `for(int i=0;i<${FUROS};i++)if(distance(q,furos[i].xy)<furos[i].z)discard;`}
                    ${qual === 'superficie' ? `vec2 uv2=(q+vec2(${MX}.,${MZ}.)-vao.xy)/vao.zw;float noVao=uv2.x>0.&&uv2.y>0.&&uv2.x<1.&&uv2.y<1.?(texture2D(tVao,uv2).r*255.-128.)/15.:-9.;if(noVao>0.)discard;` : ''}
                    float px=length(fwidth(q));float perto=smoothstep(1.1,.12,px);
                    float r1=rr(q*1.9),r2=mix(.5,rr(q*7.3),smoothstep(.4,.05,px));float r3=mix(.5,rr(q*31.)*.6+rr(q*83.)*.4,smoothstep(.06,.008,px));
                    vec4 forma=texture2D(tForma,uG);
                    vec3 nM=vec3(forma.x*2.-1.004,0.,forma.y*2.-1.004);
                    ${planta ? 'nM=normalize(cross(dFdx(vM),dFdy(vM)));if(nM.y<0.)nM=-nM;nM=mix(nM,vec3(0.,1.,0.),.5);' : 'nM.xz+=(vec2(rr(q*2.7),rr(q*2.7+31.))-.5)*.34*perto*smoothstep(.02,.3,length(nM.xz));nM.y=sqrt(max(.03,1.-dot(nM.xz,nM.xz)));'}
                    vec3 c=texture2D(tChao,uv).rgb,acende=vec3(0.);
                    ${PINTURA[qual]}
                    c*=forma.z*(.78+.44*r3);
                    ${planta ? 'vec4 pt=texture2D(tPlanta,(q-onde.xy)/onde.z*.5+.5);c=mix(c,pt.rgb*(.9+.2*r2),pt.a);acende*=max(0.,1.-pt.a*1.15);' : ''}
                    float es=texture2D(tEscolha,uv).a*escolha;c=mix(c,c*1.28+vec3(.05,.036,.012),es);
                    diffuseColor.rgb=c;`)
                    .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize((viewMatrix*vec4(nM,0.)).xyz);vec3 nonPerturbedNormal=normal;')
                    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=acende;');
            };
            m.customProgramCacheKey = () => `chao-${qual}-${Boolean(planta)}`;
            return m;
        }

        // O chão em quadros de 128: serra em malha fina, planície em malha larga, e tudo pela metade quando longe.
        function malhaDoChao(H, material, pai, serve, passoDe, fura) {
            const quadros = [], TILE = 32, GRUPO = 128;
            for (let gy = 0; gy < C; gy += GRUPO) for (let gx = 0; gx < L; gx += GRUPO) {
                const pos = [], fino = [], largo = [];
                let alto = 0;
                for (let ty = gy; ty < gy + GRUPO; ty += TILE) for (let tx = gx; tx < gx + GRUPO; tx += TILE) {
                    if (!serve(tx, ty, TILE)) continue;
                    const p = passoDe(tx, ty, TILE), n = TILE / p, base = pos.length / 3, em = (i, j) => base + j * (n + 1) + i, oco = (i, j) => fura && fura(tx + i * p, ty + j * p);
                    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = tx + i * p, y = ty + j * p, h = H[y * W + x]; alto = max(alto, h); pos.push(x - MX, h, y - MZ); }
                    const tecer = (idx, k) => { for (let j = 0; j < n; j += k) for (let i = 0; i < n; i += k) { if (oco(i, j) && oco(i + k, j) && oco(i, j + k) && oco(i + k, j + k)) continue; const [a, b, c, d] = [em(i, j), em(i + k, j), em(i, j + k), em(i + k, j + k)]; if ((i / k + j / k) % 2) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b); } };
                    tecer(fino, 1);
                    tecer(largo, n >= 16 ? 2 : 1);
                    // Barra que desce na beira de cada quadro, para a emenda entre malhas diferentes não abrir fresta.
                    const beira = [...Array.from({ length: n }, (_, i) => em(i, 0)), ...Array.from({ length: n }, (_, j) => em(n, j)), ...Array.from({ length: n }, (_, i) => em(n - i, n)), ...Array.from({ length: n + 1 }, (_, j) => em(0, n - j))];
                    const b0 = pos.length / 3;
                    for (const v of beira) pos.push(pos[v * 3], pos[v * 3 + 1] - 1.6, pos[v * 3 + 2]);
                    for (let i = 0; i + 1 < beira.length; i++) for (const idx of [fino, largo]) idx.push(beira[i], beira[i + 1], b0 + i, beira[i + 1], b0 + i + 1, b0 + i);
                }
                if (!pos.length) continue;
                const atributo = new T.BufferAttribute(new Float32Array(pos), 3);
                const [gf, gl] = [fino, largo].map(idx => { const g = new T.BufferGeometry(); g.setAttribute('position', atributo); g.setIndex(new T.BufferAttribute(new Uint32Array(idx), 1)); return g; });
                gf.computeBoundingSphere();
                gl.boundingSphere = gf.boundingSphere;
                const m = new T.Mesh(gf, material);
                m.castShadow = m.receiveShadow = true;
                m.matrixAutoUpdate = false;
                pai.add(m);
                quadros.push({ m, gf, gl, c: gf.boundingSphere.center });
            }
            return quadros;
        }

        // ---------- mar
        const FIM = `
            #include <tonemapping_fragment>
            #include <colorspace_fragment>`;
        const NEVOA = 'float dn=length(vP);cor=mix(cor,nevoa,smoothstep(pertoNevoa,longeNevoa,dn));';
        const marinho = (tChao, tCosta) => new T.ShaderMaterial({
            uniforms: { ...U, tChao: { value: tChao }, tCosta: { value: tCosta } },
            vertexShader: 'varying vec3 vM,vP;void main(){vM=(modelMatrix*vec4(position,1.)).xyz;vec4 p=viewMatrix*vec4(vM,1.);vP=p.xyz;gl_Position=projectionMatrix*p;}',
            fragmentShader: `varying vec3 vM,vP;uniform sampler2D tChao,tCosta;uniform float tempo,noite,pertoNevoa,longeNevoa,dist;uniform vec3 sol,dir,ceu,nevoa;${RUIDO}
                void main(){vec2 q=vM.xz,uv=(q+vec2(${MX}.,${MZ}.))/vec2(${L}.,${C}.),b=min(uv,1.-uv)*vec2(${L}.,${C}.);
                float dentro=smoothstep(0.,46.,min(b.x,b.y));float sd=dentro>0.?(texture2D(tCosta,(q+vec2(${MX}.5,${MZ}.5))/vec2(${W}.,${N}.)).r*255.-128.)/7.:-18.;
                if(sd>1.5)discard;
                vec3 fundo=mix(vec3(.0072,.027,.05),vec3(.012,.045,.075),rr(q/140.)),c=mix(fundo,texture2D(tChao,clamp(uv,0.,1.)).rgb,dentro);
                float px=length(fwidth(q)),fino=smoothstep(2.4,.3,px);
                vec2 a=q*.55+vec2(tempo*.34,tempo*.21),d=q*1.7-vec2(tempo*.5,-tempo*.33);float e=.35;
                float o0=rr(a)*.6+rr(d)*.4*fino,ox=rr(a+vec2(e,0.))*.6+rr(d+vec2(e*2.,0.))*.4*fino,oz=rr(a+vec2(0.,e))*.6+rr(d+vec2(0.,e*2.))*.4*fino;
                float onda=.2*mix(.12,1.,fino);vec3 n=normalize(vec3((o0-ox)*onda,1.,(o0-oz)*onda)),v=normalize(cameraPosition-vM),h=normalize(v+dir);
                vec3 cor=c*(ceu*.62+sol*max(dot(n,dir),0.)*.36);
                float raso=pow(1.-max(dot(n,v),0.),4.);cor=mix(cor,nevoa*.75,raso*.5);
                cor+=sol*pow(max(dot(n,h),0.),420.)*.16*(1.-noite*.2)*mix(.05,1.,fino*fino);
                float mare=sin(sd*2.1+tempo*.8+rr(q*.35)*7.);cor+=(ceu*.4+sol*.18)*smoothstep(.86,1.,mare)*smoothstep(-6.,-.3,sd)*.34*fino;
                cor+=(ceu*.5+sol*.22)*smoothstep(-.75,-.05,sd+rr(q*2.+tempo*.3)*.3)*.42*smoothstep(1.4,.2,sd);
                ${NEVOA}
                gl_FragColor=vec4(cor,1.);${FIM}}`
        });

        // ---------- fitas: estrada, fronteira, rota, túnel e rio
        // linhas: listas de [x, y, altura?] do mapa. A largura acompanha a distância, para a linha não sumir nem engrossar.
        const materiais = new Map();
        function tinta({ cor = '#ffffff', larg = .3, traco = null, alfa = 1, longe = 0, agua = false, anda = 0, acesa = 0 }) {
            const k = JSON.stringify([cor, larg, traco, alfa, longe, agua, anda, acesa]);
            if (!materiais.has(k)) materiais.set(k, new T.ShaderMaterial({
                transparent: true, depthWrite: false, side: T.DoubleSide,
                uniforms: { ...U, cor: { value: new T.Color(cor) }, larg: { value: larg }, traco: { value: new T.Vector2(...(traco || [0, 1])) }, alfa: { value: alfa }, longe: { value: longe }, anda: { value: anda }, acesa: { value: acesa } },
                vertexShader: `attribute vec3 lado;varying vec3 vP;varying vec2 vT;varying vec3 vM;uniform float larg,dist,longe;
                    void main(){float w=${agua ? 'length(lado.xy)' : 'larg*max(1.,dist*.0052)'};vec2 l=${agua ? 'lado.xy' : 'lado.xy*w'};vec3 p=position;p.xz+=l;vM=p;vT=vec2(lado.z,sign(dot(lado.xy,vec2(1.,.0137))));
                    vec4 m=viewMatrix*modelMatrix*vec4(p,1.);vP=m.xyz;m.xyz*=1.-min(.02,${agua ? '.0006' : '.0022+.35*w/max(1.,-m.z)'});gl_Position=projectionMatrix*m;}`,
                fragmentShader: `varying vec3 vP;varying vec2 vT;varying vec3 vM;uniform vec3 cor,sol,ceu,nevoa;uniform vec2 traco;uniform float alfa,tempo,noite,pertoNevoa,longeNevoa,dist,longe,anda,acesa,larg;uniform vec3 furos[${FUROS}];${RUIDO}
                    void main(){${agua ? '' : `for(int i=0;i<${FUROS};i++)if(distance(vM.xz,furos[i].xy)<furos[i].z*.73)discard;`}float esc=max(1.,dist*.0052);vec3 c=cor;float a=alfa;
                    ${agua ? 'float f=rr(vec2(vM.x*2.2,vM.z*2.2)+tempo*.4)*.6+rr(vec2(vT.x*3.-tempo*1.6,vM.x*4.))*.4;c*=.82+.5*f;c*=ceu*.62+sol*.3;c+=sol*smoothstep(.76,.95,f)*.1;'
                        : 'if(traco.x>0.){float t=fract(vT.x/(traco.x*esc)-tempo*anda);float s=fwidth(vT.x/(traco.x*esc));a*=smoothstep(0.,s+.02,t)*smoothstep(traco.y+s,traco.y-.02,t);}c*=mix(mix(vec3(1.),ceu*.5+sol*.22,.75),vec3(1.),acesa);if(longe>0.)a*=smoothstep(longe,longe*.6,dist);'}
                    if(a<.02)discard;vec3 cor=c;${NEVOA}gl_FragColor=vec4(cor,a);${FIM}}`
            }));
            return materiais.get(k);
        }
        function fita(linhas, estilo, alturaEm, sobe = .07) {
            const pos = [], lado = [], idx = [];
            for (const linha of linhas) {
                const p = [];
                const passo = estilo.passo || .9;
                linha.forEach((q, i) => {
                    if (!i || estilo.agua) { p.push(q); return; }
                    const a = linha[i - 1], n = max(1, Math.ceil(hypot(q[0] - a[0], q[1] - a[1]) / passo));
                    for (let k = 1; k <= n; k++) p.push(a.map((v, j) => v + (q[j] - v) * k / n));
                });
                if (p.length < 2) continue;
                let t = 0;
                p.forEach((q, i) => {
                    const a = p[max(0, i - 1)], b = p[min(p.length - 1, i + 1)], d = hypot(b[0] - a[0], b[1] - a[1]) || 1, w = estilo.agua ? q[2] * .55 : .5, nx = -(b[1] - a[1]) / d * w, nz = (b[0] - a[0]) / d * w;
                    if (i) t += hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]);
                    const h = (estilo.agua ? q[3] : q.length > 2 ? q[2] : alturaEm(q[0], q[1])) + sobe, v = pos.length / 3;
                    pos.push(q[0] - MX, h, q[1] - MZ, q[0] - MX, h, q[1] - MZ);
                    lado.push(nx, nz, t, -nx, -nz, t);
                    if (i) idx.push(v - 2, v - 1, v, v - 1, v + 1, v);
                });
            }
            if (!idx.length) return new T.Group();
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
            g.setAttribute('lado', new T.BufferAttribute(new Float32Array(lado), 3));
            g.setIndex(idx);
            const m = new T.Mesh(g, tinta(estilo));
            m.renderOrder = estilo.ordem || 1;
            return m;
        }

        // ---------- peças repetidas
        const LUZES = m => {
            m.onBeforeCompile = s => {
                Object.assign(s.uniforms, U);
                s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float luz;varying float vLuz;uniform float esc;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvLuz=luz;${m.userData.cresce ? 'transformed*=esc;' : ''}`);
                s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLuz;uniform float noite;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*(vLuz<0.?-vLuz*(.12+noite*2.2):vLuz);');
            };
            m.customProgramCacheKey = () => `peca-${Boolean(m.userData.cresce)}`;
            return m;
        };
        const daPeca = LUZES(new T.MeshLambertMaterial({ vertexColors: true }));
        // As folhas das árvores prontas: a mesma luz dos dois lados, senão metade da copa fica preta.
        const daFolha = A.FOTOS_DO_MAPA ? LUZES(new T.MeshLambertMaterial({ vertexColors: true, map: A.FOTOS_DO_MAPA.folhas, alphaTest: .35, side: T.DoubleSide })) : daPeca;
        if (A.FOTOS_DO_MAPA) { const antes = daFolha.onBeforeCompile; daFolha.onBeforeCompile = s => { antes(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }; daFolha.customProgramCacheKey = () => 'folha'; }
        const daMarca = new T.MeshLambertMaterial({ vertexColors: true });
        daMarca.userData.cresce = true;
        LUZES(daMarca);
        const O = { m: new T.Matrix4(), p: new T.Vector3(), q: new T.Quaternion(), s: new T.Vector3(), y: new T.Vector3(0, 1, 0), c: new T.Color() };
        const postar = (I, i, x, y, z, giro, sx, sy = sx) => { O.m.compose(O.p.set(x, y, z), O.q.setFromAxisAngle(O.y, giro), O.s.set(sx, sy, sx)); I.setMatrixAt(i, O.m); };
        const repetir = (geometria, lista, { material = geometria.userData.folha ? daFolha : daPeca, pai, sombra = true, tom } = {}) => {
            const I = new T.InstancedMesh(geometria, material, lista.length);
            lista.forEach((c, i) => { postar(I, i, c.x - MX, c.h, c.y - MZ, c.giro || 0, c.t, c.alto || c.t); if (tom) I.setColorAt(i, tom(c, O.c)); });
            I.castShadow = sombra;
            I.receiveShadow = true;
            I.computeBoundingSphere();
            pai?.add(I);
            return I;
        };

        // ---------- céu e horas
        const HORAS = {
            amanhecer: { az: -.2, el: .3, sol: '#ffd3a6', f: 3.5, ceu: '#a9bde0', chao: '#8f8066', amb: 1.75, alto: '#4a74b4', baixo: '#efcdb4', noite: .2, exp: .95 },
            dia: { az: -2.3, el: .84, sol: '#fff1d6', f: 2.9, ceu: '#cfe0f5', chao: '#a59a78', amb: 1.75, alto: '#2f69b0', baixo: '#bfd6e2', noite: 0, exp: .92 },
            entardecer: { az: 2.8, el: .3, sol: '#ffb877', f: 4.2, ceu: '#9fa6d2', chao: '#94775c', amb: 1.5, alto: '#2c3f7a', baixo: '#e2a272', noite: .45, exp: 1 },
            noite: { az: -2.0, el: .8, sol: '#9ab4ea', f: 1.7, ceu: '#5b6c9c', chao: '#35343a', amb: 1.75, alto: '#03060f', baixo: '#131d33', noite: 1, exp: 1.2 },
            embaixo: { az: -2.2, el: 1.02, sol: '#b9c4ea', f: 1.5, ceu: '#6a6f96', chao: '#4a3a44', amb: 1.4, alto: '#030306', baixo: '#07080f', noite: 1, exp: 1.15 }
        };
        const E = Object.fromEntries(Object.entries(HORAS).map(([k, h]) => [k, Object.fromEntries(Object.entries(h).map(([c, v]) => [c, typeof v === 'string' ? new T.Color(v) : v]))]));
        const sol = new T.DirectionalLight(0xffffff, 3), amb = new T.HemisphereLight(0xffffff, 0x888888, 1);
        sol.castShadow = true;
        sol.shadow.mapSize.setScalar(leve ? 2048 : 4096);
        sol.shadow.bias = -.0006;
        cena.add(sol, sol.target, amb);
        const uCeu = { alto: { value: new T.Color() }, baixo: { value: new T.Color() }, lua: { value: new T.Vector3(.5, 0, 0) } };
        const ceu = new T.Mesh(new T.SphereGeometry(5200, 32, 20), new T.ShaderMaterial({
            side: T.BackSide, depthWrite: false, uniforms: { ...U, ...uCeu }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
            fragmentShader: `varying vec3 d;uniform vec3 alto,baixo,dir,sol,lua;uniform float noite,tempo;${RUIDO}
                void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(baixo,alto,pow(smoothstep(0.,.6,y),.6));float s=max(dot(v,dir),0.);
                c+=sol*(1.-noite)*.2*(pow(s,9.)*.3+smoothstep(.9993,.9996,s)*8.);
                if(lua.y>.5){float e=smoothstep(.45,1.,noite)*smoothstep(.02,.2,v.y);vec2 g=vec2(atan(v.z,v.x)*90.,v.y*150.),i=floor(g);float r=hh(i);c+=e*step(.982,r)*smoothstep(.4,0.,length(fract(g)-.5))*(.6+.4*sin(tempo*2.+r*900.))*vec3(1.6,1.8,2.);
                vec3 x=normalize(cross(vec3(0.,1.,0.),dir)),w=cross(dir,x);vec2 l=vec2(dot(v,x),dot(v,w))/.045;float r2=dot(l,l);
                if(r2<1.&&s>0.){float b=sqrt(1.-l.y*l.y)*cos(lua.x*6.28318);float claro=lua.x<.5?smoothstep(-.06,.06,-l.x-b):smoothstep(-.06,.06,l.x-b);c+=e*(claro*vec3(1.5,1.45,1.25)*(.75+.35*rr(l*3.+4.))+.03);}}
                gl_FragColor=vec4(c,1.);${FIM}}`
        }));
        ceu.frustumCulled = false;
        ceu.renderOrder = -5;
        cena.add(ceu);
        let hora = 'dia', agora = null, de = null, passagem = 1;
        const alvoDaHora = () => E[nivel === 'subterraneo' ? 'embaixo' : hora];
        function aplicar(h) {
            U.dir.value.set(cos(h.el) * cos(h.az), sin(h.el), cos(h.el) * sin(h.az));
            sol.color.copy(h.sol); sol.intensity = h.f;
            amb.color.copy(h.ceu); amb.groundColor.copy(h.chao); amb.intensity = h.amb;
            uCeu.alto.value.copy(h.alto); uCeu.baixo.value.copy(h.baixo);
            U.sol.value.copy(h.sol).multiplyScalar(h.f); U.ceu.value.copy(h.ceu).multiplyScalar(h.amb);
            U.nevoa.value.copy(h.baixo).lerp(h.alto, .22);
            cena.fog.color.copy(U.nevoa.value);
            U.noite.value = h.noite;
            R.toneMappingExposure = h.exp;
            sombra.suja = true;
            agora = h;
        }
        function mudarHora(k, jaja) {
            if (k) hora = k;
            if (!agora || calmo || jaja) { passagem = 1; return aplicar(alvoDaHora()); }
            de = agora;
            passagem = 0;
        }
        function passarHora(dt) {
            if (passagem >= 1) return;
            passagem = min(1, passagem + dt / 1.6);
            const b = alvoDaHora(), t = liso(0, 1, passagem), h = {};
            for (const k in b) h[k] = b[k].isColor ? de[k].clone().lerp(b[k], t) : de[k] + (b[k] - de[k]) * t;
            aplicar(h);
        }

        // A sombra é tirada uma vez e guardada: só refaz quando a hora muda ou a câmera vai para outro canto.
        const sombra = { suja: true, x: 1e9, z: 1e9, meia: 0, espera: 0 };
        function sombrear(dt) {
            const d = ctl.getDistance(), alvo = ctl.target, meia = max(5, min(620, d * (cam.aspect > 1 ? 1.15 : 1)));
            const longe = hypot(alvo.x - sombra.x, alvo.z - sombra.z) > sombra.meia * .4 || meia > sombra.meia * 1.25 || meia < sombra.meia * .5;
            sombra.espera -= dt;
            if (!(sombra.suja || longe) || sombra.espera > 0) return;
            Object.assign(sombra, { suja: false, x: alvo.x, z: alvo.z, meia, espera: voo ? .5 : .12 });
            const c = sol.shadow.camera, folga = meia * 1.25;
            sol.target.position.set(alvo.x, 0, alvo.z);
            sol.target.updateMatrixWorld();
            sol.position.copy(sol.target.position).addScaledVector(U.dir.value, meia * 2 + 60);
            Object.assign(c, { left: -folga, right: folga, top: folga, bottom: -folga, near: 1, far: meia * 4.5 + 120 });
            c.updateProjectionMatrix();
            sol.shadow.normalBias = folga / sol.shadow.mapSize.x * 3;
            R.shadowMap.needsUpdate = true;
        }

        // ---------- câmera: um dedo anda, dois aproximam e torcem para girar
        const ctl = new T.OrbitControls(cam, tela);
        Object.assign(ctl, { enableDamping: !calmo, dampingFactor: .08, minDistance: 1.4, maxDistance: 1900, maxPolarAngle: 1.45, screenSpacePanning: false, rotateSpeed: .55, zoomSpeed: 1, zoomToCursor: true });
        ctl.mouseButtons = { LEFT: T.MOUSE.PAN, MIDDLE: T.MOUSE.DOLLY, RIGHT: T.MOUSE.ROTATE };
        ctl.touches = { ONE: T.TOUCH.PAN, TWO: T.TOUCH.DOLLY_ROTATE };
        const dedos = new Map();
        let torcao = null;
        tela.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { dedos.set(e.pointerId, [e.clientX, e.clientY]); torcao = null; } });
        window.addEventListener('pointermove', e => {
            if (!dedos.has(e.pointerId)) return;
            dedos.set(e.pointerId, [e.clientX, e.clientY]);
            if (dedos.size !== 2) return;
            const [p, q] = [...dedos.values()], g = atan2(q[1] - p[1], q[0] - p[0]);
            if (torcao !== null) { const d = atan2(sin(g - torcao), cos(g - torcao)); cam.position.sub(ctl.target).applyAxisAngle(O.y, d).add(ctl.target); }
            torcao = g;
        });
        for (const n of ['pointerup', 'pointercancel']) window.addEventListener(n, e => { dedos.delete(e.pointerId); torcao = null; });

        // No vão de Edimos o chão é a plataforma, e perto dela a câmera pousa na altura dela, não na borda.
        const suspensos = [];
        const alturaEm = (x, y) => {
            if (nivel === 'superficie' && suspensos.length && F.vao(x, y) > 0) for (const l of suspensos) { const d = hypot(x - l.x, y - l.y) / l.r; if (d < 1.4) return l.h + (doChao(x, y) - l.h) * F.liso(1, 1.4, d); }
            return doChao(x, y);
        };
        const doChao = (x, y) => { const m = mundo[nivel]; return m && x > 0 && y > 0 && x < L && y < C ? max(nivel === 'superficie' && F.em(m.sd, x, y) <= 0 ? 0 : -20, F.em(m.H, x, y)) : 0; };
        let voo = null, usou = 0;
        const olho = () => { const d = cam.position.clone().sub(ctl.target), r = d.length() || 1; return { x: ctl.target.x + MX, y: ctl.target.z + MZ, d: r, az: atan2(d.z, d.x), el: Math.asin(max(-1, min(1, d.y / r))) }; };
        const pousar = o => { const h = alturaEm(o.x, o.y) + (o.sobe || 0); ctl.target.set(o.x - MX, h, o.y - MZ); cam.position.set(o.x - MX + cos(o.el) * cos(o.az) * o.d, h + sin(o.el) * o.d, o.y - MZ + cos(o.el) * sin(o.az) * o.d); };
        function voar(ate, tempo) {
            const a = olho(), b = { ...a, sobe: 0, ...ate };
            b.az = a.az + atan2(sin(b.az - a.az), cos(b.az - a.az));
            usou = performance.now();
            if (calmo || tempo === 0) { pousar(b); voo = null; return; }
            const anda = hypot(b.x - a.x, b.y - a.y), sobe = max(0, log(max(a.d, b.d, anda * 1.25)) - max(log(a.d), log(b.d)));
            voo = { a: { ...a, h: ctl.target.y }, b, t: 0, sobe, T: tempo || min(3.4, 1.1 + abs(log(b.d / a.d)) * .28 + sobe * .5 + min(1, anda / 260) * .7) };
        }
        function passarVoo(dt) {
            voo.t = min(1, voo.t + dt / voo.T);
            const { a, b, sobe } = voo, s = voo.t < .5 ? 4 * voo.t ** 3 : 1 - (2 - 2 * voo.t) ** 3 / 2, morro = sin(s * PI) ** 1.2;
            const d = exp(log(a.d) + (log(b.d) - log(a.d)) * s + sobe * morro), el = a.el + (b.el - a.el) * s, az = a.az + (b.az - a.az) * s;
            const x = a.x + (b.x - a.x) * s, y = a.y + (b.y - a.y) * s, h = a.h + (alturaEm(b.x, b.y) + b.sobe - a.h) * s;
            ctl.target.set(x - MX, h, y - MZ);
            cam.position.set(x - MX + cos(el) * cos(az) * d, h + sin(el) * d, y - MZ + cos(el) * sin(az) * d);
            const chao = alturaEm(cam.position.x + MX, cam.position.z + MZ) + d * .05;
            if (cam.position.y < chao) cam.position.y = chao;
            cam.lookAt(ctl.target);
            if (voo.t >= 1) { voo = null; ao.chegar?.(); }
        }
        const ao = {};
        ctl.addEventListener('start', () => { voo = null; usou = performance.now(); ao.pegar?.(); });
        ctl.addEventListener('change', () => { if (!voo) usou = performance.now(); });

        // Gira em volta até nenhum morro tapar o lugar.
        function vistaLivre(x, y, d, az, el, sobe = 0) {
            const h = alturaEm(x, y) + sobe + d * .02;
            for (const e of [el, el + .14, el + .28, el + .42]) for (let k = 0; k < 13; k++) {
                const g = az + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .5;
                let livre = true;
                for (let i = 1; i <= 24 && livre; i++) { const t = i / 24 * d, xx = x + cos(e) * cos(g) * t, yy = y + cos(e) * sin(g) * t; if (alturaEm(xx, yy) > h + sin(e) * t) livre = false; }
                if (livre) return { x, y, d, az: g, el: min(1.4, e), sobe };
            }
            return { x, y, d, az, el: 1.25, sobe };
        }

        // Onde o dedo toca o chão: anda pelo raio até a altura passar.
        const raio = new T.Vector3();
        function chaoEm(px, py) {
            raio.set(px / tela.clientWidth * 2 - 1, 1 - py / tela.clientHeight * 2, .5).unproject(cam).sub(cam.position).normalize();
            const o = cam.position;
            let t = 0, antes = 0;
            for (let i = 0; i < 260; i++) {
                const x = o.x + raio.x * t + MX, y = o.z + raio.z * t + MZ, sobra = o.y + raio.y * t - alturaEm(x, y);
                if (sobra < .01) {
                    for (let k = 0, a = antes, b = t; k < 12; k++) { t = (a + b) / 2; if (o.y + raio.y * t > alturaEm(o.x + raio.x * t + MX, o.z + raio.z * t + MZ)) a = t; else b = t; }
                    return [o.x + raio.x * t + MX, o.z + raio.z * t + MZ];
                }
                antes = t;
                t += max(.02, sobra * (raio.y < -.2 ? .6 : .35));
                if (t > 5000) return null;
            }
            return null;
        }

        // ---------- medida e quadro
        const folga = { x: 0, y: 0 };
        let dpr = min(window.devicePixelRatio || 1, leve ? 2 : 1.75), larg = 0, alt = 0;
        const LIMITE = dpr;
        R.setPixelRatio(dpr);
        function medir() {
            larg = tela.clientWidth || 1; alt = tela.clientHeight || 1;
            R.setSize(larg, alt, false);
            cam.aspect = larg / alt;
            if (folga.x || folga.y) cam.setViewOffset(larg, alt, folga.x, folga.y, larg, alt); else cam.clearViewOffset();
            cam.updateProjectionMatrix();
        }
        const dar = (x, y) => { folga.x = x; folga.y = y; medir(); };

        const V = new T.Vector3();
        const projetar = (x, h, y, saida) => { V.set(x - MX, h, y - MZ); const d = V.distanceTo(cam.position); V.project(cam); saida.x = (V.x + 1) / 2 * larg; saida.y = (1 - V.y) / 2 * alt; saida.z = V.z; saida.d = d; return saida; };

        const passos = [];
        let antes = 0, soma = 0, conta = 0, inicio = 0, quadros = 0, pausa = false;
        const medidas = { ms: 0, dpr, tri: 0, draws: 0 };
        function quadro(t) {
            requestAnimationFrame(quadro);
            if (pausa || !mundo.superficie) { antes = t; return; }
            // Sem ninguém mexer há um tempo, desenha a metade dos quadros: poupa a bateria do celular.
            if (++quadros % 2 && !voo && t - usou > 12000) return;
            const cru = (t - antes) / 1000, dt = min(.06, cru);
            antes = t;
            inicio ||= t;
            if (!calmo) U.tempo.value += dt;
            passarHora(dt);
            if (voo) passarVoo(dt);
            else {
                const alvo = ctl.target;
                alvo.x = max(-MX * 1.06, min(MX * 1.06, alvo.x));
                alvo.z = max(-MZ * 1.08, min(MZ * 1.08, alvo.z));
                ctl.update();
                const h = alturaEm(alvo.x + MX, alvo.z + MZ), sobe = (h - alvo.y) * min(1, dt * 7);
                if (abs(sobe) > 1e-5) { alvo.y += sobe; cam.position.y += sobe; }
                const chao = alturaEm(cam.position.x + MX, cam.position.z + MZ) + max(.06, ctl.getDistance() * .035);
                if (cam.position.y < chao) { cam.position.y = chao; cam.lookAt(alvo); }
            }
            const d = ctl.getDistance();
            U.dist.value = d;
            U.esc.value = max(1, min(2.7, (d - 60) / 250));
            cam.near = max(.02, d * .02);
            cam.far = 6400;
            cam.updateProjectionMatrix();
            U.pertoNevoa.value = cena.fog.near = 500 + d * 1.15;
            U.longeNevoa.value = cena.fog.far = 1900 + d * 2.6;
            const corte = leve ? 200 : 340;
            for (const q of mundo[nivel].quadros) { const g = hypot(q.c.x - cam.position.x, q.c.y - cam.position.y, q.c.z - cam.position.z) > corte ? q.gl : q.gf; if (q.m.geometry !== g) q.m.geometry = g; }
            for (const f of passos) f(dt, t);
            sombrear(dt);
            ceu.position.copy(cam.position);
            R.render(cena, cam);
            ao.quadro?.(t);
            soma += cru;
            if (++conta === 45) {
                const m = soma / 45;
                if (t - usou < 12000 && t - inicio > 5000) {
                    if (m > .034 && dpr > .85) trocarDpr(dpr * .84);
                    else if (m < .0175 && dpr < LIMITE) trocarDpr(min(LIMITE, dpr * 1.08));
                }
                Object.assign(medidas, { ms: +(m * 1000).toFixed(1), dpr, tri: R.info.render.triangles, draws: R.info.render.calls });
                soma = conta = 0;
            }
        }
        let trocas = 0;
        const trocarDpr = v => { if (v > dpr && ++trocas > 3) return; dpr = v; R.setPixelRatio(dpr); medir(); };
        tela.addEventListener('webglcontextlost', e => { e.preventDefault(); pausa = true; ao.perder?.(); });
        tela.addEventListener('webglcontextrestored', () => { pausa = false; sombra.suja = true; });

        return {
            T, U, R, cena, cam, ctl, emCima, embaixo, mundo, ao, passos, medidas, MX, MZ,
            doMapa, deDados, virar, materialDoChao, malhaDoChao, marinho, fita, repetir, postar, daPeca, daMarca, LUZES, O,
            alturaEm, suspensos, piso: alturaEm, voar, vistaLivre, olho, pousar, chaoEm, projetar, medir, dar, mudarHora,
            voando: () => Boolean(voo), parar: () => { voo = null; }, chegarJa: () => { if (voo) { voo.t = .9999; passarVoo(.1); } if (passagem < 1) { passagem = .999; passarHora(.1); } }, hora: () => hora, sujar: () => { sombra.suja = true; },
            furar: (i, x, y, r) => { U.furos.value[i].set(x - MX, y - MZ, r); }, FUROS, luaNoCeu: idade => uCeu.lua.value.set(idade, nivel === 'superficie' ? 1 : 0, 0),
            nivel: () => nivel, trocarNivel(n) { nivel = n; emCima.visible = n === 'superficie'; embaixo.visible = n !== 'superficie'; uCeu.lua.value.y = n === 'superficie' ? 1 : 0; mudarHora(null, true); },
            comecar() { medir(); aplicar(alvoDaHora()); requestAnimationFrame(t => { antes = t; usou = t; quadro(t); }); }, mexeu: () => { usou = performance.now(); }
        };
    };
})();
