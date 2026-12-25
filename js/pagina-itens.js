(function () {
    const A = window.Aedros;
    const CATEGORIAS = ['Shinju', 'Cristal', 'Arma', 'Armadura', 'Artefato', 'Livro', 'Objeto', 'Poção e ingrediente', 'Bebida', 'Pedra mágica'];
    const CLASSES = ['Primária', 'Secundária', 'Lendária', 'Pré-histórica', 'Avulsa'];
    const reg = v => A.registro(v.i);

    A.catalogo({
        alvo: document.getElementById('catalogo'),
        itens: A.indice.filter(v => v.t === 'item'),
        rotulo: ['item', 'itens'],
        busca: 'Filtrar por nome ou efeito',
        filtros: [
            { chave: 'categoria', nome: 'Categoria', todos: 'Todas', valor: v => [reg(v).categoria], ordem: CATEGORIAS },
            { chave: 'classe', nome: 'Classe de shinju', todos: 'Todas', valor: v => reg(v).classe ? [reg(v).classe] : [], ordem: CLASSES }
        ],
        grupo: { valor: v => reg(v).categoria, ordem: CATEGORIAS }
    });

    const form = document.getElementById('filtros-precos');
    const linhas = document.getElementById('linhas-precos');
    const contagem = document.getElementById('contagem-precos');
    const categorias = [...new Set(A.PRECOS.map(p => p.categoria))].sort((a, b) => a.localeCompare(b, 'pt'));
    form.insertAdjacentHTML('beforeend', A.entrada({ nome: 'mercadoria', rotulo: 'Procurar mercadoria' }) +
        A.escolha({ nome: 'categoria', rotulo: 'Categoria', opcoes: [['', 'Todas'], ...categorias.map(c => [c, c])] }));

    function pintar() {
        const nome = A.semAcento(form.elements.mercadoria.value).trim();
        const categoria = form.elements.categoria.value;
        const vis = A.PRECOS.filter(p => A.semAcento(p.nome).includes(nome) && (!categoria || p.categoria === categoria));
        contagem.textContent = vis.length === A.PRECOS.length ? A.plural(vis.length, 'linha', 'linhas') : `${vis.length} de ${A.plural(A.PRECOS.length, 'linha', 'linhas')}`;
        linhas.innerHTML = vis.map(p => `<tr><td>${A.esc(p.nome)}</td><td>${A.esc(p.categoria)}</td><td class="num">${A.esc(p.preco)}</td><td class="num">${A.esc(p.peso)}</td><td>${A.esc(p.nota)}</td><td>${A.esc(p.onde)}</td></tr>`).join('')
            || '<tr><td colspan="6">Nenhuma mercadoria com esses filtros. Troque o nome ou a categoria.</td></tr>';
    }
    form.oninput = pintar;
    form.onsubmit = e => e.preventDefault();
    pintar();

    if (location.hash === '#precos') document.getElementById('precos').scrollIntoView();
})();
