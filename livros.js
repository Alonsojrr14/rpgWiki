// Leitor de markdown do portal, sem dependências externas.
// Renderiza os arquivos de livros/ e Livros - Deuses/ direto no navegador.

const DOCS = [
    { group: 'Os Livros de Aedros', items: [
        { file: 'livros/README.md', title: 'Índice e trilhas de leitura' },
        { file: 'livros/livro-01-o-nada-e-o-panteao.md', title: 'I. O Nada e o Panteão' },
        { file: 'livros/livro-02-viajantes-e-cristais.md', title: 'II. Viajantes e Cristais' },
        { file: 'livros/livro-03-seculos-silenciosos.md', title: 'III. Os Séculos Silenciosos' },
        { file: 'livros/livro-04-guerra-esquecida.md', title: 'IV. A Guerra Esquecida' },
        { file: 'livros/livro-05-reinado-perdido.md', title: 'V. O Reinado Perdido' },
        { file: 'livros/interludio-gemeas-do-ponto-de-fuga.md', title: 'Interlúdio: As Gêmeas do Ponto de Fuga' },
        { file: 'livros/livro-06-era-da-redencao.md', title: 'VI. A Era da Redenção' },
        { file: 'livros/livro-07-saga-das-duplicatas.md', title: 'VII. A Saga das Duplicatas' },
        { file: 'livros/livro-08-acervo.md', title: 'VIII. O Acervo' }
    ]},
    { group: 'Complementos', items: [
        { file: 'livros/glossario.md', title: 'Glossário e decisões canônicas' },
        { file: 'livros/apendice-reinos.md', title: 'Apêndice: Os Reinos de Aedros' },
        { file: 'livros/apendice-mundo-de-baixo.md', title: 'Apêndice: O Mundo de Baixo' },
        { file: 'livros/apendice-shinjus.md', title: 'Apêndice: Compêndio das Shinjus' }
    ]},
    { group: 'Documento único', items: [
        { file: 'LORE.md', title: 'LORE completo' }
    ]},
    { group: 'Livros dos Deuses', items: [
        { file: 'Livros - Deuses/README.md', title: 'Índice do panteão' },
        { file: 'Livros - Deuses/lecas.md', title: 'Lecas (justiça e ordem)' },
        { file: 'Livros - Deuses/desty.md', title: 'Desty (destino e tempo)' },
        { file: 'Livros - Deuses/tyrier.md', title: 'Tyriër (terra e natureza)' },
        { file: 'Livros - Deuses/laxus.md', title: 'Laxus (céus e tempestades)' },
        { file: 'Livros - Deuses/kyrion.md', title: 'Kyrion (mares e águas)' },
        { file: 'Livros - Deuses/solaris.md', title: 'Solaris (sol e conquista)' },
        { file: 'Livros - Deuses/serenity.md', title: 'Serenity (lua e segredos)' },
        { file: 'Livros - Deuses/rowan.md', title: 'Rowan (guerra e destruição)' },
        { file: 'Livros - Deuses/bessemer.md', title: 'Bessemer (forja e armas)' },
        { file: 'Livros - Deuses/wisz.md', title: 'Wisz (sabedoria e estratégia)' },
        { file: 'Livros - Deuses/pahrs.md', title: 'Pahrs (festa e vinho)' },
        { file: 'Livros - Deuses/orm.md', title: 'Örm (submundo e mortos)' },
        { file: 'Livros - Deuses/elrond.md', title: 'Elrond (verdade e contratos)' }
    ]}
];

/* ---------- renderizador de markdown ---------- */

// pasta do documento aberto: links relativos do .md são resolvidos a partir dela,
// já que o leitor vive na raiz do projeto
let currentDir = '';

function resolvePath(base, href) {
    const parts = (base ? base.split('/') : []).concat(href.split('/'));
    const out = [];
    for (const part of parts) {
        if (!part || part === '.') continue;
        if (part === '..') out.pop();
        else out.push(part);
    }
    return out.join('/');
}

function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// trechos em nível de linha: código, negrito, itálico, links
function inline(text) {
    let out = escapeHtml(text);
    const code = [];
    out = out.replace(/`([^`]+)`/g, (_, c) => `\u0000${code.push(c) - 1}\u0000`);
    out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
        const doc = mdHref(href);
        if (doc) return `<a href="livros.html?doc=${encodeURIComponent(doc)}">${label}</a>`;
        if (/^(https?:|mailto:|#)/.test(href)) return `<a href="${href}">${label}</a>`;
        const full = resolvePath(currentDir, href);
        const safe = /%[0-9A-Fa-f]{2}/.test(full) ? full : encodeURI(full);
        return `<a href="${safe}">${label}</a>`;
    });
    out = out.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    out = out.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${code[+i]}</code>`);
    return out;
}

// converte um link relativo entre .md no doc equivalente da lista
function mdHref(href) {
    if (!href.endsWith('.md') || /^https?:/.test(href)) return null;
    const name = href.split('/').pop();
    for (const g of DOCS) {
        const hit = g.items.find(i => i.file.split('/').pop() === name);
        if (hit) return hit.file;
    }
    return null;
}

function slug(text) {
    return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-');
}

function renderTable(rows) {
    const cells = row => row.replace(/^\||\|$/g, '').split('|').map(c => c.trim());
    const head = cells(rows[0]);
    const body = rows.slice(2).map(cells); // rows[1] é o separador
    const th = head.map(c => `<th>${inline(c)}</th>`).join('');
    const tr = body.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('');
    return `<table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table>`;
}

function renderMarkdown(md) {
    const lines = md.replace(/\r\n/g, '\n').split('\n');
    const html = [];
    const headings = [];
    let i = 0;

    while (i < lines.length) {
        const line = lines[i];

        if (/^\s*$/.test(line)) { i++; continue; }

        // título
        const h = line.match(/^(#{1,6})\s+(.*)$/);
        if (h) {
            const level = h[1].length;
            const text = h[2].replace(/\s*#+\s*$/, '');
            const id = slug(text);
            if (level <= 2) headings.push({ id, text, level });
            html.push(`<h${level} id="${id}">${inline(text)}</h${level}>`);
            i++;
            continue;
        }

        // linha horizontal
        if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) { html.push('<hr>'); i++; continue; }

        // tabela
        if (line.includes('|') && /^\s*\|?[-:\s|]+\|[-:\s|]*$/.test(lines[i + 1] || '')) {
            const rows = [];
            while (i < lines.length && lines[i].includes('|')) rows.push(lines[i++]);
            html.push(renderTable(rows));
            continue;
        }

        // citação
        if (/^>\s?/.test(line)) {
            const buf = [];
            while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
            html.push(`<blockquote>${renderMarkdown(buf.join('\n')).html}</blockquote>`);
            continue;
        }

        // listas (com aninhamento por indentação)
        if (/^(\s*)([-*+]|\d+\.)\s+/.test(line)) {
            const { block, next } = collectList(lines, i);
            html.push(block);
            i = next;
            continue;
        }

        // parágrafo
        const buf = [];
        while (i < lines.length && !/^\s*$/.test(lines[i]) &&
               !/^(#{1,6}\s|>\s?|\s*(-{3,}|\*{3,})\s*$)/.test(lines[i]) &&
               !/^(\s*)([-*+]|\d+\.)\s+/.test(lines[i]) &&
               !(lines[i].includes('|') && /^\s*\|?[-:\s|]+\|[-:\s|]*$/.test(lines[i + 1] || ''))) {
            buf.push(lines[i++]);
        }
        if (buf.length) html.push(`<p>${inline(buf.join(' '))}</p>`);
    }

    return { html: html.join('\n'), headings };
}

function collectList(lines, start) {
    const indentOf = l => l.match(/^\s*/)[0].length;
    const baseIndent = indentOf(lines[start]);
    const ordered = /^\s*\d+\./.test(lines[start]);
    const items = [];
    let i = start;

    while (i < lines.length) {
        const line = lines[i];
        if (/^\s*$/.test(line)) {
            // só continua a lista se a próxima linha ainda pertencer a ela
            const nxt = lines[i + 1];
            if (nxt && /^(\s*)([-*+]|\d+\.)\s+/.test(nxt) && indentOf(nxt) >= baseIndent) { i++; continue; }
            break;
        }
        const m = line.match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
        if (m && indentOf(line) === baseIndent) {
            items.push([m[3]]);
            i++;
        } else if (items.length && indentOf(line) <= baseIndent && !/^(#{1,6}\s|>|\s*(-{3,}|\*{3,})\s*$)/.test(line) && !line.includes('|')) {
            // continuação "preguiçosa": texto do item quebrado sem indentação
            items[items.length - 1].push(line.trim());
            i++;
        } else if (indentOf(line) > baseIndent && items.length) {
            if (/^(\s*)([-*+]|\d+\.)\s+/.test(line)) {
                const sub = collectList(lines, i);
                items[items.length - 1].push(sub.block);
                i = sub.next;
            } else {
                items[items.length - 1].push(line.trim());
                i++;
            }
        } else {
            break;
        }
    }

    const li = items.map(parts => {
        const [first, ...rest] = parts;
        const extra = rest.map(r => r.startsWith('<ul') || r.startsWith('<ol') ? r : ' ' + inline(r)).join('');
        return `<li>${inline(first)}${extra}</li>`;
    }).join('');
    const tag = ordered ? 'ol' : 'ul';
    return { block: `<${tag}>${li}</${tag}>`, next: i };
}

/* ---------- página ---------- */

function buildSidebar(current) {
    const nav = document.getElementById('livros-nav');
    nav.innerHTML = DOCS.map(g => `
        <div class="livros-nav-group">
            <span class="livros-nav-title">${g.group}</span>
            ${g.items.map(it => `
                <a class="livros-nav-link${it.file === current ? ' active' : ''}"
                   href="livros.html?doc=${encodeURIComponent(it.file)}">${it.title}</a>`).join('')}
        </div>`).join('');
}

function buildToc(headings) {
    const toc = document.getElementById('livros-toc');
    const items = headings.filter(h => h.level === 2);
    if (!items.length) { toc.innerHTML = ''; return; }
    toc.innerHTML = '<span class="livros-nav-title">Neste documento</span>' +
        items.map(h => `<a class="livros-toc-link" href="#${h.id}">${h.text}</a>`).join('');
}

async function loadDoc(file) {
    const content = document.getElementById('livros-content');
    content.innerHTML = '<p class="livros-loading">Carregando…</p>';
    try {
        const res = await fetch(file);
        if (!res.ok) throw new Error(res.status);
        const md = await res.text();
        currentDir = file.includes('/') ? file.slice(0, file.lastIndexOf('/')) : '';
        const { html, headings } = renderMarkdown(md);
        content.innerHTML = html;
        buildToc(headings);
        buildSidebar(file);
        document.title = (DOCS.flatMap(g => g.items).find(i => i.file === file) || {}).title + ' | Livros';
        const anchor = location.hash.slice(1);
        if (anchor) document.getElementById(anchor)?.scrollIntoView();
        else window.scrollTo(0, 0);
    } catch (e) {
        content.innerHTML = `<p class="livros-loading">Não foi possível carregar <code>${file}</code>.
            Se você abriu o arquivo direto do disco (<code>file://</code>), use um servidor local:
            o navegador bloqueia a leitura de arquivos por segurança.</p>`;
    }
}

function currentDoc() {
    const p = new URLSearchParams(location.search).get('doc');
    const known = DOCS.flatMap(g => g.items).some(i => i.file === p);
    return known ? p : 'livros/README.md';
}

document.addEventListener('DOMContentLoaded', () => {
    buildSidebar(currentDoc());
    loadDoc(currentDoc());

    const hamburger = document.getElementById('navbar-hamburger');
    const links = document.getElementById('navbar-links');
    hamburger.onclick = () => links.classList.toggle('open');
    document.querySelectorAll('.navbar-link').forEach(link => {
        link.addEventListener('click', () => links.classList.remove('open'));
    });

    document.getElementById('livros-menu-toggle').onclick = () => {
        document.getElementById('livros-sidebar').classList.toggle('open');
    };
});
