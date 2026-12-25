(function () {
    const A = window.Aedros;
    const G = A.geometria;
    const CATEGORIAS = A.PLANTAS.categorias;
    const minutos = metros => Math.max(1, Math.round(metros / A.PLANTAS.metrosPorMinuto));
    const passos = metros => `${metros < 95 ? Math.max(5, Math.round(metros / 5) * 5) : Math.round(metros / 10) * 10} m`;
    const andando = metros => `${passos(metros)}, ${A.plural(minutos(metros), 'minuto', 'minutos')} a pé`;
    const LINHAS = [['quando', 'Quando'], ['oferta', 'O que tem'], ['precos', 'Preços'], ['dono', 'Quem responde'], ['reputacao', 'Reputação'], ['rumor', 'Dizem que'], ['gancho', 'Gancho'], ['segredo', 'Segredo']];

    A.guiaDaPlanta = ({ mapa, fichas, painel, dadosDe, sair, trocarDeLugar, gravar }) => {
        const tela = A.telaDaPlanta({
            ...mapa,
            escolher: ({ pino, via, saida }) => { if (saida) trocarDeLugar(saida.chave); else abrirCartao(pino ? { tipo: 'pino', de: pino } : { tipo: 'via', de: via }, false); },
            topo: () => topo
        });
        // Guardada, porque medir a página a cada quadro obrigaria o navegador a refazer o leiaute no meio do voo.
        let topo = 0;
        const medirFichas = () => { topo = fichas.offsetHeight ? fichas.offsetTop + fichas.offsetHeight - mapa.quadro.offsetTop : 0; };
        new ResizeObserver(medirFichas).observe(fichas);
        const limpo = txt => A.ligarNomes(A.linhaMd(txt || ''));
        let lugar = null, planta = null, cartao = { tipo: 'geral' }, categoria = '', partida = null, pedido = 0;

        const texto = (rotulo, valor) => valor ? `<div><dt>${rotulo}</dt><dd>${valor}</dd></div>` : '';
        const icone = p => `<i class="lacre" data-cat="${p.cat}">${A.simbolo(A.simboloDoServico(p.tipo))}</i>`;
        const linhaDoLugar = (p, extra) => `<li>${icone(p)}<button type="button" data-pino="${p.id}">${A.esc(p.nome)} <small>${A.esc(extra ?? ruaDe(p))}</small></button></li>`;
        const ruaDe = p => p.fora ? (p.reg.distancia || 'Nos arredores') : planta.vias[p.via].nome || 'Beco sem nome';
        const volta = (rotulo, acao) => `<button class="painel-volta" type="button" data-acao="${acao}">‹ ${rotulo}</button>`;
        const doPino = id => planta.pinos.find(p => p.id === id);
        const entrada = () => {
            const g = planta.portoes[0];
            const via = planta.vias.findIndex(v => v.classe === 'praca'), base = via >= 0 ? via : 0;
            const meio = G.noComprimento(planta.vias[base].linha, planta.vias[base].comp / 2).p;
            const centro = { id: 'centro', nome: planta.vias[base].nome || 'Centro', p: meio, frente: meio, via: base };
            if (!g) return [centro];
            const v = planta.vias.reduce((m, x, i) => { const { d } = G.naLinha(g.p, x.linha); return d < m[0] ? [d, i] : m; }, [Infinity, 0])[1];
            return [centro, ...planta.portoes.map((p, i) => ({ id: `portao-${i}`, nome: p.nome, p: p.p, frente: p.p, via: i ? planta.vias.reduce((m, x, k) => { const { d } = G.naLinha(p.p, x.linha); return d < m[0] ? [d, k] : m; }, [Infinity, 0])[1] : v }))];
        };

        function pintarFichas() {
            const ha = CATEGORIAS.map(c => [c, planta.pinos.filter(p => p.cat === c.id).length]).filter(([, n]) => n);
            fichas.innerHTML = ha.map(([c, n]) => `<button type="button" data-cat="${c.id}" aria-pressed="${c.id === categoria}">${A.simbolo(c.simbolo)}${c.nome} <small>${n}</small></button>`).join('');
            medirFichas();
        }

        const PAINEIS = {
            geral() {
                const vistos = CATEGORIAS.filter(c => !categoria || c.id === categoria).map(c => [c, planta.pinos.filter(p => p.cat === c.id)]).filter(([, l]) => l.length);
                const ruas = planta.vias.filter(v => v.nome && v.nota), outras = planta.vias.filter(v => v.nome && !v.nota && v.classe !== 'estrada');
                const { reg } = lugar;
                const conta = [`${A.esc(String(reg.populacao).replace(/[*✦~]/g, '').trim())} habitantes`, A.plural(planta.vias.filter(v => v.nome).length, 'rua com nome', 'ruas com nome'), A.plural(planta.pinos.length, 'lugar', 'lugares')].join(', ');
                return `${volta('Voltar ao mapa', 'sair')}${lugar.capa}
                    <p>${conta}.</p>
                    <div class="acoes">${lugar.acoes}</div>
                    ${categoria ? '' : planta.bairros.length ? `<h3>Bairros</h3><ul class="painel-perto">${planta.bairros.map((b, i) => `<li><button type="button" data-bairro="${i}">${A.esc(b.nome)}</button></li>`).join('')}</ul>` : ''}
                    ${vistos.map(([c, l]) => `<h3>${c.nome}</h3><ul class="painel-pinos">${l.map(p => linhaDoLugar(p)).join('')}</ul>`).join('')}
                    ${categoria ? '' : `<h3>Ruas</h3><ul class="painel-ruas">${ruas.map(v => `<li><button type="button" data-via="${planta.vias.indexOf(v)}">${A.esc(v.nome)}</button> ${A.esc(v.nota)}</li>`).join('')}</ul>
                    ${outras.length ? `<details class="painel-dobra"><summary>Outras ruas <small>${outras.length}</small></summary><ul class="painel-perto">${outras.map(v => `<li><button type="button" data-via="${planta.vias.indexOf(v)}">${A.esc(v.nome)}</button></li>`).join('')}</ul></details>` : ''}
                    ${lugar.reg.gente?.length ? `<h3>Gente</h3><ul class="painel-itens">${lugar.reg.gente.map(([id, nome, papel]) => `<li><a href="${A.url(`gente/${lugar.reino}/${lugar.id}/${id}`)}">${A.esc(nome)}</a> <small>${A.esc(papel)}</small></li>`).join('')}</ul>` : ''}
                    ${planta.saidas.length ? `<h3>Saídas</h3><ul class="painel-perto">${planta.saidas.map((s, i) => `<li><button type="button" data-saida="${i}">${s.barco ? 'Barco para' : 'Para'} ${A.esc(s.nome)}</button> <small class="tempo">${A.esc(s.tempo || '')}</small></li>`).join('')}</ul>` : ''}`}`;
            },
            pino(p) {
                const perto = planta.pinos.filter(o => o !== p && !o.fora).map(o => [G.dist(o.p, p.p), o]).sort((a, b) => a[0] - b[0]).slice(0, 4);
                const verbete = p.comum ? '' : lugar.baixo ? '' : `<a class="botao" href="${A.url(`lugar/${lugar.reino}/${lugar.id}/${p.id}`)}">Abrir o verbete</a>`;
                const via = planta.vias[p.via];
                return `${volta(A.esc(planta.nome), 'geral')}<div class="cartao-topo">${icone(p)}<div><h2>${A.esc(p.nome)}</h2><p class="painel-sub">${A.esc(p.comum ? CATEGORIAS.find(c => c.id === p.cat).nome : p.tipo)}</p></div></div>
                    <p>${limpo(p.reg.desc)}</p>
                    <div class="acoes"><button class="botao forte" type="button" data-acao="rota">Como chegar</button>${verbete}</div>
                    <dl class="painel-dados">${texto('Onde', p.fora ? limpo(p.reg.distancia || p.reg.onde) : `<button type="button" data-via="${p.via}">${A.esc(via.nome || 'Beco sem nome')}</button>`)}${LINHAS.map(([c, r]) => texto(r, p.reg[c] && limpo(p.reg[c]))).join('')}</dl>
                    ${perto.length ? `<h3>Perto daqui</h3><ul class="painel-pinos">${perto.map(([d, o]) => linhaDoLugar(o, passos(d))).join('')}</ul>` : ''}`;
            },
            via(v) {
                const i = planta.vias.indexOf(v), aqui = planta.pinos.filter(p => p.via === i && !p.fora);
                return `${volta(A.esc(planta.nome), 'geral')}<h2>${A.esc(v.nome)}</h2><p class="painel-sub">${andando(v.comp)} de ponta a ponta</p>
                    ${v.nota ? `<p>${limpo(v.nota)}</p>` : ''}
                    ${aqui.length ? `<h3>Nesta rua</h3><ul class="painel-pinos">${aqui.map(p => linhaDoLugar(p, p.tipo)).join('')}</ul>` : '<p>Só casas de moradia.</p>'}`;
            },
            bairro(b) {
                const aqui = planta.pinos.filter(p => !p.fora && b.solos.some(s => G.dentro(s.p, p.p)));
                return `${volta(A.esc(planta.nome), 'geral')}<h2>${A.esc(b.nome)}</h2><p class="painel-sub">Bairro de ${A.esc(planta.nome)}</p><p>${limpo(b.nota)}</p>
                    ${aqui.length ? `<h3>Neste bairro</h3><ul class="painel-pinos">${aqui.map(p => linhaDoLugar(p)).join('')}</ul>` : ''}`;
            },
            rota(p) {
                const partidas = [...entrada(), ...planta.pinos.filter(o => o !== p && !o.fora)];
                const de = partidas.find(o => o.id === partida) || partidas.find(o => o.id.startsWith('portao')) || partidas[0];
                const r = A.trajetoNaPlanta(planta, de, p);
                tela.riscar(r);
                const trechos = r ? juntarBecos(r.passos) : [];
                return `${volta(A.esc(p.nome), 'pino')}<h2>Até ${A.esc(p.nome)}</h2>
                    ${A.escolha({ nome: 'partida', id: 'partida', rotulo: 'Saindo de', valor: de.id, opcoes: partidas.map(o => [o.id, o.nome]) })}
                    <p class="rota-total">${r ? andando(r.metros) : 'Não há caminho por dentro da cidade.'}</p>
                    ${r ? `<ol class="painel-trechos">${trechos.map((s, i) => `<li>${A.esc(frase(trechos, i))} <small>${passos(s.metros)}</small></li>`).join('')}<li>${A.esc(p.nome)}</li></ol>` : ''}`;
            }
        };
        const juntarBecos = passos => passos.reduce((l, s) => {
            const antes = l[l.length - 1];
            if (antes && !planta.vias[s.via]?.nome && !planta.vias[antes.via]?.nome) l[l.length - 1] = { ...antes, metros: antes.metros + s.metros, becos: (antes.becos || 1) + 1, ponte: antes.ponte || s.ponte };
            else l.push(s);
            return l;
        }, []);
        function frase(lista, i) {
            const s = lista[i], nome = planta.vias[s.via]?.nome || 'beco sem nome';
            if (s.becos) return `${i ? 'Corte' : 'Siga'} pelos becos sem nome${s.ponte ? ' e cruze a ponte' : ''}, seguindo a linha pontilhada`;
            if (!i) return `Siga pel${A.da(nome).slice(1)}`;
            const giro = Math.atan2(Math.sin(s.rumo - (lista[i - 1].rumo || s.rumo)), Math.cos(s.rumo - (lista[i - 1].rumo || s.rumo)));
            const verbo = Math.abs(giro) < .5 || !lista[i - 1].rumo ? 'Entre' : `Vire à ${giro > 0 ? 'direita' : 'esquerda'}`;
            return `${verbo} ${A.na(nome)}${s.ponte ? ' e cruze a ponte' : ''}`;
        }

        function pintar() {
            painel.innerHTML = PAINEIS[cartao.tipo](cartao.de);
            painel.scrollTop = 0;
            const nome = cartao.tipo === 'geral' ? `Ruas de ${planta.nome}` : `${painel.querySelector('h2').textContent}, ${planta.nome}`;
            document.title = `${nome} | Aedros`;
        }
        function abrirCartao(novo, voar = true) {
            const antes = cartao.tipo;
            cartao = novo;
            if (antes === 'rota' && novo.tipo !== 'rota') tela.riscar(null);
            tela.marcar(['pino', 'rota'].includes(novo.tipo) ? novo.de : null, novo.tipo === 'pino' && voar);
            pintar();
            if (novo.tipo === 'via') tela.verRua(novo.de);
            if (novo.tipo === 'bairro') tela.verRua({ linha: novo.de.solos.flatMap(s => s.p) });
            gravar();
        }
        function filtrar(id) {
            categoria = categoria === id ? '' : id;
            tela.filtrar(categoria ? new Set([categoria]) : null);
            pintarFichas();
            abrirCartao({ tipo: 'geral' });
        }
        fichas.onclick = e => { const b = e.target.closest('[data-cat]'); if (b) filtrar(b.dataset.cat); };
        const cliques = e => {
            if (!planta) return;
            const b = e.target.closest('[data-pino], [data-via], [data-bairro], [data-saida], [data-acao]');
            if (!b) return;
            const d = b.dataset;
            if (d.pino) abrirCartao({ tipo: 'pino', de: doPino(d.pino) });
            else if (d.via) abrirCartao({ tipo: 'via', de: planta.vias[d.via] });
            else if (d.bairro) abrirCartao({ tipo: 'bairro', de: planta.bairros[d.bairro] });
            else if (d.saida) trocarDeLugar(planta.saidas[d.saida].chave);
            else if (d.acao === 'sair') return sair();
            else if (d.acao === 'geral') abrirCartao({ tipo: 'geral' });
            else if (d.acao === 'pino') abrirCartao({ tipo: 'pino', de: cartao.de });
            else if (d.acao === 'rota') abrirCartao({ tipo: 'rota', de: cartao.de });
            painel.focus({ preventScroll: true });
        };
        painel.addEventListener('click', cliques);
        painel.addEventListener('change', e => { if (planta && e.target.id === 'partida') { partida = e.target.value; pintar(); document.querySelector('#partida')?.closest('.escolha')?.querySelector('button')?.focus(); } });

        return {
            tela,
            // Desenha um lugar sem abrir o painel dele: é o que põe os vizinhos no mapa.
            async desenhar(chave) {
                if (tela.feita(chave)) return tela.feita(chave);
                const dados = await dadosDe(chave);
                const it = tela.feita(chave) || tela.guardar(chave, A.planta(A.contextoDaPlanta({ ...dados.reg, chave }, dados.meio)), dados.meio.xy, dados.baixo ? 'subterraneo' : 'superficie', dados.folga);
                it.dados ||= dados;
                return it;
            },
            async abrir(chave, ver, voar = true) {
                const vez = ++pedido;
                const it = await this.desenhar(chave);
                if (vez !== pedido) return false;
                lugar = it.dados;
                planta = it.planta;
                categoria = '';
                partida = null;
                pintarFichas();
                tela.focar(it);
                const pino = ver && doPino(ver);
                cartao = { tipo: 'geral' };
                if (voar && !pino) tela.tudo();
                abrirCartao(pino ? { tipo: 'pino', de: pino } : { tipo: 'geral' });
                return true;
            },
            fechar() { pedido++; planta = lugar = null; tela.focar(null); fichas.innerHTML = ''; },
            aberta: () => planta && { chave: planta.chave, ver: ['pino', 'rota'].includes(cartao.tipo) && !cartao.de.comum ? cartao.de.id : null },
            procurar(q) {
                const s = A.semAcento(q);
                const acha = n => A.semAcento(n || '').includes(s);
                return [...planta.pinos.filter(p => acha(p.nome) || acha(p.tipo) || acha(p.reg.dono)).slice(0, 6).map(p => ({ pino: p, nome: p.nome, sub: `${p.tipo}, ${ruaDe(p)}` })),
                    ...planta.vias.filter(v => acha(v.nome)).slice(0, 3).map(v => ({ via: v, nome: v.nome, sub: 'Rua' }))];
            },
            escolher: achado => abrirCartao(achado.pino ? { tipo: 'pino', de: achado.pino } : { tipo: 'via', de: achado.via })
        };
    };
})();
