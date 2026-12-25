(function (raiz) {
    const A = raiz.Aedros = raiz.Aedros || {};

    A.TIPOS = {
        personagem: { nome: 'Personagem', plural: 'Personagens', pagina: 'personagens.html' },
        deus: { nome: 'Divindade', plural: 'Panteão', pagina: 'deuses.html' },
        organizacao: { nome: 'Organização', plural: 'Organizações', pagina: 'organizacoes.html' },
        reino: { nome: 'Reino', plural: 'Reinos', pagina: 'locais.html' },
        local: { nome: 'Localidade', plural: 'Localidades', pagina: 'locais.html' },
        lugar: { nome: 'Lugar', plural: 'Lugares', pagina: 'locais.html' },
        gente: { nome: 'Habitante', plural: 'Gente dos reinos', pagina: 'locais.html' },
        item: { nome: 'Item', plural: 'Itens', pagina: 'itens.html' },
        criatura: { nome: 'Criatura', plural: 'Bestiário', pagina: 'bestiario.html' },
        conceito: { nome: 'Conceito', plural: 'Conceitos', pagina: 'conceitos.html' },
        baixo: { nome: 'Mundo de baixo', plural: 'Mundo de baixo', pagina: 'mapa.html?nivel=subterraneo' },
        relevo: { nome: 'Relevo', plural: 'Relevo e caminhos', pagina: 'mapa.html' },
        era: { nome: 'Era', plural: 'Linha do tempo', pagina: 'timeline.html' },
        documento: { nome: 'Livro', plural: 'Biblioteca', pagina: 'livros.html' }
    };

    A.guardar = (chave, valor) => { try { localStorage.setItem(chave, JSON.stringify(valor)); } catch { return; } };
    A.ler = (chave, padrao) => { try { return JSON.parse(localStorage.getItem(chave)) ?? padrao; } catch { return padrao; } };

    A.dados = A.dados || {};
    A.registrar = (tipo, lista) => {
        A.dados[tipo] = (A.dados[tipo] || []).concat(lista.map(v => ({ ...v, tipo, chave: `${tipo}/${v.id}` })));
    };

    A.semAcento = txt => String(txt).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    A.slug = txt => A.semAcento(txt).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    A.esc = txt => String(txt ?? '').replace(/\uFE0F/g, '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    A.plural = (n, um, varios) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;

    A.EIXOS = { 'Capital': 'A capital', 'Minério': 'Eixo do minério', 'Agricultura': 'Eixo da agricultura', 'Portuário': 'Eixo portuário', 'Deserto': 'Eixo do deserto', 'Norte': 'Eixo do norte' };
    A.reinoDoEixo = eixo => eixo === 'Capital' ? 'Reino-capital' : `Reino do ${A.EIXOS[eixo].replace('Eixo', 'eixo')}`;
    A.nomeDaEra = era => era.title.replace(/^[^\p{L}]+/u, '');

    A.url = chave => {
        const [tipo, ...resto] = chave.split('/');
        const p = resto.map(encodeURIComponent);
        if (tipo === 'reino') return `locais.html?reino=${p[0]}`;
        if (tipo === 'local') return `locais.html?reino=${p[0]}&em=${p[1]}`;
        if (tipo === 'lugar' || tipo === 'gente') return `locais.html?reino=${p[0]}&em=${p[1]}&ver=${p[2]}`;
        if (tipo === 'baixo') return `mapa.html?nivel=subterraneo&cidade=${p[0]}${p[1] ? `&ver=${p[1]}` : ''}`;
        if (tipo === 'relevo' || tipo === 'caminho' || tipo === 'entrada') return `mapa.html?${tipo}=${p[0]}`;
        if (tipo === 'era') return `timeline.html#${p[0]}`;
        return `verbete.html?id=${tipo}/${p.join('/')}`;
    };
    A.urlDoc = (arquivo, secao) => `livros.html?doc=${encodeURIComponent(arquivo)}${secao ? `#${secao}` : ''}`;

    const ICONES = {
        mapa: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
        lupa: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5.5 5.5"/>',
        menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
        fechar: '<path d="M5 5l14 14M19 5 5 19"/>',
        mais: '<path d="M12 5v14M5 12h14"/>',
        menos: '<path d="M5 12h14"/>',
        tudo: '<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>',
        anterior: '<path d="m15 5-7 7 7 7"/>',
        proxima: '<path d="m9 5 7 7-7 7"/>'
    };
    A.icone = (nome, classe = '') =>
        `<svg class="icone ${classe}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONES[nome]}</svg>`;

    A.simbolo = (nome, classe = '') => {
        const url = `assets/simbolos/${nome.split('/').pop()}.svg`;
        return `<span class="simbolo ${classe}" aria-hidden="true" style="-webkit-mask-image:url(${url});mask-image:url(${url})"></span>`;
    };
    A.simboloDe = chave => A.SIMBOLOS[chave] || A.SIMBOLOS[`tipo/${chave.split('/')[0]}`];
    A.simboloDoLugar = tipo => A.SIMBOLO_DO_LUGAR.find(([re]) => re.test(tipo))[1];
    A.simboloDoServico = tipo => A.SIMBOLO_DO_SERVICO.find(([re]) => re.test(tipo))[1];
    A.vista = (reino, embaixo) => `assets/mapa/reinos/${reino}${embaixo ? '-baixo' : ''}.webp`;

    A.porChave = () => {
        if (!A._porChave) {
            A._porChave = new Map((A.indice || []).map(v => [v.i, v]));
        }
        return A._porChave;
    };

    A.registro = chave => (A.dados[chave.split('/')[0]] || []).find(v => v.chave === chave);

    function nomesLigaveis() {
        if (A._nomes) return A._nomes;
        const mapa = new Map();
        for (const v of A.indice || []) for (const n of [v.n, ...(v.a || [])]) if (!mapa.has(n)) mapa.set(n, v.i);
        const alternativas = [...mapa.keys()].sort((a, b) => b.length - a.length)
            .map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
        A._nomes = { mapa, busca: alternativas ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${alternativas})(?![\\p{L}\\p{N}])`, 'gu') : null };
        return A._nomes;
    }
    A.chaveDoNome = nome => nomesLigaveis().mapa.get(nome);

    A.link = (chave, rotulo) => {
        const v = A.porChave().get(chave);
        return `<a class="ref" data-ref="${A.esc(chave)}" href="${A.url(chave)}">${rotulo ?? A.esc(v ? v.n : chave.split('/').pop())}</a>`;
    };

    A.ligarNegritos = (html, atual) => html.replace(/<strong>([^<]+)<\/strong>/g, (tudo, nome) => {
        const chave = A.chaveDoNome(nome.trim());
        return chave && chave !== atual ? `<strong>${A.link(chave, nome)}</strong>` : tudo;
    });

    A.ligarNomes = (html, atual) => {
        const { mapa, busca } = nomesLigaveis();
        if (!busca) return html;
        const vistos = new Set([atual]);
        let dentroDeLink = 0;
        return html.split(/(<[^>]+>)/).map(parte => {
            if (parte.startsWith('<')) {
                if (/^<a[\s>]/.test(parte)) dentroDeLink++;
                else if (parte === '</a>') dentroDeLink--;
                return parte;
            }
            if (dentroDeLink) return parte;
            return parte.replace(busca, nome => {
                const chave = mapa.get(nome);
                if (vistos.has(chave)) return nome;
                vistos.add(chave);
                return A.link(chave, nome);
            });
        }).join('');
    };

    const carregados = new Map();
    A.script = src => {
        if (!carregados.has(src)) {
            carregados.set(src, new Promise((ok, falha) => {
                const s = document.createElement('script');
                s.src = src;
                s.onload = ok;
                s.onerror = () => { carregados.delete(src); falha(new Error(src)); };
                document.head.append(s);
            }));
        }
        return carregados.get(src);
    };
})(typeof window !== 'undefined' ? window : globalThis);
