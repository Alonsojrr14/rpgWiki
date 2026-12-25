/* A cena do mapa dos planos em 3D: mundos, anéis, Astral, rio dos mortos, céu, câmera e toque.
   O desenho segue DESENHO_DOS_PLANOS, o mesmo de planos.html: cada unidade daqui é uma unidade de lá. */
(function () {
    const A = window.Aedros;
    A.cenaDosPlanos = ({ tela, calmo, leve }) => {
        const T = window.TRES,
            D = A.DESENHO_DOS_PLANOS;
        const { PI, sin, cos, hypot, max, min, abs, floor, atan2 } = Math;
        let sem = 11;
        const rnd = () => {
            sem = (sem * 1664525 + 1013904223) >>> 0;
            return sem / 4294967296;
        };
        const liso = (a, b, x) => {
            x = min(1, max(0, (x - a) / (b - a)));
            return x * x * (3 - 2 * x);
        };
        const h2 = (x, y) => {
            const v = sin(x * 127.1 + y * 311.7) * 43758.5453;
            return v - floor(v);
        };
        const ru = (x, y) => {
            const i = floor(x),
                j = floor(y),
                u = liso(0, 1, x - i),
                v = liso(0, 1, y - j);
            return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v;
        };
        const fbm = (x, y) => ru(x, y) * 0.55 + ru(x * 2.1 + 7, y * 2.1) * 0.28 + ru(x * 4.3, y * 4.3 + 3) * 0.17;

        let R;
        try {
            R = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
        } catch {
            return null;
        }
        R.shadowMap.enabled = true;
        R.shadowMap.type = T.PCFShadowMap;
        R.shadowMap.autoUpdate = false;
        const cena = new T.Scene(),
            cam = new T.PerspectiveCamera(40, 1, 4, 24000);
        cena.background = new T.Color('#030509');
        let almas;
        const pontos = { value: 1 };
        const U = {
            t: { value: 0 },
            ruido: {
                value: (() => {
                    const L = 256,
                        a = new Uint8Array(L * L),
                        d = new Uint8Array(L * L * 4);
                    for (let i = 0; i < L * L; i++) a[i] = rnd() * 256;
                    for (let y = 0; y < L; y++)
                        for (let x = 0; x < L; x++) {
                            const i = (y * L + x) * 4;
                            d[i] = a[y * L + x];
                            d[i + 1] = a[((y - 239 + L) % L) * L + ((x - 37 + L) % L)];
                            d[i + 3] = 255;
                        }
                    const q = new T.DataTexture(d, L, L);
                    q.wrapS = q.wrapT = T.RepeatWrapping;
                    q.magFilter = q.minFilter = T.LinearFilter;
                    q.needsUpdate = true;
                    return q;
                })()
            }
        };
        const RUIDO = `uniform sampler2D ruido;float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 q=textureLod(ruido,(i.xy+vec2(37.,239.)*i.z+f.xy+.5)/256.,0.).yx;return mix(q.x,q.y,f.z);}
float fb(vec3 p){return n(p)*.52+n(p*2.03+3.1)*.28+n(p*4.1+7.7)*.2;}
float cr(float v,float f){return exp(-abs(v-.5)*f*2.);}
vec3 r4(float v,vec3 a,vec3 b,vec3 c,vec3 d){v=clamp(v,0.,1.)*3.;return v<1.?mix(a,b,v):v<2.?mix(b,c,v-1.):mix(c,d,v-2.);}
#define C(x) vec3(float((x>>16)&255),float((x>>8)&255),float(x&255))/255.
`;
        const SOL = new T.Vector3(-0.5, 0.72, 0.48).normalize();
        const lum = new T.DirectionalLight('#fff1dc', 2.7);
        lum.position.copy(SOL).multiplyScalar(1600);
        lum.castShadow = true;
        lum.shadow.mapSize.setScalar(leve ? 2048 : 4096);
        lum.shadow.normalBias = 1.2;
        lum.shadow.bias = -0.0006;
        lum.shadow.intensity = 0.8;
        Object.assign(lum.shadow.camera, { left: -760, right: 760, top: 760, bottom: -760, near: 500, far: 2600 });
        cena.add(lum, new T.HemisphereLight('#aab4ff', '#4a2a4a', 1.5));

        // ---- os mundos
        const tex = new T.Texture(),
            chegou = new T.TextureLoader().loadAsync('assets/mapa/superficie-p.webp').then(q => {
                tex.image = q.image;
                tex.needsUpdate = true;
            });
        tex.colorSpace = T.NoColorSpace;
        tex.wrapS = tex.wrapT = T.MirroredRepeatWrapping;
        const TIPO = { aedros: 0, coroa: 1, semguerra: 2, desfiada: 3, rosalith: 4, costurada: 5, cinzas: 6, semmontanha: 7, afogada: 8, mata: 9, mortos: 10, inverno: 11, viajantes: 12, outra: 13 };
        // As outras terras têm padrão e cores em dados/planos.js, os mesmos que o pintor de planos.html usa.
        const PADRAO = { igual: 20, liso: 21, veias: 22, luzes: 23, faixas: 24, aneis: 25, buraco: 26, partido: 27, metade: 28, placas: 29, manchas: 30, nevoa: 31 },
            PINTURA = D.pinturas;
        const matGlobo = new T.ShaderMaterial({
            uniforms: { mapa: { value: tex }, sol: { value: SOL }, t: U.t, ruido: U.ruido },
            vertexShader: `attribute float tipo;attribute vec3 tom,luzeiro;varying vec3 vL,vN,vV;varying vec3 vT,vB;varying float vK;
void main(){vL=normalize(position);mat4 m=modelMatrix*instanceMatrix;vN=normalize(mat3(m)*normal);vec4 w=m*vec4(position,1.);vV=cameraPosition-w.xyz;vT=tom;vB=luzeiro;vK=tipo;gl_Position=projectionMatrix*viewMatrix*w;}`,
            fragmentShader:
                RUIDO +
                `varying vec3 vL,vN,vV,vT,vB;varying float vK;uniform sampler2D mapa;uniform vec3 sol;uniform float t;
void main(){vec3 p=normalize(vL);float lon=atan(p.x,p.z),lat=asin(clamp(p.y,-1.,1.));float lod=log2(max(length(fwidth(p))*650.,1.));
vec3 c=textureLod(mapa,vec2(.5+lon/3.14159,.5+lat/3.14159*.96),lod).rgb;float po=smoothstep(.93,1.12,abs(lat)+(n(p*7.)-.5)*.22);c=mix(c,lat>0.?mix(C(0xa9c4d2),vec3(.8,.85,.88),n(p*14.)):mix(C(0x2d6f8f),C(0x4f93ad),n(p*9.)),po);int k=int(vK+.5);float g=dot(c,vec3(.333)),m=fb(p*3.+vK*7.),f=fb(p*9.+vK*3.),terra=smoothstep(-.02,.09,c.r-c.b);vec3 e=vec3(0),br=C(0x9fd0ff);
if(k==1){c=g*C(0xb48cff)*1.7;e=C(0xc04bff)*cr(m,16.)*.7;br=C(0xc78bff);}
else if(k==2){c*=C(0xffe0a0)*1.24;e=C(0xffe9a8)*smoothstep(.62,.72,f)*terra*.5;br=C(0xffe08a);}
else if(k==3){float d=m+f*.35-(p.x+1.)*.24-.34+.05*sin(t*.4);if(d<0.)discard;e=C(0xfff2c8)*smoothstep(.09,0.,d);br=C(0xfff2c8);}
else if(k==4){c*=C(0xffc3cf)*1.24;e=C(0xff9ab8)*exp(-length(p-normalize(vec3(-.1,.1,1.)))*5.);br=C(0xffb3c8);}
else if(k==5){c*=C(0xc9e07a)*1.34;c*=1.-cr(m,24.)*.9;}
else if(k==6){c=r4(f,C(0x0e0b0b),C(0x2d2625),C(0x5c504b),C(0x6c5a50));e=C(0xff5a14)*cr(m,14.)+C(0xffe08a)*cr(m,40.);br=C(0xff8a4a);}
else if(k==7)c=mix(c,C(0xcdb98a)*(.7+f*.5),terra*.8);
else if(k==8){c=mix(c,r4(f,C(0x0a3557),C(0x1f7ea6),C(0x35a0b8),C(0x7fd3df)),1.-terra*.16);br=C(0x7fe6ff);}
else if(k==9){c=mix(c,r4(f,C(0x0b2e12),C(0x1c6a26),C(0x2c8a35),C(0xb9ea6a)),terra*.85+.15);br=C(0xa8ff8f);}
else if(k==10){c=g*C(0x7fa8d8)*1.28;e=C(0x4fa8ff)*cr(m,22.)*.8;}
else if(k==11){c=mix(c,r4(f,C(0x9fc4da),C(0xc4e2ee),C(0xe6f5fb),vec3(1)),.5+terra*.45);br=vec3(1);}
else if(k==12){c*=C(0x8fe0d0)*1.28;e=C(0xe4fff8)*clamp(cos((p.x+p.y)*26.)*6.-5.2,0.,1.)*.7;br=C(0xa8fff0);}
else if(k==13)c=mix(c*.5+g*vT*.8,vT*(.35+f),smoothstep(.45,.62,m)*.5);
else if(k>20){br=vB;c=mix(c,g*1.9*vT,.74);float d=length(p-vec3(.08,.42,.9));
if(k==22)e=br*cr(m,17.)*.75;
else if(k==23)e=br*smoothstep(.6,.7,f)*.85;
else if(k==24)e=br*clamp(cos(p.y*20.+m*7.)*4.-3.,0.,1.)*.55;
else if(k==25)e=br*clamp(cos(d*30.)*4.-3.,0.,1.)*.55;
else if(k==26){c*=smoothstep(.36,.5,d);e=br*exp(-abs(d-.5)*15.)*.8;}
else if(k==27){d=abs(p.x+(m-.5)*.8+p.y*.25);c*=smoothstep(.04,.1,d);e=br*exp(-abs(d-.1)*22.)*.8;}
else if(k==28)c=mix(c,g*1.9*br,smoothstep(-.06,.06,p.x+(m-.5)*.5));
else if(k==29){vec2 q=vec2(p.x-p.y*.5+(m-.5)*.9,-p.y-p.x*.3-(m-.5)*.7)*3.2+9.,j=abs(fract(q)-.5);c*=.6+.75*h(vec3(floor(q),2.));e=br*smoothstep(.43,.49,max(j.x,j.y))*.5;}
else if(k==30)c=mix(c,br*(.4+f*.7),smoothstep(.5,.56,m)*.85);
else if(k==31)c=mix(c,br*(.45+f*.7),smoothstep(.36,.62,m*.7+f*.3)*.88);}
vec3 N=normalize(vN);float s=clamp(dot(N,sol)*1.1+.12,0.,1.);if(k==0){float nu=smoothstep(.52,.72,fb(p*vec3(4.,8.,4.)+vec3(t*.012,0.,0.)+m));c=mix(c,vec3(.9),nu*.5);vec3 H=normalize(sol+normalize(vV));e+=C(0xfff0cf)*pow(max(dot(N,H),0.),36.)*.26*(1.-terra)*(1.-nu)*(1.-po);}
float fr=pow(1.-max(dot(N,normalize(vV)),0.),2.6);gl_FragColor=vec4(c*(.2+1.12*s)+e+br*fr*(.25+.75*s)*.85,1.);}`
        });
        const cru = c => new T.Color().setStyle(c, T.NoColorSpace);
        function mundos(lista, seg) {
            const g = new T.SphereGeometry(1, seg, (seg / 2) | 0),
                I = new T.InstancedMesh(g, matGlobo, lista.length);
            g.setAttribute('tipo', new T.InstancedBufferAttribute(new Float32Array(lista.map(m => TIPO[m[0]] ?? PADRAO[PINTURA[m[0]][0]])), 1));
            g.setAttribute(
                'tom',
                new T.InstancedBufferAttribute(
                    new Float32Array(
                        lista.flatMap(m => {
                            const c = PINTURA[m[0]] ? cru(PINTURA[m[0]][1]) : new T.Color().setHSL(rnd(), 0.65, 0.55);
                            return [c.r, c.g, c.b];
                        })
                    ),
                    3
                )
            );
            g.setAttribute('luzeiro', new T.InstancedBufferAttribute(new Float32Array(lista.flatMap(m => (PINTURA[m[0]] ? cru(PINTURA[m[0]][2]).toArray() : [1, 1, 1]))), 3));
            I.frustumCulled = false;
            cena.add(I);
            return I;
        }
        const OUTROS = D.mundos.filter(m => m[0] !== 'aedros').map(([n, x, y, r], i) => ({ n, x: x - 800, z: y - 900, r, y: r > 24 ? 0 : r > 15 ? (i % 2 ? 20 : -20) : i % 2 ? -36 : 36, f: rnd() }));
        const IA = mundos([['aedros']], 96),
            IO = mundos(
                OUTROS.map(o => [o.n]),
                36
            );
        // marcas redondas de onde estavam as outras terras
        const matMarca = new T.MeshBasicMaterial({ color: '#e8a94d', transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false });
        const marcas = new T.Mesh(
            T.mergeGeometries(OUTROS.filter(o => hypot(o.x, o.z) > 125).map(o => new T.RingGeometry(o.r - 1, o.r + 0.6, 40).rotateX(-PI / 2).translate(o.x, o.y, o.z))),
            matMarca
        );
        cena.add(marcas);

        // ---- os anéis de terra
        const NO = (a, b) => {
            const d = abs(((((a - b) % 360) + 540) % 360) - 180);
            return max(0, 1 - d / 45);
        };
        function relevo(ang, r) {
            const g = ((ang * 180) / PI + 360) % 360,
                x = cos(ang) * r,
                z = sin(ang) * r,
                a = fbm(x / 38 + 20, z / 38 + 20),
                b = fbm(x / 13 + 50, z / 13 + 9);
            return (
                NO(g, 270) * (a * 7 - 2) +
                NO(g, 315) * (a * 14) +
                NO(g, 0) * (Math.pow(a, 2) * 95 * (0.5 + b)) +
                NO(g, 45) * (a * 30) +
                NO(g, 90) * (12 + b * 34) +
                NO(g, 135) * (a * 34) +
                NO(g, 180) * (14 + a * 34) +
                NO(g, 225) * (b > 0.5 ? 16 + (b - 0.5) * 150 : b * 20)
            );
        }
        function anel(raio, larg, esp, A, V, mat, { de = 0, ate = 2 * PI, alt = () => 0, y = 0 } = {}) {
            const cheio = ate - de > 6.2,
                pos = [],
                idx = [],
                na = cheio ? A : A + 1;
            for (let i = 0; i < na; i++) {
                const a = de + ((ate - de) * i) / A,
                    af = cheio ? 1 : Math.pow(sin(PI * min(1, max(0, i / A))), 0.45) + 0.001,
                    L = larg * af * (cheio ? 0.82 + 0.36 * fbm(cos(a) * 7 + 30, sin(a) * 7 + 30) : 0.85 + 0.35 * fbm(a * 9, 3));
                for (let j = 0; j < V; j++) {
                    const q = (j / V) * 2 * PI,
                        c = cos(q),
                        s = sin(q),
                        r = raio + L * Math.sign(c) * Math.pow(abs(c), 0.7);
                    const topo = s > 0 ? Math.pow(s, 0.55) : 0;
                    const px = cos(a) * r,
                        pz = sin(a) * r;
                    const py = y + (s > 0 ? topo * (5 + alt(a, r)) * af : s * esp * af * (0.55 + 0.9 * fbm(px / 22 + 4, pz / 22 + 8)));
                    pos.push(px, py, pz);
                }
            }
            for (let i = 0; i < (cheio ? A : A); i++)
                for (let j = 0; j < V; j++) {
                    const a = i * V + j,
                        b = i * V + ((j + 1) % V),
                        c = ((i + 1) % na) * V + j,
                        d = ((i + 1) % na) * V + ((j + 1) % V);
                    idx.push(a, b, c, b, d, c);
                }
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
            g.setIndex(idx);
            g.computeVertexNormals();
            const m = new T.Mesh(g, mat);
            cena.add(m);
            return m;
        }
        const VERT = `varying vec3 vP,vN,vV;void main(){vP=position;vN=normal;vV=cameraPosition-position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
        const matAnel = new T.ShaderMaterial({
            side: T.DoubleSide,
            uniforms: { sol: { value: SOL }, t: U.t, ruido: U.ruido },
            vertexShader: VERT,
            fragmentShader:
                RUIDO +
                `varying vec3 vP,vN,vV;uniform vec3 sol;uniform float t;vec3 E;
vec3 el(int k,vec3 p){float a=fb(p/34.),f=fb(p/9.),b=fb(p/20.+9.);
vec3 r;if(k==0){float o=fb(p/17.+vec3(0.,t*.12,t*.05));E+=C(0x9fe8ff)*cr(o,30.)*.5;r=r4(a*.7+f*.35,C(0x062347),C(0x0d4a7c),C(0x2f8fc0),C(0xa9e4ef));}
else if(k==1)r=r4(b*.6+f*.45,C(0x17150c),C(0x3d4021),C(0x6d6c3c),C(0xa49d68));
else if(k==2)r=r4(f*.6+vP.y*.013,C(0x2b1d13),C(0x62462f),C(0x96744f),C(0xd9c19a))*(1.-cr(b,26.)*.7);
else if(k==3){E+=C(0xff5a14)*cr(b,14.)*1.1+C(0xffe08a)*cr(b,46.);r=r4(f,C(0x0d0606),C(0x2d1512),C(0x4b2620),C(0x5b3630));}
else if(k==4){float v=fb(p/vec3(15.,30.,15.)-vec3(0.,t*.35,0.))+vP.y*.004;vec3 c=r4(v*1.5-.28,C(0x7a1204),C(0xd63c08),C(0xf98a1c),C(0xffe27a));E+=c*.75;r=c*.4;}
else if(k==5){E+=C(0xff7a2a)*smoothstep(.7,.82,fb(p/4.+vec3(0,t*.05,0)))*.9;r=r4(a*.5+f*.5,C(0x1a1718),C(0x3a3536),C(0x605853),C(0x9b918a));}
else if(k==6){float v=fb(p/26.+vec3(t*.05,0.,t*.03));E+=vec3(.12);r=r4(v*.9+.18,C(0x7f9db0),C(0xb8d0d8),C(0xe8f1ef),vec3(1));}
else{E+=C(0x7fd8ff)*cr(b,30.)*.35;r=r4(f*.7+vP.y*.012,C(0x2c6f93),C(0x7fc6dd),C(0xd2f3f8),vec3(1));}return r;}
void main(){float g=mod(degrees(atan(vP.z,vP.x))+90.+720.+(fb(vP/30.)-.5)*44.,360.)/45.;int i=int(floor(g));float f=smoothstep(.36,.64,fract(g));E=vec3(0);vec3 c;
if(f<=0.)c=el(i%8,vP);else if(f>=1.)c=el((i+1)%8,vP);else{vec3 e0;c=el(i%8,vP);e0=E;E=vec3(0);vec3 d=el((i+1)%8,vP);c=mix(c,d,f);E=mix(e0,E,f);}
vec3 N=normalize(vN);float baixo=smoothstep(.15,-.5,N.y);c=mix(c,c*.35+C(0x1a1420)*.5,baixo);E*=1.-baixo*.6;float s=max(dot(N,sol),0.);float fr=pow(1.-abs(dot(N,normalize(vV))),3.);gl_FragColor=vec4(c*(.42+.95*s)+E+C(0x9a86ff)*fr*.22,1.);}`
        });
        anel(342, 43, 34, 420, 30, matAnel, { alt: relevo });
        const matEspelho = sombra =>
            new T.ShaderMaterial({
                side: T.DoubleSide,
                uniforms: { sol: { value: SOL }, t: U.t, ruido: U.ruido },
                vertexShader: VERT,
                fragmentShader:
                    RUIDO +
                    `varying vec3 vP,vN,vV;uniform vec3 sol;uniform float t;void main(){float a=fb(vP/22.),f=fb(vP/7.);vec3 c,e=vec3(0);
${sombra ? `c=r4(f*.7+a*.3,C(0x0b0912),C(0x1c1729),C(0x2e2742),C(0x4a4062));e=C(0x7a4bd0)*cr(a,40.)*.45;` : `c=r4(f*.6+a*.4,C(0x0c4a2c),C(0x1d8a48),C(0x4fc06a),C(0xc8f59a));e=C(0x7dffc0)*cr(a+sin(t*.3)*.02,44.)*.55;`}
vec3 N=normalize(vN);c=mix(c,c*.3,smoothstep(.1,-.5,N.y));gl_FragColor=vec4(c*(.5+.9*max(dot(N,sol),0.))+e+pow(1.-abs(dot(N,normalize(vV))),3.)*${sombra ? 'C(0x6a4bc0)*.4' : 'C(0x9dffc8)*.35'},1.);}`
            });
        const G = PI / 180,
            FE = 46,
            SO = -46,
            altF = (a, r) => fbm((cos(a) * r) / 20 + 3, (sin(a) * r) / 20) * 13;
        anel(240, 29, 26, 150, 18, matEspelho(false), { de: -164 * G, ate: -16 * G, alt: altF, y: FE });
        anel(240, 29, 22, 150, 18, matEspelho(true), { de: 16 * G, ate: 164 * G, alt: altF, y: SO });

        // ---- astral, etéreo, orla
        const astral = new T.Mesh(
            new T.RingGeometry(300, 690, 160, 3).rotateX(-PI / 2),
            new T.ShaderMaterial({
                transparent: true,
                depthWrite: false,
                side: T.DoubleSide,
                uniforms: { t: U.t, ruido: U.ruido },
                vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
                fragmentShader:
                    RUIDO +
                    `varying vec3 p;uniform float t;void main(){float r=length(p.xz),a=atan(p.z,p.x)+r*.0022+t*.004;vec3 q=vec3(cos(a),sin(a),0.)*r/150.;float m=fb(q+vec3(0,0,t*.015)),f=fb(q*2.6+m*2.+4.);vec3 c=r4(m*.75+f*.45-.1,C(0x140a34),C(0x3c2280),C(0x5a3fb4),C(0x9a78e0));c=mix(c,C(0x2b62b0),smoothstep(.5,.72,fb(q*.8+11.))*.6);
vec2 g=p.xz/9.;float s=h(vec3(floor(g),3.));c+=step(.985,s)*smoothstep(.35,0.,length(fract(g)-.5))*vec3(.9,.9,1.)*(.6+.4*sin(t*1.5+s*999.));c+=C(0xb89aff)*exp(-(690.-r)/38.)*.35;gl_FragColor=vec4(c,smoothstep(375.,470.,r)*.86);}`
            })
        );
        astral.position.y = -14;
        astral.renderOrder = 1;
        cena.add(astral);
        const orla = new T.Mesh(new T.TorusGeometry(690, 2.6, 8, 240).rotateX(PI / 2), new T.MeshBasicMaterial({ color: '#ffd9a0' }));
        orla.position.y = -14;
        cena.add(orla);
        const vidro = (cor, forca, pot, ex = '') =>
            new T.ShaderMaterial({
                transparent: true,
                depthWrite: false,
                blending: T.AdditiveBlending,
                uniforms: { t: U.t, ruido: U.ruido },
                vertexShader: `varying vec3 vN,vV,vL,vC;void main(){mat4 m=modelMatrix;
#ifdef USE_INSTANCING
m=m*instanceMatrix;
#endif
vC=vec3(1);
#ifdef USE_INSTANCING_COLOR
vC=instanceColor;
#endif
vec4 w=m*vec4(position,1.);vL=position;vN=normalize(mat3(m)*normal);vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
                fragmentShader:
                    RUIDO +
                    `varying vec3 vN,vV,vL,vC;uniform float t;void main(){vec3 N=normalize(vN),V=normalize(vV);float f=pow(1.-abs(dot(N,V)),${pot});vec3 c=${cor}*vC*f*${forca};${ex}gl_FragColor=vec4(c,1.);}`
            });
        const eter = new T.Mesh(new T.SphereGeometry(1, 64, 40), vidro('C(0xb9b2e6)', '.55', '2.2', 'c*=.35+1.3*fb(vL*4.+vec3(t*.03,0.,t*.02));'));
        eter.scale.set(290, 176, 290);
        eter.renderOrder = 3;
        cena.add(eter);

        // ---- brilhos
        const HALO = (() => {
            const c = document.createElement('canvas');
            c.width = c.height = 128;
            const x = c.getContext('2d'),
                g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
            g.addColorStop(0, '#fff');
            g.addColorStop(0.18, '#ffffff90');
            g.addColorStop(0.5, '#ffffff22');
            g.addColorStop(1, '#fff0');
            x.fillStyle = g;
            x.fillRect(0, 0, 128, 128);
            return new T.CanvasTexture(c);
        })();
        function brilho(x, y, z, s, cor, o = 0.8, map = HALO) {
            const b = new T.Sprite(new T.SpriteMaterial({ map, color: cor, opacity: o, blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
            b.position.set(x, y, z);
            b.scale.setScalar(s);
            b.renderOrder = 5;
            cena.add(b);
            return b;
        }
        const haloA = brilho(0, 0, 0, 460, '#ffcf80', 0.42);

        const { MOR, MY, RAIOS, CA, INF, OZ, COR, mexer, cone, cil, bola, ico } = A.obrasDosPlanos({ U, SOL, RUIDO, cena, G, rnd, fbm, liso, brilho, vidro, altF, FE, SO });

        // ---- as Lágrimas de Örm
        const V3 = (x, y, z) => new T.Vector3(x, y, z);
        const RIO = new T.CatmullRomCurve3([
            V3(0, -30, 118),
            V3(-6, -32, 180),
            V3(16, -24, 232),
            V3(4, -6, 282),
            V3(-10, 38, 318),
            V3(-4, 50, 345),
            V3(14, 34, 384),
            V3(-14, 20, 425),
            V3(4, 26, 470),
            V3(0, 37, 500),
            V3(0, 38, 530)
        ]);
        {
            const N = 220,
                W = 8,
                pos = [],
                uv = [],
                idx = [];
            for (let i = 0; i <= N; i++) {
                const p = RIO.getPoint(i / N),
                    q = RIO.getTangent(i / N),
                    l = hypot(q.x, q.z) || 1,
                    nx = q.z / l,
                    nz = -q.x / l;
                for (const s of [-1, 1]) {
                    pos.push(p.x + nx * s * W, p.y, p.z + nz * s * W);
                    uv.push(s, i / N);
                }
                if (i < N) {
                    const a = i * 2;
                    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
                }
            }
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
            g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
            g.setIndex(idx);
            const m = new T.Mesh(
                g,
                new T.ShaderMaterial({
                    transparent: true,
                    depthWrite: false,
                    side: T.DoubleSide,
                    uniforms: { t: U.t, ruido: U.ruido },
                    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
                    fragmentShader:
                        RUIDO +
                        `varying vec2 u;uniform float t;void main(){float f=fb(vec3(u.x*1.6,u.y*46.-t*.7,t*.1));float b=1.-abs(u.x);vec3 c=mix(C(0x1d6f9a),C(0xc8f8ff),smoothstep(.42,.66,f)*.8+smoothstep(.35,0.,b)*.5);gl_FragColor=vec4(c,smoothstep(0.,.3,b)*.92*smoothstep(0.,.03,u.y));}`
                })
            );
            m.renderOrder = 2;
            cena.add(m);
        }
        const fio = new T.Mesh(cil(1.6, 1.6, MY - 60 - INF[0].y, 8), new T.MeshBasicMaterial({ color: '#a8f0ff', transparent: true, opacity: 0.75 }));
        fio.position.set(0, (MY - 60 + INF[0].y) / 2, OZ);
        cena.add(fio);
        const barco = new T.Group();
        {
            const b = (g, c, x, y, z, s) => {
                const m = new T.Mesh(g, c);
                m.position.set(x, y, z);
                if (s) m.scale.set(...s);
                barco.add(m);
            };
            const pau = new T.MeshLambertMaterial({ color: '#5a3d28' }),
                preto = new T.MeshLambertMaterial({ color: '#15121c' });
            b(new T.SphereGeometry(4, 16, 8, 0, 2 * PI, PI / 2, PI / 2), pau, 0, 3, 0, [0.8, 0.75, 2.2]);
            b(cone(1.9, 8, 10), preto, 0, 6, -4);
            b(bola(1.3, 10), preto, 0, 10, -4);
            b(cil(0.15, 0.15, 13, 5), pau, 2.4, 7, -4);
            b(cil(0.1, 0.1, 6, 5), pau, 0, 6, 7);
            b(ico(0.9), new T.MeshBasicMaterial({ color: '#ffe0a0' }), 0, 9, 7);
            const l = brilho(0, 9, 7, 26, '#ffd080', 0.9);
            barco.add(l);
        }
        cena.add(barco);
        let passoBarco = 0.05;
        function moverBarco() {
            const p = RIO.getPoint(passoBarco),
                q = RIO.getTangent(passoBarco);
            barco.position.copy(p);
            barco.position.y += 0.4 + sin(U.t.value * 1.3) * 0.3;
            barco.lookAt(p.x + q.x, p.y + q.y * 0.5 + 0.4, p.z + q.z);
        }

        // ---- almas, brasas, neve e estrelas: um só shader de pontos
        {
            const A = [],
                B = [],
                C = [],
                F = [];
            const add = (a, b, c, f, v, s, arco) => {
                A.push(...a);
                B.push(...b);
                const k = new T.Color(c);
                C.push(k.r, k.g, k.b);
                F.push(f, v, s, arco);
            };
            const O = [0, MY, OZ];
            for (const n in MOR) if (n !== 'orm') for (let i = 0; i < 9; i++) add(O, [MOR[n].x, MY, MOR[n].z], '#d8f4ff', i / 9 + rnd() * 0.05, 0.028, 5.5, 130);
            INF.forEach((q, i) => {
                for (let k = 0; k < 7; k++) {
                    const a = rnd() * 7;
                    add([cos(a) * 8, MY - 60, OZ + sin(a) * 8], [cos(a) * q.r * 0.5, q.y, OZ + sin(a) * q.r * 0.5], COR[i], rnd(), 0.03, 5, 0);
                }
            });
            for (let i = 0; i < 170; i++) {
                const a = (62 + rnd() * 56) * G,
                    r = 342 + (rnd() - 0.5) * 70,
                    x = cos(a) * r,
                    z = sin(a) * r;
                add([x, 20, z], [x + (rnd() - 0.5) * 40, 80 + rnd() * 50, z + (rnd() - 0.5) * 40], i % 3 ? '#ffa040' : '#ffe08a', rnd(), 0.12 + rnd() * 0.1, 4, 0);
            }
            for (let i = 0; i < 90; i++) {
                const a = (205 + rnd() * 40) * G,
                    r = 342 + (rnd() - 0.5) * 80,
                    x = cos(a) * r,
                    z = sin(a) * r;
                add([x, 95, z], [x + 14, 16, z + 10], '#ffffff', rnd(), 0.05 + rnd() * 0.04, 3.4, 0);
            }
            for (let i = 0; i < 110; i++) {
                const a = (-160 + rnd() * 140) * G,
                    r = 240 + (rnd() - 0.5) * 50,
                    x = cos(a) * r,
                    z = sin(a) * r;
                add([x, FE + 8, z], [x + (rnd() - 0.5) * 30, FE + 46, z + (rnd() - 0.5) * 30], i % 2 ? '#b8ffb0' : '#ffb8ec', rnd(), 0.05 + rnd() * 0.05, 3.6, 0);
            }
            for (let i = 0; i < 60; i++) {
                const a = (-128 + rnd() * 76) * G,
                    r = 342 + (rnd() - 0.5) * 60,
                    x = cos(a) * r,
                    z = sin(a) * r;
                add([x, 6, z], [x, 34, z], '#a8ecff', rnd(), 0.06, 3, 0);
            }
            for (let i = 0; i < 60; i++) {
                const q = INF[3],
                    a = rnd() * 7,
                    r = Math.sqrt(rnd()) * q.r * 0.9;
                add([cos(a) * r, q.y + 10, OZ + sin(a) * r], [cos(a) * r * 1.05, q.y + 66, OZ + sin(a) * r * 1.05], i % 3 ? '#ff8a2a' : '#ffe08a', rnd(), 0.14 + rnd() * 0.12, 4.6, 0);
            }
            for (const k of [5, 7])
                for (let i = 0; i < 70; i++) {
                    const q = INF[k],
                        a = rnd() * 7,
                        r = Math.sqrt(rnd()) * q.r * 0.92;
                    add([cos(a) * r, q.y + 80, OZ + sin(a) * r], [cos(a + 0.2) * r, q.y + 2, OZ + sin(a + 0.2) * r], '#dff4ff', rnd(), 0.04 + rnd() * 0.05, 3.4, 0);
                }
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(A, 3));
            g.setAttribute('b', new T.Float32BufferAttribute(B, 3));
            g.setAttribute('cor', new T.Float32BufferAttribute(C, 3));
            g.setAttribute('f', new T.Float32BufferAttribute(F, 4));
            const p = new T.Points(
                g,
                new T.ShaderMaterial({
                    transparent: true,
                    depthWrite: false,
                    blending: T.AdditiveBlending,
                    uniforms: { t: U.t, e: { value: 1 } },
                    vertexShader:
                        'attribute vec3 b,cor;attribute vec4 f;varying vec3 c;varying float a;uniform float t,e;void main(){float k=fract(f.x+t*f.y);vec3 p=mix(position,b,k);p.y+=sin(k*3.1416)*f.w;a=sin(k*3.1416);c=cor;vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(f.z*e/-m.z,1.5,26.);gl_Position=projectionMatrix*m;}',
                    fragmentShader: 'varying vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*smoothstep(.5,0.,d)*a*1.3,1.);}'
                })
            );
            p.frustumCulled = false;
            p.renderOrder = 6;
            cena.add(p);
            almas = p.material.uniforms.e;
        }
        // ---- o céu: a névoa é pintada uma vez só numa imagem, e depois só se olha para ela
        {
            const L = leve ? 1024 : 2048,
                alvo = new T.WebGLRenderTarget(L, L / 2, { depthBuffer: false }),
                de = new T.Scene(),
                olho = new T.Camera(),
                q = new T.Mesh(
                    new T.PlaneGeometry(2, 2),
                    new T.ShaderMaterial({
                        depthTest: false,
                        uniforms: { ruido: U.ruido },
                        vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
                        fragmentShader:
                            RUIDO +
                            `varying vec2 u;
void main(){float a=(u.x-.5)*6.28318,b=(u.y-.5)*3.14159;vec3 d=vec3(cos(b)*sin(a),sin(b),cos(b)*cos(a));vec3 w=d*2.1+fb(d*2.4+3.)*1.5;float m=fb(w),f=fb(w*3.1+m*2.),faixa=exp(-pow(dot(d,normalize(vec3(.35,.8,-.3)))*2.1,2.));
float v=smoothstep(.42,.86,m*.72+f*.34)*(.25+faixa);vec3 c=mix(C(0x2a2466),C(0x7a3f8c),smoothstep(.35,.7,f));c=mix(c,C(0x2f6f9c),smoothstep(.5,.75,fb(d*1.7+9.)));c=mix(c,C(0xd89a78),smoothstep(.72,.95,m+f*.25)*.5);
float poeira=step(.9965,h(floor(d*420.)))*faixa;gl_FragColor=vec4(c*v*.85+vec3(.35,.36,.44)*poeira*.5,1.);}`
                    })
                );
            de.add(q);
            R.setRenderTarget(alvo);
            R.render(de, olho);
            R.setRenderTarget(null);
            q.geometry.dispose();
            q.material.dispose();
            const m = new T.Mesh(
                new T.SphereGeometry(11000, 32, 20),
                new T.ShaderMaterial({
                    side: T.BackSide,
                    depthWrite: false,
                    uniforms: { ceu: { value: alvo.texture }, ruido: U.ruido },
                    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
                    fragmentShader:
                        RUIDO +
                        `varying vec3 p;uniform sampler2D ceu;void main(){vec3 d=normalize(p);vec2 u=vec2(atan(d.x,d.z)/6.28318+.5,asin(clamp(d.y,-1.,1.))/3.14159+.5);vec3 c=textureLod(ceu,u,0.).rgb*.42+C(0x030509);c+=(h(vec3(gl_FragCoord.xy,1.))-.5)/200.;gl_FragColor=vec4(c,1.);}`
                })
            );
            m.renderOrder = -2;
            m.frustumCulled = false;
            cena.add(m);
            const s = [],
                k = [];
            for (let i = 0; i < 1900; i++) {
                const u = rnd() * 2 - 1,
                    a = rnd() * 7,
                    q = Math.sqrt(1 - u * u);
                s.push(q * cos(a) * 9000, u * 9000, q * sin(a) * 9000);
                const l = Math.pow(rnd(), 3);
                k.push(0.14 + l * 0.86, i % 23 ? 1.3 + l * 1.4 : 3 + rnd() * 2.6, rnd() * 7);
            }
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(s, 3));
            g.setAttribute('k', new T.Float32BufferAttribute(k, 3));
            const e = new T.Points(
                g,
                new T.ShaderMaterial({
                    transparent: true,
                    depthWrite: false,
                    blending: T.AdditiveBlending,
                    uniforms: { t: U.t, r: pontos },
                    vertexShader:
                        'attribute vec3 k;varying float l;varying float q;uniform float t,r;void main(){l=k.x*(.8+.2*sin(t*1.1+k.z*9.));q=k.z;gl_PointSize=k.y*r;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
                    fragmentShader:
                        'varying float l;varying float q;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(1.,.9,.78),vec3(.8,.88,1.),fract(q))*l*smoothstep(.5,.12,d),1.);}'
                })
            );
            e.frustumCulled = false;
            e.renderOrder = -1;
            cena.add(e);
        }

        // ---- Ponto de Fuga e tempestade
        const FU = [0, 330, -800];
        {
            const m = new T.Mesh(bola(46, 40), new T.MeshBasicMaterial({ color: '#ffffff' }));
            m.position.set(...FU);
            cena.add(m);
            const c = document.createElement('canvas');
            c.width = c.height = 512;
            const x = c.getContext('2d');
            x.translate(256, 256);
            for (let i = 0; i < 46; i++) {
                x.save();
                x.rotate((i / 46) * 2 * PI + rnd() * 0.05);
                const L = 150 + rnd() * 104,
                    g = x.createLinearGradient(30, 0, L, 0);
                g.addColorStop(0, '#ffffffb0');
                g.addColorStop(1, '#fff0');
                x.fillStyle = g;
                x.beginPath();
                x.moveTo(30, -1.3);
                x.lineTo(L, 0);
                x.lineTo(30, 1.3);
                x.fill();
                x.restore();
            }
            brilho(...FU, 900, '#e6ecff', 0.75, new T.CanvasTexture(c));
            brilho(...FU, 330, '#ffffff', 0.8);
        }
        // ---- Os Caminhos: não são um lugar, são fios de aurora que atravessam todos os domínios. E a casa de quem os tece.
        const CM = [400, 300, -770];
        const matFio = new T.ShaderMaterial({
            uniforms: { t: U.t, e: { value: 0 }, foco: { value: 0.45 } },
            transparent: true,
            depthWrite: false,
            blending: T.AdditiveBlending,
            side: T.DoubleSide,
            vertexShader: `attribute vec3 cor;attribute vec2 fio;varying vec3 vC,vN,vV;varying vec2 vU,vF;void main(){vC=cor;vU=uv;vF=fio;vN=normal;vV=cameraPosition-position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
            fragmentShader: `varying vec3 vC,vN,vV;varying vec2 vU,vF;uniform float t,e,foco;void main(){float a=pow(abs(dot(normalize(vN),normalize(vV))),1.6);a*=.3+.7*pow(.5+.5*sin(vU.x*vF.y-t*.9+vF.x*9.),1.5);a*=smoothstep(0.,.06,vU.x)*smoothstep(1.,.94,vU.x);gl_FragColor=vec4(vC*max(a,0.)*(vF.x<0.?e:1.)*foco,1.);}`
        });
        {
            const TONS = ['#2fe39a', '#4a86ff', '#a05cff', '#ff6fc4', '#8ff0e0'],
                fios = [],
                [cx, cy, cz] = CM;
            // Cada caminho é uma trança: os mesmos pontos, com os fios se afastando e se juntando.
            const tranca = (pontos, quantos, grossura, solta, perdida) => {
                for (let k = 0; k < quantos; k++) {
                    const g = new T.TubeGeometry(
                            new T.CatmullRomCurve3(pontos.map(([x, y, z], i) => V3(x + sin(i * 1.3 + k * 2.1) * solta, y + sin(i * 0.9 + k * 1.7 + 1) * solta, z + cos(i * 1.1 + k * 2.6) * solta))),
                            pontos.length * 7,
                            grossura,
                            5
                        ),
                        n = g.attributes.position.count,
                        c = cru(TONS[fios.length % 5]),
                        marca = (perdida ? -1 : 1) * (0.05 + rnd());
                    g.setAttribute('cor', new T.BufferAttribute(new Float32Array(n * 3).map((_, i) => [c.r, c.g, c.b][i % 3]), 3));
                    g.setAttribute('fio', new T.BufferAttribute(new Float32Array(n * 2).map((_, i) => (i % 2 ? pontos.length * 1.4 : marca)), 2));
                    fios.push(g);
                }
            };
            const roda = (r, g, y) => [cos(g * G) * r, y, sin(g * G) * r],
                volta = (de, ate, passo, f) => Array.from({ length: Math.floor(abs(ate - de) / passo) + 1 }, (_, i) => f(de + Math.sign(ate - de) * i * passo)),
                abismo = INF.map((q, i) => [cos(i * 1.9) * q.r * 0.7, q.y + 26, OZ + sin(i * 1.9) * q.r * 0.7]);
            // Vem do Nada, passa por todas as moradas e sai pela casa e pelo Ponto de Fuga.
            tranca([[-1900, 420, 700], [-1150, 240, 420], ...volta(165, -200, 15, g => roda(545 + 34 * sin(g * 3 * G), g, 95 + 60 * sin(g * 6 * G))), [-420, 260, -560], FU, [220, 390, -830], [cx + 24, cy + 40, cz + 16], [900, 420, -700], [1900, 620, -900]], 4, 1.7, 14);
            // Pelos elementos e pelos espelhos, e desce por dentro dos nove infernos.
            tranca([[1900, 520, 300], [1100, 300, 260], ...volta(20, 350, 15, g => roda(330 + 40 * sin(g * 4 * G), g, 95 + 45 * sin(g * 5 * G))), roda(480, 40, 150), roda(560, 75, 60), ...abismo, [-500, abismo.at(-1)[1] - 80, 500], [-1500, abismo.at(-1)[1] - 20, 900]], 4, 1.6, 12);
            // Atravessa Aedros de ponta a ponta.
            tranca([[-1800, 700, -500], [-800, 420, -300], [-330, 210, -110], [-60, 150, 30], [150, 150, 60], [430, 230, 90], [760, 330, -260], [cx + 24, cy + 40, cz + 16], [120, 620, -1100], [-500, 900, -1700]], 4, 1.6, 12);
            // O manto: sai pela janela da casa e se desfaz nos caminhos.
            tranca([[cx + 19, cy + 10, cz], [cx + 34, cy + 16, cz + 2], [cx + 52, cy + 34, cz + 6], [cx + 60, cy + 66, cz - 8], [cx + 36, cy + 104, cz - 26], [cx - 70, cy + 124, cz - 40], [cx - 230, cy + 90, cz - 40], FU], 7, 0.8, 5);
            // Na Era do Multiverso, de terra em terra.
            for (const [de, ate] of [[24, 99], [15, 24], [0, 15]]) {
                const l = OUTROS.filter(o => o.r > de && o.r <= ate).map(o => [o.x, o.y, o.z]);
                if (l.length > 3) tranca([[l[0][0] * 1.2, 210, l[0][2] * 1.2], ...l, l[0], [l[1][0] * 1.3, 240, l[1][2] * 1.3]], 2, 1.1, 5, true);
            }
            const m = new T.Mesh(T.mergeGeometries(fios), matFio);
            m.frustumCulled = false;
            cena.add(m);
            brilho(cx, cy + 40, cz, 300, '#ffd9a0', 0.35);
        }
        const raios = RAIOS.map(([x, y, z]) => {
            const p = [];
            let q = V3(x, y, z);
            for (let i = 0; i < 7; i++) {
                p.push(q);
                q = q.clone().add(V3((rnd() - 0.5) * 11, -6, (rnd() - 0.5) * 11));
            }
            const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p, false, 'catmullrom', 0.05), 20, 0.6, 4), new T.MeshBasicMaterial({ color: '#dff0ff' }));
            m.visible = false;
            cena.add(m);
            return m;
        });

        // ---- eras
        let era = 'unica',
            e = 0;
        const obj = new T.Object3D();
        function pintarEra() {
            const ra = 36 + (128 - 36) * liso(0.35, 1, 1 - e);
            obj.position.set(0, 0, 0);
            obj.rotation.set(0, calmo ? 0.0 : sin(U.t.value * 0.05) * 0.35, 0);
            obj.scale.setScalar(ra);
            obj.updateMatrix();
            IA.setMatrixAt(0, obj.matrix);
            IA.instanceMatrix.needsUpdate = true;
            haloA.scale.setScalar(ra * 3.5);
            OUTROS.forEach((o, i) => {
                const k = min(1, max(0, (1 - e) * 1.7 - o.f * 0.7));
                obj.position.set(o.x * (1 + k * 0.3), o.y + (calmo ? 0 : sin(U.t.value * 0.5 + i) * 1.6) - k * k * 620, o.z * (1 + k * 0.3));
                obj.rotation.set(k * 1.5, calmo ? 0 : sin(U.t.value * 0.08 + i) * 0.4, k * (o.f - 0.5) * 4);
                obj.scale.setScalar(max(0.0001, o.r * (1 - k * k * k)));
                obj.updateMatrix();
                IO.setMatrixAt(i, obj.matrix);
            });
            IO.instanceMatrix.needsUpdate = true;
            IO.visible = e > 0.001;
            matFio.uniforms.e.value = e;
            matMarca.opacity = 0.55 * liso(0.6, 1, 1 - e);
            marcas.visible = e < 0.4;
        }

        // ---- lugares
        const P = new Map();
        for (const g of A.PLANOS) for (const [id, curto, nome, verb, des] of g.planos) P.set(id, { id, curto, nome, verb, des, g: g.grupo, perdida: !!g.perdidas });
        const pol = (r, g) => [cos(g * G) * r, sin(g * G) * r],
            on = (id, x, y, z, r, o = {}) => Object.assign(P.get(id), { x, y, z, r, ...o });
        on('aedros-o-plano-material', 0, 0, 0, 128, { inc: 0.5, ly: 140, forte: 1 });
        on('plano-feerico', 0, FE + 16, -240, 82, { ly: 70, forte: 1 });
        on('plano-das-sombras', 0, SO + 8, 240, 95, { ly: 20, forte: 1, inc: 0.98 });
        on('plano-etereo', -262, 30, 0, 120, { ly: 0, perto: 1700 });
        for (const [id, g] of [
            ['plano-da-agua', -90],
            ['plano-da-terra', 0],
            ['plano-do-fogo', 90],
            ['plano-do-ar', 180]
        ]) {
            const [x, z] = pol(342, g === 90 ? 80 : g);
            on(id, x, 14, z, 100, { ly: g === 0 ? 70 : 46, forte: 1, inc: 0.42 });
        }
        on('lagrimas-de-orm', 0, 20, 360, 150, { ly: 28, perto: 1800, inc: 0.5 });
        on('plano-de-caronte', ...CA, 46, { ly: 30, forte: 1 });
        on('plano-astral', 431, -10, -431, 230, { ly: 20, forte: 1 });
        for (const p of P.values())
            if (p.verb?.startsWith('deus/')) {
                const m = MOR[p.verb.slice(5)];
                if (m) on(p.id, m.x, MY, m.z, m.r, { ly: m.r + 4, forte: 1, bola: 1, inc: 0.2 });
            }
        for (const q of INF) on(q.n, 0, q.y, OZ, q.r * 0.86, { lx: q.r + 30, ly: 4, forte: 1, inc: 0.34, inf: q.r });
        on('ponto-de-fuga', ...FU, 120, { ly: 60, forte: 1, bola: 0.5 });
        on('a-casa-do-tear', CM[0], CM[1] + 26, CM[2], 92, { ly: 74, forte: 1, bola: 0.9, inc: 0.24 });
        on('os-caminhos', 0, -190, 0, 520, { ly: 480, forte: 1, inc: 0.36 });
        on('o-nada', -1300, 200, -900, 500, { ly: 0, perto: 0 });
        for (const p of P.values())
            if (p.perdida) {
                const m = OUTROS.find(o => o.n === p.des);
                if (p.des === 'outra') on(p.id, 0, 0, 0, 205, { perto: 0, ly: 0, inc: 0.85 });
                else on(p.id, m.x, m.y, m.z, m.r * 1.25, { ly: m.r + 3, perto: m.r > 24 ? 1000 : m.r > 15 ? 850 : 700, bola: 0.8, inc: 0.6 });
            }

        // ---- câmera
        const ctl = new T.OrbitControls(cam, tela);
        Object.assign(ctl, {
            enableDamping: !calmo,
            dampingFactor: 0.07,
            minDistance: 60,
            maxDistance: 7000,
            minPolarAngle: 0.05,
            maxPolarAngle: 2.7,
            screenSpacePanning: true,
            rotateSpeed: 0.55,
            zoomToCursor: true,
            autoRotateSpeed: 0.5
        });
        ctl.mouseButtons = { LEFT: T.MOUSE.PAN, MIDDLE: T.MOUSE.DOLLY, RIGHT: T.MOUSE.ROTATE };
        ctl.touches = { ONE: T.TOUCH.PAN, TWO: T.TOUCH.DOLLY_ROTATE };
        // Dois dedos torcendo giram a roda junto com a mão.
        const dedos = new Map();
        let torcao = null;
        const EIXO = V3(0, 1, 0);
        tela.addEventListener('pointerdown', v => {
            if (v.pointerType === 'touch') {
                dedos.set(v.pointerId, [v.clientX, v.clientY]);
                torcao = null;
            }
        });
        addEventListener('pointermove', v => {
            if (!dedos.has(v.pointerId)) return;
            dedos.set(v.pointerId, [v.clientX, v.clientY]);
            if (dedos.size !== 2) return;
            const [p, q] = [...dedos.values()],
                g = atan2(q[1] - p[1], q[0] - p[0]);
            if (torcao !== null) {
                let d = g - torcao;
                d = atan2(sin(d), cos(d));
                cam.position.sub(ctl.target).applyAxisAngle(EIXO, d).add(ctl.target);
            }
            torcao = g;
        });
        for (const n of ['pointerup', 'pointercancel'])
            addEventListener(n, v => {
                dedos.delete(v.pointerId);
                torcao = null;
            });

        const ao = {};
        let voo = null,
            giro = false,
            desce = null,
            tw = 1,
            th = 1,
            livreW = 1;
        const olhar = (a, d, az, el) => a.clone().add(V3(cos(el) * sin(az), sin(el), cos(el) * cos(az)).multiplyScalar(d));
        const asp = () => livreW / th,
            baixoDe = () => medir.de?.[1] > 100;
        function voar(p, a, t = 2.2) {
            if (calmo || !t) {
                cam.position.copy(p);
                ctl.target.copy(a);
                voo = null;
                return;
            }
            voo = { p0: cam.position.clone(), a0: ctl.target.clone(), p1: p, a1: a, t: 0, T: t };
        }
        // Gira em volta do plano até nenhuma esfera ficar na frente.
        function livre(id, a, d, az, inc) {
            const bolas = [...P.values()].filter(p => p.id !== id && p.bola === 1).map(p => [V3(p.x, p.y, p.z), p.r + 14]);
            // Quem olha uma terra perdida não quer outra na frente.
            if (P.get(id).perdida) for (const o of OUTROS) if (o.n !== P.get(id).des) bolas.push([V3(o.x, o.y, o.z), o.r + 3]);
            if (id !== 'aedros-o-plano-material') bolas.push([V3(0, 0, 0), era === 'unica' ? 136 : 60]);
            const l = new T.Line3(),
                q = V3(0, 0, 0);
            for (const i of [inc, inc + 0.25, inc + 0.5, inc + 0.75])
                for (let k = 0; k < 17; k++) {
                    const g = az + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.3,
                        p = olhar(a, d, g, i);
                    l.set(a, p);
                    if (!bolas.some(([c, r]) => l.closestPointToPoint(c, true, q).distanceTo(c) < r)) return p;
                }
            return olhar(a, d, az, inc);
        }
        const vistaGeral = () => {
            const a = asp() > 1 ? V3(0, -365, 60) : V3(0, -290, 60);
            return [olhar(a, max(2950, 1480 / (0.728 * asp()) + 500), 0.3, 0.47), a];
        };
        const geral = t => {
            parar();
            matFio.uniforms.foco.value = 0.45;
            voar(...vistaGeral(), t);
        };
        function abrir(id, t) {
            const p = P.get(id);
            parar();
            giro = false;
            matFio.uniforms.foco.value = id === 'os-caminhos' ? 1.1 : 0.45;
            const r = id === 'aedros-o-plano-material' && era === 'multiverso' ? 42 : p.r,
                a = V3(p.x, p.y, p.z);
            voar(livre(id, a, r * max(4.1, (baixoDe() ? 3.7 : 3.15) / asp()), p.inf ? 0.3 : 0.16, p.inc ?? 0.3), a, t);
        }
        function mudarEra(n, ja) {
            era = n;
            if (ja || calmo) e = n === 'multiverso' ? 1 : 0;
        }
        ctl.addEventListener('start', () => {
            voo = null;
            giro = false;
            parar();
            ao.pegar?.();
        });
        const zoom = f => {
            parar();
            const d = cam.position.clone().sub(ctl.target).multiplyScalar(f);
            d.clampLength(ctl.minDistance, 6500);
            voar(ctl.target.clone().add(d), ctl.target.clone(), 0.45);
        };
        const virar = g => {
            parar();
            const d = cam.position.clone().sub(ctl.target).applyAxisAngle(EIXO, g);
            voar(ctl.target.clone().add(d), ctl.target.clone(), 0.35);
        };
        const andar = (x, y) => {
            parar();
            const k = ctl.getDistance() * 0.14,
                m = V3(0, 0, 0)
                    .setFromMatrixColumn(cam.matrixWorld, 0)
                    .multiplyScalar(x * k)
                    .add(V3(0, y * k, 0));
            voar(cam.position.clone().add(m), ctl.target.clone().add(m), 0.25);
        };

        // ---- o que está debaixo do dedo, quando não é um nome
        const raio = new T.Raycaster(),
            mouse = new T.Vector2(),
            esf = new T.Sphere(),
            ac = V3(0, 0, 0);
        function noDesenho(x, y) {
            mouse.set((x / tw) * 2 - 1, 1 - (y / th) * 2);
            raio.setFromCamera(mouse, cam);
            let m = null;
            const ve = (id, d) => {
                if (d > 0 && (!m || d < m.d)) m = { id, d };
            };
            const s = (id, x, y, z, r) => {
                esf.center.set(x, y, z);
                esf.radius = r;
                const h = raio.ray.intersectSphere(esf, ac);
                if (h) ve(id, h.distanceTo(cam.position));
            };
            s('aedros-o-plano-material', 0, 0, 0, era === 'unica' ? 128 : 36);
            for (const p of P.values()) if (p.bola && (!p.perdida || era === 'multiverso')) s(p.id, p.x, p.y, p.z, p.r * p.bola);
            if (era === 'multiverso') for (const o of OUTROS) if (o.n === 'outra') s('as-outras', o.x, o.y, o.z, o.r);
            s('plano-de-caronte', ...CA, 38);
            const pl = (y, f) => {
                const o = raio.ray.origin,
                    d = raio.ray.direction,
                    k = (y - o.y) / d.y;
                if (k > 0) {
                    const x = o.x + d.x * k,
                        z = o.z + d.z * k,
                        id = f(x, z);
                    if (id) ve(id, k);
                }
            };
            for (const q of INF) pl(q.y, (x, z) => hypot(x, z - OZ) < q.r && q.n);
            const ang = (x, z) => (atan2(z, x) / G + 360) % 360;
            pl(FE + 8, (x, z) => {
                const r = hypot(x, z),
                    g = ang(x, z);
                return r > 208 && r < 272 && g > 196 && g < 344 && 'plano-feerico';
            });
            pl(SO + 6, (x, z) => {
                const r = hypot(x, z),
                    g = ang(x, z);
                return r > 208 && r < 272 && g > 16 && g < 164 && 'plano-das-sombras';
            });
            pl(14, (x, z) => {
                const r = hypot(x, z),
                    g = ang(x, z);
                if (abs(x) < 10 && z > 300 && z < 500) return 'lagrimas-de-orm';
                if (r > 298 && r < 388) return g < 45 || g >= 315 ? 'plano-da-terra' : g < 135 ? 'plano-do-fogo' : g < 225 ? 'plano-do-ar' : 'plano-da-agua';
            });
            pl(-14, (x, z) => {
                const r = hypot(x, z);
                return r > 400 && r < 690 && 'plano-astral';
            });
            return m && m.id;
        }

        // ---- descer o rio, do mundo dos vivos ao último inferno
        const PAR = [
            ['aedros-o-plano-material', [150, 120, 420], [0, 0, 40]],
            ['plano-das-sombras', [150, 95, 285], [0, -30, 215]],
            ['plano-do-fogo', [-120, 130, 500], [0, 34, 345]],
            ['plano-de-caronte', [230, 70, 560], [90, 14, 420]],
            ['o-submundo', [0, 90, 860], [0, 55, OZ]],
            ...INF.map((q, i) => {
                const a = 0.35 + i * 0.55,
                    d = q.r * 1.25 + 190;
                return [q.n, [sin(a) * d, q.y + 86, OZ + cos(a) * d], [0, q.y + 6, OZ]];
            })
        ];
        function descer() {
            voo = null;
            giro = false;
            const k = asp() < 0.8 ? 1.55 : 1,
                pp = PAR.map(p => {
                    const a = V3(...p[2]);
                    return V3(...p[1])
                        .sub(a)
                        .multiplyScalar(k)
                        .add(a);
                }),
                aa = PAR.map(p => V3(...p[2]));
            desce = {
                u: calmo ? 0 : -1,
                p0: cam.position.clone(),
                a0: ctl.target.clone(),
                p: new T.CatmullRomCurve3(pp, false, 'centripetal'),
                a: new T.CatmullRomCurve3(aa, false, 'centripetal'),
                i: -1,
                n: PAR.length - 1
            };
        }
        function parar() {
            if (!desce) return;
            desce = null;
            ao.parou?.();
        }
        function passoDescida(dt) {
            const s = desce;
            s.u += dt / 4.6;
            if (s.u < 0) {
                const k = liso(0, 1, s.u + 1);
                cam.position.lerpVectors(s.p0, s.p.getPoint(0), k);
                ctl.target.lerpVectors(s.a0, s.a.getPoint(0), k);
            } else {
                const j = min(s.n, s.u),
                    i = floor(j),
                    f = calmo ? 0 : liso(0.18, 0.82, j - i),
                    k = min(1, (i + f) / s.n);
                s.p.getPoint(k, cam.position);
                s.a.getPoint(k, ctl.target);
                if (s.u < 4.2) passoBarco = min(0.97, 0.03 + (s.u / 4) * 0.94);
            }
            const i = min(s.n, max(0, Math.round(s.u)));
            if (i !== s.i) {
                s.i = i;
                ao.trecho?.(PAR[i][0]);
            }
            if (s.u > s.n + 1.4) parar();
        }

        // ---- tamanho: o painel cobre um lado (ou o pé) da tela, e o meio do desenho vai para a parte livre
        let dpr = min(devicePixelRatio || 1, leve ? 1.6 : 1.75);
        function medir(esquerda = 0, baixo = 0) {
            tw = tela.clientWidth || 1;
            th = tela.clientHeight || 1;
            livreW = tw - esquerda;
            R.setPixelRatio(dpr);
            R.setSize(tw, th, false);
            cam.aspect = tw / th;
            if (esquerda || baixo) cam.setViewOffset(tw, th, -esquerda / 2, baixo / 2, tw, th);
            else cam.clearViewOffset();
            cam.updateProjectionMatrix();
            almas.value = th * dpr * 1.4;
            pontos.value = dpr;
            medir.de = [esquerda, baixo];
        }
        const v = V3(0, 0, 0),
            DIR = V3(1, 0, 0);
        /* Onde o nome de um plano cai na tela. Os infernos levam o nome ao lado, do lado direito de quem olha. */
        function projetar(p, s) {
            const ly = p.id === 'aedros-o-plano-material' ? (era === 'unica' ? 132 : 40) : p.ly;
            v.set(p.x, p.y + ly, p.z);
            if (p.inf) v.addScaledVector(DIR.setFromMatrixColumn(cam.matrixWorld, 0), p.inf + 18);
            s.d = v.distanceTo(cam.position);
            v.project(cam);
            s.x = ((v.x + 1) / 2) * tw;
            s.y = ((1 - v.y) / 2) * th;
            s.z = v.z;
            return s;
        }

        let conta = 0,
            soma = 0,
            antes = 0,
            comeco = 0,
            vivo = true;
        const medida = {};
        function quadro(t) {
            if (!vivo) return;
            const dt = min(0.06, (t - antes) / 1000);
            antes = t;
            if (!calmo) U.t.value += dt;
            const alvo = era === 'multiverso' ? 1 : 0;
            if (e !== alvo) {
                e += (Math.sign(alvo - e) * dt) / 2.6;
                e = min(1, max(0, e));
            }
            pintarEra();
            mexer(U.t.value);
            if (!calmo && !desce) passoBarco = (passoBarco + dt * 0.012) % 0.97;
            moverBarco();
            raios.forEach((m, i) => {
                m.visible = !calmo && sin(U.t.value * 1.1 + i * 1.9) > 0.93;
            });
            if (desce) passoDescida(dt);
            if (voo) {
                voo.t = min(1, voo.t + dt / voo.T);
                const k = liso(0, 1, voo.t);
                cam.position.lerpVectors(voo.p0, voo.p1, k);
                ctl.target.lerpVectors(voo.a0, voo.a1, k);
                if (voo.t >= 1) voo = null;
            }
            if (desce || voo) cam.lookAt(ctl.target);
            else {
                ctl.autoRotate = giro;
                ctl.target.set(min(1500, max(-1500, ctl.target.x)), min(700, max(-1500, ctl.target.y)), min(1200, max(-1300, ctl.target.z)));
                ctl.update(dt);
            }
            cam.updateMatrixWorld();
            R.render(cena, cam);
            ao.quadro?.();
            soma += dt;
            if (++conta === 50) {
                const m = soma / 50;
                if (m > 0.034 && dpr > 0.8 && t - comeco > 5000) {
                    dpr = max(0.8, dpr * 0.82);
                    medir(...medir.de);
                }
                Object.assign(medida, { ms: +(m * 1000).toFixed(1), dpr, tri: R.info.render.triangles, draws: R.info.render.calls });
                soma = conta = 0;
            }
            requestAnimationFrame(quadro);
        }
        tela.addEventListener('webglcontextlost', v => {
            v.preventDefault();
            vivo = false;
            ao.perder?.();
        });
        async function comecar() {
            await chegou;
            medir(...medir.de);
            pintarEra();
            moverBarco();
            mexer(0);
            const [p, a] = vistaGeral();
            cam.position.copy(calmo ? p : olhar(a, 5200, -0.9, 0.75));
            ctl.target.copy(a);
            R.shadowMap.needsUpdate = true;
            await R.compileAsync(cena, cam).catch(() => {});
            requestAnimationFrame(t => {
                antes = comeco = t;
                quadro(t);
            });
        }
        return {
            P,
            ao,
            ctl,
            medida,
            comecar,
            medir,
            geral,
            abrir,
            mudarEra,
            zoom,
            virar,
            andar,
            noDesenho,
            projetar,
            descer,
            parar,
            descendo: () => !!desce,
            girar: g => {
                parar();
                voo = null;
                giro = g;
            },
            girando: () => giro,
            mostrando: () => e,
            chegarJa() {
                if (voo) voo.t = 0.9999;
                e = era === 'multiverso' ? 1 : 0;
            },
            pular: u => {
                if (desce) desce.u = u;
            },
            tamanho: () => [tw, th],
            vista: () => [...ctl.target.toArray(), ctl.getAzimuthalAngle(), ctl.getDistance()]
        };
    };
})();
