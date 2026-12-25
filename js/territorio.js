(function (raiz) {
    const A = raiz.Aedros;

    A.territorio = reinos => {
        const saida = [];
        for (const r of reinos) {
            const rs = A.slug(r.nome);
            saida.push({ chave: `reino/${rs}`, tipo: 'reino', reg: r, reino: r });
            const assentamentos = r.assentamentos || [];
            const sede = (assentamentos[0] || r).nome;
            for (const a of assentamentos) {
                const as = A.slug(a.nome);
                const usados = new Map();
                const unico = nome => {
                    const s = A.slug(nome);
                    const n = usados.get(s) || 0;
                    usados.set(s, n + 1);
                    return n ? `${s}-${n + 1}` : s;
                };
                saida.push({ chave: `local/${rs}/${as}`, tipo: 'local', reg: a, reino: r });
                for (const l of r.lugares || []) {
                    if ((l.em || sede) === a.nome) saida.push({ chave: `lugar/${rs}/${as}/${unico(l.nome)}`, tipo: 'lugar', reg: l, reino: r, local: a });
                }
                for (const n of a.npcs || []) saida.push({ chave: `gente/${rs}/${as}/${unico(n.nome)}`, tipo: 'gente', reg: n, reino: r, local: a });
            }
        }
        return saida;
    };

    const ESPECIE = { agua: 'Água', rio: 'Rio', serra: 'Serra', cratera: 'Cratera', mata: 'Mata', campo: 'Lavoura', muralha: 'Rocha', crista: 'Crista', vao: 'Vão com água', gelo: 'Vão gelado',
        escuro: 'Vão sem fundo', fogo: 'Vão de brasa', areia: 'Vão seco', luz: 'Luz do sol', raiz: 'Mata de raiz', cristal: 'Mata de cristal', musgo: 'Musgo aceso', lago: 'Lago' };
    const maiuscula = txt => txt.replace(/^./, l => l.toUpperCase());

    A.subterraneo = (md, mdRelevo, reinos, caminhos, relevo, entradas) => {
        const corrido = txt => txt.replace(/\s+/g, ' ').trim();
        const cidades = md.split(/^(?=### )/m).map(bloco => {
            const [, nome, reino] = bloco.match(/^### (.+?) · \*sob (.+?)\*/) || [];
            if (!nome) return null;
            const texto = bloco.split(/^---$/m)[0];
            const partes = Object.fromEntries([...texto.matchAll(/^\*\*(População|Origem|Economia|Costume|O lugar|Entrada)\.\*\* ([\s\S]*?)\n\n/gm)].map(m => [m[1], corrido(m[2])]));
            const dono = reinos.find(r => r.nome === reino);
            const campo = (trecho, rotulo) => corrido((trecho.match(new RegExp(`\\*${rotulo}:\\* ([\\s\\S]*?)(?=\\n  \\*|\\n*$)`)) || [])[1] || '');
            const vilas = [...texto.matchAll(/^- \*\*(.+?)\*\* \*\(sob (.+?), (~[\d.]+)\)\*: ([\s\S]*?)(?=\n- |\n\n)/gm)].map(m => ({
                chave: `baixo/${A.slug(m[1])}`, nome: m[1], sob: m[2], local: A.slug(m[2]), populacao: m[3], texto: corrido(m[4].split(/\n  \*/)[0]),
                vive: campo(m[4], 'Vive de'), costume: campo(m[4], 'Costume'), procurar: campo(m[4], 'Quem procurar'),
                existe: Boolean(dono && dono.assentamentos.some(a => a.nome === m[2]))
            }));
            const [, gente, papel, resto] = texto.match(/^- \*\*(.+?)\*\* \*\((.+?)\)\*\n([\s\S]*)/m);
            const traco = rotulo => campo(resto, rotulo);
            return {
                chave: `baixo/${A.slug(nome)}`, nome, sob: reino, reino: A.slug(reino), boca: entradas[A.slug(reino)], secao: A.ancora(`${nome} · sob ${reino}`),
                populacao: partes.População, origem: partes.Origem, economia: partes.Economia, costume: partes.Costume, lugar: partes['O lugar'], entrada: partes.Entrada, vilas,
                gente: { nome: gente, papel, aparencia: traco('Aparência'), traco: traco('Jeito'), sobre: traco('O que faz'), gancho: traco('Gancho') }
            };
        }).filter(Boolean);
        const relatos = new Map([...md.matchAll(/^- \*\*(.+?)\*\*: ([\s\S]*?)(?=\n- |\n\n)/gm)].map(m => [m[1], corrido(m[2])]));
        const descrever = txt => [...txt.matchAll(/^- \*\*(.+?)\*\* \*\(([^~\n]+?)\)\*: ([\s\S]*?)(?=\n- |\n\n|\n*$(?![\s\S]))/gm)].map(m => [m[1], { onde: m[2], texto: maiuscula(corrido(m[3])) }]);
        const descricoes = new Map([...descrever(md), ...descrever(mdRelevo)]);
        const chave = nome => `relevo/${A.slug(nome)}`;
        const marcos = relevo.flatMap(r => [
            r.cima && { chave: chave(r.cima), nome: r.cima, tipo: r.tipo, especie: ESPECIE[r.tipo], xy: r.la, grande: r.grandeEmCima, par: chave(r.baixo), onde: '', texto: '', ...descricoes.get(r.cima) },
            { chave: chave(r.baixo), nome: r.baixo, tipo: r.vira, especie: ESPECIE[r.vira], xy: r.aqui, grande: r.grande, par: r.cima && chave(r.cima), embaixo: true, onde: '', texto: '', ...descricoes.get(r.baixo) }
        ].filter(Boolean));
        return {
            cidades, marcos, descritos: [...descricoes.keys()],
            caminhos: caminhos.map(c => ({ ...c, chave: `caminho/${A.slug(c.nome)}`, texto: maiuscula(relatos.get(c.nome) || '') }))
        };
    };
})(typeof window !== 'undefined' ? window : globalThis);
