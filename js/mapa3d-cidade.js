// Uma localidade de perto no mapa em 3D. A planta vem pronta da oficina, e é a mesma do mapa: aqui ela vira chão pintado, casas, muros, cais e árvores.
(function () {
    const A = window.Aedros, T = window.TRES, P = A.PECAS_3D, G = A.geometria;
    const { PI, sin, cos, min, max, hypot, atan2 } = Math;
    const F = A.FORMA_3D, liso = F.liso;

    const TINTAS = {
        cima: { solo: '#a08f66', quadra: '#a99a72', via: '#cdb88e', praca: '#dccba4', agua: '#4f9db0', campo: ['#b9a04a', '#8f9a45', '#a5893f', '#7d8f4a'], sulco: '#5b4d2455' },
        neve: { solo: '#b9c3ca', quadra: '#c5ced4', via: '#9d9a92', praca: '#b3aea2', agua: '#6aa9bd', campo: ['#a9a88a', '#9aa58d', '#b0a98a', '#939d86'], sulco: '#5b5d5455' },
        areia: { solo: '#c39356', quadra: '#cfa064', via: '#e2bd83', praca: '#ecd09c', agua: '#4f9fae', campo: ['#b59a4a', '#95934a', '#b0893f', '#86894a'], sulco: '#6b4d2455' },
        fundo: { solo: '#4a4048', quadra: '#564a52', via: '#8d7b69', praca: '#a08c74', agua: '#17606e', campo: ['#6d7a34', '#5a7a4a', '#7a6c34', '#4d6e5a'], sulco: '#1b151a55' }
    };

    // Um material para a cidade toda. O quarto número da cor diz de que é a face (MATERIA, em js/mapa3d-obras.js), e o desenho
    // de telha, bloco, viga, porta e veneziana é feito aqui: não pesa na malha, e some de longe antes de tremer.
    const MATERIA = `
        varying vec4 vC;varying vec2 vJ;uniform float noite;
        float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
        float caixa(vec2 p,vec2 c,vec2 m,float b){vec2 d=abs(p-c)-m;return smoothstep(b,-b,max(d.x,d.y));}
        float fresta(float x,float l,float b){float f=abs(fract(x)-.5);return smoothstep(.5-l-b,.5-l+b,f);}
        #ifdef FOTOS
        // A foto entra como variação em volta da cor da casa: dividida pela média, não muda o tom.
        uniform mediump sampler2DArray tCasas;uniform vec3 medias[5];vec2 gx_,gy_;
        vec3 foto(float q,vec2 p,float m,float f){vec3 c=textureGrad(tCasas,vec3(p/m,q),gx_/m,gy_/m).rgb;return mix(vec3(1.),pow(c,vec3(2.2))/medias[int(q)],f);}
        #endif`;
    const PINTAR = `
        diffuseColor.rgb=pow(vC.rgb,vec3(2.2));
        float mat=floor(vC.a*255.+.5),acesa=0.,parede=0.,pm=max(max(fwidth(vJ.x),fwidth(vJ.y)),.0001);
        vec3 cor=diffuseColor.rgb;
        #ifdef FOTOS
        gx_=dFdx(vJ);gy_=dFdy(vJ);
        #endif
        if(mat>.5&&mat<200.5){
            parede=1.;float feitio=floor((mat-1.)/50.),marca=(mat-1.-feitio*50.)/50.,perto=1.-smoothstep(.12,.45,pm),meio=1.-smoothstep(.5,1.5,pm);
            float alto=vJ.y<2.6?vJ.y/2.6:1.+(vJ.y-2.6)/3.;vec2 g=vec2(vJ.x/2.9,alto),c=floor(g),f=fract(g);float b=max(pm/2.9,.012);
            float sorte=hh(c*1.7+marca*31.),porta=step(abs(c.y),.1)*step(sorte,.34),tem=step(.4,sorte)*step(0.,vJ.y)*(1.-porta);
            vec2 m=feitio>1.5&&feitio<2.5?vec2(.1,.17):feitio>.5&&feitio<1.5?vec2(.12,.23):vec2(.135,.2);
            float vao=caixa(f,vec2(.5,.52),m,b)*tem,moldura=caixa(f,vec2(.5,.52),m+vec2(.035,.045),b)*tem;
            float folha=caixa(f,vec2(.5-m.x*1.62,.52),vec2(m.x*.5,m.y),b)+caixa(f,vec2(.5+m.x*1.62,.52),vec2(m.x*.5,m.y),b);
            float vaoPorta=caixa(f,vec2(.5,.36),vec2(.17,.4),b)*porta,umbral=caixa(f,vec2(.5,.38),vec2(.22,.44),b)*porta;
            vec3 pau=vec3(.115,.062,.032),pedra=vec3(.33,.3,.25);
            cor*=.93+.14*hh(floor(vJ*1.3)+marca)*perto;
            if(feitio<.5){
                // Térreo de pedra e enxaimel em cima, em parte das casas.
                vec2 q=vec2(vJ.x/1.05+floor(vJ.y/.52)*.5,vJ.y/.52);float junta=max(fresta(q.x,.04,pm),fresta(q.y,.07,pm*1.6))*perto;
                float terreo=step(vJ.y,2.55);cor=mix(cor,pedra*(.82+.36*hh(floor(q))*perto+.1)*(1.-.35*junta),terreo*step(.3,marca));
                float viga=max(smoothstep(.055+b,.055-b,min(f.x,1.-f.x)),smoothstep(.06+b,.06-b,min(f.y,1.-f.y)));
                float diag=smoothstep(.05+b,.05-b,abs((hh(c+9.)>.5?f.x:1.-f.x)-f.y)*.7)*step(sorte,.4);
                cor=mix(cor,pau,max(viga,diag)*(1.-terreo)*step(.42,marca)*meio);
            }else if(feitio<1.5||feitio>2.5){
                vec2 q=vec2(vJ.x/1.25+floor(vJ.y/.58)*.5,vJ.y/.58);
                cor*=(.86+.26*hh(floor(q))*perto)*(1.-.34*max(fresta(q.x,.035,pm*.8),fresta(q.y,.06,pm*1.7))*perto);
            }else cor=mix(cor,pau,caixa(vec2(fract(vJ.x/.97),f.y),vec2(.5,.9),vec2(.1,.045),b*3.)*step(.5,c.y+marca)*perto);
            #ifdef FOTOS
            // Pedra onde é pedra, reboco no resto.
            cor*=(feitio>.5&&feitio<1.5)||feitio>2.5||(feitio<.5&&vJ.y<2.55&&marca>=.3)?foto(2.,vJ,4.2,.85):foto(3.,vJ,6.,.8);
            #endif
            vec3 tinta=marca<.25?vec3(.07,.13,.12):marca<.5?vec3(.2,.05,.035):marca<.75?vec3(.05,.1,.19):vec3(.14,.08,.04);
            cor=mix(cor,tinta,folha*tem*step(.62,hh(c*2.3+marca))*step(feitio,1.5)*meio);
            cor=mix(cor,feitio<.5?pau:pedra*1.35,max(moldura,umbral)*meio);
            float cruz=max(smoothstep(.012+b,.012-b,abs(f.x-.5)),smoothstep(.016+b,.016-b,abs(f.y-.54)))*perto;
            acesa=vao*(1.-cruz)*meio*step(.45,hh(c*3.1+marca));
            cor=mix(cor,mix(vec3(.022,.03,.042),pau,cruz),vao*meio);
            cor=mix(cor,pau*1.5*(.75+.5*fresta(f.x*18.,.1,b*12.)),vaoPorta*meio);
            cor=mix(cor,cor*.86,(1.-meio)*.9);acesa=mix(.13,acesa,meio);
            cor*=mix(.58,1.,smoothstep(-.8,3.,vJ.y));
        }else if(mat>200.5&&mat<203.5){
            float fiada=mat<201.5?.46:mat<202.5?1.1:.62,larg=mat<201.5?.36:mat<202.5?.16:.62,perto=1.-smoothstep(.16,.6,pm),longe=1.-smoothstep(.6,2.4,pm);
            float n=floor(vJ.y/fiada),u=vJ.x/larg+n*.5*step(202.5,mat),fy=fract(vJ.y/fiada);
            cor*=1.+(hh(vec2(floor(u),n))-.5)*(mat>201.5&&mat<202.5?.3:.36)*perto;
            cor*=1.+(hh(vec2(floor(vJ.x/2.3),floor(vJ.y/1.5)))-.5)*.16*longe;
            cor*=mix(1.,mat<201.5?.72+.34*sin(fract(u)*3.1416):1.-.3*fresta(u,.05,pm),perto);
            cor*=mix(1.,1.-(mat>201.5&&mat<202.5?.16:.4)*smoothstep(.3,0.,fy),1.-smoothstep(.2,.8,pm));
            #ifdef FOTOS
            if(mat<201.5)cor*=foto(0.,vJ,4.6,.8);else if(mat>202.5)cor*=foto(1.,vJ,5.,.9);
            #endif
            cor*=mix(.84,1.,smoothstep(0.,1.1,vJ.y));
        }else if(mat>203.5&&mat<204.5)cor*=.94+.1*hh(floor(vJ/1.4))*(1.-smoothstep(.2,.8,pm));
        else if(mat>204.5&&mat<205.5){float p=1.-smoothstep(.12,.5,pm);cor=mix(cor*.8,vec3(.17,.098,.052)*(.8+.4*hh(vec2(floor(vJ.x/.4),2.))),.72*p+.2)*(1.-.35*fresta(vJ.x/.4,.06,pm*2.5)*p);}
        else if(mat>209.5&&mat<210.5){vec2 q=vec2(vJ.x/1.5+floor(vJ.y/.72)*.5,vJ.y/.72);float p=1.-smoothstep(.16,.6,pm);cor*=(1.+(hh(floor(q))-.5)*.3*p)*(1.-.36*max(fresta(q.x,.03,pm*.7),fresta(q.y,.05,pm*1.4))*p);cor*=mix(.72,1.,smoothstep(-1.,2.5,vJ.y));}
        else if(mat>210.5&&mat<211.5){float p=1.-smoothstep(.1,.42,pm);cor*=(1.+(hh(vec2(floor(vJ.x/.38),1.))-.5)*.4*p)*(1.-.45*fresta(vJ.x/.38,.06,pm*2.6)*p);}
        else if(mat>211.5&&mat<212.5)cor*=mix(1.,mix(1.,1.7,step(.5,fract(vJ.x/1.1))),.55*(1.-smoothstep(.3,1.,pm)));
        #ifdef FOTOS
        if(mat>203.5&&mat<204.5)cor*=foto(3.,vJ,6.,.7);else if((mat>204.5&&mat<205.5)||(mat>210.5&&mat<211.5))cor*=foto(4.,vJ,3.2,.8);else if(mat>209.5&&mat<210.5)cor*=foto(2.,vJ,4.6,.85);
        #endif
        // Vidro e fresta: escuros de dia, acesos de noite.
        else if(mat>219.5&&mat<220.5)cor=mix(vec3(.05,.052,.06),cor,smoothstep(.05,.6,noite));
        diffuseColor.rgb=cor;`;
    const daCasa = (U, leve) => {
        const m = new T.MeshLambertMaterial(), F = A.FOTOS_DO_MAPA, fotos = F && { tCasas: { value: A.tiraDeFotos(F.casas, leve ? 256 : 512, leve ? 2 : 8) }, medias: { value: F.medias.map(q => new T.Vector3(...q.map(v => v ** 2.2))) } };
        if (F) m.defines = { FOTOS: 1 };
        m.onBeforeCompile = s => {
            A.comAbismo(s, U);
            Object.assign(s.uniforms, { noite: U.noite, tempo: U.tempo }, fotos);
            s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 cor;attribute vec2 jan;varying vec4 vC;varying vec2 vJ;uniform float tempo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=cor;vJ=jan;if(abs(cor.a*255.-213.)<.5)transformed+=normal*(jan.y*.001*jan.x*.3*sin(tempo*4.6-jan.x*.8+position.x*31.));');
            s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>${MATERIA}`).replace('#include <color_fragment>', PINTAR)
                .replace('#include <emissivemap_fragment>', `float escuro=smoothstep(.1,1.,noite);
                    totalEmissiveRadiance+=vec3(1.,.55,.2)*acesa*escuro*3.6+parede*vec3(1.,.5,.18)*.07*noite*smoothstep(7.,0.,vJ.y);
                    if(mat>219.5)totalEmissiveRadiance+=diffuseColor.rgb*(mat>220.5?mix(1.6,3.,escuro):escuro*3.2);`);
        };
        return m;
    };

    // Quanto o chão da cidade já virou o do mapa no ponto [x, y] dela, em metros: 0 dentro, 1 na beira.
    // Em volta dos cais de fora ele demora mais a descer, senão o mar cobre as tábuas.
    const encosta = A.encostaDaCidade = (d, l, x, y) => {
        const q = hypot(x, y) * d.s, f = liso(l.r * 1.02, l.r * 1.36, q);
        if (!f || d.plano <= 1.02) return f;
        const cais = d.piers.reduce((m, p) => { const t = max(0, min(p.c, (x - p.p[0]) * cos(p.a) + (y - p.p[1]) * sin(p.a))); return min(m, hypot(x - p.p[0] - cos(p.a) * t, y - p.p[1] - sin(p.a) * t)); }, 1e9);
        return max(f * liso(14, 14 + d.R * .3, cais), liso(l.r * d.plano, l.r * max(1.36, d.plano + .13), q));
    };

    A.cidades3D = (C, { pedir, leve, calmo }) => {
        const material = C.daCasa = daCasa(C.U, leve), vida = A.vida3D(C, { leve }), prontas = new Map(), pedidas = new Map();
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
            const Rp = l.r * 1.42, n = 84, pos = [], idx = [];
            // O mar é fundo de uma vez. O leito do rio desce aos poucos, senão a margem sai em dentes.
            const passo = 2 * Rp / n / d.s, leito = d.rio && d.rio.larg * .5 + passo;
            const naAgua = (x, y) => d.aguas.some(p => G.dentro(p, [x, y])) ? 1 : d.rio ? .8 * (1 - liso(0, leito, G.naLinha([x, y], d.rio.linha).d)) : 0;
            for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
                const dx = (i / n * 2 - 1) * Rp, dy = (j / n * 2 - 1) * Rp, q = hypot(dx, dy), t = F.em(C.mundo[d.baixo ? 'subterraneo' : 'superficie'].H, max(0, l.x + dx), max(0, l.y + dy)), agua = q < Rp * 1.05 ? naAgua(dx / d.s, dy / d.s) : 0;
                const f = encosta(d, l, dx / d.s, dy / d.s), chao = l.h - 2.5 * d.s * agua;
                pos.push(l.x + dx - C.MX, chao * (1 - f) + (t + .02) * f, l.y + dy - C.MZ);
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

        // Cidade suspensa: as ruas são pintadas em cima das plataformas, que já vieram com a cratera.
        function pisoSuspenso(d, l, tex, pai) {
            const { n, meia, z, chao } = d.relevo, k = 2 * meia / n, m = n + 1, pos = new Float32Array(m * m * 3), uv = new Float32Array(m * m * 2), idx = [], Rp = l.r * 1.42 / d.s;
            for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const o = j * m + i, x = i * k - meia, y = j * k - meia; pos.set([l.x + x * d.s - C.MX, l.h + (z[o] + .3) * d.s, l.y + y * d.s - C.MZ], o * 3); uv.set([x / Rp * .5 + .5, y / Rp * .5 + .5], o * 2); if (i && j && max(chao[o], chao[o - 1], chao[o - m], chao[o - m - 1]) > 0) idx.push(o - m - 1, o - 1, o - m, o - m, o - 1, o); }
            const g = new T.BufferGeometry(), mat = new T.MeshLambertMaterial();
            for (const [nome, v, q] of [['position', pos, 3], ['uv', uv, 2], ['chao', chao, 1]]) g.setAttribute(nome, new T.BufferAttribute(v, q));
            g.setIndex(idx);
            g.computeVertexNormals();
            mat.userData.uniformes = { tPlanta: { value: tex } };
            mat.onBeforeCompile = s => {
                A.comAbismo(s, C.U);
                s.uniforms.tPlanta = mat.userData.uniformes.tPlanta;
                s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float chao;varying float vChao;varying vec2 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvChao=chao;vU=uv;');
                s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vChao;varying vec2 vU;uniform sampler2D tPlanta;')
                    .replace('#include <color_fragment>', `if(vChao<${(k * .17).toFixed(2)})discard;vec4 pt=texture2D(tPlanta,vU);vec2 lj=vU*${(Rp * 2 / 1.6).toFixed(1)};lj.x+=step(1.,mod(lj.y,2.))*.5;vec2 fj=abs(fract(lj)-.5);float dj=max(fwidth(lj.x),fwidth(lj.y)),junta=smoothstep(.5-.05-dj,.5,max(fj.x,fj.y))*(1.-smoothstep(.2,.8,dj));diffuseColor.rgb=mix(vec3(.47,.32,.155),pt.rgb,pt.a)*(1.-.28*junta);`);
            };
            const malha = new T.Mesh(g, mat);
            malha.receiveShadow = true;
            pai.add(malha);
        }

        function levantar(d, l) {
            const g = new T.Group(), Rp = l.r * 1.42, tex = pintar(d, l, Rp);
            if (d.relevo) {
                const { n, meia, z } = d.relevo, k = 2 * meia / n;
                d.altura = (x, y) => { const a = max(0, min(n - .001, (x + meia) / k)), b = max(0, min(n - .001, (y + meia) / k)), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, o = j * (n + 1) + i; return (z[o] * (1 - u) + z[o + 1] * u) * (1 - v) + (z[o + n + 1] * (1 - u) + z[o + n + 2] * u) * v; };
                pisoSuspenso(d, l, tex, g);
            } else chaoDaCidade(d, l, tex, g);
            const sobe = d.altura || (() => 0);
            const erguer = (c, x, h, y) => {
                const casas = new T.BufferGeometry();
                for (const [n, v, k, norma] of [['position', c.pos, 3], ['normal', c.nor, 4, true], ['cor', c.cor, 4, true]]) casas.setAttribute(n, new T.BufferAttribute(v, k, norma));
                casas.setAttribute('jan', new T.BufferAttribute(Float32Array.from(c.jan, v => v / 64), 2));
                casas.setIndex(new T.BufferAttribute(c.idx, 1));
                const m = new T.Mesh(casas, material);
                m.position.set(x - C.MX, h, y - C.MZ);
                m.castShadow = m.receiveShadow = true;
                g.add(m);
            };
            erguer(d.casas, l.x, l.h, l.y);
            // Fora da cidade o lugar pisa no chão do mapa. Se cair na água, fica só o alfinete.
            for (const o of d.soltas) { const x = l.x + o.p[0] * d.s, y = l.y + o.p[1] * d.s, h = C.alturaEm(x, y); if (d.baixo || h > .02) erguer(o.malha, x, h, y); }
            const adiante = (p, a, c) => [p[0] + cos(a) * c, p[1] + sin(a) * c];
            const barcos = d.piers.map(p => { const q = adiante(p.p, p.a, p.c * .7); return { x: l.x + (q[0] - sin(p.a) * 6) * d.s, y: l.y + (q[1] + cos(p.a) * 6) * d.s, h: l.h - 1.6 * d.s, t: 7 * d.s, giro: -p.a }; });
            if (barcos.length) C.repetir(P.andante('barco'), barcos, { pai: g });
            const tipoDaArvore = d.baixo ? l.mato || 'cogumelo-ambar' : d.solo === 'neve' ? 'pinheiro' : 'arvore';
            const arvores = d.arvores.filter(a => hypot(a[0], a[1]) * d.s < l.r * 1.3).map(([x, y, r], i) => ({ x: l.x + x * d.s, y: l.y + y * d.s, t: r * d.s * 1.9, giro: i * 2.4, h: 0 }));
            for (const a of arvores) { if (d.relevo) { a.h = l.h + sobe((a.x - l.x) / d.s, (a.y - l.y) / d.s) * d.s; continue; } const f = encosta(d, l, (a.x - l.x) / d.s, (a.y - l.y) / d.s); a.h = l.h * (1 - f) + C.alturaEm(a.x, a.y) * f; }
            if (arvores.length) C.repetir((arvores.length < (leve ? 160 : 420) && P.perto(tipoDaArvore)) || P.mato(tipoDaArvore), arvores, { pai: g });

            const pontos = d.pinos.map(p => ({ ...p, x: l.x + p.p[0] * d.s, y: l.y + p.p[1] * d.s, h: (d.relevo ? l.h + sobe(...p.p) * d.s : hypot(p.p[0], p.p[1]) * d.s > l.r * 1.2 ? C.alturaEm(l.x + p.p[0] * d.s, l.y + p.p[1] * d.s) : l.h) + max(5, p.topo) * d.s }));
            const bairros = d.bairros.map(b => ({ ...b, x: l.x + b.c[0] * d.s, y: l.y + b.c[1] * d.s, h: l.h + (sobe(...b.c) + 14) * d.s }));
            return { lugar: l, grupo: g, dados: d, vida: vida.criar(d, l, g), pontos, bairros, Rp, usada: performance.now() };
        }

        function derrubar(c) {
            const i = vagas.indexOf(c);
            c.grupo.removeFromParent();
            c.vida?.sair();
            c.grupo.traverse(o => { if (o.isInstancedMesh) return o.dispose(); if (o.geometry) o.geometry.dispose(); const m = o.material; if (m && m !== material && m !== C.daPeca) { m.userData.uniformes?.tPlanta.value?.dispose(); m.dispose(); } });
            if (i >= 0) { vagas[i] = null; C.furar(i, 1e5, 1e5, 0); }
            prontas.delete(c.lugar.chave);
            c.lugar.sumir?.(false);
            c.lugar.perto3d = false;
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
                if (!d.relevo) C.furar(vaga, l.x, l.y, l.r * 1.37);
                prontas.set(l.chave, c);
                l.sumir?.(true);
                l.perto3d = true;
                C.sujar();
                return c;
            }).finally(() => pedidas.delete(l.chave)));
            return pedidas.get(l.chave);
        }
        // Os furos no chão valem para um nível só: ao trocar, as cidades do outro saem.
        const limpar = baixo => { for (const c of [...prontas.values()]) if (c.dados.baixo !== baixo) derrubar(c); };
        // Dentro de um lugar dá para chegar mais perto, até a altura dos telhados. Ao sair, o limite volta sem dar tranco.
        const DE_LONGE = C.ctl.minDistance, DE_PERTO = .12;
        C.passos.push(dt => {
            let dentro = 0;
            for (const c of prontas.values()) if (c.vida) { c.vida.passo(calmo ? 0 : dt); if (hypot(C.ctl.target.x + C.MX - c.lugar.x, C.ctl.target.z + C.MZ - c.lugar.y) < c.lugar.r * 1.1) dentro = max(DE_PERTO, min(DE_LONGE, c.dados.s * 30)); }
            C.ctl.minDistance = dentro || min(DE_LONGE, max(DE_PERTO, C.ctl.getDistance()));
        });
        return { chamar, prontas, limpar, ligarVida: vida.ligar };
    };
})();
