// A cena de um interior em 3D: materiais, luz, fogo, água, chuva, e o andar de quem está dentro. Não sabe de textos nem de painel.
// A sala vem pronta de js/dentro-salas.js. Uma luz só faz sombra, e a sombra é tirada uma vez: por isso cabe no celular.
(function () {
    const A = window.Aedros, T = window.TRES;
    const { PI, sin, cos, min, max, abs, hypot, exp, atan2, floor } = Math;
    const FIM = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
    // O ruído vem pronto numa textura: feito em conta, o material levava segundos para abrir.
    const RUIDO = `uniform sampler2D tNuv;float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
        float rr(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
        float nuv(vec2 p){return textureLod(tNuv,p*.0625,0.).r;}`;
    function texturaDeRuido() {
        const N = 512, V = 16, tabela = Float32Array.from({ length: 6400 }, (_, i) => { const s = sin(i * 127.1 + 3.7) * 43758.5453; return s - floor(s); }), d = new Uint16Array(N * N);
        const meio = v => { if (v < 6.2e-5) return 0; const e = floor(Math.log2(v)); return e + 15 << 10 | min(1023, Math.round((v / 2 ** e - 1) * 1024)); };
        const oitava = (x, y, k) => { const n = V * k, i = floor(x * k), j = floor(y * k), a = x * k - i, b = y * k - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), t = (p, q) => tabela[(p % n + q % n * n + k * 71) % 6400]; return (t(i, j) * (1 - u) + t(i + 1, j) * u) * (1 - v) + (t(i, j + 1) * (1 - u) + t(i + 1, j + 1) * u) * v; };
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = x / N * V, q = y / N * V; d[y * N + x] = meio(oitava(p, q, 1) * .55 + oitava(p, q, 2) * .3 + oitava(p, q, 5) * .15); }
        const t = new T.DataTexture(d, N, N, 1028, 1016);
        t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true;
        return t;
    }

    // O desenho de cada matéria (MATERIAS, em js/dentro-pecas.js). alt é o relevo, em metros, e brilha quanto a face reflete.
    const PINTAR = `
        diffuseColor.rgb=pow(vC.rgb,vec3(2.2));
        float mat=floor(vC.a+.5),alt=0.,brilha=.06,aceso=0.;vec2 q=vJ;
        float pm=max(max(fwidth(q.x),fwidth(q.y)),.0002),perto=1.-smoothstep(.01,.05,pm),meio=1.-smoothstep(.05,.22,pm);
        vec3 c=diffuseColor.rgb;
        // Com as texturas prontas, a face escolhe um quadro da tira; o desenho feito em conta fica para o que ela não tem.
        float aspero=-1.,metalico=0.;
        #ifdef TEXTURAS
        int qual=quadros[int(mat)];
        if(qual>=0){
            float esc=1./lados[qual];vec2 uT=q,gx=dFdx(q)*esc,gy=dFdy(q)*esc;
            // Olhar de raspão mostra a pedra mais alta na frente da junta: o quadro escorrega conforme a altura.
            float fundo=mat>1.5&&mat<2.5?.05:mat>4.5&&mat<5.5?.03:mat>6.5&&mat<7.5?.09:mat>11.5&&mat<12.5?.04:mat>19.5?.07:0.;
            #if PASSOS>0
            if(fundo>0.&&pm<.03){vec3 sx=dFdx(vM),sy=dFdy(vM),nn=normalize(vN),r1=cross(sy,nn),r2=cross(nn,sx),olha=normalize(cameraPosition-vM);vec2 jx=dFdx(vJ),jy=dFdy(vJ);
                vec3 Tt=r1*jx.x+r2*jy.x,Bt=r1*jx.y+r2*jy.y;float kk=inversesqrt(max(dot(Tt,Tt),dot(Bt,Bt))+1e-20)*sign(dot(sx,r1));
                vec2 vai=-vec2(dot(olha,Tt),dot(olha,Bt))*kk/max(.28,dot(olha,nn))*fundo*(1.-smoothstep(.012,.03,pm))/float(PASSOS);float h=1.,passo=1./float(PASSOS),alta=1.,nitido=log2(max(length(gx),length(gy))*768.);vec2 u=uT;float antesH=0.;
                for(int i=0;i<PASSOS;i++){alta=textureLod(tRel,vec3(u*esc,qual),nitido).a;if(alta>=h)break;antesH=h-alta;u+=vai;h-=passo;}
                float dep=alta-h,w=clamp(dep/max(1e-3,dep+antesH),0.,1.);uT=h<1.?u-vai*w:u;}
            #endif
            vec3 tx=textureGrad(tCor,vec3(uT*esc,qual),gx,gy).rgb;tx=pow(tx,vec3(2.2));vec4 re=textureGrad(tRel,vec3(uT*esc,qual),gx,gy);
            // Morro visto de longe: a mesma foto outra vez, bem maior, para a repetição não aparecer.
            if(mat>6.5&&mat<7.5&&pm>.01){vec3 g=textureGrad(tCor,vec3(q*esc*.13+.3,qual),gx*.13,gy*.13).rgb;tx=mix(tx,pow(g,vec3(2.2)),smoothstep(.01,.04,pm)*.75);}
            // A cor da sala manda no pano; na pedra e na madeira a foto fala mais alto.
            float lum=dot(c,vec3(.3,.58,.12)),lm=dot(medias[qual],vec3(.3,.58,.12));bool tinge=mat>5.5&&mat<6.5;
            vec3 alvo=tinge?c:mix(c,medias[qual]*clamp(lum/lm,.45,1.9),.62);
            c=alvo*tx/medias[qual];c=min(c,vec3(.92));
            c*=.84+.32*nuv(q*.21+float(qual)*3.);
            aspero=re.b;relevo=vec4(re.xy*2.-1.,gx.x*gy.y-gx.y*gy.x,1.);if(tinge){relevo.xy*=.8;c*=.8+.4*nuv(q*3.1);}
            brilha=.05;if(mat>7.5&&mat<8.5){metalico=.85;c=max(c,vec3(.12));aspero=clamp(aspero*.8,.25,.75);}
            if(mat>19.5)c=mix(c,vec3(.13,.2,.06),smoothstep(.6,.85,nuv(q*.9+9.))*.4);
        }
        else
        #endif
        if(mat<.5){c*=.95+.1*nuv(q*9.);}
        else if(mat<1.5||(mat>13.5&&mat<14.5)){
            float L=mat>10.?.19:9.,fi=floor(q.y/L),fy=fract(q.y/L),s=hh(vec2(fi,3.1));
            float u=q.x+s*7.,comp=2.3+s,ci=floor(u/comp),fu=fract(u/comp)*comp;
            float veio=nuv(vec2(u*.9,q.y*26.+s*40.)+nuv(vec2(u*.6,q.y*5.))*2.4);
            c*=mix(1.,.72+.56*veio,meio);
            if(mat>10.){float t=hh(vec2(fi,ci));c*=.8+.4*t;float j=max(smoothstep(.06+pm*4.,.0,min(fy,1.-fy)),smoothstep(.012+pm,0.,min(fu,comp-fu)));c*=1.-.72*j*meio;alt=-.006*j;float prego=smoothstep(.012,.007,length(vec2(min(fu,comp-fu)-.05,(fy-.5)*L)));c*=1.-.6*prego*perto;}
            alt+=veio*.0016;brilha=.16;
        }else if(mat<2.5){
            vec2 t=vec2(.72,.34),g=q/t;g.x+=floor(g.y)*.5+.12*hh(vec2(floor(g.y),1.));vec2 i=floor(g),f=fract(g);float n=nuv(q*7.);
            vec2 d=min(f,1.-f)*t;float j=smoothstep(.03,.006,min(d.x,d.y)+(n-.5)*.018);
            c*=(.78+.44*hh(i))*(.82+.36*n);c=mix(c,vec3(.17,.155,.14)*(.7+.5*n),j*.8*meio);alt=-j*.02+n*.009;brilha=.05;
        }else if(mat<3.5){float n=nuv(q*2.2),m=nuv(q*21.);c*=.84+.2*n+.12*m*meio;c=mix(c,c*vec3(.72,.66,.58),smoothstep(.62,.8,nuv(q*.8+4.))*.4);alt=m*.0035+n*.006;brilha=.03;}
        else if(mat<4.5){float v=nuv(q*1.3+nuv(q*2.7)*1.7),w=1.-abs(v*2.-1.);w=pow(w,16.);float n=nuv(q*9.);c*=.92+.1*n;c=mix(c,c*vec3(.55,.55,.6),w*.5);brilha=.42;alt=n*.0004;}
        else if(mat<5.5){vec2 g=q/.82;g.x+=floor(g.y)*.37;vec2 i=floor(g),f=fract(g);vec2 d=min(f,1.-f)*.82;float n=nuv(q*5.),j=smoothstep(.022,.004,min(d.x,d.y)+(n-.5)*.012);c*=(.76+.42*hh(i))*(.8+.36*n);c=mix(c,vec3(.09,.08,.07),j*.75*meio);alt=-j*.014+n*.005;brilha=.2;}
        else if(mat<6.5){vec2 t=q*150.;float tr=(sin(t.x)*.5+.5)*(sin(t.y)*.5+.5);c*=.88+.2*nuv(q*6.)+.14*(tr-.3)*(1.-smoothstep(.002,.008,pm));brilha=.02;alt=nuv(q*5.)*.006;}
        else if(mat<7.5){float n=nuv(q*1.1),m=nuv(q*4.3+n*2.),o=nuv(q*15.);c*=.5+.5*n+.42*m+.18*o*meio;c=mix(c,c*vec3(1.12,1.,.82),smoothstep(.5,.75,n));alt=n*.1+m*.022+o*.0022;brilha=.05;}
        else if(mat<8.5){float n=nuv(vec2(q.x*3.,q.y*40.));c*=.85+.3*n;brilha=.85;}
        else if(mat<9.5){float n=nuv(q*7.+vec2(0.,tempo*.12)),m=nuv(q*3.-tempo*.05);float b=smoothstep(.34,.72,n*.6+m*.5);c=mix(vec3(.05,.012,.006),vec3(1.,.24,.03),b)+vec3(1.,.7,.2)*smoothstep(.62,.85,n)*b;aceso=1.;}
        else if(mat<10.5){vec2 g=vec2(q.x+q.y*.62,q.x-q.y*.62)/.2;vec2 f=fract(g);float j=smoothstep(.07,.02,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));c*=(.72+.4*hh(floor(g)))*(1.-.6*j*meio);aceso=.95;brilha=.5;}
        else if(mat<11.5){float r=sin(q.x*31.)*sin(q.x*13.+1.);c*=.86+.2*nuv(q*30.);c=mix(c,vec3(.55,.36,.1),smoothstep(.9,.97,r)*.6*meio);brilha=.12;}
        else if(mat<12.5){float n=nuv(q*2.),m=nuv(q*13.);c*=.62+.4*n+.34*m;alt=n*.02+m*.012;brilha=.02;}
        else if(mat<13.5){vec2 g=q/.3,i=floor(g),f=fract(g);vec2 d=min(f,1.-f)*.3;float j=smoothstep(.009,.002,min(d.x,d.y));float e=mod(i.x+i.y,2.);c*=.86+.2*hh(i)-.1*e;float fl=length(f-.5);c=mix(c,c*vec3(.55,.72,.78),smoothstep(.03,.0,abs(fl-.3)-.02)*.45*meio);c=mix(c,vec3(.5,.47,.42),j*.6*meio);alt=-j*.005;brilha=.5;}
        else if(mat<15.5){float n=nuv(vec2(q.x*4.,q.y*40.));c*=.6+.7*n;alt=n*.006;}
        else if(mat<16.5){float n=nuv(q*11.);c*=.8+.3*n;brilha=1.2;}
        else if(mat<17.5)aceso=1.;
        else if(mat>21.5){float n=nuv(q*.23),m=nuv(q*2.1+5.),o=nuv(vec2(q.x*31.+m*3.,q.y*17.));c*=(.62+.5*n)*(.78+.4*m)*mix(1.,.6+.8*o,meio);c=mix(c,c*vec3(1.35,1.12,.6),smoothstep(.5,.8,nuv(q*.11+7.))*.6);alt=o*.012;brilha=.04;}
        // Moeda sobre moeda: em cada casa uma cai torta, e a de cima cobre as vizinhas.
        else if(mat>20.5){vec2 g=q/.05,i0=floor(g),tl=vec2(0.);float cima=-1.,bd=0.,lo=smoothstep(.007,.026,pm);
            for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 k=i0+vec2(x,y);float a=hh(k+3.1),b=hh(k+19.7),pr=hh(k+41.3);vec2 d=g-k-.5-(vec2(a,b)-.5)*.8;float r=length(d);if(r<.63&&pr>cima){cima=pr;bd=r;tl=(vec2(b,a)-.5)*2.;}}
            vec3 m=cima<0.?c*.1:c*(.6+.55*cima)*(1.-.45*smoothstep(.04,.0,abs(bd-.5)))*(1.-.35*smoothstep(.58,.63,bd));
            c=mix(m,c*(.4+.65*nuv(q*7.)),lo);aspero=.3;metalico=.95;relevo=vec4(tl*mix(.5,.3,lo),0.,1.);alt=0.;}
        else if(mat>19.5){float n=nuv(vec2(q.x*3.4+nuv(q*1.3)*1.6,q.y*.55)),m=nuv(vec2(q.x*11.,q.y*2.6)),r=smoothstep(.28,.62,n*.7+m*.4);c*=.34+.95*r;c=mix(c,vec3(.13,.2,.06),smoothstep(.55,.8,nuv(q*.9+9.))*.5);alt=r*.05+m*.008;}
        else if(mat>18.5){vec2 g=q*5.5;float n=nuv(g*1.7),m=nuv(g*.45+3.),b=abs(dot(normalize(cameraPosition-vM),normalize(vN)));if(b<.16+.55*smoothstep(.7,.3,n))discard;c*=.45+.8*n+.35*m;c+=vec3(.07,.09,.0)*smoothstep(.55,.8,n);alt=n*.05;brilha=.05;aceso=.09;}
        else{float n=nuv(vM.xz*6./(8.+abs(vM.y))+vec2(tempo*.02,0.)),k=smoothstep(.42,.72,n);c=mix(mix(c,vec3(.95,.97,1.),k*.8),vec3(.09,.11,.17)*(.5+n*1.3),molhado);aceso=.5;}
        // Perto das quinas da sala a luz chega menos.
        vec3 nm=normalize(vN);
        if(caixa.x>0.){vec3 w=abs(nm);float a=1.;float dx=caixa.x-abs(vM.x),dz=caixa.z-abs(vM.z),dy=min(vM.y,caixa.y>0.?caixa.y-vM.y:9.);if(w.x<.7)a*=mix(.62,1.,smoothstep(0.,1.1,dx));if(w.z<.7)a*=mix(.62,1.,smoothstep(0.,1.1,dz));if(w.y<.7)a*=mix(.6,1.,smoothstep(-.1,.8,dy));if(aceso<.1)c*=a;}
        else if(aceso<.1&&abs(nm.y)<.7)c*=mix(.6,1.,smoothstep(-.1,.9,vM.y));
        diffuseColor.rgb=c;`;

    A.cenaDeDentro = ({ tela, calmo, leve, sala: b, imagem, texturas = null }) => {
        let R;
        try { R = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' }); } catch { return null; }
        R.shadowMap.enabled = true;
        R.shadowMap.type = T.PCFShadowMap;
        R.shadowMap.autoUpdate = false;
        R.toneMapping = T.ACESFilmicToneMapping;
        R.toneMappingExposure = 1.12;
        const cena = new T.Scene(), cam = new T.PerspectiveCamera(66, 1, .06, 160), ao = {}, clima = b.clima;
        cena.background = new T.Color(clima.fundo || '#0b0a0c');
        const nevoa = clima.neblina ? new T.Fog(clima.neblina[0], clima.neblina[1], clima.neblina[2]) : null;
        cena.fog = nevoa;
        let lente = texturas && !new URLSearchParams(location.search).has('sem-lente') ? A.lenteDeDentro(R, { leve }) : null;
        const U = { tNuv: { value: texturaDeRuido() }, tempo: { value: 0 }, caixa: { value: new T.Vector3(b.sala.l / 2, b.chuva ? 0 : b.sala.h, b.sala.p / 2) }, molhado: { value: 0 }, relampago: { value: 0 } };
        if (b.sala.livre) U.caixa.value.set(0, 0, 0);

        // ---------- as texturas de parede e chão, uma tira só para a cor e outra para o relevo
        const chao = texturas?.chao;
        if (chao) {
            U.tCor = { value: A.tiraDeFotos(chao.cor, leve ? 768 : 1024, leve ? 4 : 8) }; U.tRel = { value: A.tiraDeRelevo(chao.relevo, leve ? 512 : 768, leve ? 2 : 8) };
            U.medias = { value: chao.medias.map(m => new T.Vector3(...m)) }; U.lados = { value: chao.lados }; U.quadros = { value: chao.quadros };
        }

        // ---------- a malha
        const material = new T.MeshStandardMaterial({ roughness: .9, metalness: 0 });
        material.onBeforeCompile = s => {
            Object.assign(s.uniforms, U);
            s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 cor;attribute vec2 jan;attribute float viva;varying vec4 vC;varying vec2 vJ;varying vec3 vM,vN;uniform float tempo;')
                .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=vec4(cor.rgb/255.,cor.a);vJ=jan;vN=normal;if(viva>0.){float k=max(0.,transformed.y-.5);transformed.x+=sin(tempo*1.1+viva*9.)*.012*k;transformed.z+=cos(tempo*.8+viva*7.)*.01*k;transformed.y+=sin(tempo*1.7+viva*5.)*.003*k;}vM=transformed;');
            s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vC;varying vec2 vJ;varying vec3 vM,vN;uniform float tempo,molhado,relampago;uniform vec3 caixa;${RUIDO}\nvec4 relevo=vec4(0.);${chao ? `\n#define TEXTURAS\n#define PASSOS ${leve ? 0 : 10}\nuniform mediump sampler2DArray tCor,tRel;uniform vec3 medias[${chao.lados.length}];uniform float lados[${chao.lados.length}];uniform int quadros[24];` : ''}`)
                .replace('#include <color_fragment>', PINTAR)
                .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=aspero>=0.?aspero:mat>15.5&&mat<16.5?.28:mix(.92,.3,clamp(brilha,0.,1.));roughnessFactor=mix(roughnessFactor,.16,molhado*.7*step(.5,normalize(vN).y));')
                .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mat>20.5&&mat<21.5?metalico:mat>15.5&&mat<16.5?.95:mat>7.5&&mat<8.5?max(metalico,.7):metalico;')
                .replace('#include <normal_fragment_maps>', `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec2 dh=vec2(dFdx(alt),dFdy(alt))*(1.-smoothstep(.012,.07,pm));vec3 gr=sign(dt)*(dh.x*r1+dh.y*r2);normal=normalize(abs(dt)*normal-gr);if(relevo.w>.5){vec2 gx=dFdx(vJ),gy=dFdy(vJ);vec3 T=r1*gx.x+r2*gy.x,B=r1*gx.y+r2*gy.y;float k=inversesqrt(max(dot(T,T),dot(B,B))+1e-20);normal=normalize(T*k*relevo.x*sign(dt)+B*k*relevo.y*sign(dt)+normal*.8);}}`)
                .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=diffuseColor.rgb*aceso*(mat>17.5?1.7:mat>16.5?1.3:mat>9.5?1.15:2.1);if(aceso>.1)diffuseColor.rgb*=.2;
                    totalEmissiveRadiance+=diffuseColor.rgb*relampago*vec3(.55,.65,.9);`);
        };
        // De três em três bytes a placa lê torto: a normal vai de quatro em quatro.
        const quatro = n => { const s = new Int8Array(n.length / 3 * 4); for (let i = 0, j = 0; i < n.length; i += 3, j += 4) for (let k = 0; k < 3; k++) s[j + k] = Math.round(n[i + k] * 127); return s; };
        const grupoTeto = new T.Group();
        cena.add(grupoTeto);
        for (const [nome, m] of Object.entries(b.malhas)) {
            if (!m.idx.length) continue;
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.BufferAttribute(new Float32Array(m.pos), 3));
            g.setAttribute('normal', new T.BufferAttribute(quatro(m.nor), 4, true));
            g.setAttribute('cor', new T.BufferAttribute(Uint8Array.from(m.cor, v => Math.round(v)), 4));
            g.setAttribute('jan', new T.BufferAttribute(new Float32Array(m.jan), 2));
            g.setAttribute('viva', new T.BufferAttribute(new Float32Array(m.viva), 1));
            g.setIndex(new T.BufferAttribute(m.pos.length / 3 > 65535 ? new Uint32Array(m.idx) : new Uint16Array(m.idx), 1));
            const o = new T.Mesh(g, material);
            o.receiveShadow = true;
            o.castShadow = nome !== 'teto';
            o.frustumCulled = false;
            (nome === 'fixo' ? cena : grupoTeto).add(o);
        }
        const solido = b.malhas.fixo;

        // ---------- os modelos prontos
        const CLAREIA = { coisa: 1.7, movel: 1.15 }, peles = new Map(), CLARO = 'vColor=vec4(pow(color.rgb,vec3(2.2)),1.);';
        const peleDe = (familia, nome, foto = nome) => {
            const k = `${familia}|${foto}`;
            if (peles.has(k)) return peles.get(k);
            const o = A.MODELOS[familia].peles[nome] || { aspero: .92, dupla: nome === 'pano' }, m = new T.MeshStandardMaterial({ color: new T.Color().setScalar(CLAREIA[nome] || 1), map: /^(pano|espectro|pelo|bigode)$/.test(nome) ? null : texturas.pele(foto), normalMap: o.normal ? texturas.pele(`${nome}-n`) : null, roughness: o.aspero ?? .8, metalness: o.metal || 0, vertexColors: true, alphaTest: o.furo || 0, ...(o.arm && { roughnessMap: texturas.pele(`${nome}-a`), metalnessMap: texturas.pele(`${nome}-a`), aoMap: texturas.pele(`${nome}-a`), roughness: 1, metalness: 1 }), side: o.dupla ? T.DoubleSide : T.FrontSide });
            m.onBeforeCompile = s => {
                Object.assign(s.uniforms, { tempo: U.tempo, relampago: U.relampago });
                s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float viva;uniform float tempo;').replace('#include <color_vertex>', CLARO)
                    .replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vento ? 'float vt=sin(tempo*.9+position.x*.7+position.z*.9)+.5*sin(tempo*2.3+position.x*2.1);transformed.x+=vt*.012*min(position.y,4.);transformed.z+=vt*.008*min(position.y,4.);' : 'if(viva>0.){float k=max(0.,transformed.y-.5);transformed.x+=sin(tempo*1.1+viva*9.)*.012*k;}'}`);
                s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float relampago;').replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=diffuseColor.rgb*(relampago*vec3(.55,.65,.9)${o.vento ? '+.07' : ''});`);
                if (o.vento && !o.normal) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
            };
            m.customProgramCacheKey = () => `pele-${Boolean(o.vento)}-${Boolean(o.dupla)}-${o.normal || 0}`;
            peles.set(k, m);
            return m;
        };
        const malhaDe = q => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(q.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(q.nor, 4, true)); g.setAttribute('uv', new T.BufferAttribute(q.uv, 2)); g.setAttribute('color', new T.BufferAttribute(q.cor, 4, true)); if (q.viva) g.setAttribute('viva', new T.BufferAttribute(q.viva, 1)); g.setIndex(new T.BufferAttribute(q.idx, 1)); return g; };
        let gente = null, tOssos = null;
        const nasMaos = [], magias = [];
        if (texturas) {
            for (const q of A.fundirModelos(b.modelos)) { const o = new T.Mesh(malhaDe(q), peleDe(q.familia, q.pele)); o.receiveShadow = true; o.castShadow = q.grupo !== 'teto'; o.frustumCulled = false; (q.grupo === 'fixo' ? cena : grupoTeto).add(o); }
            gente = A.juntarGente?.(b.pessoas);
        }
        if (gente) {
            tOssos = new T.DataTexture(gente.tabela, gente.ossos * 3, gente.pessoas.length, T.RGBAFormat, 1015); tOssos.needsUpdate = true;
            for (const q of gente.malhas) {
                const base = peleDe('gente', q.pele), m = base.clone(), ehPele = q.pele.startsWith('pele'), ehFio = /^(fio|sobrancelha|cilio)/.test(q.pele), ehPelo = q.pele === 'pelo', ehOlho = q.pele.startsWith('olho'), gatoOlho = q.pele === 'olho-gato', PELOS = leve ? 15 : 26, antes = base.onBeforeCompile;
                m.onBeforeCompile = s => {
                    antes(s);
                    s.uniforms.tOssos = { value: tOssos };
                    s.vertexShader = s.vertexShader.replace('attribute float viva;', `attribute vec4 osso,peso;attribute float dono;uniform highp sampler2D tOssos;
                        mat4 umOsso(float i){int x=int(i+.5)*3,y=int(dono+.5);return transpose(mat4(texelFetch(tOssos,ivec2(x,y),0),texelFetch(tOssos,ivec2(x+1,y),0),texelFetch(tOssos,ivec2(x+2,y),0),vec4(0.,0.,0.,1.)));}${q.mexe ? 'attribute vec4 pisca,fala;' : ''}${ehPelo ? `varying vec3 vR,vRN;varying vec4 vPl;` : ''}`)
                        .replace('#include <beginnormal_vertex>', 'mat4 mO=umOsso(osso.x)*peso.x+umOsso(osso.y)*peso.y+umOsso(osso.z)*peso.z+umOsso(osso.w)*peso.w;mO/=max(.01,mO[3][3]);vec3 objectNormal=normalize(mat3(mO)*normal);')
                        .replace(/#include <begin_vertex>[^\n]*\n[^\n]*/, `vec3 deitado=position;
                            ${q.mexe ? `{float quem=floor(dono+.5),modo=fract(dono+.5)-.5,t=mod(tempo+quem*1.73,3.4+mod(quem*.77,2.1)),fecha=modo>.3?1.:smoothstep(0.,.07,t)*(1.-smoothstep(.1,.22,t));
                            float voz=modo>.1&&modo<.3?max(0.,sin(tempo*9.+quem)*.5+sin(tempo*15.7+quem*2.)*.35+.25)*smoothstep(-.2,.3,sin(tempo*.9+quem*2.4)):0.;deitado+=(pisca.xyz*fecha+fala.xyz*voz)*${A.GESTO_DO_ROSTO.toFixed(4)};}` : ''}
                            ${ehPelo ? `float camada=float(gl_InstanceID)/float(${PELOS - 1});vR=position;vRN=normal;vPl=vec4(uv.x,uv.y,camada,0.);
                            {vec3 cai=abs(position.x)>.4?vec3(sign(position.x),-.3,0.):uv.y>0.?vec3(0.,-.4,0.):normalize(position-vec3(0.,1.62,.16))*.8+vec3(0.,-.45,-.1);cai-=normal*dot(cai,normal);deitado+=normal*uv.x*camada*.72+cai*uv.x*camada*camada*.75;}` : ''}
                            vec3 transformed=(mO*vec4(deitado,1.)).xyz;${ehPelo ? 'transformed.x+=sin(tempo*1.4-uv.y*3.2)*.13*uv.y*uv.y;transformed.z+=cos(tempo*.9-uv.y*2.)*.05*uv.y*uv.y;' : ''}`);
                    // O pelo: muitas cascas finas, e em cada uma só fica o fio que ainda não acabou.
                    if (ehPelo) s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
                        varying vec3 vR,vRN;varying vec4 vPl;float hp(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}`)
                        .replace('#include <color_fragment>', `{vec3 an=abs(vRN);vec2 g=an.z>an.x&&an.z>an.y?vR.xy:an.x>an.y?vR.zy:vR.xz;float dens=620.,nv=max(0.,floor(log2(max(1.,max(length(dFdx(g)),length(dFdy(g)))*dens*.75))));g*=dens/exp2(nv);vec2 i=floor(g),f=fract(g)-.5;float a=hp(i),b=hp(i+7.7),h=vPl.z;
                        if(h>0.&&(vPl.x<.0012||a*.62+.38<h||length(f-(vec2(b,a)-.5)*.5)>.62*(1.-h*.72)))discard;
                        diffuseColor.rgb=pow(vColor.rgb,vec3(1.))*mix(vPl.x<.0012?1.:.5,1.35,h)*(.78+.44*b);}`);
                    // O brilho corre ao longo do fio, e não em volta de um ponto.
                    if (ehFio) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
                        {vec3 baixo=(viewMatrix*vec4(.12,-1.,.08,0.)).xyz,fio=normalize(baixo-normal*dot(baixo,normal)+vec3(1e-4));float mecha=texture2D(map,vMapUv).g;fio=normalize(fio+normal*(mecha-.3)*.6);vec3 soma=vec3(0.);
                        #if NUM_POINT_LIGHTS>0
                        for(int k=0;k<NUM_POINT_LIGHTS;k++){vec3 L=pointLights[k].position+vViewPosition;float d=length(L);L/=d;vec3 H=normalize(L+normalize(vViewPosition));float th=dot(fio,H),se=sqrt(max(0.,1.-th*th)),th2=dot(normalize(fio+normal*.18),H),se2=sqrt(max(0.,1.-th2*th2));soma+=pointLights[k].color*getDistanceAttenuation(d,pointLights[k].distance,pointLights[k].decay)*smoothstep(-.3,.6,dot(normal,L))*(pow(se,70.)*.018+pow(se2,18.)*diffuseColor.rgb*.24);}
                        #endif
                        reflectedLight.directSpecular=reflectedLight.directSpecular*.15+soma*(.4+mecha);reflectedLight.indirectSpecular*=.12;}`);
                    // Olho molhado: um ponto de luz que não depende de onde a vela está, e a sombra da pálpebra em cima.
                    if (ehOlho) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
                        {vec3 vis=normalize(vViewPosition),re=reflect(-vis,normal);float b1=pow(max(0.,dot(re,normalize(vec3(-.35,.55,.75)))),${gatoOlho ? '160.' : '240.'}),b2=pow(max(0.,dot(re,normalize(vec3(.5,.1,.85)))),60.);totalEmissiveRadiance+=vec3(1.,.96,.9)*(b1*1.5+b2*.07)+diffuseColor.rgb*${gatoOlho ? '.55' : '.10'};}`);
                    // A cor pedida entra só onde a foto é cinza: corda, couro e galão ficam como vieram.
                    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', q.pele === 'pano' ? 'diffuseColor.rgb=vColor.rgb*(.8+.2*vNormal.y+.12*abs(vNormal.z));' : ehFio ? 'diffuseColor.rgb=(vColor.rgb*2.8+.018)*diffuseColor.rgb*(.55+1.5*diffuseColor.g);' : q.pele === 'espectro' ? 'diffuseColor=vec4(.01,.03,.06,.6);' : ehPele ? 'diffuseColor.rgb*=vColor.rgb;' : q.pele.startsWith('olho') || ehPelo ? '' : q.pele === 'bigode' ? 'diffuseColor.rgb=vec3(.9);' : /^(habito|la|vestido|tunica|saia)$/.test(q.pele) ? 'float mx=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),mn=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));diffuseColor.rgb=mix(vColor.rgb*diffuseColor.r*4.2,diffuseColor.rgb,smoothstep(.12,.35,(mx-mn)/max(.004,mx)));' : q.pele === 'botina' ? 'diffuseColor.rgb*=vec3(.16,.085,.045);' : 'diffuseColor.rgb*=1.25;');
                    // A luz atravessa um pouco a pele: a beirada da sombra puxa para o vermelho.
                    if (q.pele === 'espectro') s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'float bd=1.-abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=vec3(.12,.42,.95)*(.42+3.2*bd*bd)*(.8+.2*sin(vViewPosition.y*26.+tempo*3.));').replace('uniform float relampago;', 'uniform float relampago,tempo;');
                    if (ehPele) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.09,.03,.015)*smoothstep(0.,.5,dot(reflectedLight.directDiffuse,vec3(1.)));reflectedLight.indirectDiffuse*=vec3(1.12,1.02,.96);')
                        // Poro e ruga tirados da própria foto, só de perto; testa e nariz brilham mais que a bochecha.
                        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
                        {vec2 ax=dFdx(vMapUv),ay=dFdy(vMapUv);float px=max(length(ax),length(ay))*1024.;float am=max(1.,1.6/max(px,.01));ax*=am;ay*=am;vec3 pesos=vec3(.2,.6,.2);float p0=dot(texture2D(map,vMapUv).rgb,pesos),p1=dot(texture2D(map,vMapUv+ax).rgb,pesos),p2=dot(texture2D(map,vMapUv+ay).rgb,pesos);vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*((p1-p0)*r1+(p2-p0)*r2)*.0042/am*(1.-smoothstep(1.5,5.,px));normal=normalize(abs(dt)*normal-gr);roughnessFactor=clamp(.62-.35*p0,.34,.62);}`);
                };
                if (ehFio) m.alphaToCoverage = true; if (ehPelo) { m.map = null; m.roughness = .85; } if (q.pele === 'espectro') { m.transparent = true; m.roughness = 1; }
                m.customProgramCacheKey = () => `gente-${q.pele}-${Boolean(q.mexe)}`;
                const g = malhaDe(q); g.setAttribute('osso', new T.BufferAttribute(q.osso, 4)); g.setAttribute('peso', new T.BufferAttribute(q.peso, 4, true)); g.setAttribute('dono', new T.BufferAttribute(q.dono, 1));
                if (q.mexe) { const metade = de => q.mexe.filter((_, i) => (i & 4) === de); g.setAttribute('pisca', new T.BufferAttribute(metade(0), 4, true)); g.setAttribute('fala', new T.BufferAttribute(metade(4), 4, true)); }
                const o = ehPelo ? new T.InstancedMesh(g, m, PELOS) : new T.Mesh(g, m);
                if (ehPelo) for (let k = 0; k < PELOS; k++) o.setMatrixAt(k, new T.Matrix4());
                o.frustumCulled = false; o.receiveShadow = true; cena.add(o);
            }
            // A magia nas mãos de quem conjura: uma brasa de luz virada para quem olha.
            for (const p of gente.pessoas) if (p.magia) for (const lado of [0, 1]) {
                const c = lado && p.magia2 || p.magia, o = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { tempo: U.tempo, tNuv: U.tNuv, tinta: { value: new T.Vector3(...c) }, vez: { value: lado * 3 + p.fase } }, vertexShader: 'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy*.3,-.02,0.));}',
                    fragmentShader: `varying vec2 vU;uniform float tempo,vez;uniform vec3 tinta;${RUIDO}void main(){float r=length(vU),a=atan(vU.y,vU.x),n=nuv(vec2(a*1.6+vez,r*2.2-tempo*1.1))*.7+nuv(vU*3.+vec2(vez,-tempo*1.7))*.5,f=smoothstep(1.,.0,r+(n-.55)*.7);vec3 c=tinta*f*f*.6+(tinta*.6+.4)*smoothstep(.2,.0,r+(n-.5)*.18)*.4;gl_FragColor=vec4(c*smoothstep(1.,.75,r),1.);` + FIM + '}' }));
                o.frustumCulled = false; o.renderOrder = 4; cena.add(o); magias.push({ p, lado, o });
            }
            const s = gente.sombra(), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(s.pos, 3)); g.setIndex(new T.BufferAttribute(s.idx, 1));
            const o = new T.Mesh(g, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); o.castShadow = true; o.frustumCulled = false; cena.add(o);
            // O que cada um traz na mão direita acompanha a mão.
            for (const p of gente.pessoas) if (p.traz) {
                const [nome, tam] = p.traz, grupo = new T.Group(), I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], peca = (n, m, x = {}) => { for (const q of A.fundirModelos([{ nome: n, m, cor: x.cor || null, lava: x.lava || 0, viva: 0, grupo: 'fixo' }])) { const o = new T.Mesh(malhaDe(q), peleDe(q.familia, q.pele)); o.receiveShadow = true; o.frustumCulled = false; grupo.add(o); } };
                if (nome === 'martelo') { const cabo = new T.Mesh(new T.CylinderGeometry(.016, .018, .36, 7).translate(0, .1, 0), new T.MeshStandardMaterial({ color: '#7a5230', roughness: .7 })), ferro = new T.Mesh(new T.BoxGeometry(.075, .085, .17).translate(0, .27, 0), new T.MeshStandardMaterial({ color: '#6b6d75', roughness: .4, metalness: .8 })); grupo.add(cabo, ferro); }
                else if (nome === 'Sword_Bronze') peca(nome, I, { lava: 1.9, cor: [223, 228, 234] }); else if (nome === 'Mug') peca(nome, [.72, 0, 0, 0, 0, .72, 0, -.06, 0, 0, .72, 0]); else peca(nome, I);
                grupo.matrixAutoUpdate = false; cena.add(grupo); nasMaos.push({ p, grupo, nome });
            }
        }
        const mPessoa = new T.Matrix4(), mMao = new T.Matrix4(), mJeito = new T.Matrix4(), qMao = new T.Quaternion(), UM = new T.Vector3(1, 1, 1), tMao = new T.Vector3();
        const PEGA = A.PEGA_DA_MAO = { Mug: [[0, .09, .035], [0, 0, 0]], martelo: [[0, .085, .03], [0, 0, 0]], Sword_Bronze: [[0, .085, .03], [0, 0, 0]], Book_7: [[0, .1, .06], [0, 0, 0]] };
        function moverGente(t) {
            if (!gente) return;
            gente.mover(t, false, [cam.position.x, cam.position.y, cam.position.z]);
            for (const { p, lado, o } of magias) if (p.maos) o.position.set(...p.maos[lado]);
            tOssos.needsUpdate = true;
            for (const { p, grupo, nome } of nasMaos) {
                const [d, r] = PEGA[nome], m = p.m;
                mPessoa.set(...m, 0, 0, 0, 1);
                mMao.compose(tMao.set(...p.mao.t), qMao.set(...p.mao.q), UM);
                mJeito.makeRotationFromEuler(new T.Euler(...r)).setPosition(...d);
                grupo.matrix.copy(mPessoa).multiply(mMao).multiply(mJeito);
                // A caneca fica em pé, com a mão onde estiver.
                if (nome === 'Mug') { const [x, y, z] = grupo.matrix.elements.slice(12, 15); grupo.matrix.copy(mPessoa).setPosition(x, y - .02, z); }
            }
        }
        moverGente(0);
        // O que o metal reflete: o alto e o baixo da sala com as luzes dela, em conta. Fotografar a sala dobrava a espera.
        if (texturas) {
            const L = 64, H = 32, d = new Float32Array(L * H * 4), [ex, ez] = b.entrada, ox = ex * .4, oz = ez * .4, cor = c => { const q = new T.Color(c); return [q.r, q.g, q.b]; }, alto = cor(clima.ceu), baixo = cor(clima.chao);
            const focos = b.luzes.filter(l => l.f > 0).map(l => { const v = [l.x - ox, l.y - 1.6, l.z - oz], r = hypot(...v) || 1; return [v.map(q => q / r), cor(l.cor), min(7, l.f * .9 / (1 + r * r * .05))]; });
            for (let j = 0; j < H; j++) for (let i = 0; i < L; i++) {
                const f = ((i + .5) / L - .5) * 2 * PI, t = ((j + .5) / H - .5) * PI, v = [cos(t) * cos(f), sin(t), cos(t) * sin(f)], k = v[1] * .5 + .5, o = (j * L + i) * 4;
                for (let c = 0; c < 3; c++) { let x = (baixo[c] * (1 - k) + alto[c] * k) * clima.amb * .34; for (const [u, q, e] of focos) { const g = max(0, u[0] * v[0] + u[1] * v[1] + u[2] * v[2]); x += q[c] * (e * g ** 90 + .05 * e * g ** 3); } d[o + c] = x; }
                d[o + 3] = 1;
            }
            const foto = new T.DataTexture(d, L, H, T.RGBAFormat, 1015), pm = new T.PMREMGenerator(R); foto.needsUpdate = true;
            cena.environment = pm.fromEquirectangular(foto).texture; cena.environmentIntensity = .7; pm.dispose(); foto.dispose();
        }

        // ---------- luz
        const AMB = texturas ? 1.5 : 2.1;
        const meia = new T.HemisphereLight(clima.ceu, clima.chao, clima.amb * AMB);
        cena.add(meia);
        // As mais fortes primeiro: cada luz custa em todo ponto da tela.
        const luzes = [...b.luzes].filter(l => l.f > 0).sort((p, q) => q.sombra - p.sombra || q.f - p.f).slice(0, leve ? 5 : 7).map(l => {
            const o = new T.PointLight(l.cor, l.f, l.alcance, l.queda ?? 1.75);
            o.position.set(l.x, l.y, l.z);
            if (l.sombra) { o.castShadow = true; o.shadow.mapSize.set(leve ? 512 : 2048, leve ? 512 : 2048); o.shadow.camera.near = .12; o.shadow.camera.far = l.alcance * 1.4; o.shadow.bias = -.004; o.shadow.normalBias = .03; o.shadow.radius = 3; o.shadow.intensity = .85; }
            cena.add(o);
            return { o, l, fase: b.acaso() * 90 };
        });
        R.shadowMap.needsUpdate = true;

        // ---------- sombra de contato: o que pisa no chão escurece em volta
        if (b.barras.length) {
            const pos = [], uv = [], med = [], idx = [];
            for (const q of b.barras) { const f = .42, h = A.chaoDe({ pisos: b.pisos.filter(o => o.l > q.l + .2 && o.p > q.p + .2) }, q.x, q.z) + .022, n = pos.length / 3; for (const [i, j] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { const u = i * (q.l / 2 + f), v = j * (q.p / 2 + f); pos.push(q.x + u * cos(q.g) + v * sin(q.g), h, q.z - u * sin(q.g) + v * cos(q.g)); uv.push(u, v); med.push(q.l / 2, q.p / 2); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('med', new T.Float32BufferAttribute(med, 2)); g.setIndex(idx);
            const o = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute vec2 med;varying vec2 vU,vT;void main(){vU=uv;vT=med;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vU,vT;void main(){vec2 d=max(abs(vU)-vT*.82,0.);float a=smoothstep(.46,0.,length(d));gl_FragColor=vec4(0.,0.,0.,a*a*.5);}' }));
            o.renderOrder = 1;
            cena.add(o);
        }

        // ---------- símbolos pintados
        const pintadas = new Map();
        for (const m of b.marcas) {
            const qual = m.simbolo + m.cor, tex = pintadas.get(qual) || new T.CanvasTexture(imagem(m.simbolo, m.cor));
            pintadas.set(qual, tex); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(m.cantos.flat(), 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
            const mt = new T.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: m.brilho * .8 });
            const o = new T.Mesh(g, mt); o.renderOrder = 2; cena.add(o);
        }
        // A marca do raio no degrau de Laxus.
        if (b.silhueta) {
            const t = document.createElement('canvas'), x = t.getContext('2d'); t.width = t.height = 512;
            const risco = (l, a) => { x.lineWidth = l; x.strokeStyle = `rgba(28,20,18,${a})`; x.lineCap = x.lineJoin = 'round'; };
            x.filter = 'blur(5px)';
            const corpo = () => { x.beginPath(); x.arc(256, 120, 40, 0, 7); x.stroke(); x.beginPath(); x.moveTo(256, 165); x.lineTo(256, 318); x.moveTo(256, 318); x.lineTo(188, 340); x.lineTo(176, 462); x.moveTo(256, 318); x.lineTo(324, 340); x.lineTo(338, 462); x.moveTo(230, 196); x.lineTo(180, 262); x.lineTo(196, 332); x.moveTo(284, 196); x.lineTo(338, 268); x.lineTo(284, 156); x.stroke(); };
            risco(66, .32); corpo(); risco(40, .75); corpo();
            x.filter = 'none';
            for (let i = 0; i < 16; i++) { let px = 256, py = 250, g = i / 16 * 2 * PI; risco(3, .55); x.beginPath(); x.moveTo(px + cos(g) * 90, py + sin(g) * 110); for (let k = 0; k < 6; k++) { g += (b.acaso() - .5) * 1.3; px += cos(g) * 34; py += sin(g) * 34; x.lineTo(px + cos(g) * 90, py + sin(g) * 110); } x.stroke(); }
            const tex = new T.CanvasTexture(t), g = new T.BufferGeometry(); tex.colorSpace = T.SRGBColorSpace;
            g.setAttribute('position', new T.Float32BufferAttribute(b.silhueta.cantos.flat(), 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
            const o = new T.Mesh(g, new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); o.renderOrder = 2; cena.add(o);
        }

        // ---------- feixes de luz, com a poeira dentro
        if (b.feixes.length) {
            const pos = [], uv = [], cor = [], idx = [];
            for (const f of b.feixes) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, n = pos.length / 3; pos.push(...f.de[i], ...f.de[j], ...f.ate[j], ...f.ate[i]); uv.push(0, 0, 1, 0, 1, 1, 0, 1); for (let k = 0; k < 4; k++) cor.push(...f.cor, f.f); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('cor', new T.Float32BufferAttribute(cor, 4)); g.setIndex(idx);
            const o = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { tNuv: U.tNuv, tempo: U.tempo, molhado: U.molhado }, vertexShader: 'attribute vec4 cor;varying vec2 vU;varying vec4 vC;varying vec3 vM;varying float vD;void main(){vU=uv;vC=cor;vM=position;vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec2 vU;varying vec4 vC;varying vec3 vM;varying float vD;uniform float tempo,molhado;${RUIDO}void main(){float a=vC.a*pow(max(0.,1.-vU.y),1.1)*smoothstep(0.,.12,vU.x)*smoothstep(1.,.88,vU.x)*(.65+.6*nuv(vM.xz*1.4+vec2(tempo*.05,vM.y)))*smoothstep(.2,2.2,vD)*(1.-molhado*.75);gl_FragColor=vec4(vC.rgb*a,1.);}` }));
            o.renderOrder = 5; cena.add(o);
        }
        const quadro = new T.PlaneGeometry(1, 1), solto = (dados, n) => { const g = quadro.clone(); for (const [nome, k, l] of dados) g.setAttribute(nome, new T.InstancedBufferAttribute(new Float32Array(l), k)); return (mt, ordem) => { const o = new T.InstancedMesh(g, mt, n); const I = new T.Matrix4(); for (let i = 0; i < n; i++) o.setMatrixAt(i, I); o.frustumCulled = false; o.renderOrder = ordem; cena.add(o); return o; }; };
        // ---------- chama, vapor, magia e o halo de cada um
        if (b.fogos.length) {
            const L = b.fogos;
            solto([['onde', 4, L.flatMap(f => [f.x, f.y, f.z, f.tam])], ['jeito', 4, L.flatMap(f => [...f.cor, f.tipo + f.sorte * .9])]], L.length)(new T.ShaderMaterial({
                transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { tNuv: U.tNuv, tempo: U.tempo },
                vertexShader: `attribute vec4 onde,jeito;varying vec2 vQ;varying vec3 vC;varying float vT,vS,vD;uniform float tempo;
                    void main(){vQ=position.xy*2.;vC=jeito.rgb;vT=floor(jeito.a);vS=fract(jeito.a)/.9;vec3 p=onde.xyz;float t=onde.w;vec2 tam=vec2(t*1.5);
                    if(vT<.5){tam=vec2(t*2.6);}else if(vT<1.5){tam=vec2(t*1.7,t*1.9);p.y+=sin(tempo*.3+vS*30.)*.08;}else{p+=vec3(sin(tempo*.6+vS*40.),sin(tempo*.8+vS*70.)*1.3,cos(tempo*.5+vS*55.))*.07;tam=vec2(t*2.);}
                    vec4 m=viewMatrix*vec4(p,1.);m.xy+=position.xy*tam;vD=-m.z;gl_Position=projectionMatrix*m;}`,
                fragmentShader: `varying vec2 vQ;varying vec3 vC;varying float vT,vS,vD;uniform float tempo;${RUIDO}
                    void main(){vec3 c;float r=length(vQ);
                    if(vT<.5){vec2 p=vQ*1.3;p.y+=.08;float sobe=clamp(p.y+.5,0.,1.6),t=tempo*2.3+vS*50.;p.x+=(rr(vec2(p.y*2.6-t,vS*20.))-.5)*.42*sobe+(rr(vec2(p.y*6.-t*1.8,vS*9.))-.5)*.16*sobe;
                        float larg=.34*sqrt(max(0.,1.-sobe/1.15))*smoothstep(-.06,.26,sobe),f=smoothstep(larg,larg*.15,abs(p.x))*step(.001,larg)*smoothstep(-.56,-.42,p.y);float nucleo=smoothstep(larg*.6,0.,abs(p.x))*smoothstep(.75,.05,sobe);
                        c=mix(vec3(1.,.2,.02),vec3(1.,.62,.16),f)*f*1.25+vec3(1.,.9,.6)*nucleo*f*1.1;c+=vC*pow(max(0.,1.-r),2.6)*.42*(.9+.1*sin(t*3.));}
                    else if(vT<1.5){float n=nuv(vQ*1.4+vec2(vS*9.,-tempo*.16)),m=nuv(vQ*2.6+vec2(tempo*.05,-tempo*.28+vS*5.));c=vC*smoothstep(1.,.1,r)*smoothstep(.36,.85,n*.65+m*.45)*.7*smoothstep(.4,2.,vD);}
                    else{float n=nuv(vQ*2.+tempo*.25+vS*20.);c=vC*(pow(max(0.,1.-r),2.2)*(.55+.6*n)+pow(max(0.,1.-r*1.6),7.)*1.8);}
                    gl_FragColor=vec4(c,1.);${FIM}}`
            }), 7);
        }
        // Poeira que boia no ar.
        const POEIRA = leve ? 90 : 170, { l: sl, p: sp, h: sh } = b.sala;
        solto([['onde', 4, Array.from({ length: POEIRA }, () => [(b.acaso() - .5) * sl * .8, .3 + b.acaso() * min(sh, 5), (b.acaso() - .5) * sp * .8, b.acaso()]).flat()]], POEIRA)(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { tempo: U.tempo, molhado: U.molhado }, vertexShader: 'attribute vec4 onde;varying vec2 vQ;varying float vA;uniform float tempo;void main(){vQ=position.xy*2.;float s=onde.w*60.;vec3 p=onde.xyz+vec3(sin(tempo*.11+s),sin(tempo*.17+s*1.7)*.6,cos(tempo*.13+s*.6))*.7;vec4 m=viewMatrix*vec4(p,1.);vA=(.4+.6*sin(tempo*.7+s*3.))*smoothstep(.5,1.6,-m.z)*smoothstep(14.,6.,-m.z);m.xy+=position.xy*(.012+.014*onde.w);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec2 vQ;varying float vA;uniform float molhado;void main(){gl_FragColor=vec4(vec3(1.,.86,.62)*max(0.,vA)*smoothstep(1.,.1,length(vQ))*.42*(1.-molhado),1.);}' }), 6);

        // ---------- moedas soltas: as que têm corpo, por cima da matéria pintada
        const metalDe = (cor, aspero = .28) => new T.MeshStandardMaterial({ color: cor, metalness: .95, roughness: aspero }), MOEDA = [['#ffc648', 1], ['#e9edf2', 1.02], ['#c3cad4', .94], ['#d98a52', .86], ['#e6d38c', .97]];
        let espirro = null;
        if (b.moedas.length) {
            const g = new T.CylinderGeometry(.027, .027, .0045, leve ? 8 : 12), lista = b.moedas.slice(0, floor(b.moedas.length * (leve ? .4 : 1))), e = new T.Euler(), qt = new T.Quaternion(), M4 = new T.Matrix4(), v = new T.Vector3(), t3 = new T.Vector3();
            const pilha = new T.InstancedMesh(g, metalDe('#ffffff'), lista.length), cores = MOEDA.map(([c]) => new T.Color(c));
            lista.forEach(([x, y, z, i, r, giro, tipo], k) => { const s = MOEDA[tipo][1]; pilha.setMatrixAt(k, M4.compose(v.set(x, y, z), qt.setFromEuler(e.set(i, giro, r, 'YXZ')), t3.set(s, s, s))); pilha.setColorAt(k, cores[tipo]); });
            pilha.frustumCulled = false; pilha.receiveShadow = true; cena.add(pilha);
            if (b.mergulho) {
                const N = leve ? 70 : 190, o = new T.InstancedMesh(g, metalDe('#ffc648'), N), voa = [];
                o.frustumCulled = false; o.visible = false; cena.add(o);
                espirro = { sair(x, y, z) { voa.length = 0; for (let k = 0; k < N; k++) { const a = Math.random() * 2 * PI, f = Math.random() * 2.6 + .4; voa.push([x, y, z, cos(a) * f, 2.6 + Math.random() * 4.2, sin(a) * f, Math.random() * 6, 4 + Math.random() * 12]); } o.visible = true; },
                    mover(dt) { if (!o.visible) return; let vivas = 0; voa.forEach((p, k) => { p[4] -= 9.8 * dt; for (const j of [0, 1, 2]) p[j] += p[j + 3] * dt; p[6] += p[7] * dt; const no = p[1] < A.chaoDe(b, p[0], p[2]) - .05; if (!no) vivas++; o.setMatrixAt(k, M4.compose(v.set(p[0], no ? -9 : p[1], p[2]), qt.setFromEuler(e.set(p[6], p[6] * .7, 0)), t3.set(1, 1, 1))); }); o.instanceMatrix.needsUpdate = true; if (!vivas) o.visible = false; } };
            }
        }

        // ---------- capim em pé, que o vento mexe
        if (b.relva.length) {
            const pos = [], cor = [], idx = [], lista = b.relva.slice(0, floor(b.relva.length * (leve ? .32 : 1)));
            for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3, r = .02 + .05 * (i % 3), x = cos(a) * r, z = sin(a) * r, l = .011, h = .2 + .1 * (i * 7 % 5) / 4, cx = cos(a) * .09, cz = sin(a) * .09, n = pos.length / 3; pos.push(x - sin(a) * l, 0, z + cos(a) * l, x + sin(a) * l, 0, z - cos(a) * l, x + cx * .35 - sin(a) * l * .7, h * .6, z + cz * .35 + cos(a) * l * .7, x + cx * .35 + sin(a) * l * .7, h * .6, z + cz * .35 - cos(a) * l * .7, x + cx, h, z + cz); for (const k of [.42, .42, .85, .85, 1.25]) cor.push(k, k, k); idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4); }
            const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx);
            const mt = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
            mt.onBeforeCompile = s => { s.uniforms.tempo = U.tempo; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float tempo;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec3 o=instanceMatrix[3].xyz;float k=position.y*position.y*3.2;transformed.x+=k*(.5*sin(tempo*1.3+o.x*.35+o.z*.22)+.22*sin(tempo*3.1+o.x*1.7));transformed.z+=k*.3*cos(tempo*1.1+o.z*.4);}'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
            const o = new T.InstancedMesh(g, mt, lista.length), M4 = new T.Matrix4(), qt = new T.Quaternion(), v = new T.Vector3(), t3 = new T.Vector3(), Y = new T.Vector3(0, 1, 0), c = new T.Color();
            lista.forEach(([x, y, z, s, k], i) => { o.setMatrixAt(i, M4.compose(v.set(x, y, z), qt.setFromAxisAngle(Y, k * 6.28), t3.set(s, s, s))); o.setColorAt(i, c.setRGB(.2 + .13 * k, .36 + .1 * ((k * 7) % 1), .07 + .05 * ((k * 13) % 1))); });
            o.frustumCulled = false; o.receiveShadow = true; cena.add(o);
        }

        // ---------- um céu que não é o de Aedros: mundos pendurados, estrelas e auroras
        let abobada = null;
        if (b.firmamento) {
            const f = b.firmamento, cor = c => new T.Color(c);
            abobada = new T.Mesh(new T.SphereGeometry(140, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { tNuv: U.tNuv, tempo: U.tempo, alto: { value: cor(f.alto) }, baixo: { value: cor(f.baixo) }, sol: { value: new T.Vector3(...f.sol).normalize() } }, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
                fragmentShader: `varying vec3 vD;uniform float tempo;uniform vec3 alto,baixo,sol;${RUIDO}
                    void mundo(inout vec3 c,vec3 d,vec3 p,float r,vec3 a,vec3 e,float anel){vec3 z=normalize(p),x=normalize(cross(vec3(.25,1.,.1),z)),y=cross(z,x);vec2 q=vec2(dot(d,x),dot(d,y))/r;if(dot(d,z)<.2)return;float l=length(q);
                        vec2 w=vec2(q.x*.94+q.y*.34,(q.y*.94-q.x*.34)*4.2);float ra=length(w),faixa=smoothstep(1.35,1.42,ra)*smoothstep(2.3,2.2,ra)*(.55+.45*sin(ra*34.))*anel;bool frente=w.y<0.;
                        if(!frente)c=mix(c,e*1.1,faixa*.75);
                        if(l<1.03){vec3 n=vec3(q,sqrt(max(0.,1.-l*l)));float lz=max(0.,dot(n,normalize(vec3(dot(sol,x),dot(sol,y),dot(sol,z)*-.2+.35)))),t=nuv(vec2(n.x*1.6+n.z*.5+tempo*.004,n.y*3.4)+p.xy*9.);vec3 s=mix(a,e,smoothstep(.35,.7,t))*(.12+1.05*lz)+baixo*pow(1.-n.z,3.)*.7;c=mix(c,s,smoothstep(1.03,.985,l));}
                        if(frente)c=mix(c,e*1.1,faixa*.8);}
                    void main(){vec3 d=normalize(vD);float h=max(0.,d.y);vec3 c=mix(baixo,alto,pow(smoothstep(0.,.75,h),.62));float s=max(0.,dot(d,sol));c+=vec3(1.,.62,.3)*(pow(s,7.)*.45+pow(s,90.)*1.2);
                    vec2 g=vec2(atan(d.z,d.x)*42.,d.y*64.),i=floor(g);float k=hh(i),est=smoothstep(.12,.0,length(fract(g)-.2-.6*vec2(hh(i+3.),hh(i+8.))))*step(.86,k)*(.55+.45*sin(tempo*(1.+k*3.)+k*60.));c+=vec3(.95,.93,1.)*est*smoothstep(.12,.5,h);
                    float az=atan(d.z,d.x),on=nuv(vec2(az*2.2+tempo*.012,1.3)),au=0.;for(int j=0;j<3;j++){float fj=float(j),y0=.3+.13*fj+.17*(nuv(vec2(az*1.4+fj*3.+tempo*.01,fj*2.7))-.5);au+=smoothstep(y0-.015,y0+.01,h)*exp(-(h-y0)*9.)*(.35+.65*nuv(vec2(az*24.+fj*9.,tempo*.05+fj)));}
                    c+=mix(vec3(.15,.9,.55),vec3(.62,.3,.95),smoothstep(.25,.75,h+on*.3-.1))*au*.42*smoothstep(.95,.7,h);
                    float nv=nuv(vec2(d.x,d.z)/(d.y+.22)*1.3+tempo*.004);c=mix(c,mix(baixo*1.12,vec3(1.,.86,.8),.35),smoothstep(.5,.85,nv)*.55*smoothstep(.02,.2,h)*smoothstep(.9,.3,h));
                    mundo(c,d,vec3(-.62,.5,-.62),.17,vec3(.55,.3,.42),vec3(.95,.72,.5),1.);mundo(c,d,vec3(.8,.42,-.3),.085,vec3(.12,.3,.42),vec3(.5,.8,.75),0.);mundo(c,d,vec3(.32,.72,.55),.05,vec3(.6,.6,.68),vec3(.85,.85,.9),0.);mundo(c,d,vec3(-.75,.3,.55),.045,vec3(.5,.16,.12),vec3(.9,.45,.25),1.);
                    gl_FragColor=vec4(c,1.);${FIM}}` }));
            abobada.frustumCulled = false; abobada.renderOrder = -5; grupoTeto.add(abobada);
        }

        // ---------- água parada
        for (const a of b.aguas) {
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(a.cantos.flat(), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
            const o = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, uniforms: { tNuv: U.tNuv, tempo: U.tempo, cor: { value: new T.Color(a.cor) } }, vertexShader: 'varying vec3 vM;void main(){vM=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 vM;uniform float tempo;uniform vec3 cor;${RUIDO}
                float onda(vec2 p){return nuv(p*1.7+vec2(tempo*.16,tempo*.1))+nuv(p*2.9-vec2(tempo*.12,-tempo*.17));}
                void main(){vec2 p=vM.xz;float e=.06,h=onda(p);vec3 n=normalize(vec3((h-onda(p+vec2(e,0.)))*1.1,1.,(h-onda(p+vec2(0.,e)))*1.1));vec3 v=normalize(cameraPosition-vM),r=reflect(-v,n);float f=.05+.95*pow(1.-max(0.,dot(v,n)),4.);
                float risca=pow(1.-abs(nuv(p*2.1+vec2(tempo*.12,-tempo*.09))*2.-1.),9.);vec3 c=cor*(.42+.22*h)+cor*risca*.7+vec3(1.,.82,.58)*f*(.22+.4*smoothstep(.2,.95,r.y))+vec3(1.,.8,.5)*pow(max(0.,dot(r,normalize(vec3(.2,1.,-.3)))),70.)*.8;gl_FragColor=vec4(c,.72+.28*f);${FIM}}` }));
            o.renderOrder = 3; cena.add(o);
        }

        // ---------- o temporal, onde o teto é aberto
        let chuva = null, respingo = null, temporal = 0, querTemporal = false, clarao = 0, proximo = 3, raio = null;
        if (b.chuva) {
            const q = b.chuva, N = leve ? 420 : 800, comum = { tempo: U.tempo, molhado: U.molhado };
            chuva = solto([['onde', 4, Array.from({ length: N }, () => [q.x + (b.acaso() - .5) * q.l, b.acaso(), q.z + (b.acaso() - .5) * q.p, b.acaso()]).flat()]], N)(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...comum, faixa: { value: new T.Vector2(q.chao, q.alto) } }, vertexShader: 'attribute vec4 onde;varying vec2 vQ;varying float vA;uniform float tempo,molhado;uniform vec2 faixa;void main(){vQ=position.xy*2.;float v=fract(onde.y+tempo*(1.05+onde.w*.35));vec3 p=vec3(onde.x,mix(faixa.y,faixa.x,v),onde.z);vec4 m=viewMatrix*vec4(p,1.);vA=step(onde.w,molhado)*smoothstep(.6,2.,-m.z);m.xy+=vec2(position.x*.014,position.y*.62);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec2 vQ;varying float vA;void main(){gl_FragColor=vec4(vec3(.62,.74,.95)*vA*.42*(1.-abs(vQ.x))*(1.-vQ.y*vQ.y),1.);}' }), 8);
            respingo = solto([['onde', 4, Array.from({ length: 150 }, () => { const x = q.x + (b.acaso() - .5) * q.l, z = q.z + (b.acaso() - .5) * q.p; return [x, A.chaoDe(b, x, z) + .035, z, b.acaso()]; }).flat()]], 150)(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: comum, vertexShader: 'attribute vec4 onde;varying vec2 vQ;varying float vA;uniform float tempo,molhado;void main(){vQ=position.xy*2.;float v=fract(tempo*1.7+onde.w*17.);vA=(1.-v)*molhado;gl_Position=projectionMatrix*viewMatrix*vec4(onde.xyz+vec3(position.x,0.,position.y)*(.05+v*.34),1.);}', fragmentShader: 'varying vec2 vQ;varying float vA;void main(){float r=length(vQ);gl_FragColor=vec4(vec3(.7,.8,1.)*vA*.5*smoothstep(.22,0.,abs(r-.75)),1.);}' }), 6);
            respingo.material.side = T.DoubleSide;
            const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(3 * 80), 3)); g.setIndex(Array.from({ length: 19 }, (_, i) => [i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2]).flat());
            raio = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(3, 3.4, 4.4), side: T.DoubleSide, transparent: true, depthWrite: false, fog: false })); raio.visible = false; raio.frustumCulled = false; raio.renderOrder = 9; cena.add(raio);
        }
        const cairRaio = () => {
            clarao = 1; proximo = 4 + Math.random() * 6; ao.trovao?.();
            const q = b.chuva, p = raio.geometry.attributes.position, lado = [cos(olho.az), 0, -sin(olho.az)]; let x = q.x + (Math.random() - .5) * 1.4, z = q.z - .8;
            for (let i = 0; i < 20; i++) { const y = q.alto + 1 + (q.chao + .45 - q.alto - 1) * i / 19, w = .05 * (1 - i / 30); if (i && i < 19) { x += (Math.random() - .5) * .7; z += (Math.random() - .5) * .35; } else if (i) { x = q.x; } for (const s of [0, 1]) { p.setXYZ(i * 4 + s, x - lado[0] * w * (s ? -1 : 1), y, z - lado[2] * w * (s ? -1 : 1)); if (i) p.setXYZ(i * 4 - 2 + s, x - lado[0] * w * (s ? -1 : 1), y, z - lado[2] * w * (s ? -1 : 1)); } }
            p.needsUpdate = true;
        };

        // ---------- quem olha: em pé na sala, ou de cima, com o teto fora
        const ALTURA = 1.62, olho = { x: b.entrada[0], z: b.entrada[1], y: ALTURA, az: 0, el: 0 }, chaoEm = (x, z) => A.chaoDe(b, x, z);
        const mirar = p => { const dx = p[0] - olho.x, dz = p[2] - olho.z; return [atan2(-dx, -dz), atan2(p[1] - olho.y, max(.4, hypot(dx, dz)))]; };
        [olho.az, olho.el] = mirar(b.olha);
        olho.y = ALTURA + chaoEm(olho.x, olho.z);
        let caminho = [], mira = null, deCima = false, passada = 0, anda = [0, 0], gira = [0, 0], meioPainel = [0, 0];
        const ctl = new T.OrbitControls(cam, tela);
        Object.assign(ctl, { enabled: false, enableDamping: !calmo, dampingFactor: .08, maxPolarAngle: 1.2, minDistance: 4, maxDistance: 60, rotateSpeed: .7 });
        // A casa sem fim: quem passa da beirada volta pela outra, e os dois lados são iguais.
        const VOLTA = b.volta || 0;
        let voo = null;
        const difer = (a, c) => atan2(sin(a - c), cos(a - c));

        const C = {
            ao, U, R, cena, olho, cam, luzes: luzes.length,
            irPara(x, z, olharPara) { if (deCima) return; caminho = b.andar.rota([olho.x, olho.z], [x, z]); mira = olharPara || null; if (calmo) { const u = caminho.pop(); if (u) [olho.x, olho.z] = u; caminho = []; olho.y = ALTURA + chaoEm(olho.x, olho.z); if (mira) [olho.az, olho.el] = mirar(mira); mira = null; } },
            andar(x, z) { anda = [x, z]; if (x || z) { caminho = []; mira = null; } },
            girar(x, y) { gira = [x, y]; },
            olhar(dx, dy) { olho.az += dx; olho.el = max(-1.25, min(1.3, olho.el + dy)); mira = null; },
            avancar(d) { if (deCima) return; caminho = []; mover(-sin(olho.az) * d, -cos(olho.az) * d); },
            parado: () => !caminho.length && !mira && !voo,
            // Onde está a cópia mais próxima de algo que a casa sem fim repete.
            copia: z => VOLTA ? Math.round((cam.position.z - z) / VOLTA) * VOLTA : 0,
            // A câmera segue f(0..1) = { x, y, z, az, el } e depois devolve o passo a quem olha.
            voar(f, dur, fim) { if (deCima || voo) return; caminho = []; mira = null; if (calmo) { const u = f(1); olho.x = u.x; olho.z = u.z; olho.y = ALTURA + chaoEm(olho.x, olho.z); fim?.(); return; } voo = { f, dur, fim, t: 0 }; },
            mergulhar() {
                const m = b.mergulho, [x0, z0] = m.de, [x1, z1] = m.ate, y0 = ALTURA + chaoEm(x0, z0), y1 = chaoEm(x1, z1), az = atan2(x0 - x1, z0 - z1), sai = { x: olho.x, y: olho.y, z: olho.z, az: olho.az, el: olho.el }, mix = (p, q, k) => p + (q - p) * k, liso = k => k * k * (3 - 2 * k);
                let bateu = false;
                C.voar(u => {
                    if (u < .22) { const k = liso(u / .22); return { x: mix(sai.x, x0, k), y: mix(sai.y, y0, k), z: mix(sai.z, z0, k), az: sai.az + difer(az, sai.az) * k, el: mix(sai.el, -.25, k) }; }
                    if (u < .72) { const k = (u - .22) / .5; return { x: mix(x0, x1, k), y: mix(y0, y1 + .3, k) + 4 * k * (1 - k) * 2.3, z: mix(z0, z1, k), az, el: mix(-.25, -1.3, liso(k)) }; }
                    if (!bateu) { bateu = true; espirro?.sair(x1, y1, z1); }
                    const k = liso((u - .72) / .28); return { x: x1, y: y1 + .3 + (ALTURA - .3) * k, z: z1, az, el: mix(-1.3, .05, k) };
                }, 4.2);
            },
            deCima: () => deCima,
            verDeCima(sim) {
                deCima = sim; ctl.enabled = sim; grupoTeto.visible = !sim; cena.fog = sim ? null : nevoa; caminho = []; mira = null;
                if (sim) { const { l, p } = b.sala, d = max(l / (2 * Math.tan(cam.fov * PI / 360) * cam.aspect), p / (2 * Math.tan(cam.fov * PI / 360)) * .85) * 1.02 + 3; ctl.maxDistance = max(60, d * 1.2); ctl.target.set(0, .6, 0); cam.position.set(0, d * .86, d * .62); ctl.update(); }
                material.needsUpdate = true;
            },
            temporal(sim) { querTemporal = sim; if (sim) proximo = 1.6; },
            temTemporal: Boolean(b.chuva),
            // Onde um ponto da sala cai na tela, e se há algo na frente.
            projetar(x, y, z, P) { z += C.copia(z); V.set(x, y, z).project(cam); P.x = (V.x * .5 + .5) * tela.clientWidth; P.y = (.5 - V.y * .5) * tela.clientHeight; P.d = V.z < 1 ? hypot(x - cam.position.x, y - cam.position.y, z - cam.position.z) : -1; return P; },
            // O chão (ou a coisa) debaixo do toque, em metros.
            tocado(px, py) { V2.set(px / tela.clientWidth * 2 - 1, 1 - py / tela.clientHeight * 2); mirada.setFromCamera(V2, cam); return acertar(mirada.ray); },
            tapado(p) { V.set(p.x, p.y, p.z + C.copia(p.z)).sub(cam.position); const d = V.length(); mirada.ray.origin.copy(cam.position); mirada.ray.direction.copy(V.normalize()); const h = acertar(mirada.ray, d - .45); return Boolean(h); },
            deslocar(x, y) { meioPainel = [x, y]; medir(true); },
            foto: () => { quadro1(0); return tela.toDataURL(); }
        };
        const V = new T.Vector3(), V2 = new T.Vector2(), mirada = new T.Raycaster();

        // Raio contra a malha, em caixotes de um metro: uma conta por toque, sem a Three.js percorrer tudo.
        const GRADE = 1.5, casas = new Map(), P = [...solido.pos], I = [...solido.idx];
        // Dos modelos basta a caixa de cada um: o toque e o que tapa um ponto não precisam de mais.
        for (const o of b.modelos) { const [x0, y0, z0, x1, y1, z1] = o.caixa, m = o.m; if (o.grupo !== 'fixo' || o.livre || hypot(x1 - x0, y1 - y0, z1 - z0) * hypot(m[0], m[4], m[8]) < .3) continue; const k = P.length / 3; for (let i = 0; i < 8; i++) { const [x, y, z] = [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0]; P.push(m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]); } for (const [a, c, d] of [[0, 2, 1], [1, 2, 3], [4, 5, 6], [5, 7, 6], [0, 1, 4], [1, 5, 4], [2, 6, 3], [3, 6, 7], [0, 4, 2], [2, 4, 6], [1, 3, 5], [3, 7, 5]]) I.push(k + a, k + c, k + d); }
        for (let t = 0; t < I.length; t += 3) { const [a, c, d] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], x0 = floor(min(P[a], P[c], P[d]) / GRADE), x1 = floor(max(P[a], P[c], P[d]) / GRADE), z0 = floor(min(P[a + 2], P[c + 2], P[d + 2]) / GRADE), z1 = floor(max(P[a + 2], P[c + 2], P[d + 2]) / GRADE); for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = i * 4096 + j; let l = casas.get(k); if (!l) casas.set(k, l = []); l.push(t); } }
        function acertar({ origin: o, direction: d }, ate = 80) {
            let perto = ate, achou = null, visto = -1;
            for (let s = 0; s < ate; s += GRADE * .45) {
                const k = floor((o.x + d.x * s) / GRADE) * 4096 + floor((o.z + d.z * s) / GRADE);
                if (k === visto) continue; visto = k;
                if (s > perto + GRADE) break;
                for (const t of casas.get(k) || []) {
                    const a = I[t] * 3, b1 = I[t + 1] * 3, c = I[t + 2] * 3, e1x = P[b1] - P[a], e1y = P[b1 + 1] - P[a + 1], e1z = P[b1 + 2] - P[a + 2], e2x = P[c] - P[a], e2y = P[c + 1] - P[a + 1], e2z = P[c + 2] - P[a + 2];
                    const px = d.y * e2z - d.z * e2y, py = d.z * e2x - d.x * e2z, pz = d.x * e2y - d.y * e2x, det = e1x * px + e1y * py + e1z * pz;
                    if (det < 1e-7) continue;
                    const tx = o.x - P[a], ty = o.y - P[a + 1], tz = o.z - P[a + 2], u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue;
                    const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (d.x * qx + d.y * qy + d.z * qz) / det; if (v < 0 || u + v > 1) continue;
                    const r = (e2x * qx + e2y * qy + e2z * qz) / det; if (r > .02 && r < perto) { perto = r; achou = { x: o.x + d.x * r, y: o.y + d.y * r, z: o.z + d.z * r, d: r }; }
                }
            }
            return achou;
        }

        function mover(dx, dz) {
            const y = chaoEm(olho.x, olho.z), pode = (x, z) => b.andar.podeIr(x, z) && abs(chaoEm(x, z) - y) < .45;
            if (pode(olho.x + dx, olho.z + dz)) { olho.x += dx; olho.z += dz; return true; }
            if (pode(olho.x + dx, olho.z)) { olho.x += dx; return true; }
            if (pode(olho.x, olho.z + dz)) { olho.z += dz; return true; }
            return false;
        }

        // ---------- tamanho, com a nitidez que o aparelho aguenta
        let nitidez = min(window.devicePixelRatio || 1, leve ? 1.75 : 2), larg = 0, alto = 0;
        function medir(forca) {
            const l = tela.clientWidth, a = tela.clientHeight;
            if (!l || !a || !forca && l === larg && a === alto) return;
            larg = l; alto = a;
            R.setPixelRatio(nitidez); R.setSize(l, a, false); lente?.medir(floor(l * nitidez), floor(a * nitidez));
            cam.aspect = l / a; cam.fov = l < a ? 74 : 62;
            if (meioPainel[0] || meioPainel[1]) cam.setViewOffset(l, a, meioPainel[0], meioPainel[1], l, a); else cam.clearViewOffset();
            cam.updateProjectionMatrix();
        }

        function quadro1(dt) {
            medir();
            U.tempo.value += dt;
            const t = U.tempo.value;
            if (voo) {
                const u = min(1, (voo.t += dt / voo.dur)), q = voo.f(u); Object.assign(olho, q); cam.position.set(olho.x, olho.y, olho.z); cam.rotation.set(olho.el, olho.az, 0, 'YXZ');
                if (u >= 1) { const { fim } = voo; voo = null; fim?.(); }
            } else if (!deCima) {
                if (caminho.length) {
                    const [ax, az] = caminho[0], dx = ax - olho.x, dz = az - olho.z, d = hypot(dx, dz), v = min(1, .25 + passada) * 4 * dt;
                    if (d <= v || d < .02) { olho.x = ax; olho.z = az; caminho.shift(); } else { olho.x += dx / d * v; olho.z += dz / d * v; }
                    passada = min(1, passada + dt * 2.4);
                    // Vira para onde vai, e para o que foi pedido nos últimos passos.
                    const falta = caminho.reduce((s, p, i) => s + (i ? hypot(p[0] - caminho[i - 1][0], p[1] - caminho[i - 1][1]) : hypot(p[0] - olho.x, p[1] - olho.z)), 0);
                    if (d > .3) { const [g, e] = mira && falta < 3.2 ? mirar(mira) : [atan2(-dx, -dz), -.04], k = 1 - exp(-dt * 2.8); if (mira || falta > 1.2) { olho.az += difer(g, olho.az) * k; olho.el += (e - olho.el) * k; } }
                } else if (mira) { const [g, e] = mirar(mira), k = 1 - exp(-dt * 4), dg = difer(g, olho.az); olho.az += dg * k; olho.el += (e - olho.el) * k; if (abs(dg) < .004 && abs(e - olho.el) < .004) mira = null; passada = 0; }
                else if (anda[0] || anda[1]) { passada = min(1, passada + dt * 4); const v = 3.1 * dt * passada, s = sin(olho.az), c = cos(olho.az); mover((anda[0] * c - anda[1] * s) * v, (-anda[0] * s - anda[1] * c) * v); }
                else passada = max(0, passada - dt * 5);
                if (gira[0] || gira[1]) { olho.az += gira[0] * dt * 1.7; olho.el = max(-1.2, min(1.2, olho.el + gira[1] * dt * 1.2)); }
                if (VOLTA && abs(olho.z) > VOLTA / 2) { const s = -Math.sign(olho.z) * VOLTA; olho.z += s; for (const q of caminho) q[1] += s; if (mira) mira = [mira[0], mira[1], mira[2] + s]; }
                const y = ALTURA + chaoEm(olho.x, olho.z); olho.y += (y - olho.y) * (1 - exp(-dt * 9));
                cam.position.set(olho.x, olho.y + (calmo ? 0 : sin(t * 8.4) * .014 * passada), olho.z);
                cam.rotation.set(olho.el, olho.az, 0, 'YXZ');
            } else ctl.update();
            // Na casa sem fim as lâmpadas são todas iguais: acendem as mais próximas, e a que troca de lugar está apagada.
            if (b.passoDaLuz) { const n = luzes.length, alcance = (n - 1) / 2 * b.passoDaLuz, base = Math.round(cam.position.z / b.passoDaLuz); luzes.forEach((q, i) => { const z = (base + i - floor((n - 1) / 2)) * b.passoDaLuz, d = abs(z - cam.position.z); q.o.position.z = z; q.o.intensity = q.l.f * (1 - min(1, max(0, (d - alcance * .55) / (alcance * .43)))); }); }
            if (abobada) abobada.position.copy(cam.position);
            espirro?.mover(dt);
            for (const q of luzes) if (q.l.treme && !calmo) q.o.intensity = q.l.f * (1 + (sin(t * 7.3 + q.fase) * .5 + sin(t * 12.7 + q.fase * 2) * .3 + sin(t * 23 + q.fase) * .2) * .11 * q.l.treme);
            if (b.chuva) {
                temporal += ((querTemporal ? 1 : 0) - temporal) * (1 - exp(-dt * 1.1)); if (temporal < .002) temporal = 0;
                U.molhado.value = temporal; clarao = max(0, clarao - dt * 2.6);
                if (querTemporal && (proximo -= dt) < 0) cairRaio();
                const pisca = calmo ? clarao * .3 : clarao * (.55 + .45 * sin(t * 60)); U.relampago.value = pisca * .9; raio.visible = clarao > .45; raio.material.opacity = min(1, clarao * 1.3);
                meia.intensity = clima.amb * AMB * (1 - temporal * .62);
                for (const q of luzes) if (q.l.nome === 'ceu') { q.o.intensity = q.l.f * (1 - temporal * .8 + pisca * 3.2); q.o.color.setStyle(temporal > .5 ? '#a9c0ff' : '#dfe9ff'); }
            }
            if (!calmo) moverGente(t);
            if (!lente?.tirar(cena, cam, t)) { lente = null; R.setRenderTarget(null); R.render(cena, cam); }
        }
        let antes = 0, vivo = true, soma = 0, conta = 0;
        function laco(agora) {
            if (!vivo) return;
            requestAnimationFrame(laco);
            if (document.hidden) { antes = agora; return; }
            const ms = agora - antes, dt = min(.05, ms / 1000); antes = agora;
            // Se o aparelho não acompanha, perde nitidez antes de perder o passo.
            if (ms < 200) { soma += ms; if (++conta === 50) { const m = soma / 50; if (m > 24 && nitidez > 1) { nitidez = max(1, nitidez - .3); medir(true); } soma = conta = 0; } }
            quadro1(dt);
            ao.quadro?.(dt);
        }
        tela.addEventListener('webglcontextlost', e => { e.preventDefault(); vivo = false; ao.perder?.(); });
        C.comecar = async () => {
            medir(true);
            if (texturas) await texturas.prontas();
            if (lente) R.setRenderTarget(lente.alvo);
            await R.compileAsync(cena, cam).catch(() => null); quadro1(0); requestAnimationFrame(t => { antes = t; laco(t); }); };
        return C;
    };
})();
