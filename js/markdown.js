(function (raiz) {
    const A = raiz.Aedros;

    const ancora = texto => A.semAcento(texto).replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-');
    const semMarcas = texto => texto.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*`]/g, '');

    const EH_LISTA = /^(\s*)([-*+]|\d+\.)\s+/;
    const EH_CERCA = /^\s*```/;
    const EH_REGUA = /^\s*(-{3,}|\*{3,})\s*$/;
    const EH_SEPARADOR = /^\s*\|?[-:\s|]+\|[-:\s|]*$/;

    function resolver(pasta, href) {
        const partes = (pasta ? pasta.split('/') : []).concat(href.split('/'));
        const saida = [];
        for (const parte of partes) {
            if (!parte || parte === '.') continue;
            if (parte === '..') saida.pop();
            else saida.push(parte);
        }
        return saida.join('/');
    }

    const documentos = () => (A.DOCS || []).flatMap(g => g.items);

    function destino(href, pasta) {
        if (/^(https?:|mailto:|#)/.test(href)) return href;
        const [caminho, secao] = href.split('#');
        const arquivo = resolver(pasta, decodeURIComponent(caminho));
        if (arquivo.endsWith('.md')) {
            const nome = arquivo.split('/').pop();
            const doc = documentos().find(d => d.file === arquivo) || documentos().find(d => d.file.split('/').pop() === nome);
            if (doc) return A.urlDoc(doc.file, secao);
        }
        return encodeURI(arquivo) + (secao ? `#${secao}` : '');
    }

    function criar(pasta = '') {
        const usados = new Map();
        const idUnico = texto => {
            const base = ancora(semMarcas(texto)) || 'secao';
            const n = usados.get(base) || 0;
            usados.set(base, n + 1);
            return n ? `${base}-${n + 1}` : base;
        };

        function linha(texto) {
            const codigo = [];
            let s = texto.replace(/\uFE0F/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
            s = s.replace(/`([^`]+)`/g, (_, c) => `\u0000${codigo.push(c) - 1}\u0000`);
            s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, rotulo, href) => {
                const alvo = /^\s*(javascript|data|vbscript):/i.test(href) ? '#' : destino(href.replace(/&amp;/g, '&'), pasta);
                return `<a href="${A.esc(alvo)}">${rotulo}</a>`;
            });
            s = s.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>')
                .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
                .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
            return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codigo[+i]}</code>`);
        }

        function tabela(linhas) {
            const celulas = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
            const th = celulas(linhas[0]).map(c => `<th scope="col">${linha(c)}</th>`).join('');
            const tr = linhas.slice(2).map(celulas)
                .map(r => `<tr>${r.map(c => `<td>${linha(c)}</td>`).join('')}</tr>`).join('');
            return `<div class="tabela-rola" tabindex="0"><table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>`;
        }

        const galhos = l => {
            const [, ramo, resto] = l.match(/^([\s\u2500-\u257F]*)(.*)$/);
            const [nome, nota] = resto.split(/\s{2,}#\s*/);
            return `${ramo.replace(/\s/g, '\u2007')}${A.esc(nome)}${nota ? ` <small>${A.esc(nota)}</small>` : ''}`;
        };

        function lista(linhas, inicio) {
            const recuo = l => l.match(/^\s*/)[0].length;
            const base = recuo(linhas[inicio]);
            const numerada = /^\s*\d+\./.test(linhas[inicio]);
            const itens = [];
            let i = inicio;
            while (i < linhas.length) {
                const l = linhas[i];
                if (/^\s*$/.test(l)) {
                    const prox = linhas[i + 1];
                    if (prox && EH_LISTA.test(prox) && recuo(prox) >= base) { i++; continue; }
                    break;
                }
                const m = l.match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
                if (m && recuo(l) === base) {
                    itens.push({ texto: [m[3]], filhos: '' });
                    i++;
                } else if (m && recuo(l) > base && itens.length) {
                    const sub = lista(linhas, i);
                    itens[itens.length - 1].filhos += sub.html;
                    i = sub.fim;
                } else if (!m && itens.length && !/^(#{1,6}\s|>)/.test(l) && !EH_REGUA.test(l) && !(l.includes('|') && EH_SEPARADOR.test(linhas[i + 1] || ''))) {
                    itens[itens.length - 1].texto.push(l.trim());
                    i++;
                } else break;
            }
            const tag = numerada ? 'ol' : 'ul';
            return { html: `<${tag}>${itens.map(x => `<li>${linha(x.texto.join(' '))}${x.filhos}</li>`).join('')}</${tag}>`, fim: i };
        }

        function blocos(md) {
            const linhas = md.replace(/\r\n/g, '\n').split('\n');
            const html = [];
            const titulos = [];
            const tabelaEm = i => linhas[i].includes('|') && EH_SEPARADOR.test(linhas[i + 1] || '');
            let i = 0;
            while (i < linhas.length) {
                const l = linhas[i];
                if (/^\s*$/.test(l)) { i++; continue; }
                const h = l.match(/^(#{1,6})\s+(.*)$/);
                if (EH_CERCA.test(l)) {
                    const bloco = [];
                    for (i++; i < linhas.length && !EH_CERCA.test(linhas[i]); i++) bloco.push(galhos(linhas[i]));
                    i++;
                    html.push(`<pre tabindex="0">${bloco.join('\n')}</pre>`);
                } else if (h) {
                    const nivel = h[1].length;
                    const texto = h[2].replace(/\s*#+\s*$/, '');
                    const id = idUnico(texto);
                    titulos.push({ id, texto: semMarcas(texto), nivel });
                    html.push(`<h${nivel} id="${id}">${linha(texto)}</h${nivel}>`);
                    i++;
                } else if (EH_REGUA.test(l)) {
                    html.push('<hr>');
                    i++;
                } else if (tabelaEm(i)) {
                    const bloco = [];
                    while (i < linhas.length && linhas[i].includes('|')) bloco.push(linhas[i++]);
                    html.push(tabela(bloco));
                } else if (/^>\s?/.test(l)) {
                    const bloco = [];
                    while (i < linhas.length && /^>\s?/.test(linhas[i])) bloco.push(linhas[i++].replace(/^>\s?/, ''));
                    html.push(`<blockquote>${blocos(bloco.join('\n')).html}</blockquote>`);
                } else if (EH_LISTA.test(l)) {
                    const r = lista(linhas, i);
                    html.push(r.html);
                    i = r.fim;
                } else {
                    const bloco = [linhas[i++]];
                    while (i < linhas.length && !/^\s*$/.test(linhas[i]) && !/^(#{1,6}\s|>\s?)/.test(linhas[i]) && !EH_CERCA.test(linhas[i]) &&
                        !EH_REGUA.test(linhas[i]) && !EH_LISTA.test(linhas[i]) && !tabelaEm(i)) bloco.push(linhas[i++]);
                    html.push(`<p>${linha(bloco.map((t, n) => n && /^\*\*[^*]+:\*\*/.test(t) ? `\u0001${t}` : t).join(' ')).replace(/ \u0001/g, '<br>')}</p>`);
                }
            }
            return { html: html.join('\n'), titulos };
        }
        return { blocos, linha };
    }

    const pastaDe = arquivo => arquivo && arquivo.includes('/') ? arquivo.slice(0, arquivo.lastIndexOf('/')) : '';

    A.markdown = (md, arquivo) => criar(pastaDe(arquivo)).blocos(md);
    A.linhaMd = texto => criar().linha(texto);
    A.ancora = ancora;

    A.secoes = md => {
        const usados = new Map();
        const lista = [];
        md.replace(/\r\n/g, '\n').split('\n').forEach((l, n) => {
            const h = l.match(/^(#{1,6})\s+(.*)$/);
            if (!h) return;
            const texto = semMarcas(h[2].replace(/\s*#+\s*$/, ''));
            const base = ancora(texto) || 'secao';
            const v = usados.get(base) || 0;
            usados.set(base, v + 1);
            lista.push({ id: v ? `${base}-${v + 1}` : base, texto, nivel: h[1].length, linha: n });
        });
        return lista;
    };

    A.trecho = (md, idSecao) => {
        const linhas = md.replace(/\r\n/g, '\n').split('\n');
        const todas = A.secoes(md);
        const k = todas.findIndex(s => s.id === idSecao);
        if (k < 0) return null;
        const fim = todas.slice(k + 1).find(s => s.nivel <= todas[k].nivel);
        return linhas.slice(todas[k].linha + 1, fim ? fim.linha : undefined).join('\n').replace(/\n\s*---\s*$/, '').trim();
    };

    A.termo = (md, nome) => {
        const linhas = md.replace(/\r\n/g, '\n').split('\n');
        const marca = `**${nome}**`;
        const naTabela = linhas.find(l => l.startsWith(`| ${marca}`));
        if (naTabela) return naTabela.replace(/^\||\|\s*$/g, '').split('|').slice(1).join('|').trim();
        const i = linhas.findIndex(l => l.startsWith(marca));
        if (i < 0) return null;
        const fim = linhas.findIndex((l, n) => n > i && !l.trim());
        const texto = linhas.slice(i, fim < 0 ? undefined : fim).join(' ').slice(marca.length).replace(/^[^:]*?:\s*/, '');
        return texto.charAt(0).toUpperCase() + texto.slice(1);
    };

    const textos = new Map();
    A.buscarTexto = arquivo => {
        if (!textos.has(arquivo)) {
            textos.set(arquivo, fetch(encodeURI(arquivo)).then(r => {
                if (!r.ok) throw new Error(`${r.status} ${arquivo}`);
                return r.text();
            }).catch(erro => { textos.delete(arquivo); throw erro; }));
        }
        return textos.get(arquivo);
    };
})(typeof window !== 'undefined' ? window : globalThis);
