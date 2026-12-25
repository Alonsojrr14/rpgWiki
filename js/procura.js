(function (raiz) {
    const A = raiz.Aedros;
    const PESO = { personagem: 9, deus: 9, reino: 9, baixo: 8, organizacao: 7, item: 6, criatura: 6, era: 5, conceito: 5, documento: 4, local: 3, relevo: 3, lugar: 2, gente: 2 };

    const base = () => [...(A.indice || []), ...(A.indiceLocais || [])];
    let preparada = null;
    let tamanho = -1;

    function tabela() {
        const tudo = base();
        if (!preparada || tamanho !== tudo.length) {
            tamanho = tudo.length;
            preparada = tudo.map(v => ({
                v,
                nome: A.semAcento(v.n),
                outros: (v.a || []).map(A.semAcento),
                resto: A.semAcento(`${v.s || ''} ${v.r || ''} ${(v.g || []).join(' ')}`)
            }));
        }
        return preparada;
    }

    function nota(reg, termo, palavras) {
        const inicio = txt => txt.startsWith(termo) || txt.includes(` ${termo}`);
        if (reg.nome === termo) return 100;
        if (reg.outros.includes(termo)) return 92;
        if (reg.nome.startsWith(termo)) return 80;
        if (inicio(reg.nome)) return 70;
        if (reg.outros.some(inicio)) return 64;
        if (termo.length > 2 && reg.nome.includes(termo)) return 50;
        const campo = `${reg.nome} ${reg.outros.join(' ')} ${reg.resto}`;
        if (palavras.every(p => campo.includes(p))) return palavras.some(p => reg.nome.includes(p)) ? 40 : 20;
        return 0;
    }

    A.procurar = (texto, { tipos = null, limite = 40 } = {}) => {
        const termo = A.semAcento(texto).trim().replace(/\s+/g, ' ');
        if (!termo) return [];
        const palavras = termo.split(' ').filter(p => p.length > 1);
        if (!palavras.length) palavras.push(termo);
        return tabela()
            .filter(r => !tipos || tipos.includes(r.v.t))
            .map(r => ({ v: r.v, p: nota(r, termo, palavras) }))
            .filter(x => x.p)
            .sort((a, b) => (b.p + PESO[b.v.t]) - (a.p + PESO[a.v.t]) || a.v.n.localeCompare(b.v.n, 'pt'))
            .slice(0, limite)
            .map(x => x.v);
    };
})(typeof window !== 'undefined' ? window : globalThis);
