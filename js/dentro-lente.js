// O acabamento da câmera nas salas em 3D: a cena vai para uma imagem com luz de sobra, e daqui saem a sombra dos cantos, o clarão das chamas e a cor final.
// Se a placa não aguentar, devolve null e a sala é desenhada direto na tela.
(function () {
    const A = window.Aedros, T = window.TRES;
    const TELA = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';

    A.lenteDeDentro = (R, { leve }) => {
        const gl = R.getContext();
        if (!R.extensions.has('EXT_color_buffer_float') && !R.extensions.has('EXT_color_buffer_half_float')) return null;
        const comSombra = !leve;
        const alvo = (extra = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, generateMipmaps: false, ...extra });
        const cena = alvo({ depthBuffer: true, samples: leve ? 2 : 4 });
        if (comSombra) { cena.depthTexture = new T.DepthTexture(4, 4); cena.depthTexture.type = T.UnsignedIntType; }
        const sombra = comSombra ? alvo({ type: T.UnsignedByteType }) : null, claroes = [alvo(), alvo(), alvo(), alvo()], pula = leve ? 2 : 1; // no celular o clarão começa num quarto do tamanho
        const plano = new T.Mesh(new T.PlaneGeometry(2, 2)), palco = new T.Scene(), cam = new T.Camera();
        plano.frustumCulled = false; palco.add(plano);
        const passe = (fragmento, uniformes, extra = {}) => new T.ShaderMaterial({ vertexShader: TELA, fragmentShader: `varying vec2 vU;${fragmento}`, uniforms: uniformes, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
        const passar = (material, destino) => { plano.material = material; R.setRenderTarget(destino); R.render(palco, cam); };

        // Sombra dos cantos: de cada ponto, quanto do que está em volta fica na frente dele.
        const mSombra = comSombra && passe(`uniform sampler2D tFundo;uniform mat4 volta,ida;uniform vec2 px;
            vec3 em(vec2 u){vec4 p=volta*vec4(vec3(u,textureLod(tFundo,u,0.).r)*2.-1.,1.);return p.xyz/p.w;}
            void main(){float z=textureLod(tFundo,vU,0.).r;if(z>.9999){gl_FragColor=vec4(1.);return;}
                vec3 p=em(vU),a=em(vU+vec2(px.x,0.))-p,b=p-em(vU-vec2(px.x,0.)),c=em(vU+vec2(0.,px.y))-p,d=p-em(vU-vec2(0.,px.y));
                vec3 n=cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d);n/=length(n)+1e-9;
                float raio=.55,tam=clamp(raio*ida[1][1]*.5/-p.z,.006,.22),g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831,s=0.;
                for(int i=0;i<14;i++){float k=(float(i)+.5)/14.,t=g+float(i)*2.39996;vec2 u=vU+vec2(cos(t)*px.x/px.y,sin(t))*tam*sqrt(k);vec3 v=em(clamp(u,0.,1.))-p;float l=length(v)+1e-4;s+=max(0.,dot(v/l,n)-.12)*smoothstep(raio*1.3,raio*.2,l)*smoothstep(.01,.05,l);}
                gl_FragColor=vec4(vec3(clamp(1.-s/14.*2.7,0.,1.)),1.);}`, { tFundo: { value: cena.depthTexture }, volta: { value: new T.Matrix4() }, ida: { value: new T.Matrix4() }, px: { value: new T.Vector2() } });
        // Clarão: o que passa do branco desce em tamanhos cada vez menores e volta borrado.
        const mDescer = passe(`uniform sampler2D t;uniform vec2 px;uniform float corte;
            vec3 um(vec2 u){vec3 c=min(textureLod(t,u,0.).rgb,vec3(24.));float l=max(c.r,max(c.g,c.b));return corte>0.?c*smoothstep(corte,corte*2.6,l)/(1.+l*.12):c;}
            void main(){${leve ? 'gl_FragColor=vec4((um(vU-px)+um(vU+px)+um(vU+vec2(px.x,-px.y))+um(vU+vec2(-px.x,px.y)))*.25,1.);return;' : ''}vec3 c=um(vU)*.25;for(int i=0;i<4;i++){vec2 d=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);c+=um(vU+d*px)*.125+um(vU+d.yx*vec2(1.,-1.)*px*.0+vec2(i==0?2.:i==1?-2.:0.,i==2?2.:i==3?-2.:0.)*px)*.0625;}gl_FragColor=vec4(c,1.);}`, { t: { value: null }, px: { value: new T.Vector2() }, corte: { value: 0 } });
        const mFinal = passe(`uniform sampler2D tCena,tSombra,t0,t1,t2,t3;uniform vec2 px;uniform float tempo,comSombra;
            vec3 clarao(sampler2D t,vec2 u,vec2 d){${leve ? 'return texture2D(t,u).rgb;' : ''}return (texture2D(t,u+d*vec2(1.,1.)).rgb+texture2D(t,u+d*vec2(-1.,1.)).rgb+texture2D(t,u+d*vec2(1.,-1.)).rgb+texture2D(t,u-d).rgb)*.25;}
            void main(){vec3 c=texture2D(tCena,vU).rgb;
                if(comSombra>.5){float s=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++)s+=textureLod(tSombra,vU+(vec2(float(i),float(j))-1.5)*px*2.,0.).r;s/=16.;float l=max(c.r,max(c.g,c.b));c*=mix(mix(vec3(s*s,s*s*1.02,s*s*1.06),vec3(s),.45),vec3(1.),smoothstep(.7,2.2,l));}
                c+=clarao(t0,vU,px*3.)*.10+clarao(t1,vU,px*6.)*.09+clarao(t2,vU,px*12.)*.08+clarao(t3,vU,px*24.)*.08;
                vec2 v=vU-.5;c*=1.-.42*smoothstep(.12,.62,dot(v,v)*1.55);
                gl_FragColor=vec4(c,1.);
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
                vec3 o=gl_FragColor.rgb;float l=dot(o,vec3(.3,.58,.12));o=mix(vec3(l),o,1.06);o=mix(o,o*o*(3.-2.*o),.22);o+=mix(vec3(-.004,.0,.010),vec3(.008,.002,-.006),smoothstep(.1,.7,l));
                o+=(fract(sin(dot(gl_FragCoord.xy+fract(tempo)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.016*(1.-l*.6);gl_FragColor=vec4(o,1.);}`,
            { tCena: { value: cena.texture }, tSombra: { value: sombra?.texture || null }, t0: { value: claroes[0].texture }, t1: { value: claroes[1].texture }, t2: { value: claroes[2].texture }, t3: { value: claroes[3].texture }, px: { value: new T.Vector2() }, tempo: { value: 0 }, comSombra: { value: comSombra ? 1 : 0 } }, { toneMapped: true });

        let l = 0, a = 0, provada = false;
        return {
            alvo: cena,
            medir(larg, alto) {
                if (larg === l && alto === a) return;
                l = larg; a = alto;
                cena.setSize(l, a); sombra?.setSize(l >> 1, a >> 1);
                claroes.forEach((q, i) => q.setSize(Math.max(2, l >> i + pula), Math.max(2, a >> i + pula)));
                mFinal.uniforms.px.value.set(1 / l, 1 / a); if (mSombra) mSombra.uniforms.px.value.set(2 / l, 2 / a);
            },
            // Devolve false se a placa recusar: quem chama volta ao desenho direto.
            tirar(mundo, camera, tempo) {
                R.setRenderTarget(cena); R.render(mundo, camera);
                if (!provada) { provada = true; if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { R.setRenderTarget(null); return false; } }
                const contas = R.info.render.triangles, chamadas = R.info.render.calls;
                if (mSombra) { mSombra.uniforms.ida.value.copy(camera.projectionMatrix); mSombra.uniforms.volta.value.copy(camera.projectionMatrixInverse); passar(mSombra, sombra); }
                claroes.forEach((q, i) => { const de = i ? claroes[i - 1] : cena; mDescer.uniforms.t.value = de.texture; mDescer.uniforms.px.value.set(1 / de.width, 1 / de.height); mDescer.uniforms.corte.value = i ? 0 : .95; passar(mDescer, q); });
                mFinal.uniforms.tempo.value = tempo % 7;
                passar(mFinal, null);
                R.info.render.triangles = contas; R.info.render.calls = chamadas;
                return true;
            }
        };
    };
})();
